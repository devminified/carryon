begin;
select plan(5);

insert into device_logins (user_code, device_secret_hash, code_challenge, hostname, ip_hash, expires_at)
values ('BCDFGHJK', 'hash-old', 'c', 'old', 'ip', now() - interval '1 minute'),
       ('LMNPQRST', 'hash-new', 'c', 'new', 'ip', now() + interval '1 minute');

set local role anon;
select throws_ok('select * from device_logins', '42501', null, 'anon cannot read device logins');
set local role authenticated;
select throws_ok('select * from device_logins', '42501', null, 'a signed-in user cannot read device logins');
select throws_ok(
  $$update device_logins set auth_code = 'x'$$, '42501', null,
  'a signed-in user cannot approve directly');
select throws_ok(
  'select purge_expired_device_logins()', '42501', null,
  'the purge is not callable over the API');

reset role;
select purge_expired_device_logins();
select results_eq(
  $$select hostname from device_logins where ip_hash = 'ip'$$,
  $$values ('new')$$,
  'the purge removes only expired rows');

select * from finish();
rollback;
