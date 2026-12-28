'use server';

import { cookies, headers } from 'next/headers';
import { callEdgeFunction, EdgeFunctionError } from '@/shared/lib/edge-function';
import { requireUser } from '@/shared/lib/auth';
import { DEVICE_CODE_COOKIE, normalizeUserCode } from '../lib/device-login';

type DeviceLogin = { hostname: string; createdAt: string; codeChallenge: string };

export type LookupState =
  { error: string } | { login: { userCode: string; hostname: string; createdAt: string } } | null;

const NOT_FOUND = 'That code is wrong, expired or already used.';

async function findDeviceLogin(userCode: string): Promise<DeviceLogin | null> {
  try {
    return await callEdgeFunction<DeviceLogin>('get-device-login', { userCode });
  } catch (e) {
    if (e instanceof EdgeFunctionError && e.status === 404) return null;
    throw e;
  }
}

export async function lookupDeviceLogin(
  _prev: LookupState,
  formData: FormData,
): Promise<LookupState> {
  await requireUser();
  const userCode = normalizeUserCode(String(formData.get('userCode') ?? ''));
  if (!userCode) return { error: NOT_FOUND };
  const login = await findDeviceLogin(userCode);
  if (!login) return { error: NOT_FOUND };
  return { login: { userCode, hostname: login.hostname, createdAt: login.createdAt } };
}

// Called only from the Approve button. The cookie is what ties the coming
// callback to this click: a sign-in link somebody else crafted arrives
// without it and approves nothing.
export async function startDeviceApproval(
  input: string,
): Promise<{ codeChallenge: string } | { error: string }> {
  await requireUser();
  const userCode = normalizeUserCode(input);
  const login = userCode ? await findDeviceLogin(userCode) : null;
  if (!userCode || !login) return { error: NOT_FOUND };

  const cookieStore = await cookies();
  cookieStore.set(DEVICE_CODE_COOKIE, userCode, {
    httpOnly: true,
    sameSite: 'lax', // sent on the top-level redirect back from sign-in
    secure: (await headers()).get('x-forwarded-proto') === 'https',
    path: '/device',
    maxAge: 600,
  });
  return { codeChallenge: login.codeChallenge };
}
