-- ════════════════════════════════════════════════════════════════════════
-- Shift booking flow.
--
--   apply → hospital accepts (an offer) → professional confirms → shift filled
--
-- "accepted" keeps its meaning in the status enum so existing metrics still
-- count it. A booking is an accepted application with confirmed_at set.
-- status_reason records why an application ended when it wasn't a plain
-- rejection or withdrawal.
--
-- Every status change goes through the two functions below. Direct UPDATEs on
-- applications are revoked: the old policies let a hospital rewrite any column
-- and could not keep the application and the shift in step.
-- ════════════════════════════════════════════════════════════════════════

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS status_reason TEXT,
  ADD COLUMN IF NOT EXISTS notified_event TEXT;

COMMENT ON COLUMN public.applications.confirmed_at IS
  'Set when the professional confirms an accepted offer. Accepted + confirmed = booked.';
COMMENT ON COLUMN public.applications.status_reason IS
  'offer_withdrawn | offer_declined | cancelled_by_hospital | cancelled_by_professional | shift_filled | shift_closed';
COMMENT ON COLUMN public.applications.notified_event IS
  'Last state emailed by send-notification, so repeat calls never send twice.';

CREATE OR REPLACE FUNCTION public.today_ist()
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public
AS $$ SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date $$;

-- ── 1. Applications always start as pending ──────────────────────────────
-- SECURITY INVOKER on purpose: current_user tells a direct client write
-- (anon/authenticated) apart from a trusted function or the SQL editor.
CREATE OR REPLACE FUNCTION public.guard_application_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.status := 'pending';
    NEW.confirmed_at := NULL;
    NEW.status_reason := NULL;
    NEW.notified_event := NULL;
    NEW.is_seed_data := FALSE;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_application_insert ON public.applications;
CREATE TRIGGER trg_guard_application_insert
  BEFORE INSERT ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_application_insert();

-- ── 2. No direct updates ─────────────────────────────────────────────────
DROP POLICY IF EXISTS "Hospitals can update application status" ON public.applications;
DROP POLICY IF EXISTS "Professionals can withdraw their pending applications" ON public.applications;
REVOKE UPDATE ON public.applications FROM anon, authenticated;

-- ── 3. Move one application through the flow ─────────────────────────────
CREATE OR REPLACE FUNCTION public.transition_application(
  p_application_id UUID,
  p_action TEXT
)
RETURNS public.applications
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app public.applications;
  v_job public.job_posts;
  v_is_hospital BOOLEAN;
  v_is_professional BOOLEAN;
  v_reason TEXT;
  v_reopen BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to continue.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Lock the shift first, then the application, so two people can't book the
  -- same shift at the same moment.
  SELECT jp.* INTO v_job
  FROM job_posts jp
  WHERE jp.id = (SELECT job_id FROM applications WHERE id = p_application_id)
  FOR UPDATE;

  SELECT * INTO v_app FROM applications WHERE id = p_application_id FOR UPDATE;

  v_is_hospital := EXISTS (
    SELECT 1 FROM hospital_profiles WHERE id = v_job.hospital_id AND user_id = auth.uid());
  v_is_professional := EXISTS (
    SELECT 1 FROM professional_profiles WHERE id = v_app.professional_id AND user_id = auth.uid());

  -- Same message for "missing" and "not yours", so ids can't be probed.
  IF v_app.id IS NULL OR NOT (v_is_hospital OR v_is_professional) THEN
    RAISE EXCEPTION 'Application not found.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF (p_action IN ('accept', 'reject') AND NOT v_is_hospital)
     OR (p_action IN ('confirm', 'withdraw') AND NOT v_is_professional) THEN
    RAISE EXCEPTION 'You can''t do that on this application.' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_action IN ('accept', 'confirm') THEN
    IF v_job.shift_date < today_ist() THEN
      RAISE EXCEPTION 'This shift date has already passed.';
    END IF;
    IF v_job.status <> 'open' THEN
      RAISE EXCEPTION 'This shift is no longer open.';
    END IF;
  END IF;

  IF v_app.confirmed_at IS NOT NULL AND v_job.shift_date < today_ist() THEN
    RAISE EXCEPTION 'This shift has already taken place.';
  END IF;

  CASE p_action
    WHEN 'accept' THEN
      -- People turned away only because the shift was filled or closed can be
      -- picked again if it reopens.
      IF NOT (v_app.status = 'pending'
              OR (v_app.status = 'rejected' AND v_app.status_reason IN ('shift_filled', 'shift_closed'))) THEN
        RAISE EXCEPTION 'This application can no longer be accepted.';
      END IF;
      IF EXISTS (SELECT 1 FROM applications WHERE job_id = v_job.id AND status = 'accepted') THEN
        RAISE EXCEPTION 'You already have an offer out for this shift. Withdraw it before accepting someone else.';
      END IF;
      UPDATE applications
      SET status = 'accepted', status_reason = NULL, confirmed_at = NULL
      WHERE id = v_app.id RETURNING * INTO v_app;

    WHEN 'reject' THEN
      IF v_app.status = 'pending' THEN
        v_reason := NULL;
      ELSIF v_app.status = 'accepted' THEN
        v_reopen := v_app.confirmed_at IS NOT NULL;
        v_reason := CASE WHEN v_reopen THEN 'cancelled_by_hospital' ELSE 'offer_withdrawn' END;
      ELSE
        RAISE EXCEPTION 'This application can no longer be changed.';
      END IF;
      UPDATE applications
      SET status = 'rejected', status_reason = v_reason, confirmed_at = NULL
      WHERE id = v_app.id RETURNING * INTO v_app;

    WHEN 'confirm' THEN
      IF v_app.status <> 'accepted' OR v_app.confirmed_at IS NOT NULL THEN
        RAISE EXCEPTION 'There is no open offer to confirm.';
      END IF;
      UPDATE applications SET confirmed_at = now()
      WHERE id = v_app.id RETURNING * INTO v_app;
      UPDATE job_posts SET status = 'filled', filled_at = now() WHERE id = v_job.id;
      UPDATE applications
      SET status = 'rejected', status_reason = 'shift_filled'
      WHERE job_id = v_job.id AND id <> v_app.id AND status = 'pending';

    WHEN 'withdraw' THEN
      IF v_app.status = 'pending' THEN
        v_reason := NULL;
      ELSIF v_app.status = 'accepted' THEN
        v_reopen := v_app.confirmed_at IS NOT NULL;
        v_reason := CASE WHEN v_reopen THEN 'cancelled_by_professional' ELSE 'offer_declined' END;
      ELSE
        RAISE EXCEPTION 'This application can no longer be withdrawn.';
      END IF;
      UPDATE applications
      SET status = 'withdrawn', status_reason = v_reason, confirmed_at = NULL
      WHERE id = v_app.id RETURNING * INTO v_app;

    ELSE
      RAISE EXCEPTION 'Unknown action: %', p_action;
  END CASE;

  -- A cancelled booking frees the shift again.
  IF v_reopen AND v_job.status = 'filled' THEN
    UPDATE job_posts SET status = 'open', filled_at = NULL WHERE id = v_job.id;
  END IF;

  RETURN v_app;
END;
$$;

-- ── 4. Hospital closes, fills or reopens a shift ─────────────────────────
CREATE OR REPLACE FUNCTION public.set_shift_status(p_job_id UUID, p_status TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_job public.job_posts;
BEGIN
  SELECT jp.* INTO v_job
  FROM job_posts jp
  JOIN hospital_profiles hp ON hp.id = jp.hospital_id
  WHERE jp.id = p_job_id AND hp.user_id = auth.uid()
  FOR UPDATE OF jp;

  IF v_job.id IS NULL THEN
    RAISE EXCEPTION 'Shift not found.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('open', 'filled', 'closed') THEN
    RAISE EXCEPTION 'Unknown shift status: %', p_status;
  END IF;
  IF v_job.status::text = p_status THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM applications
             WHERE job_id = p_job_id AND status = 'accepted' AND confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'A professional is booked on this shift. Cancel the booking first.';
  END IF;

  IF p_status = 'open' THEN
    IF v_job.shift_date < today_ist() THEN
      RAISE EXCEPTION 'This shift date has already passed. Duplicate it with a new date instead.';
    END IF;
    UPDATE job_posts SET status = 'open', filled_at = NULL WHERE id = p_job_id;
    RETURN;
  END IF;

  UPDATE job_posts SET status = p_status::job_status WHERE id = p_job_id;
  UPDATE applications
  SET status = 'rejected',
      status_reason = CASE WHEN p_status = 'filled' THEN 'shift_filled' ELSE 'shift_closed' END
  WHERE job_id = p_job_id AND status IN ('pending', 'accepted');
END;
$$;

-- ── 5. Hospital contact, only for the booked professional ────────────────
CREATE OR REPLACE FUNCTION public.get_booking_contact(p_application_id UUID)
RETURNS TABLE (hospital_name TEXT, phone TEXT, email TEXT, address TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT hp.hospital_name,
         COALESCE(NULLIF(trim(hp.phone), ''), NULLIF(trim(pr.phone), '')),
         NULLIF(trim(pr.email), ''),
         hp.address
  FROM applications a
  JOIN professional_profiles pp ON pp.id = a.professional_id
  JOIN job_posts jp ON jp.id = a.job_id
  JOIN hospital_profiles hp ON hp.id = jp.hospital_id
  LEFT JOIN profiles pr ON pr.id = hp.user_id
  WHERE a.id = p_application_id
    AND pp.user_id = auth.uid()
    AND a.status = 'accepted'
    AND a.confirmed_at IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.transition_application(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_shift_status(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_booking_contact(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_application(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_shift_status(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_booking_contact(UUID) TO authenticated;

-- ── 6. Editing a shift ───────────────────────────────────────────────────
-- Hospitals may edit an open shift directly. Status goes through
-- set_shift_status, and the details lock while an offer is out so nobody
-- confirms something different from what they were offered.
CREATE OR REPLACE FUNCTION public.guard_job_post_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Use the close, fill or reopen action to change a shift''s status.';
  END IF;
  IF OLD.status <> 'open' THEN
    RAISE EXCEPTION 'Only open shifts can be edited.';
  END IF;
  IF EXISTS (SELECT 1 FROM applications WHERE job_id = OLD.id AND status = 'accepted') THEN
    RAISE EXCEPTION 'You have an offer out for this shift. Withdraw it before editing.';
  END IF;

  NEW.hospital_id := OLD.hospital_id;
  NEW.is_seed_data := OLD.is_seed_data;
  NEW.filled_at := OLD.filled_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_job_post_update ON public.job_posts;
CREATE TRIGGER trg_guard_job_post_update
  BEFORE UPDATE ON public.job_posts
  FOR EACH ROW EXECUTE FUNCTION public.guard_job_post_update();

-- ── 7. Expired shifts ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.close_expired_shifts()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE job_posts SET status = 'closed'
  WHERE status = 'open' AND shift_date < today_ist();
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.close_expired_shifts() FROM PUBLIC, anon, authenticated;

-- Close what has already expired.
SELECT public.close_expired_shifts();

-- Reschedule the hourly clean-up. The app also hides past shifts itself, so a
-- project without pg_cron still behaves correctly.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  BEGIN
    PERFORM cron.unschedule('expire-past-jobs');
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  PERFORM cron.schedule('expire-past-jobs', '5 * * * *', 'SELECT public.close_expired_shifts()');
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'expire-past-jobs was not scheduled: %', SQLERRM;
END $$;
