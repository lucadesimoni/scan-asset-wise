-- Make URL nullable for non-link service types
ALTER TABLE public.services ALTER COLUMN url DROP NOT NULL;

-- Add severity column to service_defects
ALTER TABLE public.service_defects ADD COLUMN severity text NOT NULL DEFAULT 'medium';

-- Add check constraint for severity values
ALTER TABLE public.service_defects ADD CONSTRAINT service_defects_severity_check 
  CHECK (severity IN ('low', 'medium', 'high', 'critical'));