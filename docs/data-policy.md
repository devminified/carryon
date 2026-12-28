# Carryon data policy

> **Draft, not yet approved.** HR and legal have to approve this page and the notice shown by
> `carryon login` before the policy is relied on (CO-309).

## What is captured

Claude Code sessions run inside repositories registered with Carryon: your prompts, Claude's
replies, tool calls and their output, and snapshots of the repository's code, including
uncommitted work. Snapshots are pushed to hidden refs on the repository's own git remote.

Common secret formats are redacted on your machine before anything is sent. Redaction matches
known patterns and file paths, so it cannot catch every secret.

The agent also sends a periodic check-in (machine name, versions, and upload counts and sizes)
with no session content.

## What is not captured

Sessions outside registered repositories.

## Who can see it

Members of the project's team: viewers and above can read transcripts, resumers and above can
pull and resume them, and admins can delete them. Anyone who is an admin of at least one project
can see every project in the admin pages. Views and pulls are recorded in an audit log.

Redacted, shortened transcript text is sent to Anthropic to write titles and summaries. Titles
and summaries may be posted to the project's Slack or Mattermost channel.

## How long it is kept

Until 90 days after the project is closed, unless a different period is set for that project. A
project that stays open keeps its sessions. An admin can delete a single session at any time.

## Accepting the policy

`carryon login` shows a notice and asks you to type `yes`. Until you do, the agent uploads
nothing; `carryon status` says so. Sessions worked on while waiting are uploaded once you accept.

## Changing the policy (maintainers)

The notice text and its version live in the `consent_policies` table. Publish a change as a new
migration that inserts the next version number; never edit an existing row. Everyone is asked
again at their next `carryon login`, and uploads stop until they accept. Update this page in the
same change.

Who has accepted the current version:

```sql
select u.email, c.accepted_at
from auth.users u
left join consents c
  on c.user_id = u.id
 and c.policy_version = (select max(version) from consent_policies);
```
