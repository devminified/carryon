import Link from 'next/link';
import { FolderGit2 } from 'lucide-react';
import { formatRelativeTime } from '@/shared/lib/format/date';
import type { Role } from '@/shared/constants/roles';
import { Badge } from '@/shared/ui/badge';
import type { ProjectRow, ProjectStats } from '../types';

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-foreground truncate text-sm font-medium">{value}</dd>
    </div>
  );
}

export function ProjectCard({
  project,
  stats,
  role,
  now,
}: {
  project: ProjectRow;
  stats: ProjectStats;
  role: Role | null;
  now: Date;
}) {
  return (
    <Link
      href={`/p/${project.id}`}
      className="border-border bg-card text-foreground hover:border-primary/60 flex h-full flex-col gap-4 rounded-lg border p-4 transition-colors"
    >
      <div className="flex items-start gap-3">
        <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
          <FolderGit2 aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{project.name}</p>
          <p className="text-muted-foreground truncate font-mono text-xs">{project.git_remote}</p>
        </div>
        {role && <Badge variant="outline">{role}</Badge>}
      </div>

      {(stats.live > 0 || stats.blocked > 0) && (
        <div className="flex flex-wrap gap-2">
          {stats.live > 0 && (
            <span className="bg-live/10 text-live inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium">
              <span aria-hidden="true" className="bg-live size-1.5 rounded-full" />
              {stats.live} live
            </span>
          )}
          {stats.blocked > 0 && (
            <span className="bg-destructive/10 text-destructive rounded-full px-2 py-0.5 text-xs font-medium">
              {stats.blocked} blocked
            </span>
          )}
        </div>
      )}

      <dl className="border-border mt-auto grid grid-cols-3 gap-2 border-t pt-3">
        <Stat label="Sessions" value={stats.sessions} />
        <Stat label="Members" value={stats.members} />
        <Stat
          label="Last activity"
          value={stats.lastActivityAt ? formatRelativeTime(stats.lastActivityAt, now) : '—'}
        />
      </dl>
    </Link>
  );
}
