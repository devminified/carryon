// CO-309: the current data notice, and whether the caller has accepted
// it. Runs as the caller — RLS only shows them their own consent rows.

import { errorResponse, json } from "../_shared/http.ts";
import {
  callerClient as realCallerClient,
  requireUser as realRequireUser,
} from "../_shared/supabase.ts";

export interface Deps {
  callerClient: typeof realCallerClient;
  requireUser: typeof realRequireUser;
}

const defaultDeps: Deps = {
  callerClient: realCallerClient,
  requireUser: realRequireUser,
};

export async function handle(
  req: Request,
  deps: Deps = defaultDeps,
): Promise<Response> {
  if (req.method !== "POST") {
    return errorResponse(405, "method_not_allowed");
  }

  const authHeader = req.headers.get("Authorization");
  const user = await deps.requireUser(authHeader);
  if (!user) {
    return errorResponse(401, "unauthorized");
  }

  const caller = deps.callerClient(authHeader!);

  const { data: policy, error: policyErr } = await caller
    .from("consent_policies")
    .select("version, notice")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (policyErr || !policy) {
    console.error("get-consent: policy lookup failed", policyErr?.code);
    return errorResponse(500, "internal_error");
  }

  const { data: consent, error: consentErr } = await caller
    .from("consents")
    .select("policy_version")
    .eq("user_id", user.id)
    .eq("policy_version", policy.version)
    .maybeSingle();
  if (consentErr) {
    console.error("get-consent: consent lookup failed", consentErr.code);
    return errorResponse(500, "internal_error");
  }

  return json({
    policyVersion: policy.version,
    notice: policy.notice,
    accepted: consent !== null,
  }, 200);
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
