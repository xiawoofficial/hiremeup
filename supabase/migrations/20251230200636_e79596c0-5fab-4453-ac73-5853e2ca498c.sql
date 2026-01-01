-- Add CNIC and date of birth columns to service_providers table
ALTER TABLE public.service_providers 
ADD COLUMN IF NOT EXISTS cnic_number TEXT,
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS address TEXT;