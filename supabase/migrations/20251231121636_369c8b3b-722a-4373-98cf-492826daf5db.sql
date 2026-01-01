-- Create price_offers table for InDrive-style bargaining
CREATE TABLE public.price_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL,
  offered_price NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.price_offers ENABLE ROW LEVEL SECURITY;

-- Create unique constraint: one offer per provider per booking
CREATE UNIQUE INDEX idx_price_offers_unique ON public.price_offers (booking_id, provider_id);

-- RLS Policies

-- Providers can view their own offers
CREATE POLICY "Providers can view own offers"
ON public.price_offers
FOR SELECT
USING (auth.uid() = provider_id);

-- Clients can view offers for their bookings
CREATE POLICY "Clients can view offers on their bookings"
ON public.price_offers
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = price_offers.booking_id
    AND b.client_id = auth.uid()
  )
);

-- Verified providers can create offers on pending bookings
CREATE POLICY "Verified providers can create offers"
ON public.price_offers
FOR INSERT
WITH CHECK (
  auth.uid() = provider_id
  AND EXISTS (
    SELECT 1 FROM public.bookings b
    JOIN public.service_providers sp ON sp.user_id = auth.uid()
    WHERE b.id = price_offers.booking_id
    AND b.status = 'pending'
    AND b.provider_id IS NULL
    AND sp.is_verified = true
    AND sp.is_online = true
    AND sp.service_type = b.service_type
  )
);

-- Clients can update offers on their bookings (accept/reject)
CREATE POLICY "Clients can update offers on their bookings"
ON public.price_offers
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = price_offers.booking_id
    AND b.client_id = auth.uid()
  )
);

-- Providers can update their own pending offers
CREATE POLICY "Providers can update own pending offers"
ON public.price_offers
FOR UPDATE
USING (
  auth.uid() = provider_id
  AND status = 'pending'
);

-- Enable realtime for price_offers
ALTER PUBLICATION supabase_realtime ADD TABLE public.price_offers;

-- Create trigger for updated_at
CREATE TRIGGER update_price_offers_updated_at
BEFORE UPDATE ON public.price_offers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();