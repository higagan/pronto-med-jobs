-- CP-005: Hospital onboarding failed with 403 because set_hospital_slug trigger
-- calls generate_hospital_slug after EXECUTE was revoked from authenticated.
-- SECURITY DEFINER lets the trigger run with owner privileges without re-exposing helpers.

CREATE OR REPLACE FUNCTION public.set_hospital_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' OR (
    TG_OP = 'UPDATE' AND NEW.hospital_name IS DISTINCT FROM OLD.hospital_name
    AND (OLD.slug IS NULL OR OLD.slug = '')
  ) THEN
    NEW.slug := public.generate_hospital_slug(NEW.hospital_name, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;
