-- ════════════════════════════════════════════════════════════════════════
-- Lock down professional_profiles reads.
--
-- The original policy was `FOR SELECT USING (true)` — every column publicly
-- readable, which now includes license_number and verification notes. New
-- rules: owners (via the existing FOR ALL policy), admins, and hospitals
-- that received an application from that professional.
--
-- The hospital check must be SECURITY DEFINER: applications' own RLS
-- references professional_profiles, so an inline subquery here would
-- recurse (professional_profiles → applications → professional_profiles).
-- ════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.hospital_received_application(
  _hospital_user UUID,
  _professional_profile UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM applications a
    JOIN job_posts jp ON jp.id = a.job_id
    JOIN hospital_profiles hp ON hp.id = jp.hospital_id
    WHERE a.professional_id = _professional_profile
      AND hp.user_id = _hospital_user
  );
$$;

GRANT EXECUTE ON FUNCTION public.hospital_received_application(UUID, UUID) TO authenticated;

DROP POLICY IF EXISTS "Anyone can view professional profiles" ON public.professional_profiles;

CREATE POLICY "Admins can view professional profiles"
  ON public.professional_profiles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Hospitals can view applicant profiles"
  ON public.professional_profiles FOR SELECT
  TO authenticated
  USING (public.hospital_received_application(auth.uid(), id));
