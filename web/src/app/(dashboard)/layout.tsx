import { isGlobalAdmin, requireUser } from '@/shared/lib/auth';
import { UserMenu } from '@/modules/auth/ui/user-menu';
import { AppHeader } from '@/shared/ui/app-header';
import { Rail } from '@/shared/ui/rail';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const isAdmin = await isGlobalAdmin();

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <div className="flex flex-1 flex-col md:flex-row">
        <Rail isAdmin={isAdmin} bottomSlot={<UserMenu user={user} />} />
        <main className="min-w-0 flex-1 px-4 py-5 md:px-8 md:py-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
