import { EmptyState } from '@/shared/ui/empty-state';
import { requireGlobalAdmin } from '@/shared/lib/auth';
import { listAllProjects } from '@/modules/admin/data/queries';
import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { RegisterProjectForm } from '@/modules/admin/ui/register-project-form';
import { ProjectSettingsForm } from '@/modules/admin/ui/project-settings-form';

export default async function AdminProjectsPage() {
  await requireGlobalAdmin();
  const projects = await listAllProjects();

  return (
    <AdminPageShell>
      <RegisterProjectForm />
      <ul className="space-y-2">
        {projects.map((project) => (
          <li key={project.id} className="border-border bg-card rounded-lg border">
            <details>
              <summary className="hover:bg-muted flex cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-4 py-3">
                <span className="font-medium">{project.name}</span>
                <span className="text-muted-foreground text-xs break-all">{project.git_remote}</span>
              </summary>
              <div className="border-border border-t px-4 pb-4">
                <ProjectSettingsForm project={project} />
              </div>
            </details>
          </li>
        ))}
        {projects.length === 0 && (
          <li>
            <EmptyState>No projects registered yet.</EmptyState>
          </li>
        )}
      </ul>
    </AdminPageShell>
  );
}
