-- Migration: department usage report becomes the single monthly report
--
-- The old per-request report form (tb_ai_enterprise_monthly_reports) is retired in the UI and its rows stay readable.
-- The department report now also carries what that form asked for:
--   * key deliverables  -> stored in the existing `highlights` column
--   * turnaround time   -> turnaround_time_reduction (new)
--   * error reduction   -> error_rate_reduction (new)
-- Idempotent: safe to run more than once. Requires 20261201100000 (creates tb_ai_enterprise_dept_usage).
--
-- Rollback:
--   ALTER TABLE public.tb_ai_enterprise_dept_usage
--     DROP COLUMN IF EXISTS turnaround_time_reduction,
--     DROP COLUMN IF EXISTS error_rate_reduction;

BEGIN;

ALTER TABLE public.tb_ai_enterprise_dept_usage
  ADD COLUMN IF NOT EXISTS turnaround_time_reduction TEXT,
  ADD COLUMN IF NOT EXISTS error_rate_reduction TEXT;

COMMENT ON COLUMN public.tb_ai_enterprise_dept_usage.highlights IS
  'Key deliverables achieved with AI help this month (the old "Key Deliverables" field).';

COMMIT;

NOTIFY pgrst, 'reload schema';
