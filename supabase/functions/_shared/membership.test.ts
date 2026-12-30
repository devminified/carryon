import { assertEquals } from "jsr:@std/assert@1.0.19";
import { memberRole } from "./membership.ts";
import { fakePlatformAdmins } from "./test_platform_admins.ts";

function client(platformAdmin: boolean, role: string | null): never {
  return {
    from(table: string) {
      if (table === "platform_admins") return fakePlatformAdmins(platformAdmin);
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: () =>
                Promise.resolve({
                  data: role ? { role } : null,
                  error: null,
                }),
            }),
          }),
        }),
      };
    },
  } as never;
}

Deno.test("a platform admin is admin on a project they aren't a member of", async () => {
  assertEquals(await memberRole(client(true, null), "p1", "u1"), "admin");
});

Deno.test("a platform admin outranks their own project role", async () => {
  assertEquals(await memberRole(client(true, "viewer"), "p1", "u1"), "admin");
});

Deno.test("everyone else gets exactly their project role", async () => {
  assertEquals(await memberRole(client(false, "viewer"), "p1", "u1"), "viewer");
  assertEquals(await memberRole(client(false, null), "p1", "u1"), null);
});
