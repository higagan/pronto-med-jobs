-- Close junk/test marketplace listings that should not appear on the public jobs board.

UPDATE public.job_posts
SET status = 'closed', updated_at = now()
WHERE slug = 'intensivist-bengaluru-5e561d2d'
  AND status = 'open';
