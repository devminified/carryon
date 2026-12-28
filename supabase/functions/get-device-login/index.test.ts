import { assertEquals } from "jsr:@std/assert@1.0.19";
import { fakeDb } from "../_shared/fake-db.ts";
import { type Deps, handle } from "./index.ts";

const req = (userCode: string) =>
  new Request("http://local/functions/v1/get-device-login", {
    method: "POST",
    headers: { Authorization: "Bearer token" },
    body: JSON.stringify({ userCode }),
  });

const deps = (user: unknown, data: unknown, seen?: unknown[]): Deps => ({
  requireUser: () => Promise.resolve(user as never),
  adminClient: fakeDb((calls) => {
    seen?.push(...calls.filter((c) => c.method === "eq").map((c) => c.args[1]));
    return { data };
  }),
});

Deno.test("requires a signed-in caller", async () => {
  assertEquals((await handle(req("BCDF-GHJK"), deps(null, null))).status, 401);
});

Deno.test("unknown code is a 404", async () => {
  const res = await handle(req("BCDF-GHJK"), deps({ id: "u1" }, null));
  assertEquals(res.status, 404);
});

Deno.test("accepts the code however it was typed", async () => {
  const seen: unknown[] = [];
  const row = { hostname: "box", created_at: "now", code_challenge: "c" };
  const res = await handle(req(" bcdf ghjk "), deps({ id: "u1" }, row, seen));
  assertEquals(res.status, 200);
  assertEquals(seen, ["BCDFGHJK"]);
});
