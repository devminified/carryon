// CO-309: records that the caller accepted the data notice. Runs as the
// caller, so consents' own insert policy is the enforcement. Accepting
// twice is a no-op (I3).

import { z } from "npm:zod@4.6.7";
import { errorResponse, json } from "../_shared/http.ts";
import {
  callerClient as realCallerClient,
  requireUser as realRequireUser,
} from "../_shared/supabase.ts";

const Input = z.object({
  policyVersion: z.number().int().positive(),
});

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

  let input: z.infer<typeof Input>;
  try {
    input = Input.parse(await req.json());
  } catch (e) {
    return errorResponse(
      400,
      "validation_failed",
      e instanceof Error ? e.message : String(e),
    );
  }

  const caller = deps.callerClient(authHeader!);

  const { data: policy, error: policyErr } = await caller
    .from("consent_policies")
    .select("version")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (policyErr || !policy) {
    console.error("record-consent: policy lookup failed", policyErr?.code);
    return errorResponse(500, "internal_error");
  }
  // The developer must have read the text that is current now.
  if (input.policyVersion !== policy.version) {
    return errorResponse(
      409,
      "policy_changed",
      "The data policy changed. Run `carryon login` again to read it.",
    );
  }

  const { error } = await caller
    .from("consents")
    .upsert(
      { user_id: user.id, policy_version: input.policyVersion },
      { onConflict: "user_id,policy_version", ignoreDuplicates: true },
    );
  if (error) {
    console.error("record-consent: insert failed", error.code);
    return errorResponse(500, "internal_error");
  }

  return json({ policyVersion: input.policyVersion }, 200);
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
