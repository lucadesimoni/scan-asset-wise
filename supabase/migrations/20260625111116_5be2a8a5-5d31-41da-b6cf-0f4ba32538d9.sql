-- 1. Restrict service_feedback SELECT to authenticated users only
DROP POLICY IF EXISTS "Users can view all feedback" ON public.service_feedback;

CREATE POLICY "Authenticated users can view feedback"
ON public.service_feedback
FOR SELECT
TO authenticated
USING (true);

-- Drop anon's blanket grant; keep authenticated read access
REVOKE SELECT ON public.service_feedback FROM anon;

-- 2. Lock down SECURITY DEFINER functions from direct API execution.
-- They remain callable from RLS policies and triggers, which run with definer privileges.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_site_key() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_building_key() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;