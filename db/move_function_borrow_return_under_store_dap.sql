-- One-off data fix: move "Function ยืน - คืน Store DAP" under "Store DAP" as module "Upgrade".
--
-- Run by hand in the Supabase SQL editor (not an application migration, do not put it in supabase/migrations).
-- It is written for the exact rows below and aborts if anything differs from what was inspected, so it is
-- safe to run once and safe to re-run (a second run stops at the first check).
--
--   F  d84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf  registry row "Function ยืน - คืน Store DAP"  (today a top-level project)
--   S  425022d7-fd40-4ca7-9251-24e2a95c71b3  registry row "Store DAP"                       (the new parent)
--
-- Result, following the same shape the app itself creates for modules:
--   * F becomes a child of S named "Store DAP - Upgrade" (module = 'Upgrade'). Its team, milestones, savings,
--     notes, documents and secrets stay attached to F, nothing is copied or deleted.
--   * The 3 Project Structures rows of F become project "Store DAP" / module "Upgrade" (project_id = S, module_id = F).
--   * The 14 worklogs of F become project "Store DAP" / module "Upgrade" (project_id = S, module_id = F).
--
-- Why triggers are switched off: renaming F while it is still a top-level row makes the rename triggers rewrite
-- structures and worklogs by name, and the structure rename path would try to merge F into S and fail
-- (S already has data). Everything those triggers would do is done explicitly below instead.
--
-- DRY RUN: replace the final COMMIT with ROLLBACK to see the results of the checks without keeping anything.
-- ROLLBACK / UNDO after a COMMIT: see the block at the bottom of this file.

BEGIN;

DO $$
DECLARE
  f CONSTANT uuid := 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';
  s CONSTANT uuid := '425022d7-fd40-4ca7-9251-24e2a95c71b3';
  n int;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.tb_project_registry WHERE id = f AND parent_project_id IS NULL AND project_name = 'Function ยืน - คืน Store DAP') THEN
    RAISE EXCEPTION 'Registry row F is missing, renamed or already has a parent. Nothing was changed.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tb_project_registry WHERE id = s AND parent_project_id IS NULL AND project_name = 'Store DAP') THEN
    RAISE EXCEPTION 'Registry row S (Store DAP) is missing or is not a top-level project. Nothing was changed.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.tb_project_registry WHERE project_name = 'Store DAP - Upgrade') THEN
    RAISE EXCEPTION 'A project named "Store DAP - Upgrade" already exists. Nothing was changed.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.tb_project_registry WHERE parent_project_id = f) THEN
    RAISE EXCEPTION 'F has child projects of its own, it cannot become a module. Nothing was changed.';
  END IF;

  SELECT count(*) INTO n FROM public.tb_map_project_structure WHERE project_id = f;
  IF n <> 3 THEN RAISE EXCEPTION 'Expected 3 structure rows for F, found %. Nothing was changed.', n; END IF;
  SELECT count(*) INTO n FROM public.col_worklog WHERE project_id = f;
  IF n <> 14 THEN RAISE EXCEPTION 'Expected 14 worklogs for F, found %. Nothing was changed.', n; END IF;
END $$;

-- Keep the rename/cascade triggers out of the way for this transaction only (they come back at the end)
ALTER TABLE public.tb_project_registry     DISABLE TRIGGER USER;
ALTER TABLE public.tb_map_project_structure DISABLE TRIGGER USER;
ALTER TABLE public.col_worklog              DISABLE TRIGGER USER;

-- 1) Registry: F becomes the "Upgrade" module of Store DAP
UPDATE public.tb_project_registry
SET parent_project_id = '425022d7-fd40-4ca7-9251-24e2a95c71b3',
    project_name      = 'Store DAP - Upgrade',
    module            = 'Upgrade',
    project_type      = 'module',
    updated_at        = now()
WHERE id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';

-- 2) Project Structures (Master Data): same three rows, now under Store DAP / Upgrade
UPDATE public.tb_map_project_structure
SET project_name = 'Store DAP',
    module       = 'Upgrade',
    project_id   = '425022d7-fd40-4ca7-9251-24e2a95c71b3',
    module_id    = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf'
WHERE project_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';

-- 3) Worklogs: history follows the project
UPDATE public.col_worklog
SET project_name = 'Store DAP',
    module       = 'Upgrade',
    project_id   = '425022d7-fd40-4ca7-9251-24e2a95c71b3',
    module_id    = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf'
WHERE project_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';

ALTER TABLE public.tb_project_registry     ENABLE TRIGGER USER;
ALTER TABLE public.tb_map_project_structure ENABLE TRIGGER USER;
ALTER TABLE public.col_worklog              ENABLE TRIGGER USER;

-- Checks: expect 1 registry row (child of Store DAP), 3 structure rows, 14 worklogs, 0 left on the old name
SELECT 'registry' AS what, r.id, r.project_name, r.module, p.project_name AS parent
FROM public.tb_project_registry r LEFT JOIN public.tb_project_registry p ON p.id = r.parent_project_id
WHERE r.id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';

SELECT 'structures' AS what, count(*) AS rows_now
FROM public.tb_map_project_structure
WHERE module_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf' AND project_name = 'Store DAP' AND module = 'Upgrade';

SELECT 'worklogs' AS what, count(*) AS rows_now
FROM public.col_worklog
WHERE module_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf' AND project_name = 'Store DAP' AND module = 'Upgrade';

SELECT 'leftovers on old name' AS what,
       (SELECT count(*) FROM public.tb_map_project_structure WHERE project_name = 'Function ยืน - คืน Store DAP')
     + (SELECT count(*) FROM public.col_worklog              WHERE project_name = 'Function ยืน - คืน Store DAP') AS rows_left;

COMMIT;

-- ---------------------------------------------------------------------------------------------------------
-- UNDO (only if needed after COMMIT). Same shape, reversed. Run as a separate script.
--
-- BEGIN;
-- ALTER TABLE public.tb_project_registry     DISABLE TRIGGER USER;
-- ALTER TABLE public.tb_map_project_structure DISABLE TRIGGER USER;
-- ALTER TABLE public.col_worklog              DISABLE TRIGGER USER;
--
-- UPDATE public.tb_project_registry
-- SET parent_project_id = NULL, project_name = 'Function ยืน - คืน Store DAP', module = NULL,
--     project_type = 'web_app', updated_at = now()
-- WHERE id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';
--
-- UPDATE public.tb_map_project_structure
-- SET project_name = 'Function ยืน - คืน Store DAP', module = NULL,
--     project_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf', module_id = NULL
-- WHERE module_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';
--
-- UPDATE public.col_worklog
-- SET project_name = 'Function ยืน - คืน Store DAP', module = NULL,
--     project_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf', module_id = NULL
-- WHERE module_id = 'd84c5a4a-bce5-4bb0-9e09-621cb2b4d5bf';
--
-- ALTER TABLE public.tb_project_registry     ENABLE TRIGGER USER;
-- ALTER TABLE public.tb_map_project_structure ENABLE TRIGGER USER;
-- ALTER TABLE public.col_worklog              ENABLE TRIGGER USER;
-- COMMIT;
