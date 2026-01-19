-- Fix service_defects SELECT policy to prevent user identity exposure
-- Only allow: users to see their own defects OR admins/configurators to see all

-- Drop the existing overly permissive SELECT policy
DROP POLICY IF EXISTS "Users can view all defects" ON public.service_defects;

-- Create new policy: Users can view their own defects
CREATE POLICY "Users can view their own defects"
  ON public.service_defects
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create policy: Admins and configurators can view all defects (for management purposes)
CREATE POLICY "Admins and configurators can view all defects"
  ON public.service_defects
  FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'configurator'::app_role));