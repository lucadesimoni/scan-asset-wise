ALTER TABLE public.assets ADD COLUMN guid uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE public.assets ADD CONSTRAINT assets_guid_unique UNIQUE (guid);