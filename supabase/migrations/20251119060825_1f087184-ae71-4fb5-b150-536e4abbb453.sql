-- Create enum for service types
CREATE TYPE public.service_type AS ENUM ('link', 'feedback', 'defect');

-- Add service type column to services table
ALTER TABLE public.services 
ADD COLUMN type service_type NOT NULL DEFAULT 'link';

-- Create feedback table
CREATE TABLE public.service_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create defects table
CREATE TABLE public.service_defects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.service_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_defects ENABLE ROW LEVEL SECURITY;

-- RLS policies for service_feedback
CREATE POLICY "Users can view all feedback"
  ON public.service_feedback FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create feedback"
  ON public.service_feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own feedback"
  ON public.service_feedback FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all feedback"
  ON public.service_feedback FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for service_defects
CREATE POLICY "Users can view all defects"
  ON public.service_defects FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create defects"
  ON public.service_defects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own defects"
  ON public.service_defects FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all defects"
  ON public.service_defects FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Add triggers for updated_at
CREATE TRIGGER update_service_feedback_updated_at
  BEFORE UPDATE ON public.service_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_defects_updated_at
  BEFORE UPDATE ON public.service_defects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();