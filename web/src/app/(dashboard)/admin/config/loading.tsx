import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { Skeleton } from '@/shared/ui/skeleton';

// Matches redaction-config-form.tsx: the "last updated" line, three
// section cards, then the save button.
export default function Loading() {
  return (
    <AdminPageShell>
      <div className="max-w-2xl space-y-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-48 rounded-lg" />
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-9 w-32" />
      </div>
    </AdminPageShell>
  );
}
