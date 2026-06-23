-- Repair GoTrue rows for @medibrick-seed.internal QA accounts (NULL tokens break login).

-- 1) Normalize auth.users token columns and reset password
UPDATE auth.users
SET
  encrypted_password = crypt('Seed@2026!', gen_salt('bf')),
  email_confirmed_at = COALESCE(email_confirmed_at, now()),
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change = COALESCE(email_change, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  phone_change = COALESCE(phone_change, ''),
  phone_change_token = COALESCE(phone_change_token, ''),
  reauthentication_token = COALESCE(reauthentication_token, ''),
  updated_at = now()
WHERE email LIKE '%@medibrick-seed.internal';

-- 2) Ensure auth.identities rows exist (email provider)
INSERT INTO auth.identities (
  id,
  user_id,
  provider_id,
  provider,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  u.id,
  u.id::text,
  'email',
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true,
    'phone_verified', false
  ),
  now(),
  now(),
  now()
FROM auth.users u
WHERE u.email LIKE '%@medibrick-seed.internal'
  AND NOT EXISTS (
    SELECT 1 FROM auth.identities i
    WHERE i.user_id = u.id AND i.provider = 'email'
  );

-- 3) Doctor QA account: Emergency Medicine, Bengaluru
UPDATE public.professional_profiles pp
SET
  specialization = 'Emergency Medicine Physician',
  updated_at = now()
FROM auth.users u
WHERE pp.user_id = u.id
  AND u.email = 'dr.arjun.sharma@medibrick-seed.internal';

-- 4) Hospital QA account: verified Apollo Jayanagar, Bengaluru
UPDATE public.hospital_profiles hp
SET
  hospital_name = 'Apollo Hospitals Jayanagar',
  city = 'Bengaluru',
  is_verified = TRUE,
  updated_at = now()
FROM auth.users u
WHERE hp.user_id = u.id
  AND u.email = 'apollo.jayanagar@medibrick-seed.internal';
