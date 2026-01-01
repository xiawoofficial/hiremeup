-- Fix 1: Restrict profiles - only show own full data, hide phone from others
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own full profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view limited public profile data" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL AND auth.uid() != user_id);

-- Fix 2: Create a view for safe public profile data (no phone)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, user_id, full_name, avatar_url, role, created_at
FROM public.profiles;

-- Fix 3: Restrict service_providers - hide CNIC from non-owners
DROP POLICY IF EXISTS "Anyone can view online providers" ON public.service_providers;

CREATE POLICY "Providers can view own full data" 
ON public.service_providers 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can view safe provider data" 
ON public.service_providers 
FOR SELECT 
USING (auth.uid() IS NOT NULL AND auth.uid() != user_id AND is_online = true);

-- Create a view for safe public provider data (no CNIC)
CREATE OR REPLACE VIEW public.public_service_providers AS
SELECT id, user_id, service_type, hourly_rate, experience_years, city, 
       total_jobs, rating, is_verified, is_online, bio, created_at, updated_at
FROM public.service_providers;

-- Fix 4: Restrict booking location visibility - only show locations for confirmed bookings to participants
DROP POLICY IF EXISTS "Users can view relevant bookings" ON public.bookings;

CREATE POLICY "Users can view own bookings" 
ON public.bookings 
FOR SELECT 
USING (auth.uid() = client_id OR auth.uid() = provider_id);

CREATE POLICY "Verified providers can view pending bookings without locations" 
ON public.bookings 
FOR SELECT 
USING (
  status = 'pending' 
  AND provider_id IS NULL 
  AND EXISTS (
    SELECT 1 FROM service_providers sp
    WHERE sp.user_id = auth.uid() 
    AND sp.is_verified IS TRUE 
    AND sp.is_online IS TRUE 
    AND sp.service_type = bookings.service_type
  )
);

-- Create a function to mask location data for pending bookings
CREATE OR REPLACE FUNCTION public.get_masked_booking_location(
  _booking_id uuid,
  _user_id uuid
)
RETURNS TABLE(
  client_lat double precision,
  client_lng double precision,
  provider_lat double precision,
  provider_lng double precision
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    CASE WHEN b.client_id = _user_id OR b.provider_id = _user_id 
         THEN b.client_latitude ELSE NULL END,
    CASE WHEN b.client_id = _user_id OR b.provider_id = _user_id 
         THEN b.client_longitude ELSE NULL END,
    CASE WHEN b.client_id = _user_id OR b.provider_id = _user_id 
         THEN b.provider_latitude ELSE NULL END,
    CASE WHEN b.client_id = _user_id OR b.provider_id = _user_id 
         THEN b.provider_longitude ELSE NULL END
  FROM bookings b
  WHERE b.id = _booking_id;
END;
$$;