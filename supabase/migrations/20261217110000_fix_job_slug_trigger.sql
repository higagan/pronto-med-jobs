-- Posting a shift failed with "permission denied for function generate_job_slug".
-- 20260614120000 revoked EXECUTE on the helper from authenticated, but the
-- trigger calling it ran as the signed-in hospital. Same fault, same fix as
-- 20260623130000 for hospital slugs: run the trigger with owner privileges.
--
-- The slug is also kept once set. Shifts can now be edited, and changing the
-- title must not break links that were already shared.

CREATE OR REPLACE FUNCTION public.set_job_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  hospital_city text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.slug IS NOT NULL AND OLD.slug <> '' THEN
    NEW.slug := OLD.slug;
  ELSIF NEW.slug IS NULL OR NEW.slug = '' THEN
    SELECT city INTO hospital_city
    FROM public.hospital_profiles
    WHERE id = NEW.hospital_id;

    NEW.slug := public.generate_job_slug(
      NEW.title,
      COALESCE(hospital_city, 'india'),
      NEW.id
    );
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_job_slug() FROM PUBLIC, anon, authenticated;
