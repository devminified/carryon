import { requireGlobalAdmin } from '@/shared/lib/auth';
import {
  getAdminProjectStats,
  listAllProjects,
  listMembersForProject,
  listProjectsForPicker,
} from '@/modules/admin/data/queries';
import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { MemberProjectGrid } from '@/modules/admin/ui/member-project-grid';
import { ProjectPicker } from '@/modules/admin/ui/project-picker';
import { MembersTable } from '@/modules/admin/ui/members-table';
import { AddMemberForm } from '@/modules/admin/ui/add-member-form';

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  await requireGlobalAdmin();
  const { project: projectId } = await searchParams;

  if (!projectId) {
    const allProjects = await listAllProjects();
    const stats = await getAdminProjectStats(allProjects.map((p) => p.id));
    return (
      <AdminPageShell>
        <MemberProjectGrid projects={allProjects} stats={stats} />
      </AdminPageShell>
    );
  }

  const [projects, members] = await Promise.all([
    listProjectsForPicker(),
    listMembersForProject(projectId),
  ]);

  return (
    <AdminPageShell>
      <ProjectPicker projects={projects} />
      <MembersTable members={members} />
      <AddMemberForm projectId={projectId} />
    </AdminPageShell>
  );
}
