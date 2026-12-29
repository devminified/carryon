import { getProjectStats, listProjectsForCurrentUser } from '@/modules/projects/data/queries';
import { ProjectCard } from '@/modules/projects/ui/project-card';
import { getCurrentRole } from '@/shared/lib/auth';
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

  const cards = await Promise.all(
    projects.map(async (project) => {
      const [stats, role] = await Promise.all([
        getProjectStats(project.id),
        getCurrentRole(project.id),
      ]);
      return { project, stats, role };
    }),
  );
  const now = new Date();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Projects" />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ project, stats, role }) => (
          <li key={project.id}>
            <ProjectCard project={project} stats={stats} role={role} now={now} />
          </li>
        ))}
      </ul>
    </div>
  );
}
