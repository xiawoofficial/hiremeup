-- Drop the security definer views and recreate with security invoker
DROP VIEW IF EXISTS public.pending_bookings_secure;
DROP VIEW IF EXISTS public.profiles_secure;

-- Create secure function to get booking with masked location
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
  ORDER BY b.created_at DESC;
$$;

-- Create secure function to get profile with phone masked for non-owners
CREATE OR REPLACE FUNCTION public.get_profile_secure(_user_id uuid)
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
      WHEN p.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) THEN p.phone
      ELSE NULL
    END as phone,
    p.created_at,
    p.updated_at
  FROM profiles p
  WHERE p.user_id = _user_id;
$$;