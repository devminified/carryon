'use client';

import Link from 'next/link';
import { ChevronLeft, GitBranch } from 'lucide-react';
import { useLiveNow } from '@/shared/hooks/use-live-now';
import { Avatar } from '@/shared/ui/avatar';
import { Badge } from '@/shared/ui/badge';
import { CopyCommand } from '@/shared/ui/copy-command';
import { RelativeTime } from '@/shared/ui/relative-time';
import { OutcomeBadge } from '../../ui/outcome-badge';
import type { SessionTranscriptMeta } from '../types';
import { RenameControl } from './rename-control';

// What the session is and how to resume it. Above the transcript, so it
// stays in reach on a phone.
export function SessionHeader({
  session,
  canRename,
  canPull,
  now: initialNow,
}: {
  session: SessionTranscriptMeta;
  // CO-405: the owner or a project admin — see the page's own
  // canRename computation. RLS is still the real enforcement for the
  // rename itself.
  canRename: boolean;
  // Resumer or admin (auth.md's role table).
  canPull: boolean;
  // CO-601: server-computed timestamp — see use-live-now.ts.
  now: string;
}) {
  const now = useLiveNow(initialNow);

  return (
    <header className="border-border flex flex-col gap-3 border-b pb-4">
      <Link
        href={`/p/${session.projectId}`}
        className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-xs"
      >
        <ChevronLeft aria-hidden="true" className="size-3.5" />
        {session.projectName}
      </Link>

      {canRename ? (
        <>
          <h1 className="sr-only">Session</h1>
          <RenameControl sessionId={session.id} title={session.title} />
        </>
      ) : (
        <h1 className="text-foreground text-xl font-semibold tracking-tight wrap-anywhere">
          {session.title ?? '(untitled session)'}
        </h1>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="inline-flex items-center gap-2">
            <Badge variant="outline">{session.status === 'live' ? 'Live' : 'Ended'}</Badge>
            <OutcomeBadge outcome={session.outcome} blockedReason={session.blockedReason} />
          </span>
          {session.ownerLogin && (
            <span className="text-foreground inline-flex items-center gap-1.5">
              <Avatar name={session.ownerLogin} className="size-5 text-[9px]" />
              {session.ownerLogin}
            </span>
          )}
          {session.branch && (
            <span className="inline-flex min-w-0 items-center gap-1 font-mono">
              <GitBranch aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{session.branch}</span>
            </span>
          )}
          <span>
            Active <RelativeTime iso={session.lastActivityAt} now={now} />
          </span>
        </div>

        {canPull ? (
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-muted-foreground shrink-0 text-xs">Resume</span>
            <CopyCommand command={`carryon pull ${session.id}`} className="min-w-0 md:max-w-sm" />
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">
            Your role can read this session but not resume it.
          </p>
        )}
      </div>
    </header>
  );
}
