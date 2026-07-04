-- ════════════════════════════════════════════════════════════════════════
-- Verification audit trail: record WHO approved/rejected a professional's
-- credentials. In healthcare staffing, "who verified this person" must have
-- an answer.
-- ════════════════════════════════════════════════════════════════════════

ALTER TABLE public.professional_profiles
  ADD COLUMN IF NOT EXISTS verification_reviewed_by UUID REFERENCES auth.users(id);

CREATE OR REPLACE FUNCTION public.review_professional_verification(
  p_profile_id UUID,
  p_approve BOOLEAN,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.professional_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.professional_profiles;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.professional_profiles
  SET verification_status      = CASE WHEN p_approve THEN 'verified' ELSE 'rejected' END,
      verification_reviewed_at = now(),
      verification_reviewed_by = auth.uid(),
      verification_notes       = p_notes
  WHERE id = p_profile_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Professional profile % not found', p_profile_id;
  END IF;

  RETURN v_row;
END;
$$;
