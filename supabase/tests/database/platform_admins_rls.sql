-- platform_admins: the explicit list behind fleet-wide access. A
-- platform admin is admin on every project; a project admin's role
-- stops at their own project; nobody can add themselves to the list.
begin;
select plan(11);

insert into auth.users (id, email) values
  ('b1000000-0000-4000-8000-000000000001', 'platform@test.local'),
  ('b1000000-0000-4000-8000-000000000002', 'admin-of-a@test.local');

insert into projects (id, name, git_remote) values
  ('b1000000-0000-4000-8000-00000000000a', 'plat-a', 'example.com/p/a'),
  ('b1000000-0000-4000-8000-00000000000b', 'plat-b', 'example.com/p/b');

insert into project_members (project_id, user_id, role) values
  ('b1000000-0000-4000-8000-00000000000a', 'b1000000-0000-4000-8000-000000000002', 'admin');

insert into platform_admins (user_id) values ('b1000000-0000-4000-8000-000000000001');

-- The platform admin belongs to no project and still has admin on both.
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000001';
select ok(is_platform_admin(), 'the listed user is a platform admin');
select ok(has_role('b1000000-0000-4000-8000-00000000000a'::uuid, 'admin'::project_role), 'admin on project a');
select ok(has_role('b1000000-0000-4000-8000-00000000000b'::uuid, 'admin'::project_role), 'admin on project b');
select ok(not has_role(null::uuid, 'viewer'::project_role), 'a null project matches nobody');
select results_eq(
  $$select count(*) from projects where id::text like 'b1000000%'$$,
  $$values (2::bigint)$$, 'a platform admin sees every project'
);

-- A project admin stays inside their own project.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000002';
select ok(not is_platform_admin(), 'a project admin is not a platform admin');
select ok(not has_role('b1000000-0000-4000-8000-00000000000b'::uuid, 'viewer'::project_role), 'no access to project b');
select results_eq(
  $$select count(*) from projects where id::text like 'b1000000%'$$,
  $$values (1::bigint)$$, 'a project admin sees only their own project'
);
select results_eq(
  $$select count(*) from platform_admins$$,
  $$values (0::bigint)$$, 'and cannot read the platform admin list'
);
select throws_ok(
  $$insert into platform_admins (user_id) values ('b1000000-0000-4000-8000-000000000002')$$,
  '42501', null, 'nobody can add themselves to the list'
);

reset role;
set local role authenticated;
set local request.jwt.claim.sub = 'b1000000-0000-4000-8000-000000000001';
select throws_ok(
  $$delete from platform_admins$$,
  '42501', null, 'not even a platform admin can edit the list over the API'
);

select * from finish();
rollback;
