-- ════════════════════════════════════════════════════════════════════════
-- Server-side guard: applications only to open, future (or same-day) shifts.
-- The UI hides Apply on closed shifts, but resumed intents and stale tabs
-- could still insert. India-first marketplace → compare dates in IST.
-- ════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.validate_application_job_open()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
  v_shift_date DATE;
BEGIN
  SELECT status::text, shift_date INTO v_status, v_shift_date
  FROM job_posts WHERE id = NEW.job_id;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'This shift no longer exists.';
  END IF;

  IF v_status <> 'open' THEN
    RAISE EXCEPTION 'This shift is no longer open for applications.';
  END IF;

  IF v_shift_date < (now() AT TIME ZONE 'Asia/Kolkata')::date THEN
    RAISE EXCEPTION 'This shift date has already passed.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_application_job_open ON public.applications;
CREATE TRIGGER trg_validate_application_job_open
  BEFORE INSERT ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.validate_application_job_open();
