-- Issue #62: `carryon login --device`.
--
-- One row per pending device login. The CLI keeps the PKCE verifier and the
-- device secret; this table holds only the challenge, a hash of the secret,
-- and (once approved) an auth code that is useless without the verifier. No
-- access or refresh token is ever stored.

create table device_logins (
  id                 uuid primary key default gen_random_uuid(),
  user_code          text not null unique,
  device_secret_hash text not null unique,
  code_challenge     text not null,
  hostname           text not null,
  ip_hash            text not null,
  created_at         timestamptz not null default now(),
  expires_at         timestamptz not null default now() + interval '10 minutes',
  approved_at        timestamptz,
  approved_by        uuid references auth.users (id) on delete cascade,
  auth_code          text
);

create index device_logins_ip_created_idx on device_logins (ip_hash, created_at);

-- No policies: who may see a row is "whoever holds its code or secret",
-- which RLS can't express, so only the device-login Edge Functions (service
-- role) touch this table.
alter table device_logins enable row level security;
revoke all on device_logins from anon, authenticated;
grant select, insert, update, delete on device_logins to service_role;

create extension if not exists pg_cron schema extensions;

create or replace function purge_expired_device_logins()
returns void
language sql
security definer
set search_path = public
as $$
  delete from device_logins where expires_at < now();
$$;

revoke execute on function purge_expired_device_logins() from public;

select cron.schedule(
  'purge-expired-device-logins',
  '*/15 * * * *',
  'select purge_expired_device_logins();'
);
