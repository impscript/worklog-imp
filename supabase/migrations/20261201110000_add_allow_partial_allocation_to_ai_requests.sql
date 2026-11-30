-- Migration: add allow_partial_allocation to tb_ai_enterprise_requests
--
-- The request form has always sent this column, but no earlier migration created it,
-- so inserts failed with "Could not find the 'allow_partial_allocation' column".
-- Idempotent: safe to run more than once.
--
-- Rollback:
--   ALTER TABLE public.tb_ai_enterprise_requests DROP COLUMN IF EXISTS allow_partial_allocation;

BEGIN;

ALTER TABLE public.tb_ai_enterprise_requests
  ADD COLUMN IF NOT EXISTS allow_partial_allocation BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.tb_ai_enterprise_requests.allow_partial_allocation IS
  'True when the requester accepts fewer seats than requested if the pool cannot cover the full number.';

COMMIT;

-- Refresh PostgREST so the new column is visible to the API immediately.
NOTIFY pgrst, 'reload schema';
