-- Fix service_defects UPDATE policy to only allow admins/configurators to change status
-- Users can still view defects, but only admins/configurators can update them

-- Drop the existing policy that allows users to update their own defects
DROP POLICY IF EXISTS "Users can update their own defects" ON public.service_defects;

-- Create new policy: Only admins and configurators can update defects (including status changes)
CREATE POLICY "Admins and configurators can update defects"
  ON public.service_defects
  FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'configurator'::app_role));