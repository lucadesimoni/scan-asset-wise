-- Ensure proper foreign key relationships with cascade behavior

-- Sites reference enterprises
ALTER TABLE public.sites
DROP CONSTRAINT IF EXISTS sites_enterprise_id_fkey,
ADD CONSTRAINT sites_enterprise_id_fkey 
  FOREIGN KEY (enterprise_id) 
  REFERENCES public.enterprises(id) 
  ON DELETE CASCADE;

-- Buildings reference sites
ALTER TABLE public.buildings
DROP CONSTRAINT IF EXISTS buildings_site_id_fkey,
ADD CONSTRAINT buildings_site_id_fkey 
  FOREIGN KEY (site_id) 
  REFERENCES public.sites(id) 
  ON DELETE CASCADE;

-- Floors reference buildings
ALTER TABLE public.floors
DROP CONSTRAINT IF EXISTS floors_building_id_fkey,
ADD CONSTRAINT floors_building_id_fkey 
  FOREIGN KEY (building_id) 
  REFERENCES public.buildings(id) 
  ON DELETE CASCADE;

-- Areas reference floors
ALTER TABLE public.areas
DROP CONSTRAINT IF EXISTS areas_floor_id_fkey,
ADD CONSTRAINT areas_floor_id_fkey 
  FOREIGN KEY (floor_id) 
  REFERENCES public.floors(id) 
  ON DELETE CASCADE;

-- Asset subclasses reference asset classes
ALTER TABLE public.asset_subclasses
DROP CONSTRAINT IF EXISTS asset_subclasses_asset_class_id_fkey,
ADD CONSTRAINT asset_subclasses_asset_class_id_fkey 
  FOREIGN KEY (asset_class_id) 
  REFERENCES public.asset_classes(id) 
  ON DELETE CASCADE;

-- Assets reference areas (location)
ALTER TABLE public.assets
DROP CONSTRAINT IF EXISTS assets_area_id_fkey,
ADD CONSTRAINT assets_area_id_fkey 
  FOREIGN KEY (area_id) 
  REFERENCES public.areas(id) 
  ON DELETE SET NULL;

-- Assets reference asset classes
ALTER TABLE public.assets
DROP CONSTRAINT IF EXISTS assets_asset_class_id_fkey,
ADD CONSTRAINT assets_asset_class_id_fkey 
  FOREIGN KEY (asset_class_id) 
  REFERENCES public.asset_classes(id) 
  ON DELETE RESTRICT;

-- Assets reference asset subclasses
ALTER TABLE public.assets
DROP CONSTRAINT IF EXISTS assets_asset_subclass_id_fkey,
ADD CONSTRAINT assets_asset_subclass_id_fkey 
  FOREIGN KEY (asset_subclass_id) 
  REFERENCES public.asset_subclasses(id) 
  ON DELETE SET NULL;

-- Class services reference asset classes
ALTER TABLE public.class_services
DROP CONSTRAINT IF EXISTS class_services_asset_class_id_fkey,
ADD CONSTRAINT class_services_asset_class_id_fkey 
  FOREIGN KEY (asset_class_id) 
  REFERENCES public.asset_classes(id) 
  ON DELETE CASCADE;

-- Class services reference asset subclasses
ALTER TABLE public.class_services
DROP CONSTRAINT IF EXISTS class_services_asset_subclass_id_fkey,
ADD CONSTRAINT class_services_asset_subclass_id_fkey 
  FOREIGN KEY (asset_subclass_id) 
  REFERENCES public.asset_subclasses(id) 
  ON DELETE CASCADE;

-- Class services reference services
ALTER TABLE public.class_services
DROP CONSTRAINT IF EXISTS class_services_service_id_fkey,
ADD CONSTRAINT class_services_service_id_fkey 
  FOREIGN KEY (service_id) 
  REFERENCES public.services(id) 
  ON DELETE CASCADE;

-- Asset services reference assets
ALTER TABLE public.asset_services
DROP CONSTRAINT IF EXISTS asset_services_asset_id_fkey,
ADD CONSTRAINT asset_services_asset_id_fkey 
  FOREIGN KEY (asset_id) 
  REFERENCES public.assets(id) 
  ON DELETE CASCADE;

-- Asset services reference services
ALTER TABLE public.asset_services
DROP CONSTRAINT IF EXISTS asset_services_service_id_fkey,
ADD CONSTRAINT asset_services_service_id_fkey 
  FOREIGN KEY (service_id) 
  REFERENCES public.services(id) 
  ON DELETE CASCADE;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_sites_enterprise_id ON public.sites(enterprise_id);
CREATE INDEX IF NOT EXISTS idx_buildings_site_id ON public.buildings(site_id);
CREATE INDEX IF NOT EXISTS idx_floors_building_id ON public.floors(building_id);
CREATE INDEX IF NOT EXISTS idx_areas_floor_id ON public.areas(floor_id);
CREATE INDEX IF NOT EXISTS idx_assets_area_id ON public.assets(area_id);
CREATE INDEX IF NOT EXISTS idx_assets_asset_class_id ON public.assets(asset_class_id);
CREATE INDEX IF NOT EXISTS idx_assets_asset_subclass_id ON public.assets(asset_subclass_id);
CREATE INDEX IF NOT EXISTS idx_asset_subclasses_asset_class_id ON public.asset_subclasses(asset_class_id);
CREATE INDEX IF NOT EXISTS idx_assets_uid ON public.assets(uid);