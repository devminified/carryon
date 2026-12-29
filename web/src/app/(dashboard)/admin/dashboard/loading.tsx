import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { AI_ENABLED } from '@/shared/lib/ai-enabled';
import { Skeleton } from '@/shared/ui/skeleton';

// Matches observability-dashboard.tsx's own grouped tiles + two small
// tables — the AI-cost/summary-job tiles and table only ever show at
// all when AI_ENABLED (a build-time constant, safe to check here
// synchronously, same as the real component does).
export default function Loading() {
  return (
    <AdminPageShell>
      <div className="mt-4 flex flex-col gap-6">
        {(AI_ENABLED ? [2, 3] : [2]).map((tiles) => (
          <div key={tiles}>
            <Skeleton className="mb-2 h-4 w-24" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: tiles }).map((_, i) => (
                <Skeleton key={i} className="h-[106px] rounded-lg" />
              ))}
            </div>
          </div>
        ))}

        {AI_ENABLED && (
          <div>
            <Skeleton className="mb-2 h-4 w-28" />
            <Skeleton className="h-24 w-full max-w-md" />
          </div>
        )}

        <div>
          <Skeleton className="mb-2 h-4 w-40" />
          <Skeleton className="h-24 w-full max-w-md" />
        </div>
      </div>
    </AdminPageShell>
  );
}
