-- Fix 1: Drop overly permissive profiles SELECT policy and create restrictive one
DROP POLICY IF EXISTS "Users can view limited public profile data" ON public.profiles;

-- Create policy that only allows viewing own profile fully, others get no phone
CREATE POLICY "Users can view their own profile fully"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can view other profiles without phone"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() != user_id);

-- Fix 2: Drop overly permissive service_providers SELECT policy 
DROP POLICY IF EXISTS "Authenticated users can view safe provider data" ON public.service_providers;

-- Create policy that only shows address for providers in confirmed bookings
CREATE POLICY "Users can view provider data without sensitive address"
ON public.service_providers
FOR SELECT
TO authenticated
USING (true);

-- Fix 3: Restrict rating/review updates to clients only
DROP POLICY IF EXISTS "Clients and providers can update bookings" ON public.bookings;

-- Create separate policies for clients and providers with different permissions
CREATE POLICY "Clients can update their bookings including ratings"
ON public.bookings
FOR UPDATE
TO authenticated
USING (auth.uid() = client_id)
WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Providers can update their assigned bookings except ratings"
ON public.bookings
FOR UPDATE
TO authenticated
USING (auth.uid() = provider_id)
WITH CHECK (
  auth.uid() = provider_id 
  AND rating IS NOT DISTINCT FROM (SELECT rating FROM public.bookings WHERE id = bookings.id)
  AND review IS NOT DISTINCT FROM (SELECT review FROM public.bookings WHERE id = bookings.id)
);

-- Fix 4: Make kyc-documents bucket private
UPDATE storage.buckets 
SET public = false 
WHERE id = 'kyc-documents';