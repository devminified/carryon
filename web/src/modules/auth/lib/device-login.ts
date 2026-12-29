// Issue #62: pure helpers for the /device approval page.

export const DEVICE_CODE_COOKIE = 'carryon_device_code';

const USER_CODE_PATTERN = /^[BCDFGHJKLMNPQRSTVWXZ]{8}$/;

/** The code as the server stores it, or null if it can't be one. */
export function normalizeUserCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[^A-Z]/g, '');
  return USER_CODE_PATTERN.test(code) ? code : null;
}

// The waiting CLI's own PKCE challenge goes to Supabase's normal GitHub
// sign-in, so the auth code that comes back is one only that CLI can
// exchange.
export function deviceAuthorizeUrl(
  supabaseUrl: string,
  appOrigin: string,
  codeChallenge: string,
): string {
  const query = new URLSearchParams({
    provider: 'github',
    redirect_to: `${appOrigin}/device/callback`,
    code_challenge: codeChallenge,
    code_challenge_method: 's256',
  });
  return `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/authorize?${query.toString()}`;
}
