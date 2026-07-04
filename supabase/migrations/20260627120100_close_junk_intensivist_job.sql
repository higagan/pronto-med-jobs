-- Remove placeholder intensivist listing from public marketplace
UPDATE public.job_posts
SET status = 'closed', updated_at = now()
WHERE slug = 'intensivist-bengaluru-5e561d2d';
