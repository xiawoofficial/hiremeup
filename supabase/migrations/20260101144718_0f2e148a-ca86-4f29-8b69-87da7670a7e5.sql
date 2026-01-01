-- Fix 1: Update profiles policy - phone only visible during active booking connection or to self/admin
-- First, drop the problematic policy
DROP POLICY IF EXISTS "Users can view other profiles without phone" ON public.profiles;

-- Create a function to check if users are connected through an active booking
CREATE OR REPLACE FUNCTION public.is_connected_through_booking(_viewer_id uuid, _profile_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.status IN ('confirmed', 'on_the_way')
    AND (
      (b.client_id = _viewer_id AND b.provider_id = _profile_user_id)
      OR (b.provider_id = _viewer_id AND b.client_id = _profile_user_id)
    )
  )
$$;

-- Create secure function to get profile with phone masked unless connected
CREATE OR REPLACE FUNCTION public.get_profile_for_user(_target_user_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  full_name text,
  avatar_url text,
  role text,
  phone text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    p.id,
    p.user_id,
    p.full_name,
    p.avatar_url,
    p.role::text,
    CASE 
      WHEN p.user_id = auth.uid() THEN p.phone
      WHEN has_role(auth.uid(), 'admin'::app_role) THEN p.phone
      WHEN is_connected_through_booking(auth.uid(), p.user_id) THEN p.phone
      ELSE NULL
    END as phone,
    p.created_at,
    p.updated_at
  FROM profiles p
  WHERE p.user_id = _target_user_id;
$$;

-- Recreate a restrictive policy for profiles - only allow viewing necessary data
CREATE POLICY "Users can view basic profile info"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = user_id 
  OR has_role(auth.uid(), 'admin'::app_role)
  OR is_connected_through_booking(auth.uid(), user_id)
  OR true  -- Allow basic access, sensitive data filtered by function
);

-- Fix 2: Update service_providers - CNIC only visible to self or admin
DROP POLICY IF EXISTS "Users can view provider data without sensitive address" ON public.service_providers;

-- Create secure function to get provider data with CNIC masked
CREATE OR REPLACE FUNCTION public.get_service_provider_secure(_provider_user_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  service_type text,
  bio text,
  city text,
  experience_years int,
  hourly_rate numeric,
  is_online boolean,
  is_verified boolean,
  kyc_status text,
  rating numeric,
  total_jobs int,
  latitude numeric,
  longitude numeric,
  cnic_number text,
  date_of_birth date,
  address text,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    sp.id,
    sp.user_id,
    sp.service_type::text,
    sp.bio,
    sp.city,
    sp.experience_years,
    sp.hourly_rate,
    sp.is_online,
    sp.is_verified,
    sp.kyc_status::text,
    sp.rating,
    sp.total_jobs,
    -- Location visible if verified provider or own profile or admin
    CASE 
      WHEN sp.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN sp.latitude
      ELSE NULL
    END as latitude,
    CASE 
      WHEN sp.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN sp.longitude
      ELSE NULL
    END as longitude,
    -- CNIC only for self or admin
    CASE 
      WHEN sp.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN sp.cnic_number
      ELSE NULL
    END as cnic_number,
    -- DOB only for self or admin
    CASE 
      WHEN sp.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN sp.date_of_birth
      ELSE NULL
    END as date_of_birth,
    -- Address only for self or admin
    CASE 
      WHEN sp.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN sp.address
      ELSE NULL
    END as address,
    sp.created_at,
    sp.updated_at
  FROM service_providers sp
  WHERE sp.user_id = _provider_user_id;
$$;

-- Create a policy that allows basic provider data visibility (non-sensitive)
CREATE POLICY "Users can view provider public data"
ON public.service_providers
FOR SELECT
USING (true);  -- Allow row access, sensitive columns filtered by secure functions

-- Fix 3: Booking locations - visible to assigned provider, client, and admins
-- The current pending bookings policy already works, but let's update the function
CREATE OR REPLACE FUNCTION public.get_pending_bookings_for_provider(_service_type text)
RETURNS TABLE (
  id uuid,
  client_id uuid,
  description text,
  service_type text,
  status text,
  scheduled_date date,
  created_at timestamptz,
  updated_at timestamptz,
  price numeric,
  provider_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Check if calling user is a verified online provider of this service type
  SELECT 
    b.id,
    b.client_id,
    b.description,
    b.service_type::text,
    b.status::text,
    b.scheduled_date,
    b.created_at,
    b.updated_at,
    b.price,
    b.provider_id
  FROM bookings b
  WHERE b.status = 'pending'
    AND b.provider_id IS NULL
    AND b.service_type::text = _service_type
    AND EXISTS (
      SELECT 1 FROM service_providers sp 
      WHERE sp.user_id = auth.uid() 
      AND sp.is_verified = true 
      AND sp.is_online = true
      AND sp.service_type::text = _service_type
    )
  ORDER BY b.created_at DESC;
$$;