-- CO-309: consents and consent_policies. A developer sees and writes only
-- their own acceptance, can't backdate or change it, and publishing a new
-- policy version invalidates the old acceptance.
begin;
select plan(10);

insert into auth.users (id, email) values
  ('c0000000-0000-0000-0000-000000000001', 'dev@test.local'),
  ('c0000000-0000-0000-0000-000000000002', 'other@test.local');

insert into consents (user_id, policy_version)
  values ('c0000000-0000-0000-0000-000000000002', 1);

set local role authenticated;
set local request.jwt.claim.sub = 'c0000000-0000-0000-0000-000000000001';

select is((select count(*) from consent_policies)::int, 1, 'a signed-in user can read the notice');
select is((select count(*) from consents)::int, 0, 'another user''s consent is invisible');
select throws_ok(
  $$insert into consents (user_id, policy_version) values ('c0000000-0000-0000-0000-000000000002', 1)$$,
  '42501', null, 'cannot accept for someone else'
);
select throws_ok(
  $$insert into consents (user_id, policy_version, accepted_at)
    values ('c0000000-0000-0000-0000-000000000001', 1, '2000-01-01')$$,
  '42501', null, 'cannot backdate an acceptance'
);
select lives_ok(
  $$insert into consents (user_id, policy_version) values ('c0000000-0000-0000-0000-000000000001', 1)$$,
  'can accept for themselves'
);
select ok((select accepted_at is not null from consents), 'the record holds user, version and timestamp');
select throws_ok($$delete from consents$$, '42501', null, 'cannot withdraw by deleting the record');
select throws_ok(
  $$insert into consent_policies (version, notice) values (2, 'x')$$,
  '42501', null, 'cannot publish a policy'
);

reset role;
select ok(has_current_consent('c0000000-0000-0000-0000-000000000001'), 'accepted version 1 is current');
insert into consent_policies (version, notice) values (2, 'new wording');
select ok(
  not has_current_consent('c0000000-0000-0000-0000-000000000001'),
  'a version bump requires accepting again'
);

select * from finish();
rollback;
