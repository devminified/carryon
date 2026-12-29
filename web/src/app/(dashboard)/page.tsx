import Link from 'next/link';
import { ChevronRight, FolderGit2 } from 'lucide-react';
import { listProjectsForCurrentUser } from '@/modules/projects/data/queries';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export default async function OverviewPage() {
  const projects = await listProjectsForCurrentUser();

  if (projects.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Projects" />
        <EmptyState>
          You&apos;re not a member of any project yet. Ask an admin to add you, or register one with{' '}
          <code className="bg-muted rounded px-1 py-0.5">carryon admin project add</code>.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Projects" />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <li key={p.id}>
            <Link
              href={`/p/${p.id}`}
              className="border-border bg-card text-foreground hover:border-primary/60 hover:bg-muted flex items-center gap-3 rounded-lg border p-4 transition-colors"
            >
              <FolderGit2 aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
              <ChevronRight aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
