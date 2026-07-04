-- ════════════════════════════════════════════════════════════════════════
-- Application withdrawal.
--
-- The dashboard already had a "Withdraw" button, but it issued a DELETE and
-- applications has no DELETE policy — RLS filtered it to 0 rows with no
-- error, so the UI reported success while the application survived.
--
-- Fix: a real 'withdrawn' status. Withdrawal keeps the row (hospitals see
-- "withdrawn" instead of an applicant silently vanishing) and professionals
-- may only move their OWN applications from 'pending' to 'withdrawn'.
--
-- Note: policy expressions compare status::text rather than enum literals so
-- this migration is safe to run in a single transaction (a new enum value
-- cannot be referenced as a literal in the transaction that adds it).
-- ════════════════════════════════════════════════════════════════════════

ALTER TYPE public.application_status ADD VALUE IF NOT EXISTS 'withdrawn';

-- Remove the out-of-band DELETE-based withdrawal (created via dashboard, never
-- in migrations): deleting erases history hospitals may have already acted on.
DROP POLICY IF EXISTS "Professionals can withdraw pending applications" ON public.applications;

DROP POLICY IF EXISTS "Professionals can withdraw their pending applications" ON public.applications;
CREATE POLICY "Professionals can withdraw their pending applications"
  ON public.applications FOR UPDATE
  TO authenticated
  USING (
    status::text = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.professional_profiles
      WHERE user_id = auth.uid() AND id = professional_id
    )
  )
  WITH CHECK (
    status::text = 'withdrawn'
    AND EXISTS (
      SELECT 1 FROM public.professional_profiles
      WHERE user_id = auth.uid() AND id = professional_id
    )
  );
