-- Fix service_feedback SELECT: only owner or admin
DROP POLICY IF EXISTS "Authenticated users can view feedback" ON public.service_feedback;
CREATE POLICY "Users can view their own feedback"
ON public.service_feedback
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Re-scope all public-role policies to authenticated only
-- service_defects
DROP POLICY IF EXISTS "Admins and configurators can update defects" ON public.service_defects;
CREATE POLICY "Admins and configurators can update defects"
ON public.service_defects
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'configurator'::app_role));

DROP POLICY IF EXISTS "Admins and configurators can view all defects" ON public.service_defects;
CREATE POLICY "Admins and configurators can view all defects"
ON public.service_defects
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'configurator'::app_role));

DROP POLICY IF EXISTS "Admins can manage all defects" ON public.service_defects;
CREATE POLICY "Admins can manage all defects"
ON public.service_defects
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Authenticated users can create defects" ON public.service_defects;
CREATE POLICY "Authenticated users can create defects"
ON public.service_defects
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own defects" ON public.service_defects;
CREATE POLICY "Users can view their own defects"
ON public.service_defects
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- service_feedback
DROP POLICY IF EXISTS "Admins can manage all feedback" ON public.service_feedback;
CREATE POLICY "Admins can manage all feedback"
ON public.service_feedback
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Authenticated users can create feedback" ON public.service_feedback;
CREATE POLICY "Authenticated users can create feedback"
ON public.service_feedback
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own feedback" ON public.service_feedback;
CREATE POLICY "Users can update their own feedback"
ON public.service_feedback
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);