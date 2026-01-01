-- Fix CNIC exposure: Remove overly permissive public SELECT policy
-- and create a secure function for public provider listings

-- Drop the problematic "Users can view provider public data" policy
DROP POLICY IF EXISTS "Users can view provider public data" ON public.service_providers;

-- Create a new restricted policy - only allow access for:
-- 1. The provider themselves (full access)
-- 2. Admins (full access)  
-- 3. Authenticated users connected through an active booking
CREATE POLICY "Authenticated users can view providers they are connected to" 
ON public.service_providers 
FOR SELECT 
USING (
  auth.uid() = user_id 
  OR has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM bookings b
    WHERE b.status IN ('confirmed', 'on_the_way')
    AND b.service_type = service_providers.service_type
    AND (b.client_id = auth.uid() OR b.provider_id = auth.uid())
    AND (b.provider_id = service_providers.user_id OR b.client_id = service_providers.user_id)
  )
);

-- Create a function to get public provider listings (for finding providers)
-- This returns ONLY non-sensitive public data
CREATE OR REPLACE FUNCTION public.get_public_providers(_service_type text DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  service_type text,
  bio text,
  city text,
  experience_years integer,
  hourly_rate numeric,
  is_online boolean,
  is_verified boolean,
  rating numeric,
  total_jobs integer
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
    sp.rating,
    sp.total_jobs
  FROM service_providers sp
  WHERE sp.is_verified = true
    AND (_service_type IS NULL OR sp.service_type::text = _service_type);
$$;

-- Also fix the profiles phone exposure by removing the "OR true" condition
DROP POLICY IF EXISTS "Users can view basic profile info" ON public.profiles;

-- Create a proper restricted policy for profiles
CREATE POLICY "Users can view profiles of connected users" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = user_id 
  OR has_role(auth.uid(), 'admin'::app_role)
  OR is_connected_through_booking(auth.uid(), user_id)
);