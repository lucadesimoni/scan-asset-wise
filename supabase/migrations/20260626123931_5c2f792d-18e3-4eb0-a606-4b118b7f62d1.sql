-- Trigger functions: should never be callable directly
REVOKE EXECUTE ON FUNCTION public.generate_site_key() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_building_key() FROM PUBLIC, anon, authenticated;

-- has_role: needed by RLS for authenticated users only
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;