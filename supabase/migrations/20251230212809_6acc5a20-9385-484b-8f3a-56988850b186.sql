-- Create messages table for chat between client and provider
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'voice', 'system')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Only client and provider of the booking can view messages
CREATE POLICY "Users can view messages for their bookings"
ON public.messages
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = messages.booking_id
    AND (b.client_id = auth.uid() OR b.provider_id = auth.uid())
  )
);

-- Only client and provider can send messages
CREATE POLICY "Users can send messages for their bookings"
ON public.messages
FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = messages.booking_id
    AND (b.client_id = auth.uid() OR b.provider_id = auth.uid())
  )
);

-- Add live location columns to bookings table
ALTER TABLE public.bookings
ADD COLUMN IF NOT EXISTS client_latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS client_longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS client_location_updated_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS provider_latitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS provider_longitude DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS provider_location_updated_at TIMESTAMP WITH TIME ZONE;

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Set replica identity for realtime updates
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.bookings REPLICA IDENTITY FULL;