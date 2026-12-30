import { notFound } from 'next/navigation';
import { canManageProject, requireConsoleAccess } from '@/shared/lib/auth';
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
  const access = await requireConsoleAccess();
  const { project: projectId } = await searchParams;

  if (!projectId) {
    const allProjects = await listAllProjects(access.projectIds);
    const stats = await getAdminProjectStats(allProjects.map((p) => p.id));
    return (
      <AdminPageShell>
        <MemberProjectGrid projects={allProjects} stats={stats} />
      </AdminPageShell>
    );
  }

  if (!canManageProject(access, projectId)) notFound();

  const [projects, members] = await Promise.all([
    listProjectsForPicker(access.projectIds),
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
