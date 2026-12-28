// Issue #62: the CLI polls here, proving it started the login with the
// device secret it never displays. No caller JWT (verify_jwt = false).
// Safe to retry: the auth code is returned until the row expires, and
// Supabase Auth itself makes the exchange single-use.

import { z } from "npm:zod@4.6.7";
import { sha256Hex } from "../_shared/device-login.ts";
import { errorResponse, json } from "../_shared/http.ts";
import { adminClient as realAdminClient } from "../_shared/supabase.ts";

const Input = z.object({ deviceSecret: z.string().min(32).max(128) });

export interface Deps {
  adminClient: typeof realAdminClient;
}

const defaultDeps: Deps = { adminClient: realAdminClient };

export async function handle(
  req: Request,
  deps: Deps = defaultDeps,
): Promise<Response> {
  if (req.method !== "POST") {
    return errorResponse(405, "method_not_allowed");
  }

  let input: z.infer<typeof Input>;
  try {
    input = Input.parse(await req.json());
  } catch {
    return errorResponse(400, "validation_failed");
  }

  const { data, error } = await deps.adminClient()
    .from("device_logins")
    .select("auth_code, expires_at")
    .eq("device_secret_hash", await sha256Hex(input.deviceSecret))
    .maybeSingle();
  if (error) {
    console.error("poll-device-login: lookup failed", error.code);
    return errorResponse(500, "internal_error");
  }

  if (!data || Date.parse(data.expires_at) <= Date.now()) {
    return json({ status: "expired" }, 200);
  }
  if (!data.auth_code) {
    return json({ status: "pending" }, 200);
  }
  return json({ status: "approved", authCode: data.auth_code }, 200);
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
