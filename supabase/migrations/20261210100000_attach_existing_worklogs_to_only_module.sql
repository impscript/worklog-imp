-- Migration: attach a project's existing worklogs to its module when it gets exactly one module.
--
-- Problem: a project that already has worklogs and is then given a module (Master Data, or a registry row with a
-- parent) leaves those worklogs without a module, so the module's history looks empty.
--
-- Rule: when a project ends up with exactly ONE module, every worklog of that project that has no module yet is
-- attached to it. With two or more modules it is ambiguous which one the old worklogs belong to, so nothing is
-- touched. Worklogs that already have a module are never changed.
--
-- This only affects rows from now on. Existing data is handled once, by hand, with
-- db/backfill_worklog_module_for_single_module_projects.sql (dry run by default).

BEGIN;

CREATE OR REPLACE FUNCTION public.fn_attach_worklogs_to_only_module()
RETURNS TRIGGER AS $$
DECLARE
  v_parent_name TEXT;
  v_module_count INT;
BEGIN
  IF NEW.parent_project_id IS NULL OR NEW.module IS NULL OR NEW.module = '' OR NEW.module = '-' THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO v_module_count
  FROM public.tb_project_registry
  WHERE parent_project_id = NEW.parent_project_id;

  IF v_module_count <> 1 THEN
    RETURN NEW;
  END IF;

  SELECT project_name INTO v_parent_name
  FROM public.tb_project_registry
  WHERE id = NEW.parent_project_id;

  UPDATE public.col_worklog w
  SET module_id = NEW.id,
      module = NEW.module
  WHERE w.module_id IS NULL
    AND (w.module IS NULL OR w.module = '' OR w.module = '-')
    AND (
      w.project_id = NEW.parent_project_id
      OR (w.project_id IS NULL AND w.project_name = v_parent_name
          AND (NEW.workspace_id IS NULL OR w.workspace_id IS NULL OR w.workspace_id = NEW.workspace_id))
    );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_attach_worklogs_to_only_module ON public.tb_project_registry;
CREATE TRIGGER trg_attach_worklogs_to_only_module
AFTER INSERT OR UPDATE OF parent_project_id, module ON public.tb_project_registry
FOR EACH ROW
WHEN (NEW.parent_project_id IS NOT NULL)
EXECUTE FUNCTION public.fn_attach_worklogs_to_only_module();

COMMIT;

-- Rollback: DROP TRIGGER IF EXISTS trg_attach_worklogs_to_only_module ON public.tb_project_registry;
--           DROP FUNCTION IF EXISTS public.fn_attach_worklogs_to_only_module();
-- (worklogs the trigger already attached keep their module, clear them by hand if that is ever needed)
