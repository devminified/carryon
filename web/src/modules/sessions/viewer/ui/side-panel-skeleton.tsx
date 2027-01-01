import { Skeleton } from '@/shared/ui/skeleton';
import { FamilyTreeSkeleton } from './family-tree-skeleton';

const DL_LABELS = ['Started', 'Size'];

// Mirrors side-panel.tsx: summary lines, the two metadata cells and the
// fork-history section.
export function SidePanelSkeleton() {
  return (
    <aside className="border-border flex w-full shrink-0 flex-col gap-4 border-t pt-4 lg:w-72 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
      <div>
        <Skeleton className="h-3 w-16" />
        <Skeleton className="mt-2 h-4 w-full" />
        <Skeleton className="mt-1 h-4 w-3/4" />
      </div>

      <dl className="grid grid-cols-2 gap-3">
        {DL_LABELS.map((label) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-muted-foreground text-xs">{label}</dt>
            <dd>
              <Skeleton className="h-4 w-24" />
            </dd>
          </div>
        ))}
      </dl>

      <FamilyTreeSkeleton />
    </aside>
  );
}
