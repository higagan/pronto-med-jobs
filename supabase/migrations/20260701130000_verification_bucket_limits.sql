-- Enforce sane limits on credential uploads at the storage layer:
-- 10 MB max, documents and images only. The client validates too, but the
-- bucket is the backstop.
UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif'
    ]
WHERE id = 'verification-docs';
