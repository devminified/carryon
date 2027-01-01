import { getProjectStats, listProjectsForCurrentUser } from '@/modules/projects/data/queries';
import { ProjectCard } from '@/modules/projects/ui/project-card';
import { getCurrentRole, isPlatformAdmin } from '@/shared/lib/auth';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { Steps } from '@/shared/ui/steps';

export default async function OverviewPage() {
  const projects = await listProjectsForCurrentUser();

  if (projects.length === 0) {
    const platformAdmin = await isPlatformAdmin();
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Projects" />
        <EmptyState
          action={
            <Steps
              steps={[
                { text: 'Sign in on your machine.', command: 'carryon login' },
                { text: 'Add the capture hooks (once per machine).', command: 'carryon install' },
                platformAdmin
                  ? {
                      text: 'Register a repository, with its own name and git remote.',
                      command: 'carryon admin project add <name> <git-remote>',
                    }
                  : { text: 'Ask an admin to add you to your project.' },
              ]}
            />
          }
        >
          You&apos;re not a member of any project yet.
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
  // Most recently active first; projects with no sessions last.
  cards.sort((a, b) => (b.stats.lastActivityAt ?? '').localeCompare(a.stats.lastActivityAt ?? ''));
  const now = new Date();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Projects"
        description="Pick a project to browse and resume its sessions."
      />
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
