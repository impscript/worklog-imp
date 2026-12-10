-- One-off data fix: attach existing worklogs that have no module to the project's module, for every project that has
-- exactly ONE module. Same rule as the trigger in supabase/migrations/20261210100000_attach_existing_worklogs_to_only_module.sql.
--
-- Run by hand in the Supabase SQL editor (not an application migration, do not put it in supabase/migrations).
-- It ships as a DRY RUN: the last statement is ROLLBACK, so the first run only shows what would change.
-- When the preview looks right, change the final ROLLBACK to COMMIT and run it again. Re-running is safe: rows that
-- already have a module are never touched.
--
-- Projects with two or more modules are NOT changed (it is unknown which module the old worklogs belong to); they are
-- listed in the last result so they can be decided by hand.
--
-- UNDO after a COMMIT: the rows changed are exactly those listed in the temp table below, which is gone after the run.
-- Save the "changed" result (id list) before committing if you want an undo, then run:
--   UPDATE public.col_worklog SET module_id = NULL, module = NULL WHERE id IN (<saved ids>);

BEGIN;

CREATE TEMP TABLE _single_module ON COMMIT DROP AS
SELECT DISTINCT ON (m.parent_project_id)
       m.parent_project_id AS parent_id,
       p.project_name      AS parent_name,
       m.id                AS module_id,
       m.module            AS module_name,
       p.workspace_id      AS workspace_id
FROM public.tb_project_registry m
JOIN public.tb_project_registry p ON p.id = m.parent_project_id
WHERE m.module IS NOT NULL AND m.module <> '' AND m.module <> '-'
  AND m.parent_project_id IN (
    SELECT parent_project_id
    FROM public.tb_project_registry
    WHERE parent_project_id IS NOT NULL
    GROUP BY parent_project_id
    HAVING count(*) = 1
  )
ORDER BY m.parent_project_id;

-- Preview: how many worklogs each project/module pair will receive
SELECT s.parent_name, s.module_name, count(w.id) AS worklogs_to_attach
FROM _single_module s
LEFT JOIN public.col_worklog w
  ON w.module_id IS NULL
 AND (w.module IS NULL OR w.module = '' OR w.module = '-')
 AND (
   w.project_id = s.parent_id
   OR (w.project_id IS NULL AND w.project_name = s.parent_name
       AND (s.workspace_id IS NULL OR w.workspace_id IS NULL OR w.workspace_id = s.workspace_id))
 )
GROUP BY s.parent_name, s.module_name
HAVING count(w.id) > 0
ORDER BY worklogs_to_attach DESC, s.parent_name;

-- The change. "changed" lists every row so it can be saved for an undo.
WITH changed AS (
  UPDATE public.col_worklog w
  SET module_id = s.module_id,
      module    = s.module_name
  FROM _single_module s
  WHERE w.module_id IS NULL
    AND (w.module IS NULL OR w.module = '' OR w.module = '-')
    AND (
      w.project_id = s.parent_id
      OR (w.project_id IS NULL AND w.project_name = s.parent_name
          AND (s.workspace_id IS NULL OR w.workspace_id IS NULL OR w.workspace_id = s.workspace_id))
    )
  RETURNING w.id
)
SELECT count(*) AS worklogs_changed, array_agg(id) AS changed_ids FROM changed;

-- Left for a decision by hand: projects with 2+ modules that still have worklogs without a module
SELECT p.project_name AS parent_name,
       count(DISTINCT m.id) AS modules,
       count(DISTINCT w.id) AS worklogs_without_module
FROM public.tb_project_registry p
JOIN public.tb_project_registry m ON m.parent_project_id = p.id
JOIN public.col_worklog w
  ON w.project_id = p.id AND w.module_id IS NULL AND (w.module IS NULL OR w.module = '' OR w.module = '-')
GROUP BY p.id, p.project_name
HAVING count(DISTINCT m.id) >= 2
ORDER BY worklogs_without_module DESC;
-- (HAVING counts modules, not the worklogs joined to them)

ROLLBACK;  -- change to COMMIT once the preview above looks right
