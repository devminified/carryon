import { SidePanelSkeleton } from '@/modules/sessions/viewer/ui/side-panel-skeleton';
import { TranscriptSkeleton } from '@/modules/sessions/viewer/ui/transcript-skeleton';
import { Skeleton } from '@/shared/ui/skeleton';

// Shown only while the page's own required data (getSessionTranscript
// + getCurrentUser) is still in flight — matches the real page's
// shell so there's no layout shift once it resolves.
export default function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="border-border flex flex-col gap-3 border-b pb-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-2/3 max-w-md" />
        <Skeleton className="h-5 w-full max-w-sm" />
      </div>
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1">
          <TranscriptSkeleton />
        </div>
        <SidePanelSkeleton />
      </div>
    </div>
  );
}
