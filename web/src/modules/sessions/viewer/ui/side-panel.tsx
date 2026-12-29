'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatBytes } from '@/shared/lib/format/bytes';
import { formatRelativeTime } from '@/shared/lib/format/date';
import { useLiveNow } from '@/shared/hooks/use-live-now';
import { Button } from '@/shared/ui/button';
import { OutcomeBadge } from '../../ui/outcome-badge';
import { RenameControl } from './rename-control';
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
  canRename,
  now: initialNow,
}: {
  session: SessionTranscriptMeta;
  // CO-608: a Server Component (family-tree-section.tsx), already
  // wrapped in its own <Suspense> by the page — passed down as an
  // already-composed slot rather than raw familyNodes/danglingParentId
  // props, so its own get-session-family fetch can stream in
  // independently of this (client) component's own render.
  familyTree: React.ReactNode;
  // CO-405: the owner or a project admin — see the page's own
  // canRename computation. RLS is still the real enforcement for the
  // rename itself.
  canRename: boolean;
  // CO-601: server-computed timestamp — see use-live-now.ts's own
  // comment for why this can't be computed client-side in this
  // component without risking a hydration mismatch.
  now: string;
}) {
  const [copied, setCopied] = useState(false);
  const pullCommand = `carryon pull ${session.id}`;
  const now = useLiveNow(initialNow);

  async function copyPullCommand() {
    try {
      await navigator.clipboard.writeText(pullCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard access can be denied (permissions, non-secure
      // context) — the command is still visible to copy by hand
    }
  }

  return (
    <aside className="border-border flex w-full shrink-0 flex-col gap-4 border-t pt-4 lg:w-72 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
      <div>
        {canRename ? (
          <RenameControl sessionId={session.id} title={session.title} />
        ) : (
          <h2 className="text-foreground text-sm font-semibold">
            {session.title ?? '(untitled session)'}
          </h2>
        )}
        {session.summary && (
          <>
            <p className="text-muted-foreground mt-1 text-sm">{session.summary}</p>
            {session.summarizedAt && (
              <p className="text-muted-foreground mt-1 text-xs">
                AI-generated · {formatRelativeTime(session.summarizedAt, now)}
              </p>
            )}
          </>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <Row label="Developer">{session.ownerLogin ?? '—'}</Row>
        <Row label="Branch">{session.branch ?? '—'}</Row>
        <Row label="Status">{session.status}</Row>
        <Row label="Outcome">
          {session.outcome
            ? <OutcomeBadge outcome={session.outcome} blockedReason={session.blockedReason} />
            : '—'}
        </Row>
        <Row label="Last activity">{formatRelativeTime(session.lastActivityAt, now)}</Row>
        <Row label="Size">{formatBytes(session.totalBytes)}</Row>
      </dl>

      {session.filesTouched.length > 0 && (
        <div>
          <p className="text-muted-foreground text-xs">Files touched</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {session.filesTouched.map((f) => (
              <li key={f} title={f} className="text-foreground truncate font-mono text-xs">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}

      {familyTree}

      <div>
        <p className="text-muted-foreground mb-1 text-xs">Resume this session</p>
        <Button
          type="button"
          variant="outline"
          onClick={copyPullCommand}
          className="h-auto w-full justify-start gap-2 px-2 py-1.5 font-mono text-xs"
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span className="truncate">{copied ? 'Copied!' : pullCommand}</span>
        </Button>
      </div>
    </aside>
  );
}
