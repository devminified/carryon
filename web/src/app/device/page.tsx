import { DeviceApproval } from '@/modules/auth/ui/device-approval';
import { requireUser } from '@/shared/lib/auth';
import { DevminifiedLogo } from '@/shared/ui/devminified-logo';
import { LogoMark } from '@/shared/ui/logo';

// Per request, so the CSP nonce matches — see login/page.tsx.
export const dynamic = 'force-dynamic';

export default async function DevicePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const { status } = await searchParams;

  return (
    <main className="bg-background flex min-h-screen flex-col items-center justify-center px-4">
      <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
        <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl">
          <LogoMark className="size-6" />
        </span>
        <p className="text-muted-foreground flex items-center gap-2 text-xs">
          by <DevminifiedLogo />
        </p>
        <h1 className="text-foreground text-2xl font-semibold">Sign in another machine</h1>
        {status === 'approved' ? (
          <p className="text-foreground text-sm">Approved. Return to your terminal.</p>
        ) : (
          <>
            {status === 'failed' && (
              <p className="text-destructive text-sm">
                That sign-in was not approved. Run <code>carryon login --device</code> again.
              </p>
            )}
            <DeviceApproval account={user.githubLogin ?? user.email ?? 'your account'} />
          </>
        )}
      </div>
    </main>
  );
}
