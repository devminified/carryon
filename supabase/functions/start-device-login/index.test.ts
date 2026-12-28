import { assertEquals, assertMatch } from "jsr:@std/assert@1.0.19";
import { sha256Hex } from "../_shared/device-login.ts";
import { fakeDb } from "../_shared/fake-db.ts";
import { handle, MAX_PER_ADDRESS } from "./index.ts";

const challenge = "a".repeat(43);
const req = (body: unknown) =>
  new Request("http://local/functions/v1/start-device-login", {
    method: "POST",
    body: JSON.stringify(body),
  });
const env = (url?: string) => () => url;

Deno.test("rejects a challenge of the wrong shape", async () => {
  const res = await handle(req({ codeChallenge: "short", hostname: "box" }), {
    adminClient: fakeDb(() => ({})),
    getEnv: env("https://web"),
  });
  assertEquals(res.status, 400);
});

Deno.test("is unavailable without WEB_APP_URL", async () => {
  const res = await handle(
    req({ codeChallenge: challenge, hostname: "box" }),
    { adminClient: fakeDb(() => ({})), getEnv: env(undefined) },
  );
  assertEquals(res.status, 503);
});

Deno.test("refuses an address with too many pending logins", async () => {
  const res = await handle(
    req({ codeChallenge: challenge, hostname: "box" }),
    {
      adminClient: fakeDb(() => ({ count: MAX_PER_ADDRESS })),
      getEnv: env("https://web"),
    },
  );
  assertEquals(res.status, 429);
});

Deno.test("stores a hash of the secret, never the secret", async () => {
  let row: Record<string, string> = {};
  const res = await handle(
    req({ codeChallenge: challenge, hostname: "box" }),
    {
      adminClient: fakeDb((calls) => {
        const insert = calls.find((c) => c.method === "insert");
        if (insert) row = insert.args[0] as Record<string, string>;
        return { count: 0 };
      }),
      getEnv: env("https://web/"),
    },
  );
  assertEquals(res.status, 201);
  const body = await res.json();
  assertEquals(body.verificationUrl, "https://web/device");
  assertMatch(
    body.userCode,
    /^[BCDFGHJKLMNPQRSTVWXZ]{4}-[BCDFGHJKLMNPQRSTVWXZ]{4}$/,
  );
  assertEquals(row.user_code, body.userCode.replace("-", ""));
  assertEquals(row.device_secret_hash, await sha256Hex(body.deviceSecret));
});
