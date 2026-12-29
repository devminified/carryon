import { NextResponse, type NextRequest } from 'next/server';
import { signInErrorMessage } from '@/modules/auth/lib/sign-in-error';
import { createClient } from '@/shared/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  const message = signInErrorMessage(searchParams.get('error_description'));
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(message)}`);
}
