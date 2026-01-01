-- Fix provider UPDATE policy on bookings (previous policy had an invalid subquery)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'bookings'
      AND policyname = 'Providers can update their assigned bookings except ratings'
  ) THEN
    EXECUTE 'DROP POLICY "Providers can update their assigned bookings except ratings" ON public.bookings';
  END IF;
END $$;

CREATE POLICY "Providers can update their assigned bookings"
ON public.bookings
FOR UPDATE
USING (auth.uid() = provider_id)
WITH CHECK (auth.uid() = provider_id);

-- Prevent providers from editing protected booking fields (rating/review/price/client fields)
CREATE OR REPLACE FUNCTION public.protect_booking_fields_provider_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admins can do anything
  IF auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;

  -- If the assigned provider is updating, only allow status + provider location fields
  IF auth.uid() IS NOT NULL AND auth.uid() = OLD.provider_id THEN
    IF NEW.client_id IS DISTINCT FROM OLD.client_id
      OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
      OR NEW.service_type IS DISTINCT FROM OLD.service_type
      OR NEW.description IS DISTINCT FROM OLD.description
      OR NEW.scheduled_date IS DISTINCT FROM OLD.scheduled_date
      OR NEW.address IS DISTINCT FROM OLD.address
      OR NEW.latitude IS DISTINCT FROM OLD.latitude
      OR NEW.longitude IS DISTINCT FROM OLD.longitude
      OR NEW.price IS DISTINCT FROM OLD.price
      OR NEW.rating IS DISTINCT FROM OLD.rating
      OR NEW.review IS DISTINCT FROM OLD.review
      OR NEW.client_latitude IS DISTINCT FROM OLD.client_latitude
      OR NEW.client_longitude IS DISTINCT FROM OLD.client_longitude
      OR NEW.client_location_updated_at IS DISTINCT FROM OLD.client_location_updated_at
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Providers cannot modify these fields';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_booking_fields_provider_update ON public.bookings;
CREATE TRIGGER protect_booking_fields_provider_update
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.protect_booking_fields_provider_update();