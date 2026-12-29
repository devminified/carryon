# Authentication & Authorization

## Two different auth flows, one provider

Both surfaces go through **Supabase Auth's GitHub provider** — there's no separate Carryon-owned identity system, no custom token-exchange Edge Function, and no second auth path to keep in sync.

- **CLI / agent (laptop):** `carryon login` is a **loopback-redirect PKCE flow** (`internal/auth`), not GitHub's own device flow — Supabase Auth's GitHub sign-in is browser-redirect only, with no native device-flow support (confirmed against a live instance; see CO-103's history for why the ticket's original "device flow" wording didn't fit). The CLI starts a local HTTP server on an OS-assigned `127.0.0.1` port, opens the browser to `{SUPABASE_URL}/auth/v1/authorize?provider=github&redirect_to=<loopback>&code_challenge=...`, and on redirect exchanges the code for a session (`POST /auth/v1/token?grant_type=pkce`). The refresh token goes in the OS keychain (`zalando/go-keyring`, service `carryon`), falling back to a `0600` file at `~/.carryon/credentials` on headless Linux with no Secret Service. Access tokens last 1 hour; Supabase Auth itself rotates the refresh token on every use with reuse detection (`enable_refresh_token_rotation = true` in `supabase/config.toml` — this is stock Supabase behavior, not something Carryon implements).
- **Web app:** Supabase Auth, same GitHub provider, browser-redirect PKCE via `@supabase/ssr`'s cookie-based session handling. Set up in `web/src/shared/lib/supabase/`; middleware refreshes sessions on every request, same as the directory default.

**`carryon login --device` (issue #62)** is the same PKCE sign-in for a machine with no browser, relayed through the web app — a device-flow-*shaped* UX, not GitHub's device flow:

1. The CLI makes the PKCE pair and sends only the challenge to `start-device-login`, which returns a short code, a device secret and `{WEB_APP_URL}/device`.
2. On any device, the signed-in developer types the code, checks the machine name and clicks Approve. That sets an httpOnly cookie and sends the browser to Supabase Auth's normal GitHub sign-in with the CLI's challenge, returning to `/device/callback`.
3. The callback (which does nothing without that cookie) stores the auth code with `approve-device-login`.
4. The CLI polls `poll-device-login`, then exchanges the code with its verifier for a session of its own.

No access or refresh token is ever stored server-side. A pending login lasts 10 minutes and takes one approval. The GitHub step has to finish within about 5 minutes of clicking Approve (Supabase Auth's own limit). Each cloud project needs `WEB_APP_URL` set and `{WEB_APP_URL}/device/callback` allowed under Auth's redirect URLs; if it isn't allowed, sign-in silently returns to the Site URL instead.

Never invent a third auth path (an API key, a shared secret) for either surface — both must go through Supabase Auth's GitHub provider so role sync (below) stays correct.

## GitHub OAuth App setup (external, one-time)

Supabase Auth's GitHub provider needs a GitHub OAuth App — create one under the `devminified` org (GitHub → Settings → Developer settings → OAuth Apps):

- **Authorization callback URL:** `{SUPABASE_URL}/auth/v1/callback` — Supabase's own callback, not Carryon's. For local dev this is `http://127.0.0.1:54421/auth/v1/callback`; for `carryon-staging`/`carryon-prod` it's each project's real URL.
- Put the Client ID and Secret in `SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID` / `SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET` (see `.env.example`) for local dev, and in each cloud project's Auth provider settings for staging/production.
- `supabase/config.toml`'s `auth.additional_redirect_urls` includes `http://127.0.0.1:**` — verified against a live local instance that Supabase Auth's redirect-URL allowlist does support this wildcard (despite the config comment saying "exact URLs"), which is what lets the CLI's loopback server use a different random port on every run without reconfiguring anything.

**Restricting signups to one GitHub org (issue #63).** Supabase Auth's "before user created" hook calls the `check-signup-org` Edge Function, which rejects a new account unless it comes from GitHub and belongs to the org in `ALLOWED_GITHUB_ORG`. Unset means no restriction. Membership is read with the GitHub App below. Once set, every failure rejects the signup. Accounts that already exist, and accounts made with the admin API, are never checked.

To turn it on in a cloud project (the deploy workflows don't push auth config):

1. Set the `GITHUB_APP_*` secrets (below) and `ALLOWED_GITHUB_ORG`.
2. In the dashboard, under Authentication → Hooks, add a "Before user created" HTTPS hook pointing at `{SUPABASE_URL}/functions/v1/check-signup-org`, and generate its secret.
3. Set that same value as `SIGNUP_HOOK_SECRET`.

The self-hosted stack doesn't support this yet: its pinned GoTrue (v2.174.0) accepts the hook's configuration but never calls it from signup.

## GitHub App setup (external, one-time, CO-303)

A **GitHub App**, separate from the OAuth App above — the OAuth App is what a developer signs into Carryon with; this App is what `sync-github-teams` uses to read `team_viewer`/`team_resumer`/`team_admin` membership via the GitHub API, under its own installation token rather than any one user's session. Create it under the `devminified` org (GitHub → Settings → Developer settings → GitHub Apps → New GitHub App), install it on the org, and:

- **Permissions:** `Members: Read-only` (organization permission) is enough — it only ever lists team members, never writes anything back to GitHub.
- Generate a private key (PEM) for the App; note the App ID and the installation ID (`Settings → Installed GitHub Apps`, the numeric ID in the installation's URL).
- Put all three in `GITHUB_APP_ID` / `GITHUB_APP_PRIVATE_KEY` / `GITHUB_APP_INSTALLATION_ID` (see `supabase/functions/.env.example`) — `supabase secrets set` for staging/production, `supabase/functions/.env` (gitignored) for local dev.
- Each project's `team_viewer`/`team_resumer`/`team_admin` columns store the team's **stable numeric ID**, never its slug (`GET /orgs/{org}/teams/{slug}` once, to read off its `id`) — `_shared/github.ts` only ever queries `/teams/{id}/members`, so a later team rename changes nothing.

`sync-github-teams` itself has no caller JWT to verify (it's called by a `pg_cron` job, not a user) — it checks a shared `x-cron-secret` header instead. That secret lives in two places that don't talk to each other automatically: the function's own `CRON_SECRET` secret, and a Supabase Vault secret named `sync_github_teams_cron_secret` the cron job reads from. **A human has to make them match** — see the migration's own comment (`supabase/migrations/20261108020000_add_github_team_sync.sql`) for the one-time `vault.update_secret` call.

## Roles

Per-project, **mirrored from GitHub team membership** (`sync-github-teams` Edge Function, every 15 minutes), not set ad hoc in the app:

| Role | Sees session list | Reads transcripts | Pulls/resumes | Deletes |
| --- | --- | --- | --- | --- |
| `viewer` | Yes | Yes | No | No |
| `resumer` | Yes | Yes | Yes | No |
| `admin` | Yes | Yes | Yes | Yes, with a reason in `audit_log` |

Leaving the GitHub team removes access on the next sync — don't add a separate "revoke access" UI action that only touches `project_members` without also considering the sync job will re-grant it.

`project_members.source` (CO-303) distinguishes a GitHub-derived row (`'sync'`) from an admin's own direct action (`'manual'`) — `sync-github-teams` only ever writes or removes `'sync'` rows, so a manual override always survives the next sync. If a project has none of `team_viewer`/`team_resumer`/`team_admin` set, the sync job skips it entirely (membership stays 100% manual, same as before this ticket) — setting at least one team column is what opts a project into GitHub-driven membership at all.

## Global admin — the `/admin` console (CO-410)

There is no separate global-admin role or table. "Global admin" means **admin of at least one project** (`is_any_project_admin()`, `database-rls.md`) — matching CLAUDE.md's "project/CTO admins doing access review": in practice every project admin is Devminified staff running the whole client fleet, not an untrusted multi-tenant customer. Any authenticated user can also become a *brand-new* project's first admin by registering it (`register-project`, CO-104 — deliberately has no admin check at all, since there's no existing project to check a role against yet); what a non-admin can't do is see or manage the *existing* fleet.

Once inside, every `/admin` page reads and writes **every** project's data, not just ones the signed-in admin happens to be a direct member of — via the service-role client (`createAdminClient()`), after `requireGlobalAdmin()` (below) has already run. This is architecture.md's case (b) widened on purpose: per-project RLS (`has_role()`) has no way to express "an admin of project A may also manage project B," and that's exactly what the admin console needs. See `supabase/migrations/20261109040000_add_admin_pages.sql`'s own comment for the full reasoning.

**The 404 gotcha, found the hard way (CO-410):** calling `notFound()` from inside a Server Component — a page, or a layout wrapping one — renders the real not-found UI, but once this app's `(dashboard)/loading.tsx` lets the response start streaming, the HTTP status has already committed to 200 and can't be changed afterward (same root cause CO-402/CO-403's own `proxy.ts` comment already documented for `/p/[project]` and `/sessions/[id]`, rediscovered independently for `/admin`). **The real 404 status for `/admin/*` comes from `proxy.ts`**, which checks `is_any_project_admin()`-equivalent itself and returns a raw 404 `NextResponse` before the page ever renders. Every `/admin` page's own `requireGlobalAdmin()` call is still real, necessary defence in depth (and the actual authorization boundary for a direct Server Action call, which proxy.ts doesn't intercept) — it just can't be the thing that makes the HTTP status code correct. Any *new* route that needs a genuine 404 (not just 404-looking content) must add its own check to `proxy.ts`, the same way.

## Reading the current user / role

Always use the helper, never call Supabase directly in app code:

```ts
import { getCurrentUser, requireRole } from '@/shared/lib/auth';
```

```ts
// in a Server Action
import { requireRole } from '@/shared/lib/auth';

export async function deleteSession(sessionId: string) {
  await requireRole(sessionId, 'admin'); // defence in depth; RLS is the actual enforcement
  // ...
}
```

Application-layer checks (`requireRole`, hiding a "Delete" button) are a UX optimization and a defence-in-depth check, never the actual security boundary — that's `has_role()` in RLS (`database-rls.md`). A Server Action without a matching RLS policy is a bug, not a convenience.

`isGlobalAdmin()`/`requireGlobalAdmin()` are the same pattern for the global-admin question above — `isGlobalAdmin()` for a UI decision (hide/show the "Admin" nav link), `requireGlobalAdmin()` at the top of every `/admin` page and the audit CSV export route for the real authorization check. Unlike `requireRole`'s `redirect('/')`, this one calls `notFound()` (this ticket's own "non-admins get a 404" testing point) — but see the `proxy.ts` gotcha above for why that alone isn't the thing that makes the *status code* a real 404.

## `internal/auth` package shape

One shared token provider, used by both the CLI and the agent — per CO-103's requirement that there's a single source of truth for "am I logged in, and what's my current access token":

- `auth.Provider.AccessToken(ctx)` — returns a valid access token, transparently refreshing (and re-storing the rotated refresh token) if the cached one is within `refreshSkew` (2 minutes) of expiry. Returns `auth.ErrNotLoggedIn` if nothing is stored, or if a refresh is rejected (revoked, replayed, or an admin revoked the device) — callers never see a raw 401 from Supabase, just the one typed sentinel.
- `auth.Provider.Login(ctx)` — the full loopback+PKCE flow in one call.
- `auth.Provider.Logout()` — clears both the keyring and the file-fallback.
- `auth.Provider.CurrentUser(ctx)` — who's logged in (`carryon login` shows this and asks before replacing an existing session; `carryon status`, CO-113, will use it too).

Internals are deliberately split for testability: `pkce.go` (verifier/challenge generation), `client.go` (the raw Supabase Auth HTTP calls — every claim about the endpoint shape is verified against a live local instance, not assumed from docs), `loopback.go` (the local callback server, usable standalone in tests without a real browser), `store.go` (keyring-with-file-fallback, backend-swappable for tests), `login.go`/`provider.go` (composition). `login.go`'s `openBrowserFunc` is a package var specifically so tests can simulate "the user approved in their browser" without launching one.
