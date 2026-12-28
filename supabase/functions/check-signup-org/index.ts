// Issue #63: Supabase Auth's "before user created" hook — refuses to
// create an account for anyone outside the GitHub org named by
// ALLOWED_GITHUB_ORG. Unset means no restriction (local development, and
// self-hosters who haven't opted in).
//
// The caller is Supabase Auth itself, so there's no user JWT
// (config.toml's verify_jwt = false). The request is authenticated by the
// hook's own Standard Webhooks signature instead.
//
// Once the restriction is on, every failure rejects the signup: a bad
// signature, a missing secret, or GitHub being unreachable.
//
// Only new accounts pass through here. Existing accounts, and accounts
// created with the admin API, are never checked.

import { Webhook } from "npm:standardwebhooks@1.0.0";
import { z } from "npm:zod@4.6.7";
import { realIsOrgMember } from "../_shared/github.ts";
import { json } from "../_shared/http.ts";

// app_metadata is written by Supabase Auth, so a signup request can't
// forge the provider. user_metadata is only trustworthy once the
// provider is known to be GitHub: an email signup chooses its own.
const Input = z.object({
  user: z.object({
    app_metadata: z.object({ provider: z.string().max(64) }),
    user_metadata: z.object({ user_name: z.string().max(100).optional() }),
  }),
});

export interface Deps {
  getEnv: (name: string) => string | undefined;
  isOrgMember: (org: string, login: string) => Promise<boolean>;
}

const defaultDeps: Deps = {
  getEnv: (name) => Deno.env.get(name),
  isOrgMember: realIsOrgMember,
};

// The shape Supabase Auth expects from a hook that refuses: a 200 whose
// body carries the status and message to hand back to the user.
function reject(message: string): Response {
  return json({ error: { http_code: 403, message } }, 200);
}

export async function handle(
  req: Request,
  deps: Deps = defaultDeps,
): Promise<Response> {
  const org = deps.getEnv("ALLOWED_GITHUB_ORG");
  if (!org) return json({}, 200);

  const unverifiable = "Could not verify your GitHub organization. Try again.";

  let input: z.infer<typeof Input>;
  try {
    // GoTrue's secret format is "v1,whsec_<base64>"; the library wants
    // only what follows "v1,".
    const secret = deps.getEnv("SIGNUP_HOOK_SECRET")?.replace(/^v1,/, "");
    if (!secret) throw new Error("SIGNUP_HOOK_SECRET is not set");
    const payload = new Webhook(secret).verify(
      await req.text(),
      Object.fromEntries(req.headers),
    );
    input = Input.parse(payload);
  } catch (e) {
    console.error(
      "check-signup-org: request rejected",
      e instanceof Error ? e.message : String(e),
    );
    return reject(unverifiable);
  }

  const notAllowed =
    `Sign-up is limited to members of the ${org} GitHub organization.`;
  const login = input.user.user_metadata.user_name;
  if (input.user.app_metadata.provider !== "github" || !login) {
    return reject(notAllowed);
  }

  try {
    return await deps.isOrgMember(org, login)
      ? json({}, 200)
      : reject(notAllowed);
  } catch (e) {
    console.error(
      "check-signup-org: membership check failed",
      e instanceof Error ? e.message : String(e),
    );
    return reject(unverifiable);
  }
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
