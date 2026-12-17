-- ════════════════════════════════════════════════════════════════════════
-- Let someone who signed up as the wrong account type start again.
--
-- Clears the role and its empty profile so onboarding runs once more. Refused
-- once the account has been used, because other people's records depend on it.
-- ════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.reset_account_type()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to continue.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'Admin accounts can''t be switched.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM job_posts jp
    JOIN hospital_profiles hp ON hp.id = jp.hospital_id
    WHERE hp.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'This account has posted shifts, so it can''t be switched. Use a different email for the other account type.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM applications a
    JOIN professional_profiles pp ON pp.id = a.professional_id
    WHERE pp.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'This account has applied for shifts, so it can''t be switched. Use a different email for the other account type.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM professional_profiles
    WHERE user_id = v_uid AND verification_status IN ('pending', 'verified')
  ) THEN
    RAISE EXCEPTION 'This account has credentials under review or verified, so it can''t be switched.';
  END IF;

  DELETE FROM hospital_profiles WHERE user_id = v_uid;
  DELETE FROM professional_profiles WHERE user_id = v_uid;
  DELETE FROM user_roles WHERE user_id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.reset_account_type() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_account_type() TO authenticated;
