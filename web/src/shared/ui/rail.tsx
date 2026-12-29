import Link from 'next/link';
import { FolderGit2, ShieldCheck } from 'lucide-react';
import { LogoMark } from './logo';
import { RailLink } from './rail-link';

// CO-703: the app's one persistent piece of global chrome, replacing
// the old single top bar. Deliberately lives in shared/ui/, not a new
// "modules/layout" domain module — folder-structure.md's own rule
// ("a module must not import another module's internals") would
// otherwise block this from hosting the real sign-out control
// directly, since that's modules/auth's internal data/actions.ts.
// `bottomSlot` is how the caller ((dashboard)/layout.tsx) composes
// that in instead — the same "pass an already-composed node down"
// pattern CO-608 already used for the session viewer's family tree.
export function Rail({
  isAdmin,
  bottomSlot,
}: {
  isAdmin: boolean;
  bottomSlot: React.ReactNode;
}) {
  return (
    <nav
      aria-label="Primary"
      className="border-border bg-background flex w-full shrink-0 items-center gap-1 border-b px-3 py-2 md:sticky md:top-0 md:h-screen md:w-14 md:flex-col md:border-r md:border-b-0 md:px-0 md:py-3.5"
    >
      <Link
        href="/"
        aria-label="Carryon"
        className="bg-primary text-primary-foreground mr-3 flex size-8 items-center justify-center rounded-lg md:mr-0 md:mb-4"
      >
        <LogoMark className="size-[18px]" />
      </Link>

      <RailLink href="/" label="Sessions" section={['/p/', '/sessions/']}>
        <FolderGit2 className="size-[18px]" />
      </RailLink>

      {/* CO-410: hidden for everyone but a global admin — a UI
          convenience only, same caveat as the old top bar's "Admin"
          link carried; requireGlobalAdmin() in every /admin page is
          the real enforcement. */}
      {isAdmin && (
        <RailLink href="/admin/projects" label="Admin" section={['/admin']}>
          <ShieldCheck className="size-[18px]" />
        </RailLink>
      )}

      <div className="flex-1" />

      {bottomSlot}
    </nav>
  );
}
