-- Add key field to sites table
ALTER TABLE public.sites ADD COLUMN key text;

-- Add key field to buildings table  
ALTER TABLE public.buildings ADD COLUMN key text;

-- Create function to generate unique key for sites
CREATE OR REPLACE FUNCTION generate_site_key()
RETURNS trigger AS $$
BEGIN
  IF NEW.key IS NULL THEN
    NEW.key := 'SITE-' || UPPER(SUBSTRING(NEW.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM NOW())::INTEGER, 'FM00000000');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate unique key for buildings
CREATE OR REPLACE FUNCTION generate_building_key()
RETURNS trigger AS $$
BEGIN
  IF NEW.key IS NULL THEN
    NEW.key := 'BLDG-' || UPPER(SUBSTRING(NEW.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM NOW())::INTEGER, 'FM00000000');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for sites
CREATE TRIGGER set_site_key
BEFORE INSERT ON public.sites
FOR EACH ROW
EXECUTE FUNCTION generate_site_key();

-- Create trigger for buildings
CREATE TRIGGER set_building_key
BEFORE INSERT ON public.buildings
FOR EACH ROW
EXECUTE FUNCTION generate_building_key();

-- Generate keys for existing sites using DO block
DO $$
DECLARE
  site_record RECORD;
  counter INTEGER := 0;
BEGIN
  FOR site_record IN SELECT id, code, created_at FROM public.sites WHERE key IS NULL ORDER BY created_at
  LOOP
    UPDATE public.sites 
    SET key = 'SITE-' || UPPER(SUBSTRING(site_record.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM site_record.created_at)::INTEGER + counter, 'FM00000000')
    WHERE id = site_record.id;
    counter := counter + 1;
  END LOOP;
END $$;

-- Generate keys for existing buildings using DO block
DO $$
DECLARE
  building_record RECORD;
  counter INTEGER := 0;
BEGIN
  FOR building_record IN SELECT id, code, created_at FROM public.buildings WHERE key IS NULL ORDER BY created_at
  LOOP
    UPDATE public.buildings 
    SET key = 'BLDG-' || UPPER(SUBSTRING(building_record.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM building_record.created_at)::INTEGER + counter, 'FM00000000')
    WHERE id = building_record.id;
    counter := counter + 1;
  END LOOP;
END $$;