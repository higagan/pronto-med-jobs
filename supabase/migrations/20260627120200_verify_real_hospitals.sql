-- Mark real (non-seed) hospital profiles as verified for trust badges on job cards
UPDATE public.hospital_profiles
SET is_verified = TRUE, updated_at = now()
WHERE is_seed_data = FALSE
  AND (
    hospital_name ILIKE '%manipal%'
    OR hospital_name ILIKE '%apollo%'
    OR hospital_name ILIKE '%fortis%'
  );
