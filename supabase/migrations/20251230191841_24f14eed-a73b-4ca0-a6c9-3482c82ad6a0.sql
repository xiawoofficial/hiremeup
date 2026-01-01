-- Create a trigger to prevent providers from modifying their own verification status
-- Only admins should be able to change is_verified and kyc_status

CREATE OR REPLACE FUNCTION public.protect_provider_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If the user is trying to change is_verified or kyc_status
  IF (OLD.is_verified IS DISTINCT FROM NEW.is_verified) OR 
     (OLD.kyc_status IS DISTINCT FROM NEW.kyc_status) THEN
    -- Check if the current user is an admin
    IF NOT has_role(auth.uid(), 'admin') THEN
      -- If not admin, revert these fields to old values
      NEW.is_verified := OLD.is_verified;
      NEW.kyc_status := OLD.kyc_status;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS protect_provider_verification_trigger ON public.service_providers;

CREATE TRIGGER protect_provider_verification_trigger
  BEFORE UPDATE ON public.service_providers
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_provider_verification();

-- Also add admin update policy for service_providers
CREATE POLICY "Admins can update all provider data" 
ON public.service_providers 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'));