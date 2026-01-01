-- Make kyc-documents bucket public so admins can view ID documents
UPDATE storage.buckets 
SET public = true 
WHERE id = 'kyc-documents';