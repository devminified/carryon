import { ChevronDown, FolderGit2 } from 'lucide-react';
import { formatRelativeTime } from '@/shared/lib/format/date';
import { Badge } from '@/shared/ui/badge';
import type { AdminProjectStats, ProjectWithSettings } from '../types';
import { ProjectSettingsForm } from './project-settings-form';

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col md:w-24">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground truncate text-sm font-medium tabular-nums">{value}</span>
    </span>
  );
}

function tags(project: ProjectWithSettings): string[] {
  return [
    project.slackWebhookUrl && 'Slack',
    project.mattermostWebhookUrl && 'Mattermost',
    project.notifyDigest && 'Digest',
    (project.team_viewer ?? project.team_resumer ?? project.team_admin) !== null && 'GitHub teams',
    project.bucket && 'Dedicated bucket',
  ].filter((tag): tag is string => typeof tag === 'string' && tag !== '');
}

export function ProjectRow({
  project,
  stats,
  now,
  canEditBucket,
}: {
  project: ProjectWithSettings;
  stats: AdminProjectStats;
  now: Date;
  canEditBucket: boolean;
}) {
  return (
    <li className="border-border bg-card rounded-lg border">
      <details className="group">
        <summary className="hover:bg-muted flex cursor-pointer list-none flex-col gap-3 rounded-lg p-4 md:flex-row md:items-center [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 items-start gap-3">
            <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
              <FolderGit2 aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-semibold break-all">{project.name}</span>
                {project.closed_at !== null && <Badge variant="destructive">Closed</Badge>}
                {tags(project).map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </span>
              <span className="text-muted-foreground block font-mono text-xs break-all">
                {project.git_remote}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180 md:hidden"
            />
          </span>
          <span className="grid grid-cols-3 gap-3 md:flex">
            <Stat label="Members" value={stats.members} />
            <Stat label="Sessions" value={stats.sessions} />
            <Stat
              label="Last activity"
              value={stats.lastActivityAt ? formatRelativeTime(stats.lastActivityAt, now) : '—'}
            />
          </span>
          <ChevronDown
            aria-hidden="true"
            className="text-muted-foreground hidden size-4 shrink-0 transition-transform group-open:rotate-180 md:block"
          />
        </summary>
        <div className="border-border border-t px-4 pb-4">
          <ProjectSettingsForm project={project} canEditBucket={canEditBucket} />
        </div>
      </details>
    </li>
  );
}
