import { assertEquals } from "jsr:@std/assert@1.0.19";
import { Webhook } from "npm:standardwebhooks@1.0.0";
import { type Deps, handle } from "./index.ts";

const SECRET = "v1,whsec_dGVzdC1zZWNyZXQtdGVzdC1zZWNyZXQtdGVzdC0xMjM=";

function fakeDeps(
  env: Record<string, string>,
  isOrgMember: Deps["isOrgMember"] = () => Promise.resolve(true),
): Deps {
  return { getEnv: (name) => env[name], isOrgMember };
}

const ENV = { ALLOWED_GITHUB_ORG: "acme", SIGNUP_HOOK_SECRET: SECRET };

function signedRequest(
  provider = "github",
  userName: string | undefined = "ali",
  secret = SECRET,
): Request {
  const body = JSON.stringify({
    user: {
      app_metadata: { provider },
      user_metadata: userName ? { user_name: userName } : {},
    },
  });
  const now = new Date();
  return new Request("http://localhost/check-signup-org", {
    method: "POST",
    headers: {
      "webhook-id": "msg_1",
      "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
      "webhook-signature": new Webhook(secret.replace(/^v1,/, "")).sign(
        "msg_1",
        now,
        body,
      ),
    },
    body,
  });
}

async function allowed(res: Response): Promise<boolean> {
  assertEquals(res.status, 200);
  return (await res.json()).error === undefined;
}

Deno.test("no org configured: every signup is allowed", async () => {
  const req = new Request("http://localhost/x", { method: "POST", body: "{}" });
  assertEquals(await allowed(await handle(req, fakeDeps({}))), true);
});

Deno.test("an org member is allowed, and that org and login are checked", async () => {
  const seen: string[] = [];
  const deps = fakeDeps(ENV, (org, login) => {
    seen.push(org, login);
    return Promise.resolve(true);
  });
  assertEquals(await allowed(await handle(signedRequest(), deps)), true);
  assertEquals(seen, ["acme", "ali"]);
});

Deno.test("a non-member is rejected", async () => {
  const deps = fakeDeps(ENV, () => Promise.resolve(false));
  assertEquals(await allowed(await handle(signedRequest(), deps)), false);
});

Deno.test("an email signup claiming a member's login is rejected", async () => {
  const res = await handle(signedRequest("email", "ali"), fakeDeps(ENV));
  assertEquals(await allowed(res), false);
});

Deno.test("a GitHub user with no login is rejected", async () => {
  const res = await handle(signedRequest("github", ""), fakeDeps(ENV));
  assertEquals(await allowed(res), false);
});

Deno.test("a signature made with another secret is rejected", async () => {
  const req = signedRequest(
    "github",
    "ali",
    "v1,whsec_b3RoZXItc2VjcmV0LW90aGVyLXNlY3JldA==",
  );
  assertEquals(await allowed(await handle(req, fakeDeps(ENV))), false);
});

Deno.test("a missing hook secret rejects", async () => {
  const deps = fakeDeps({ ALLOWED_GITHUB_ORG: "acme" });
  assertEquals(await allowed(await handle(signedRequest(), deps)), false);
});

Deno.test("a GitHub failure rejects", async () => {
  const deps = fakeDeps(ENV, () => Promise.reject(new Error("503")));
  assertEquals(await allowed(await handle(signedRequest(), deps)), false);
});
