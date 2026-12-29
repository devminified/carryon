import { assertEquals } from "jsr:@std/assert@1.0.19";
import { type Deps, handle } from "./index.ts";

function fakeDeps(opts: { user?: unknown; consent?: unknown }): Deps {
  return {
    requireUser: () => Promise.resolve(opts.user as never),
    callerClient: () =>
      ({
        from(table: string) {
          const result = table === "consent_policies"
            ? { data: { version: 2, notice: "text" }, error: null }
            : { data: opts.consent ?? null, error: null };
          const query = {
            select: () => query,
            order: () => query,
            limit: () => query,
            eq: () => query,
            maybeSingle: () => Promise.resolve(result),
          };
          return query;
        },
        // deno-lint-ignore no-explicit-any
      }) as any,
  };
}

const req = () =>
  new Request("http://local/functions/v1/get-consent", {
    method: "POST",
    headers: { Authorization: "Bearer token" },
  });

Deno.test("rejects a missing/invalid caller token", async () => {
  const res = await handle(req(), fakeDeps({ user: null }));
  assertEquals(res.status, 401);
});

Deno.test("reports the current notice as not accepted", async () => {
  const res = await handle(req(), fakeDeps({ user: { id: "u1" } }));
  assertEquals(await res.json(), {
    policyVersion: 2,
    notice: "text",
    accepted: false,
  });
});

Deno.test("reports accepted once a row exists for the current version", async () => {
  const res = await handle(
    req(),
    fakeDeps({ user: { id: "u1" }, consent: { policy_version: 2 } }),
  );
  assertEquals((await res.json()).accepted, true);
});
