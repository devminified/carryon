// Issue #62: stores the auth code the developer's browser got back for a
// pending device login. Signed-in callers only, and only the first approval
// counts; repeating the same one is a no-op (I3).

import { z } from "npm:zod@4.6.7";
import { normalizeUserCode } from "../_shared/device-login.ts";
import { errorResponse, json } from "../_shared/http.ts";
import {
  adminClient as realAdminClient,
  requireUser as realRequireUser,
} from "../_shared/supabase.ts";

const Input = z.object({
  userCode: z.string().max(20),
  authCode: z.string().min(1).max(200),
});

export interface Deps {
  adminClient: typeof realAdminClient;
  requireUser: typeof realRequireUser;
}

const defaultDeps: Deps = {
  adminClient: realAdminClient,
  requireUser: realRequireUser,
};

export async function handle(
  req: Request,
  deps: Deps = defaultDeps,
): Promise<Response> {
  if (req.method !== "POST") {
    return errorResponse(405, "method_not_allowed");
  }
  const user = await deps.requireUser(req.headers.get("Authorization"));
  if (!user) {
    return errorResponse(401, "unauthorized");
  }

  let input: z.infer<typeof Input>;
  try {
    input = Input.parse(await req.json());
  } catch {
    return errorResponse(400, "validation_failed");
  }
  const code = normalizeUserCode(input.userCode);
  const admin = deps.adminClient();

  const { data: updated, error } = await admin
    .from("device_logins")
    .update({
      auth_code: input.authCode,
      approved_at: new Date().toISOString(),
      approved_by: user.id,
    })
    .eq("user_code", code)
    .is("auth_code", null)
    .gt("expires_at", new Date().toISOString())
    .select("id");
  if (error) {
    console.error("approve-device-login: update failed", error.code);
    return errorResponse(500, "internal_error");
  }
  if (updated.length > 0) {
    return json({ approved: true }, 200);
  }

  const { data: existing } = await admin
    .from("device_logins")
    .select("auth_code, approved_by")
    .eq("user_code", code)
    .maybeSingle();
  if (
    existing?.auth_code === input.authCode && existing.approved_by === user.id
  ) {
    return json({ approved: true }, 200);
  }
  return errorResponse(404, "not_found");
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
