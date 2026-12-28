// Issue #62: what the web app's /device page shows before the developer
// approves. Signed-in callers only; the service role reads the row because
// "whoever holds the code" isn't something RLS can express.

import { z } from "npm:zod@4.6.7";
import {
  normalizeUserCode,
  USER_CODE_LENGTH,
} from "../_shared/device-login.ts";
import { errorResponse, json } from "../_shared/http.ts";
import {
  adminClient as realAdminClient,
  requireUser as realRequireUser,
} from "../_shared/supabase.ts";

const Input = z.object({ userCode: z.string().max(20) });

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
  if (!await deps.requireUser(req.headers.get("Authorization"))) {
    return errorResponse(401, "unauthorized");
  }

  let code: string;
  try {
    code = normalizeUserCode(Input.parse(await req.json()).userCode);
  } catch {
    return errorResponse(400, "validation_failed");
  }
  if (code.length !== USER_CODE_LENGTH) {
    return errorResponse(404, "not_found");
  }

  const { data, error } = await deps.adminClient()
    .from("device_logins")
    .select("hostname, created_at, code_challenge")
    .eq("user_code", code)
    .is("auth_code", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) {
    console.error("get-device-login: lookup failed", error.code);
    return errorResponse(500, "internal_error");
  }
  if (!data) {
    return errorResponse(404, "not_found");
  }

  return json({
    hostname: data.hostname,
    createdAt: data.created_at,
    codeChallenge: data.code_challenge,
  }, 200);
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
