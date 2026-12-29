'use client';

import { FolderGit2, ShieldCheck } from 'lucide-react';
import { RailLink } from './rail-link';
import { useSidebar } from './sidebar-state';

// CO-703: the app's one persistent piece of global chrome, replacing
// the old single top bar. Deliberately lives in shared/ui/, not a new
// "modules/layout" domain module — folder-structure.md's own rule
// ("a module must not import another module's internals") would
// otherwise block this from hosting the real sign-out control
// directly, since that's modules/auth's internal data/actions.ts.
// `bottomSlot` is how the caller ((dashboard)/layout.tsx) composes
// that in instead — the same "pass an already-composed node down"
// pattern CO-608 already used for the session viewer's family tree.
//
// From md up it can expand to show labels (toggled from the header, see
// sidebar-state.tsx). Children style themselves from `data-expanded`
// (group/rail). Phones keep the horizontal bar.
export function Rail({ isAdmin, bottomSlot }: { isAdmin: boolean; bottomSlot: React.ReactNode }) {
  const { expanded } = useSidebar();

  return (
    <nav
      aria-label="Primary"
      data-expanded={expanded}
      className="group/rail border-border bg-background flex w-full shrink-0 items-center gap-1 border-b px-3 py-2 md:sticky md:top-12 md:h-[calc(100vh-3rem)] md:w-14 md:flex-col md:border-r md:border-b-0 md:px-0 md:py-3.5 md:data-[expanded=true]:w-52 md:data-[expanded=true]:items-stretch md:data-[expanded=true]:px-2"
    >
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
