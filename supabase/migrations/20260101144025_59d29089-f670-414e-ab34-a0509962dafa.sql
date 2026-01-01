-- Fix 1: Create secure view for pending bookings that hides location from unassigned providers
CREATE OR REPLACE VIEW public.pending_bookings_secure AS
SELECT 
  b.id,
  b.client_id,
  b.description,
  b.service_type,
  b.status,
  b.scheduled_date,
  b.created_at,
  b.updated_at,
  -- Only show address/location to the assigned provider or client
  CASE 
    WHEN b.provider_id = auth.uid() OR b.client_id = auth.uid() THEN b.address
    ELSE NULL
  END as address,
  CASE 
    WHEN b.provider_id = auth.uid() OR b.client_id = auth.uid() THEN b.latitude
    ELSE NULL
  END as latitude,
  CASE 
    WHEN b.provider_id = auth.uid() OR b.client_id = auth.uid() THEN b.longitude
    ELSE NULL
  END as longitude,
  CASE 
    WHEN b.provider_id = auth.uid() OR b.client_id = auth.uid() THEN b.client_latitude
    ELSE NULL
  END as client_latitude,
  CASE 
    WHEN b.provider_id = auth.uid() OR b.client_id = auth.uid() THEN b.client_longitude
    ELSE NULL
  END as client_longitude,
  b.price,
  b.provider_id,
  b.rating,
  b.review,
  b.provider_latitude,
  b.provider_longitude,
  b.client_location_updated_at,
  b.provider_location_updated_at
FROM public.bookings b;

-- Grant access to the view
GRANT SELECT ON public.pending_bookings_secure TO authenticated;

-- Fix 2: Create secure view for profiles that hides phone from non-owners
CREATE OR REPLACE VIEW public.profiles_secure AS
SELECT 
  p.id,
  p.user_id,
  p.full_name,
  p.avatar_url,
  p.role,
  p.created_at,
  p.updated_at,
  -- Only show phone to the owner or admins
  CASE 
    WHEN p.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN p.phone
    ELSE NULL
  END as phone
FROM public.profiles p;

-- Grant access to the view
GRANT SELECT ON public.profiles_secure TO authenticated;

-- Fix 3: Add storage policies for kyc-documents bucket to ensure only owner and admins can access
-- First ensure the bucket exists with proper settings
DO $$
BEGIN
  -- Update bucket to ensure it's private
  UPDATE storage.buckets SET public = false WHERE id = 'kyc-documents';
END $$;

-- Drop existing policies if they exist and recreate with proper restrictions
DROP POLICY IF EXISTS "Users can view own KYC documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own KYC documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all KYC documents" ON storage.objects;

-- Create strict storage policies for kyc-documents
CREATE POLICY "Users can view own KYC documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'kyc-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can upload own KYC documents"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'kyc-documents' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can view all KYC documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'kyc-documents' 
  AND has_role(auth.uid(), 'admin'::app_role)
);