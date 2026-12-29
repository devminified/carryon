import { assertEquals } from "jsr:@std/assert@1.0.19";
import { fakeDb } from "../_shared/fake-db.ts";
import { type Deps, handle } from "./index.ts";

const req = () =>
  new Request("http://local/functions/v1/approve-device-login", {
    method: "POST",
    headers: { Authorization: "Bearer token" },
    body: JSON.stringify({ userCode: "BCDF-GHJK", authCode: "abc" }),
  });

// updated: the rows the guarded update matched; existing: the row re-read.
const deps = (updated: unknown[], existing: unknown = null): Deps => ({
  requireUser: () => Promise.resolve({ id: "u1" } as never),
  adminClient: fakeDb((calls) => ({
    data: calls.some((c) => c.method === "update") ? updated : existing,
  })),
});

Deno.test("requires a signed-in caller", async () => {
  const res = await handle(req(), {
    ...deps([]),
    requireUser: () => Promise.resolve(null),
  });
  assertEquals(res.status, 401);
});

Deno.test("approves a pending login", async () => {
  assertEquals((await handle(req(), deps([{ id: "d1" }]))).status, 200);
});

Deno.test("repeating the same approval succeeds", async () => {
  const res = await handle(
    req(),
    deps([], { auth_code: "abc", approved_by: "u1" }),
  );
  assertEquals(res.status, 200);
});

Deno.test("a second, different approval is refused", async () => {
  const res = await handle(
    req(),
    deps([], { auth_code: "zzz", approved_by: "u2" }),
  );
  assertEquals(res.status, 404);
});
