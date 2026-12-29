import { EmptyState } from '@/shared/ui/empty-state';
import { requireGlobalAdmin } from '@/shared/lib/auth';
import { getAdminProjectStats, listAllProjects } from '@/modules/admin/data/queries';
import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { RegisterProjectForm } from '@/modules/admin/ui/register-project-form';
import { ProjectRow } from '@/modules/admin/ui/project-row';

export default async function AdminProjectsPage() {
  await requireGlobalAdmin();
  const projects = await listAllProjects();
  const stats = await getAdminProjectStats(projects.map((p) => p.id));
  const now = new Date();

  return (
    <AdminPageShell>
      <RegisterProjectForm />
      <ul className="space-y-2">
        {projects.map((project) => {
          const projectStats = stats.get(project.id);
          return (
            projectStats && (
              <ProjectRow key={project.id} project={project} stats={projectStats} now={now} />
            )
          );
        })}
        {projects.length === 0 && (
          <li>
            <EmptyState>No projects registered yet.</EmptyState>
          </li>
        )}
      </ul>
    </AdminPageShell>
  );
}
