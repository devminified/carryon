import { NextResponse, type NextRequest } from 'next/server';
import { DEVICE_CODE_COOKIE } from '@/modules/auth/lib/device-login';
import { callEdgeFunction } from '@/shared/lib/edge-function';

// Issue #62: where GitHub sign-in lands after "Approve". The auth code here
// belongs to the waiting CLI, which holds the only verifier that can use it,
// so it is stored for that CLI and never exchanged here.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const authCode = searchParams.get('code');
  const userCode = request.cookies.get(DEVICE_CODE_COOKIE)?.value;

  let status = 'failed';
  if (authCode && userCode) {
    try {
      await callEdgeFunction('approve-device-login', { userCode, authCode });
      status = 'approved';
    } catch (e) {
      // The error carries the function's response, never the auth code.
      console.error('device/callback: approval failed', e instanceof Error ? e.message : String(e));
    }
  }

  // A relative Location keeps the browser on the host it actually used;
  // nextUrl.origin is the server's own idea of it.
  const response = new NextResponse(null, {
    status: 303,
    headers: { location: `/device?status=${status}` },
  });
  response.cookies.delete({ name: DEVICE_CODE_COOKIE, path: '/device' });
  return response;
}
