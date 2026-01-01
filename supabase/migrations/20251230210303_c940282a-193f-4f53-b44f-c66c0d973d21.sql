-- Allow verified + online providers to view matching pending requests (provider_id is NULL)
DROP POLICY IF EXISTS "Clients can view own bookings" ON public.bookings;

CREATE POLICY "Users can view relevant bookings"
ON public.bookings
FOR SELECT
USING (
  (auth.uid() = client_id OR auth.uid() = provider_id)
  OR (
    status = 'pending'::booking_status
    AND provider_id IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.service_providers sp
      WHERE sp.user_id = auth.uid()
        AND sp.is_verified IS TRUE
        AND sp.is_online IS TRUE
        AND sp.service_type = bookings.service_type
    )
  )
);

-- Allow verified + online providers to claim (accept) a pending request
DROP POLICY IF EXISTS "Clients and providers can update bookings" ON public.bookings;

CREATE POLICY "Clients and providers can update bookings"
ON public.bookings
FOR UPDATE
USING (
  (auth.uid() = client_id OR auth.uid() = provider_id)
  OR (
    provider_id IS NULL
    AND status = 'pending'::booking_status
    AND EXISTS (
      SELECT 1
      FROM public.service_providers sp
      WHERE sp.user_id = auth.uid()
        AND sp.is_verified IS TRUE
        AND sp.is_online IS TRUE
        AND sp.service_type = bookings.service_type
    )
  )
)
WITH CHECK (
  auth.uid() = client_id OR auth.uid() = provider_id
);
