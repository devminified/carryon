// CO-309: the server-side half of "no consent, no uploads". The agent
// checks too (internal/consent), but an older binary doesn't, so every
// function that accepts session content calls this.

import type { SupabaseClient } from "npm:@supabase/supabase-js@2.119.0";
import { errorResponse } from "./http.ts";

/** Returns the response to send when the user may not upload, else null. */
export async function refuseWithoutConsent(
  admin: SupabaseClient,
  userId: string,
): Promise<Response | null> {
  const { data, error } = await admin.rpc("has_current_consent", {
    p_user_id: userId,
  });
  if (error) {
    console.error("consent lookup failed", error.code);
    return errorResponse(500, "internal_error");
  }
  if (data !== true) {
    return errorResponse(
      403,
      "consent_required",
      "Run `carryon login` to accept the current data policy.",
    );
  }
  return null;
}
