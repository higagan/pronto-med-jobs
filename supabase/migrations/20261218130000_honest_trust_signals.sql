-- ════════════════════════════════════════════════════════════════════════
-- Trust signals must reflect a real check.
-- ════════════════════════════════════════════════════════════════════════

-- 20260627120200 marked hospitals verified because their name contained
-- "apollo", "fortis" or "manipal". Nobody checked them, so take that back.
-- verified_at is only set by a real review, so genuine badges are untouched.
UPDATE public.hospital_profiles
SET is_verified = FALSE
WHERE is_verified = TRUE
  AND verified_at IS NULL
  AND is_seed_data = FALSE;

-- A facility could publish reviews about itself.
DROP POLICY IF EXISTS "Hospitals can insert reviews for own facility" ON public.hospital_reviews;
