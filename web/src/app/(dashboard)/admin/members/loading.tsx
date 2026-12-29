import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { Skeleton } from '@/shared/ui/skeleton';

// Matches the page as first opened: member-project-grid.tsx's line of
// text and its cards.
export default function Loading() {
  return (
    <AdminPageShell>
      <Skeleton className="mb-3 h-5 w-72 max-w-full" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[118px] rounded-lg" />
        ))}
      </div>
    </AdminPageShell>
  );
}
