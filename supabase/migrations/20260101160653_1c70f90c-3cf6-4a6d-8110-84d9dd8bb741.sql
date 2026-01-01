-- Fix 1: Create function to update provider stats when booking is completed
CREATE OR REPLACE FUNCTION public.update_provider_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- When a booking is completed, update provider stats
  IF NEW.status = 'completed' AND OLD.status != 'completed' AND NEW.provider_id IS NOT NULL THEN
    UPDATE service_providers
    SET 
      total_jobs = (
        SELECT COUNT(*) FROM bookings 
        WHERE provider_id = NEW.provider_id AND status = 'completed'
      ),
      rating = (
        SELECT COALESCE(AVG(rating), 0) FROM bookings 
        WHERE provider_id = NEW.provider_id AND status = 'completed' AND rating IS NOT NULL
      )
    WHERE user_id = NEW.provider_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for updating provider stats
DROP TRIGGER IF EXISTS update_provider_stats_trigger ON bookings;
CREATE TRIGGER update_provider_stats_trigger
  AFTER UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_provider_stats();

-- Fix 2: Create SECURITY DEFINER function to accept offer (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.accept_offer(_offer_id uuid, _client_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _offer RECORD;
BEGIN
  -- Get the offer details
  SELECT po.*, b.client_id, b.id as booking_id_val
  INTO _offer
  FROM price_offers po
  JOIN bookings b ON b.id = po.booking_id
  WHERE po.id = _offer_id
    AND b.client_id = _client_user_id
    AND po.status = 'pending';
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Update the offer status to accepted
  UPDATE price_offers SET status = 'accepted' WHERE id = _offer_id;
  
  -- Update the booking with provider and price
  UPDATE bookings
  SET 
    provider_id = _offer.provider_id,
    price = _offer.offered_price,
    status = 'confirmed'
  WHERE id = _offer.booking_id;
  
  -- Reject all other offers for this booking
  UPDATE price_offers
  SET status = 'rejected'
  WHERE booking_id = _offer.booking_id AND id != _offer_id;
  
  RETURN TRUE;
END;
$$;

-- Fix 3: Create SECURITY DEFINER function to reject/skip booking (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.reject_booking(_booking_id uuid, _provider_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only update if the booking is pending and the provider is verified for this service type
  UPDATE bookings b
  SET status = 'cancelled'
  WHERE b.id = _booking_id
    AND b.status = 'pending'
    AND b.provider_id IS NULL
    AND EXISTS (
      SELECT 1 FROM service_providers sp 
      WHERE sp.user_id = _provider_user_id 
      AND sp.is_verified = true 
      AND sp.service_type = b.service_type
    );
  
  RETURN FOUND;
END;
$$;

-- Fix 4: Update existing provider stats for all providers
UPDATE service_providers sp
SET 
  total_jobs = (
    SELECT COUNT(*) FROM bookings 
    WHERE provider_id = sp.user_id AND status = 'completed'
  ),
  rating = (
    SELECT COALESCE(AVG(rating), 0) FROM bookings 
    WHERE provider_id = sp.user_id AND status = 'completed' AND rating IS NOT NULL
  );