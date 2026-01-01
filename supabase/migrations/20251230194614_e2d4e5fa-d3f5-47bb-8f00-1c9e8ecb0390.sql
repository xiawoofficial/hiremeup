-- Enable realtime for bookings table so providers can receive requests instantly
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;

-- Make sure the table has replica identity for realtime to work properly
ALTER TABLE public.bookings REPLICA IDENTITY FULL;