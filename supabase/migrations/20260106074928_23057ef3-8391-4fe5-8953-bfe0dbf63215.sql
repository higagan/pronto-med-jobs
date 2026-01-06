-- Add analytics columns to waitlist table
ALTER TABLE public.waitlist
ADD COLUMN ip_address TEXT,
ADD COLUMN city TEXT,
ADD COLUMN country TEXT,
ADD COLUMN latitude NUMERIC,
ADD COLUMN longitude NUMERIC,
ADD COLUMN user_agent TEXT,
ADD COLUMN referrer TEXT,
ADD COLUMN utm_source TEXT,
ADD COLUMN utm_medium TEXT,
ADD COLUMN utm_campaign TEXT,
ADD COLUMN screen_width INTEGER,
ADD COLUMN screen_height INTEGER,
ADD COLUMN timezone TEXT,
ADD COLUMN language TEXT,
ADD COLUMN device_type TEXT;