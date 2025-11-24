-- Add google_position_link to all hierarchy tables
ALTER TABLE public.enterprises ADD COLUMN google_position_link TEXT;
ALTER TABLE public.sites ADD COLUMN google_position_link TEXT;
ALTER TABLE public.buildings ADD COLUMN google_position_link TEXT;
ALTER TABLE public.floors ADD COLUMN google_position_link TEXT;
ALTER TABLE public.areas ADD COLUMN google_position_link TEXT;