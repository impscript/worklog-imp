-- =============================================================================
-- Migration: AI Enterprise Hub - two Claude Team packages, seat registry, department usage reports,
--            and a clear split between what employees and admins may write.
--
-- 1. tb_ai_enterprise_requests.tier  : 'virtual_employee' / 'general_web'  ->  'team_premium' / 'team_standard'
--      virtual_employee was the Premium seat; general_web had no seat of its own, so it becomes Standard.
-- 2. tb_ai_enterprise_seats          : one row per issued account (admin only). activated_at is the real start date.
-- 3. tb_ai_enterprise_dept_usage     : monthly usage report of a department, with a per-person breakdown.
-- 4. RLS                             : employees may only INSERT their own pending request; approving, editing,
--                                      evaluating and issuing seats is admin only.
--
-- Rollback (data-preserving order):
--   DROP TABLE IF EXISTS public.tb_ai_enterprise_dept_usage;
--   DROP TABLE IF EXISTS public.tb_ai_enterprise_seats;
--   ALTER TABLE public.tb_ai_enterprise_requests DROP CONSTRAINT IF EXISTS tb_ai_enterprise_requests_tier_plan_check;
--   UPDATE public.tb_ai_enterprise_requests SET tier = CASE tier WHEN 'team_premium' THEN 'virtual_employee' ELSE 'general_web' END;
--   ALTER TABLE public.tb_ai_enterprise_requests ALTER COLUMN tier SET DEFAULT 'virtual_employee';
--   ALTER TABLE public.tb_ai_enterprise_requests ADD CONSTRAINT tb_ai_enterprise_requests_tier_check CHECK (tier IN ('virtual_employee','general_web'));
--   -- then restore the old "Members write ..." policies from 20261030223500_create_ai_enterprise_hub_tables.sql
-- Apply this BEFORE deploying the matching frontend, because the new frontend writes the new tier values.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Helpers
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_security.is_workspace_manager(target_workspace_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, app_security AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_users wu
    JOIN public.users u ON u.id = wu.user_id
    WHERE wu.workspace_id = target_workspace_id AND wu.role IN ('admin', 'manager') AND u.auth_user_id = auth.uid()
  );
$$;

-- True for a global admin or an admin of the row's workspace. Rows without a workspace are managed by any workspace admin.
CREATE OR REPLACE FUNCTION app_security.can_manage_ai_hub(target_workspace_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, app_security AS $$
  SELECT app_security.current_user_is_admin()
    OR (target_workspace_id IS NOT NULL AND app_security.is_workspace_admin(target_workspace_id))
    OR (target_workspace_id IS NULL AND EXISTS (
         SELECT 1 FROM public.workspace_users wu
         JOIN public.users u ON u.id = wu.user_id
         WHERE wu.role = 'admin' AND u.auth_user_id = auth.uid()
       ));
$$;

GRANT EXECUTE ON FUNCTION app_security.is_workspace_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION app_security.can_manage_ai_hub(UUID) TO authenticated;

-- -----------------------------------------------------------------------------
-- 1. Two packages: Claude Team Standard / Claude Team Premium
-- -----------------------------------------------------------------------------
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.tb_ai_enterprise_requests'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%tier%'
  LOOP
    EXECUTE format('ALTER TABLE public.tb_ai_enterprise_requests DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

UPDATE public.tb_ai_enterprise_requests
SET tier = CASE tier WHEN 'virtual_employee' THEN 'team_premium' ELSE 'team_standard' END
WHERE tier NOT IN ('team_standard', 'team_premium');

ALTER TABLE public.tb_ai_enterprise_requests ALTER COLUMN tier SET DEFAULT 'team_standard';
ALTER TABLE public.tb_ai_enterprise_requests
  ADD CONSTRAINT tb_ai_enterprise_requests_tier_plan_check CHECK (tier IN ('team_standard', 'team_premium'));

-- -----------------------------------------------------------------------------
-- 2. Seat registry (accounts the admin has actually issued)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tb_ai_enterprise_seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  request_id UUID NOT NULL REFERENCES public.tb_ai_enterprise_requests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  emp_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  email TEXT,
  department TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('team_standard', 'team_premium')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'revoked')),
  activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ends_at TIMESTAMPTZ,
  suspended_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  status_note TEXT,
  issued_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One live seat per person per request; a revoked seat can be issued again later.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_seats_request_emp_live
  ON public.tb_ai_enterprise_seats(request_id, emp_id) WHERE status <> 'revoked';
CREATE INDEX IF NOT EXISTS idx_ai_seats_workspace ON public.tb_ai_enterprise_seats(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_seats_user ON public.tb_ai_enterprise_seats(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_seats_emp ON public.tb_ai_enterprise_seats(emp_id);
CREATE INDEX IF NOT EXISTS idx_ai_seats_status ON public.tb_ai_enterprise_seats(status);

ALTER TABLE public.tb_ai_enterprise_seats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members read ai seats" ON public.tb_ai_enterprise_seats;
CREATE POLICY "Members read ai seats" ON public.tb_ai_enterprise_seats
  FOR SELECT USING (workspace_id IS NULL OR app_security.is_workspace_member(workspace_id) OR app_security.current_user_is_admin());

DROP POLICY IF EXISTS "Admins manage ai seats" ON public.tb_ai_enterprise_seats;
CREATE POLICY "Admins manage ai seats" ON public.tb_ai_enterprise_seats
  FOR ALL USING (app_security.can_manage_ai_hub(workspace_id))
  WITH CHECK (app_security.can_manage_ai_hub(workspace_id));

-- -----------------------------------------------------------------------------
-- 3. Department usage report (one per department per month)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tb_ai_enterprise_dept_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  report_month TEXT NOT NULL CHECK (report_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  submitted_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  submitted_by_name TEXT,
  -- [{ emp_id, name, plan, active_days, hours_saved }]
  member_usage JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights TEXT,
  challenges TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_dept_usage_month
  ON public.tb_ai_enterprise_dept_usage(COALESCE(workspace_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(btrim(department)), report_month);
CREATE INDEX IF NOT EXISTS idx_ai_dept_usage_month ON public.tb_ai_enterprise_dept_usage(report_month);

ALTER TABLE public.tb_ai_enterprise_dept_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members read ai dept usage" ON public.tb_ai_enterprise_dept_usage;
CREATE POLICY "Members read ai dept usage" ON public.tb_ai_enterprise_dept_usage
  FOR SELECT USING (workspace_id IS NULL OR app_security.is_workspace_member(workspace_id) OR app_security.current_user_is_admin());

-- Who may write: admins, workspace managers, and employees who hold an active seat in that department.
CREATE OR REPLACE FUNCTION app_security.can_write_ai_dept_usage(target_workspace_id UUID, target_department TEXT)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public, app_security AS $$
  SELECT app_security.can_manage_ai_hub(target_workspace_id)
    OR (target_workspace_id IS NOT NULL AND app_security.is_workspace_manager(target_workspace_id))
    OR EXISTS (
         SELECT 1 FROM public.tb_ai_enterprise_seats s
         WHERE (
                 s.user_id = app_security.current_internal_user_id()
                 OR s.emp_id = (SELECT u.emp_id FROM public.users u WHERE u.id = app_security.current_internal_user_id())
               )
           AND s.status = 'active'
           AND lower(btrim(s.department)) = lower(btrim(target_department))
           AND s.workspace_id IS NOT DISTINCT FROM target_workspace_id
       );
$$;
GRANT EXECUTE ON FUNCTION app_security.can_write_ai_dept_usage(UUID, TEXT) TO authenticated;

DROP POLICY IF EXISTS "Dept members write ai dept usage" ON public.tb_ai_enterprise_dept_usage;
CREATE POLICY "Dept members write ai dept usage" ON public.tb_ai_enterprise_dept_usage
  FOR INSERT WITH CHECK (app_security.can_write_ai_dept_usage(workspace_id, department));

DROP POLICY IF EXISTS "Dept members update ai dept usage" ON public.tb_ai_enterprise_dept_usage;
CREATE POLICY "Dept members update ai dept usage" ON public.tb_ai_enterprise_dept_usage
  FOR UPDATE USING (app_security.can_write_ai_dept_usage(workspace_id, department))
  WITH CHECK (app_security.can_write_ai_dept_usage(workspace_id, department));

DROP POLICY IF EXISTS "Admins delete ai dept usage" ON public.tb_ai_enterprise_dept_usage;
CREATE POLICY "Admins delete ai dept usage" ON public.tb_ai_enterprise_dept_usage
  FOR DELETE USING (app_security.can_manage_ai_hub(workspace_id));

-- -----------------------------------------------------------------------------
-- 4. Split employee vs admin writes on requests and evaluations
--    (before: every workspace member could change any row, including approving their own request)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Members write ai requests" ON public.tb_ai_enterprise_requests;

-- Employees can only file a new, pending request in their own name.
DROP POLICY IF EXISTS "Members insert own pending ai requests" ON public.tb_ai_enterprise_requests;
CREATE POLICY "Members insert own pending ai requests" ON public.tb_ai_enterprise_requests
  FOR INSERT WITH CHECK (
    app_security.can_manage_ai_hub(workspace_id)
    OR (
      (workspace_id IS NULL OR app_security.is_workspace_member(workspace_id))
      AND status = 'pending_review'
      AND (user_id IS NULL OR user_id = app_security.current_internal_user_id())
    )
  );

DROP POLICY IF EXISTS "Admins update ai requests" ON public.tb_ai_enterprise_requests;
CREATE POLICY "Admins update ai requests" ON public.tb_ai_enterprise_requests
  FOR UPDATE USING (app_security.can_manage_ai_hub(workspace_id)) WITH CHECK (app_security.can_manage_ai_hub(workspace_id));

DROP POLICY IF EXISTS "Admins delete ai requests" ON public.tb_ai_enterprise_requests;
CREATE POLICY "Admins delete ai requests" ON public.tb_ai_enterprise_requests
  FOR DELETE USING (app_security.can_manage_ai_hub(workspace_id));

DROP POLICY IF EXISTS "Members write ai evaluations" ON public.tb_ai_enterprise_evaluations;
DROP POLICY IF EXISTS "Admins write ai evaluations" ON public.tb_ai_enterprise_evaluations;
CREATE POLICY "Admins write ai evaluations" ON public.tb_ai_enterprise_evaluations
  FOR ALL USING (app_security.can_manage_ai_hub(workspace_id)) WITH CHECK (app_security.can_manage_ai_hub(workspace_id));

COMMIT;
