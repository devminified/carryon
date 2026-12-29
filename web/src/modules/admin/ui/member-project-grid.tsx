import { FolderGit2 } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/shared/ui/empty-state';
import type { AdminProjectStats, ProjectRow } from '../types';

export function MemberProjectGrid({
  projects,
  stats,
}: {
  projects: Pick<ProjectRow, 'id' | 'name' | 'git_remote'>[];
  stats: Map<string, AdminProjectStats>;
}) {
  if (projects.length === 0) {
    return <EmptyState>No projects registered yet.</EmptyState>;
  }

  return (
    <div>
      <p className="text-muted-foreground mb-3 text-sm">
        Pick a project to view and manage its members.
      </p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <li key={project.id} className="min-w-0">
            <Link
              href={`/admin/members?project=${project.id}`}
              className="border-border bg-card hover:border-primary/60 flex h-full flex-col gap-4 rounded-lg border p-4 transition-colors"
            >
              <span className="flex items-start gap-3">
                <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md">
                  <FolderGit2 aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="text-foreground block truncate text-sm font-semibold">
                    {project.name}
                  </span>
                  <span className="text-muted-foreground block truncate font-mono text-xs">
                    {project.git_remote}
                  </span>
                </span>
              </span>
              <span className="border-border text-muted-foreground flex gap-4 border-t pt-3 text-xs">
                <span>
                  <span className="text-foreground text-sm font-medium tabular-nums">
                    {stats.get(project.id)?.members ?? 0}
                  </span>{' '}
                  {stats.get(project.id)?.members === 1 ? 'member' : 'members'}
                </span>
                <span>
                  <span className="text-foreground text-sm font-medium tabular-nums">
                    {stats.get(project.id)?.admins ?? 0}
                  </span>{' '}
                  {stats.get(project.id)?.admins === 1 ? 'admin' : 'admins'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
