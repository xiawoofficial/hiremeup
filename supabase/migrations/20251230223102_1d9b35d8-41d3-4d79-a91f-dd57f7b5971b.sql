-- Drop the views that caused security definer issues
DROP VIEW IF EXISTS public.public_profiles;
DROP VIEW IF EXISTS public.public_service_providers;

-- Instead, we rely on RLS policies - the existing policies already restrict access
-- Users can only see their own full profile or limited data of others
-- The key is that the SELECT policies will filter what columns are accessible through app logic