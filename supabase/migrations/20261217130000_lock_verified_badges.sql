-- ════════════════════════════════════════════════════════════════════════
-- Verified badges can only be granted by MediBrick.
--
-- Owners hold a FOR ALL policy on their own profile row, so a hospital could
-- set is_verified on itself, and a professional could delete their profile and
-- insert a new one already marked "verified" (the existing guard covered
-- UPDATE only).
--
-- These guards are SECURITY INVOKER: current_user is anon/authenticated only
-- for direct client writes. Trusted functions and the SQL editor pass through.
-- ════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.guard_hospital_trust_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_verified := FALSE;
    NEW.verified_at := NULL;
    NEW.gst_verified := FALSE;
    NEW.license_verified := FALSE;
    NEW.address_verified := FALSE;
    NEW.nabh_accredited := FALSE;
    NEW.avg_payment_days := NULL;
    NEW.avg_response_hours := NULL;
    NEW.follower_count := 0;
    NEW.is_seed_data := FALSE;
  ELSE
    NEW.is_verified := OLD.is_verified;
    NEW.verified_at := OLD.verified_at;
    NEW.gst_verified := OLD.gst_verified;
    NEW.license_verified := OLD.license_verified;
    NEW.address_verified := OLD.address_verified;
    NEW.nabh_accredited := OLD.nabh_accredited;
    NEW.avg_payment_days := OLD.avg_payment_days;
    NEW.avg_response_hours := OLD.avg_response_hours;
    NEW.follower_count := OLD.follower_count;
    NEW.is_seed_data := OLD.is_seed_data;

    -- A verified badge belongs to the name that was checked.
    IF OLD.is_verified AND NEW.hospital_name IS DISTINCT FROM OLD.hospital_name THEN
      NEW.is_verified := FALSE;
      NEW.verified_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_hospital_trust_fields ON public.hospital_profiles;
CREATE TRIGGER trg_guard_hospital_trust_fields
  BEFORE INSERT OR UPDATE ON public.hospital_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_hospital_trust_fields();

CREATE OR REPLACE FUNCTION public.guard_professional_trust_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.verification_status := 'unverified';
    NEW.verification_submitted_at := NULL;
    NEW.verification_reviewed_at := NULL;
    NEW.verification_reviewed_by := NULL;
    NEW.verification_notes := NULL;
    NEW.is_seed_data := FALSE;
  ELSE
    NEW.verification_reviewed_by := OLD.verification_reviewed_by;
    NEW.is_seed_data := OLD.is_seed_data;

    -- Swapping the licence after approval drops the badge until re-reviewed.
    IF OLD.verification_status = 'verified'
       AND NEW.verification_status = 'verified'
       AND (NEW.license_number IS DISTINCT FROM OLD.license_number
            OR NEW.verification_document_url IS DISTINCT FROM OLD.verification_document_url) THEN
      NEW.verification_status := 'unverified';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_professional_trust_fields ON public.professional_profiles;
CREATE TRIGGER trg_guard_professional_trust_fields
  BEFORE INSERT OR UPDATE ON public.professional_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_professional_trust_fields();
