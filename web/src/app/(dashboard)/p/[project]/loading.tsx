import { SessionTableSkeleton } from '@/modules/sessions/ui/session-table-skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';

// Mirrors ProjectPage's own shape: heading, search box, the filter row
// (session-filters.tsx), then the session table.
export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Sessions" actions={<Skeleton className="h-7 w-40" />} />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10" />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-8 sm:w-32" />
          ))}
        </div>
      </div>
      <SessionTableSkeleton />
    </div>
  );
}
