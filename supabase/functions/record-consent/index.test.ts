import { assertEquals } from "jsr:@std/assert@1.0.19";
import { type Deps, handle } from "./index.ts";

function fakeDeps(opts: {
  user?: unknown;
  onUpsert?: (row: unknown) => void;
}): Deps {
  return {
    requireUser: () => Promise.resolve(opts.user as never),
    callerClient: () =>
      ({
        from() {
          const query = {
            select: () => query,
            order: () => query,
            limit: () => query,
            maybeSingle: () =>
              Promise.resolve({ data: { version: 2 }, error: null }),
            upsert: (row: unknown) => {
              opts.onUpsert?.(row);
              return Promise.resolve({ error: null });
            },
          };
          return query;
        },
        // deno-lint-ignore no-explicit-any
      }) as any,
  };
}

const req = (body: unknown) =>
  new Request("http://local/functions/v1/record-consent", {
    method: "POST",
    headers: { Authorization: "Bearer token" },
    body: JSON.stringify(body),
  });

Deno.test("rejects a missing/invalid caller token", async () => {
  const res = await handle(req({ policyVersion: 2 }), fakeDeps({ user: null }));
  assertEquals(res.status, 401);
});

Deno.test("rejects a missing version", async () => {
  const res = await handle(req({}), fakeDeps({ user: { id: "u1" } }));
  assertEquals(res.status, 400);
});

Deno.test("refuses a stale version and writes nothing", async () => {
  let wrote = false;
  const res = await handle(
    req({ policyVersion: 1 }),
    fakeDeps({ user: { id: "u1" }, onUpsert: () => wrote = true }),
  );
  assertEquals(res.status, 409);
  assertEquals(wrote, false);
});

Deno.test("records the caller's own id, never one from the body", async () => {
  let row: unknown;
  const res = await handle(
    req({ policyVersion: 2, userId: "someone-else" }),
    fakeDeps({ user: { id: "u1" }, onUpsert: (r) => row = r }),
  );
  assertEquals(res.status, 200);
  assertEquals(row, { user_id: "u1", policy_version: 2 });
});
