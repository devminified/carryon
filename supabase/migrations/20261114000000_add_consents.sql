-- CO-309: consent and policy acknowledgment.
--
-- The notice text lives here beside its version number, so a new wording
-- (and the re-prompt that goes with it) is one new migration, with no new
-- carryon binary. The highest version is the current one. Both tables are
-- append-only (I2): publish a new version, never edit an old one, so a
-- consent row always points at the exact text the developer accepted.

create table consent_policies (
  version      integer primary key check (version > 0),
  notice       text not null,
  published_at timestamptz not null default now()
);

create table consents (
  user_id        uuid not null references auth.users (id) on delete cascade,
  policy_version integer not null references consent_policies (version),
  accepted_at    timestamptz not null default now(),
  primary key (user_id, policy_version)
);

alter table consent_policies enable row level security;
alter table consents enable row level security;

-- The notice is what a developer reads before agreeing, so any signed-in
-- user can read it. Only a migration writes it.
create policy "signed_in_can_read_consent_policies" on consent_policies
  for select to authenticated
  using (true);

create policy "self_can_read_own_consents" on consents
  for select to authenticated
  using (user_id = auth.uid());

-- Nobody can accept on someone else's behalf. No update or delete policy.
create policy "self_can_accept" on consents
  for insert to authenticated
  with check (user_id = auth.uid());

revoke all on consent_policies, consents from anon, authenticated;
grant select on consent_policies to authenticated, service_role;
grant select on consents to authenticated, service_role;
-- accepted_at is left out so a caller can't backdate it.
grant insert (user_id, policy_version) on consents to authenticated;

-- The one definition of "has current consent", used by every upload
-- function. Only the service role calls it.
create or replace function has_current_consent(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from consents
    where user_id = p_user_id
      and policy_version = (select max(version) from consent_policies)
  );
$$;

revoke execute on function has_current_consent(uuid) from public;
grant execute on function has_current_consent(uuid) to service_role;

insert into consent_policies (version, notice) values (1,
'Carryon data notice

What is captured
  Claude Code sessions in company repositories registered with Carryon: your
  prompts, Claude''s replies, tool calls and their output, and snapshots of the
  repository, including uncommitted work. Common secret formats are redacted on
  your machine before anything is sent. Redaction cannot catch every secret.
  Redacted, shortened text is sent to Anthropic to write titles and summaries.

What is not captured
  Anything outside registered company repositories.

Who can see it
  Members of the project''s team. Admins can see every project.

How long it is kept
  Until 90 days after the project is closed, unless a different period is set
  for that project. An admin can delete a session sooner.

Full policy
  https://github.com/devminified/carryon/blob/main/docs/data-policy.md');
