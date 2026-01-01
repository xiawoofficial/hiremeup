-- Create a SECURITY DEFINER function to cancel bookings (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.cancel_booking(_booking_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow the client who owns the booking to cancel it
  UPDATE bookings
  SET status = 'cancelled'
  WHERE id = _booking_id
    AND client_id = _user_id
    AND status = 'pending';
  
  RETURN FOUND;
END;
$$;