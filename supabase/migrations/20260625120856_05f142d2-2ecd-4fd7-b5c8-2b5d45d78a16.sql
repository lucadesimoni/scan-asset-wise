ALTER TABLE public.assets ADD CONSTRAINT assets_uid_unique UNIQUE (uid);

-- Keep only the most recent feedback per (user, service, asset)
DELETE FROM public.service_feedback sf
USING public.service_feedback sf2
WHERE sf.user_id = sf2.user_id
  AND sf.service_id = sf2.service_id
  AND sf.asset_id = sf2.asset_id
  AND sf.created_at < sf2.created_at;

ALTER TABLE public.service_feedback
  ADD CONSTRAINT service_feedback_user_service_asset_unique
  UNIQUE (user_id, service_id, asset_id);