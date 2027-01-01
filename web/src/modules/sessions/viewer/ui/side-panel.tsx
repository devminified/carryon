'use client';

import { formatBytes } from '@/shared/lib/format/bytes';
import { formatRelativeTime } from '@/shared/lib/format/date';
import { useLiveNow } from '@/shared/hooks/use-live-now';
import { RelativeTime } from '@/shared/ui/relative-time';
import type { SessionTranscriptMeta } from '../types';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-foreground text-sm">{children}</dd>
    </div>
  );
}

export function SidePanel({
  session,
  familyTree,
  now: initialNow,
}: {
  session: SessionTranscriptMeta;
  // CO-608: a Server Component (family-tree-section.tsx), already
  // wrapped in its own <Suspense> by the page — passed down as an
  // already-composed slot rather than raw familyNodes/danglingParentId
  // props, so its own get-session-family fetch can stream in
  // independently of this (client) component's own render.
  familyTree: React.ReactNode;
  // CO-601: server-computed timestamp — see use-live-now.ts's own
  // comment for why this can't be computed client-side in this
  // component without risking a hydration mismatch.
  now: string;
}) {
  const now = useLiveNow(initialNow);

  return (
    <aside className="border-border flex w-full shrink-0 flex-col gap-4 border-t pt-4 lg:w-72 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
      {session.summary && (
        <div>
          <h2 className="text-muted-foreground text-xs">Summary</h2>
          <p className="text-foreground mt-1 text-sm">{session.summary}</p>
          {session.summarizedAt && (
            <p className="text-muted-foreground mt-1 text-xs">
              AI-generated · {formatRelativeTime(session.summarizedAt, now)}
            </p>
          )}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3">
        <Row label="Started">
          <RelativeTime iso={session.startedAt} now={now} />
        </Row>
        <Row label="Size">{formatBytes(session.totalBytes)}</Row>
      </dl>

      {session.filesTouched.length > 0 && (
        <div>
          <p className="text-muted-foreground text-xs">Files touched</p>
          <ul className="mt-1 flex max-h-64 flex-col gap-0.5 overflow-y-auto">
            {session.filesTouched.map((f) => (
              <li key={f} title={f} className="text-foreground truncate font-mono text-xs">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {familyTree}
    </aside>
  );
}
