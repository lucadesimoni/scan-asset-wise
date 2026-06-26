
ALTER TABLE public.sites
  ADD COLUMN IF NOT EXISTS latitude numeric,
  ADD COLUMN IF NOT EXISTS longitude numeric;

ALTER TABLE public.buildings
  ADD COLUMN IF NOT EXISTS latitude numeric,
  ADD COLUMN IF NOT EXISTS longitude numeric;

ALTER TABLE public.floors
  ADD COLUMN IF NOT EXISTS width_m numeric,
  ADD COLUMN IF NOT EXISTS height_m numeric;

ALTER TABLE public.areas
  ADD COLUMN IF NOT EXISTS x numeric,
  ADD COLUMN IF NOT EXISTS y numeric,
  ADD COLUMN IF NOT EXISTS width numeric,
  ADD COLUMN IF NOT EXISTS height numeric;

ALTER TABLE public.assets
  ADD COLUMN IF NOT EXISTS floor_x numeric,
  ADD COLUMN IF NOT EXISTS floor_y numeric;

-- Sanity bounds (only enforced when values are set)
ALTER TABLE public.sites
  DROP CONSTRAINT IF EXISTS sites_lat_chk,
  DROP CONSTRAINT IF EXISTS sites_lng_chk,
  ADD CONSTRAINT sites_lat_chk CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  ADD CONSTRAINT sites_lng_chk CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180));

ALTER TABLE public.buildings
  DROP CONSTRAINT IF EXISTS buildings_lat_chk,
  DROP CONSTRAINT IF EXISTS buildings_lng_chk,
  ADD CONSTRAINT buildings_lat_chk CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  ADD CONSTRAINT buildings_lng_chk CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180));

ALTER TABLE public.areas
  DROP CONSTRAINT IF EXISTS areas_xy_chk,
  DROP CONSTRAINT IF EXISTS areas_wh_chk,
  ADD CONSTRAINT areas_xy_chk CHECK (
    (x IS NULL OR (x BETWEEN 0 AND 1)) AND
    (y IS NULL OR (y BETWEEN 0 AND 1))
  ),
  ADD CONSTRAINT areas_wh_chk CHECK (
    (width IS NULL OR (width BETWEEN 0 AND 1)) AND
    (height IS NULL OR (height BETWEEN 0 AND 1))
  );

ALTER TABLE public.assets
  DROP CONSTRAINT IF EXISTS assets_floor_xy_chk,
  ADD CONSTRAINT assets_floor_xy_chk CHECK (
    (floor_x IS NULL OR (floor_x BETWEEN 0 AND 1)) AND
    (floor_y IS NULL OR (floor_y BETWEEN 0 AND 1))
  );
