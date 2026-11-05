BEGIN;

-- ============================================================================
-- CALENDAR LEAVE PRIVACY SETTING
-- ============================================================================
-- show_company_leave_to_employees
--
-- false (default):
--   Employees may see only their own approved leave on shared calendars.
--
-- true:
--   Employees may also see coworkers' approved leave dates and names.
--
-- Admins may always see everyone's approved leave.
-- ============================================================================

INSERT INTO public.app_settings (key, value)
VALUES (
  'show_company_leave_to_employees',
  'false'::jsonb
)
ON CONFLICT (key) DO NOTHING;


CREATE OR REPLACE FUNCTION app.company_leave_calendar(
  p_start_date date,
  p_end_date date
)
RETURNS TABLE (
  employee_id uuid,
  employee_name text,
  start_date date,
  end_date date,
  is_my_leave boolean
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public, app, pg_temp
AS $$
  SELECT
    lr.employee_id,
    u.name AS employee_name,
    lr.start_date,
    lr.end_date,
    lr.employee_id = app.current_user_id() AS is_my_leave
  FROM public.leave_requests lr
  JOIN public.users u
    ON u.id = lr.employee_id
  WHERE app.is_active_user()
    AND u.active = true

    -- Only actual approved absence is shown.
    AND lr.status = 'approved'

    -- Admins always see everyone.
    -- Employees see coworkers only when the company setting is enabled.
    AND (
      app.is_admin()
      OR lr.employee_id = app.current_user_id()
      OR COALESCE(
        (
          SELECT (s.value #>> '{}')::boolean
          FROM public.app_settings s
          WHERE s.key = 'show_company_leave_to_employees'
          LIMIT 1
        ),
        false
      )
    )

    -- Include requests overlapping the requested calendar range.
    AND daterange(lr.start_date, lr.end_date, '[]')
        && daterange(p_start_date, p_end_date, '[]')

  ORDER BY lr.start_date, u.name;
$$;


REVOKE ALL
ON FUNCTION app.company_leave_calendar(date, date)
FROM PUBLIC;

GRANT EXECUTE
ON FUNCTION app.company_leave_calendar(date, date)
TO isx_app;

COMMIT;
