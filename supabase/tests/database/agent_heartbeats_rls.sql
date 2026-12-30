-- CO-410: agent_heartbeats RLS — the agent can only ever write its
-- own row; only a platform admin can read the fleet. Being admin of a
-- project is not enough.
begin;
select plan(10);

insert into auth.users (id, email) values
  ('a7777777-7777-4777-8777-777777777701', 'admin-of-a@test.local'),
  ('a7777777-7777-4777-8777-777777777702', 'viewer-everywhere@test.local'),
  ('a7777777-7777-4777-8777-777777777703', 'agent-user@test.local');

insert into projects (id, name, git_remote) values
  ('a7777777-7777-4777-8777-77777777770a', 'proj-a', 'example.com/a/proj-a');

insert into project_members (project_id, user_id, role) values
  ('a7777777-7777-4777-8777-77777777770a', 'a7777777-7777-4777-8777-777777777701', 'admin'),
  ('a7777777-7777-4777-8777-77777777770a', 'a7777777-7777-4777-8777-777777777702', 'viewer');

insert into auth.users (id, email) values
  ('a7777777-7777-4777-8777-777777777704', 'platform-admin@test.local');
insert into platform_admins (user_id) values
  ('a7777777-7777-4777-8777-777777777704');

insert into agent_heartbeats (user_id, machine_id, hostname, version, blocked_sessions) values
  ('a7777777-7777-4777-8777-777777777703', 'machine-1', 'alis-laptop', '1.2.3', 0);

-- A project admin cannot read the fleet-wide list.
set local role authenticated;
set local request.jwt.claim.sub = 'a7777777-7777-4777-8777-777777777701';
select results_eq(
  $$select count(*) from agent_heartbeats$$,
  $$values (0::bigint)$$, 'a project admin cannot read the heartbeat list'
);

-- A platform admin (a member of no project) can.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'a7777777-7777-4777-8777-777777777704';
select results_eq(
  $$select count(*) from agent_heartbeats$$,
  $$values (1::bigint)$$, 'a platform admin can read the fleet-wide heartbeat list'
);

-- A mere viewer (not an admin anywhere) cannot.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'a7777777-7777-4777-8777-777777777702';
select results_eq(
  $$select count(*) from agent_heartbeats$$,
  $$values (0::bigint)$$, 'a non-admin cannot read the heartbeat list'
);

-- The agent itself (not an admin anywhere, and not even a project
-- member) reads back its own row and nobody else's.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'a7777777-7777-4777-8777-777777777703';
select results_eq(
  $$select user_id from agent_heartbeats$$,
  $$values ('a7777777-7777-4777-8777-777777777703'::uuid)$$,
  'the reporting agent reads only its own rows'
);

-- The heartbeat function's own write is an upsert, which Postgres
-- refuses unless the caller can also select the row.
select lives_ok(
  $$insert into agent_heartbeats (user_id, machine_id, hostname, version) values ('a7777777-7777-4777-8777-777777777703', 'machine-1', 'alis-laptop', '1.2.4')
    on conflict (user_id, machine_id) do update set version = excluded.version$$,
  'a user who is not an admin can upsert their own heartbeat'
);

-- It can insert a second machine's row for itself.
select lives_ok(
  $$insert into agent_heartbeats (user_id, machine_id, hostname, version, blocked_sessions) values ('a7777777-7777-4777-8777-777777777703', 'machine-2', 'alis-desktop', '1.2.3', 1)$$,
  'a user can insert a heartbeat row for their own machine'
);

-- It can update its own existing row.
select lives_ok(
  $$update agent_heartbeats set blocked_sessions = 2 where user_id = 'a7777777-7777-4777-8777-777777777703' and machine_id = 'machine-1'$$,
  'a user can update their own heartbeat row'
);

-- It cannot insert a row claiming to be someone else.
select throws_ok(
  $$insert into agent_heartbeats (user_id, machine_id, hostname, version) values ('a7777777-7777-4777-8777-777777777701', 'machine-x', 'not-mine', '1.0.0')$$,
  '42501', null, 'a user cannot insert a heartbeat row for a different user_id'
);

-- No delete policy for anyone — a stale machine's row just ages out
-- (last_seen_at), it isn't removed. A missing DELETE policy (unlike a
-- missing INSERT one) doesn't error — it silently matches zero rows,
-- same shape as ai_usage_rls.sql's own append-only check.
select lives_ok(
  $$delete from agent_heartbeats where user_id = 'a7777777-7777-4777-8777-777777777703' and machine_id = 'machine-1'$$,
  'the delete runs without erroring'
);

-- Verified as the database owner that the row actually survived.
reset role;
select results_eq(
  $$select count(*) from agent_heartbeats where user_id = 'a7777777-7777-4777-8777-777777777703' and machine_id = 'machine-1'$$,
  $$values (1::bigint)$$, 'but the delete affected zero rows — the heartbeat row survived, no delete policy'
);

select * from finish();
rollback;
