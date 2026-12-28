// Issue #62: `carryon login --device` asks for a code here. No caller JWT —
// the whole point is that this machine isn't signed in yet (config.toml's
// verify_jwt = false), so requests are capped per address and in total.

import { z } from "npm:zod@4.6.7";
import {
  POLL_INTERVAL_SECONDS,
  randomSecret,
  randomUserCode,
  sha256Hex,
} from "../_shared/device-login.ts";
import { errorResponse, json } from "../_shared/http.ts";
import { adminClient as realAdminClient } from "../_shared/supabase.ts";

export const MAX_PER_ADDRESS = 10;
export const MAX_PENDING = 500;
const LIFETIME_SECONDS = 600; // matches device_logins.expires_at's default

const Input = z.object({
  codeChallenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  hostname: z.string().min(1).max(100),
});

export interface Deps {
  adminClient: typeof realAdminClient;
  getEnv: (name: string) => string | undefined;
}

const defaultDeps: Deps = {
  adminClient: realAdminClient,
  getEnv: (name) => Deno.env.get(name),
};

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
  } catch (e) {
    return errorResponse(
      400,
      "validation_failed",
      e instanceof Error ? e.message : String(e),
    );
  }

  const webURL = deps.getEnv("WEB_APP_URL")?.replace(/\/+$/, "");
  if (!webURL) {
    return errorResponse(
      503,
      "not_configured",
      "Device login is not set up on this server (WEB_APP_URL is unset).",
    );
  }

  const admin = deps.adminClient();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const ipHash = await sha256Hex(ip);
  const now = new Date().toISOString();

  const [mine, all] = await Promise.all([
    admin.from("device_logins").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash).gt("expires_at", now),
    admin.from("device_logins").select("id", { count: "exact", head: true })
      .gt("expires_at", now),
  ]);
  if (mine.error || all.error) {
    console.error("start-device-login: count failed");
    return errorResponse(500, "internal_error");
  }
  if (
    (mine.count ?? 0) >= MAX_PER_ADDRESS || (all.count ?? 0) >= MAX_PENDING
  ) {
    return errorResponse(
      429,
      "rate_limited",
      "Too many pending device logins. Try again in a few minutes.",
    );
  }

  const userCode = randomUserCode();
  const deviceSecret = randomSecret();
  const { error } = await admin.from("device_logins").insert({
    user_code: userCode,
    device_secret_hash: await sha256Hex(deviceSecret),
    code_challenge: input.codeChallenge,
    hostname: input.hostname,
    ip_hash: ipHash,
  });
  if (error) {
    console.error("start-device-login: insert failed", error.code);
    return errorResponse(500, "internal_error");
  }

  return json({
    userCode: `${userCode.slice(0, 4)}-${userCode.slice(4)}`,
    deviceSecret,
    verificationUrl: `${webURL}/device`,
    expiresIn: LIFETIME_SECONDS,
    interval: POLL_INTERVAL_SECONDS,
  }, 201);
}

if (import.meta.main) {
  Deno.serve((req) => handle(req));
}
