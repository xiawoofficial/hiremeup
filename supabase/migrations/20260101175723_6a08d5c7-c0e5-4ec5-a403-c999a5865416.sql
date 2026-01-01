-- Create secure function for providers to complete jobs
CREATE OR REPLACE FUNCTION public.complete_booking(_booking_id uuid, _provider_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update booking to completed if the provider is assigned to it
  UPDATE public.bookings
  SET status = 'completed',
      updated_at = now()
  WHERE id = _booking_id
    AND provider_id = _provider_user_id
    AND status IN ('confirmed', 'on_the_way');
  
  RETURN FOUND;
END;
$$;