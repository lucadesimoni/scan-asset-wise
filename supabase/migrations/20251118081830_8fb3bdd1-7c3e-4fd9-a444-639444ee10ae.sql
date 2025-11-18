-- Fix search_path for generate_site_key function
CREATE OR REPLACE FUNCTION generate_site_key()
RETURNS trigger 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.key IS NULL THEN
    NEW.key := 'SITE-' || UPPER(SUBSTRING(NEW.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM NOW())::INTEGER, 'FM00000000');
  END IF;
  RETURN NEW;
END;
$$;

-- Fix search_path for generate_building_key function
CREATE OR REPLACE FUNCTION generate_building_key()
RETURNS trigger 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.key IS NULL THEN
    NEW.key := 'BLDG-' || UPPER(SUBSTRING(NEW.code FROM 1 FOR 3)) || '-' || TO_CHAR(EXTRACT(EPOCH FROM NOW())::INTEGER, 'FM00000000');
  END IF;
  RETURN NEW;
END;
$$;