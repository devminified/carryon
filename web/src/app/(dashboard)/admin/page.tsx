import { redirect } from 'next/navigation';
import { requireConsoleAccess } from '@/shared/lib/auth';

export default async function AdminIndexPage() {
  await requireConsoleAccess();
  redirect('/admin/projects');
}
