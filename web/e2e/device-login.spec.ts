import { test, expect } from '@playwright/test';
import { signInAsSeedUser } from './auth-helpers';

// Issue #62. The GitHub leg can't be driven from here (see auth-helpers.ts),
// so this covers the page up to the redirect, and the callback's refusal.
const SUPABASE_URL = 'http://127.0.0.1:54421';
// The self-hosted CI job runs against its own stack with a different key.
const ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

async function startDeviceLogin(): Promise<string> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/start-device-login`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
    body: JSON.stringify({ codeChallenge: 'a'.repeat(43), hostname: 'e2e-box' }),
  });
  expect(res.status).toBe(201);
  return ((await res.json()) as { userCode: string }).userCode;
}

test.beforeEach(async ({ context }) => {
  await signInAsSeedUser(context, 'ali@devminified.com', 'password123');
});

test('a typed code shows the waiting machine, and Approve goes to GitHub sign-in', async ({
  page,
}) => {
  const userCode = await startDeviceLogin();
  await page.goto('/device');
  await page.getByLabel('Code shown in your terminal').fill(userCode.toLowerCase());
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('e2e-box')).toBeVisible();

  const authorize = page.waitForRequest(/\/auth\/v1\/authorize\?/);
  await page.route(/\/auth\/v1\/authorize\?/, (route) => route.abort());
  await page.getByRole('button', { name: 'Approve' }).click();
  const url = new URL((await authorize).url());
  expect(url.searchParams.get('code_challenge')).toBe('a'.repeat(43));
  expect(url.searchParams.get('redirect_to')).toContain('/device/callback');
});

test('a wrong code is refused', async ({ page }) => {
  await page.goto('/device');
  await page.getByLabel('Code shown in your terminal').fill('BBBB-BBBB');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('That code is wrong, expired or already used.')).toBeVisible();
});

test('a callback nobody clicked Approve for approves nothing', async ({ page }) => {
  await page.goto('/device/callback?code=crafted-link');
  await expect(page).toHaveURL(/\/device\?status=failed/);
});
