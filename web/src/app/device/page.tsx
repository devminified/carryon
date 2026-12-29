import { DeviceApproval } from '@/modules/auth/ui/device-approval';
import { requireUser } from '@/shared/lib/auth';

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
    <main className="bg-background flex min-h-screen flex-col items-center justify-center gap-6 px-4">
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
    </main>
  );
}
