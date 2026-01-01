-- Create a function to get client info for pending bookings (for providers)
-- This uses SECURITY DEFINER to bypass RLS and only returns data for pending bookings matching provider's service type
CREATE OR REPLACE FUNCTION public.get_client_info_for_pending_booking(_booking_id uuid, _provider_user_id uuid)
RETURNS TABLE (
  full_name text,
  phone text,
  address text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.full_name,
    p.phone,
    b.address
  FROM bookings b
  JOIN profiles p ON p.user_id = b.client_id
  JOIN service_providers sp ON sp.user_id = _provider_user_id
  WHERE b.id = _booking_id
    AND b.status = 'pending'
    AND b.provider_id IS NULL
    AND sp.is_verified = true
    AND sp.is_online = true
    AND sp.service_type = b.service_type;
END;
$$;

-- Create a function to get provider info for client offers
-- This returns provider profile picture from KYC, name from profiles, and stats from service_providers
CREATE OR REPLACE FUNCTION public.get_provider_info_for_offer(_provider_user_id uuid)
RETURNS TABLE (
  full_name text,
  avatar_url text,
  profile_picture_url text,
  rating numeric,
  total_jobs integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.full_name,
    p.avatar_url,
    k.profile_picture_url,
    sp.rating,
    sp.total_jobs
  FROM profiles p
  JOIN service_providers sp ON sp.user_id = p.user_id
  LEFT JOIN kyc_requests k ON k.user_id = p.user_id AND k.status = 'approved'
  WHERE p.user_id = _provider_user_id;
END;
$$;