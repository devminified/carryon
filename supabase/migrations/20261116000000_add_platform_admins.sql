-- Platform admins. Until now "admin of at least one project" opened the
-- whole /admin console and every fleet-wide table, and register-project
-- makes its caller admin of the project it creates, so any signed-in
-- user could grant themselves access to everything.
--
-- Fleet-wide access now comes only from this explicit list. Project
-- roles (project_members) apply to their own project and nothing else.
--
-- There is deliberately no API to add a platform admin: the first one,
-- and every later one, is a manual statement by the database owner:
--
--   insert into platform_admins (user_id)
--   select id from auth.users where email = 'someone@example.com';

create table platform_admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

alter table platform_admins enable row level security;

grant select on platform_admins to anon, authenticated, service_role;

-- A caller can only learn whether they themselves are on the list.
-- No insert/update/delete policy or grant for anyone.
create policy "self_can_read_own_platform_admin_row" on platform_admins
  for select to authenticated
  using (user_id = auth.uid());

create or replace function is_platform_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from platform_admins where user_id = auth.uid());
$$;

-- A platform admin holds the admin role on every project, so every
-- existing has_role() policy covers them. A null project (a malformed
-- storage object name, see storage_object_project_id) still matches
-- nobody.
create or replace function has_role(p_project_id uuid, p_min_role project_role)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select p_project_id is not null and (
    exists (
      select 1 from project_members
      where project_id = p_project_id
        and user_id = auth.uid()
        and role >= p_min_role
    )
    or exists (select 1 from platform_admins where user_id = auth.uid())
  );
$$;

-- Fleet-wide tables: platform admins only.
drop policy "any_project_admin_can_read_heartbeats" on agent_heartbeats;
create policy "platform_admin_can_read_heartbeats" on agent_heartbeats
  for select to authenticated
  using (is_platform_admin());

drop policy "any_project_admin_can_read_storage_snapshots" on storage_snapshots;
create policy "platform_admin_can_read_storage_snapshots" on storage_snapshots
  for select to authenticated
  using (is_platform_admin());

drop policy "any_project_admin_can_read_alert_state" on observability_alert_state;
create policy "platform_admin_can_read_alert_state" on observability_alert_state
  for select to authenticated
  using (is_platform_admin());

drop policy "any_project_admin_can_read_summarize_job_runs" on summarize_job_runs;
create policy "platform_admin_can_read_summarize_job_runs" on summarize_job_runs
  for select to authenticated
  using (is_platform_admin());

drop policy "any_project_admin_can_read_compat_runs" on claude_compat_runs;
create policy "platform_admin_can_read_compat_runs" on claude_compat_runs
  for select to authenticated
  using (is_platform_admin());

drop function is_any_project_admin();

-- The heartbeat function upserts as the caller, and Postgres only
-- allows ON CONFLICT DO UPDATE on a row the caller can also select.
-- Without this, only someone who could read the whole fleet could
-- report a heartbeat.
create policy "self_can_read_own_heartbeat" on agent_heartbeats
  for select to authenticated
  using (user_id = auth.uid());
