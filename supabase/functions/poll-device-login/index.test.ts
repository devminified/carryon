import { assertEquals } from "jsr:@std/assert@1.0.19";
import { fakeDb } from "../_shared/fake-db.ts";
import { handle } from "./index.ts";

const req = () =>
  new Request("http://local/functions/v1/poll-device-login", {
    method: "POST",
    body: JSON.stringify({ deviceSecret: "s".repeat(43) }),
  });
const later = new Date(Date.now() + 60_000).toISOString();
const earlier = new Date(Date.now() - 60_000).toISOString();

async function poll(data: unknown) {
  const res = await handle(req(), { adminClient: fakeDb(() => ({ data })) });
  return await res.json();
}

Deno.test("an unknown secret reads as expired", async () => {
  assertEquals(await poll(null), { status: "expired" });
});

Deno.test("pending until approved", async () => {
  assertEquals(await poll({ auth_code: null, expires_at: later }), {
    status: "pending",
  });
});

Deno.test("hands over the auth code once approved", async () => {
  assertEquals(await poll({ auth_code: "abc", expires_at: later }), {
    status: "approved",
    authCode: "abc",
  });
});

Deno.test("never hands over an expired code", async () => {
  assertEquals(await poll({ auth_code: "abc", expires_at: earlier }), {
    status: "expired",
  });
});
