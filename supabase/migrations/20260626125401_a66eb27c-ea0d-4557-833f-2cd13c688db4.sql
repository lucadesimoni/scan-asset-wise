
-- 1) Status CHECK constraint (normalize any out-of-bounds first)
UPDATE public.service_defects
SET status = 'open'
WHERE status NOT IN ('open','in_progress','resolved','closed');

ALTER TABLE public.service_defects
  DROP CONSTRAINT IF EXISTS service_defects_status_check;

ALTER TABLE public.service_defects
  ADD CONSTRAINT service_defects_status_check
  CHECK (status IN ('open','in_progress','resolved','closed'));

-- 2) updated_at trigger
DROP TRIGGER IF EXISTS update_service_defects_updated_at ON public.service_defects;
CREATE TRIGGER update_service_defects_updated_at
BEFORE UPDATE ON public.service_defects
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
