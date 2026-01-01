-- Drop ALL existing SELECT policies on service_providers to start fresh
DROP POLICY IF EXISTS "Authenticated users can view providers they are connected to" ON public.service_providers;
DROP POLICY IF EXISTS "Providers can view own full data" ON public.service_providers;
DROP POLICY IF EXISTS "Admins can view all providers" ON public.service_providers;
DROP POLICY IF EXISTS "Connected users can view providers" ON public.service_providers;
DROP POLICY IF EXISTS "Admins can view all provider data" ON public.service_providers;

-- Create a security definer function to safely check booking connection
-- This avoids the recursion by using SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_connected_to_provider(_user_id uuid, _provider_user_id uuid)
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
      (b.client_id = _user_id AND b.provider_id = _provider_user_id)
      OR (b.provider_id = _user_id AND b.client_id = _provider_user_id)
    )
  )
$$;

-- Now recreate the policies properly (non-recursive)
-- 1. Providers can always view their own data
CREATE POLICY "Providers can view own full data" 
ON public.service_providers 
FOR SELECT 
USING (auth.uid() = user_id);

-- 2. Admins can view all provider data (uses security definer function)
CREATE POLICY "Admins can view all providers" 
ON public.service_providers 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Connected users can view providers they have active bookings with
CREATE POLICY "Connected users can view providers" 
ON public.service_providers 
FOR SELECT 
USING (is_connected_to_provider(auth.uid(), user_id));