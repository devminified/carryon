import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/shared/lib/supabase/server';
import { roleAtLeast, type Role } from '@/shared/constants/roles';

export type CurrentUser = {
  id: string;
  email: string | null;
  githubLogin: string | null;
  // Both come from the GitHub profile and are absent for other accounts.
  fullName: string | null;
  avatarUrl: string | null;
};

// getUser() (not getSession()) — it re-verifies the JWT against Supabase
// Auth's server rather than trusting whatever the cookie claims.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  const meta = data.user.user_metadata as Record<string, unknown> | undefined;
  const text = (key: string) => {
    const value = meta?.[key];
    return typeof value === 'string' && value !== '' ? value : null;
  };
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    githubLogin: text('user_name'),
    fullName: text('full_name') ?? text('name'),
    avatarUrl: text('avatar_url'),
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}

// CO-405: a non-redirecting counterpart to requireRole, for pages a
// viewer may still see (the session list, the session viewer) where
// the caller's actual role only decides whether to show an admin-only
// control (the pin toggle) or an owner-or-admin one (rename) — not
// whether the page itself loads. Same "UI convenience, not the
// security boundary" caveat as requireRole: the real enforcement for
// any write this drives is RLS (admins_can_update_sessions /
// owner_can_update_their_sessions), not this read.
export async function getCurrentRole(projectId: string): Promise<Role | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (await isPlatformAdmin()) return 'admin';
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('project_members')
    .select('role')
    .eq('project_id', projectId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (error || !data) return null;
  return data.role;
}

// Whether the current user is on the platform_admins list: admin of
// every project, and the only one who sees fleet-wide pages. Asked
// through the caller's own client, so the database answers it.
export async function isPlatformAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('is_platform_admin');
  return !error && data === true;
}

// What the current user may manage in /admin. A null projectIds means
// every project (platform admin); otherwise only the projects they are
// an admin of. Null overall means the console isn't theirs at all.
export type ConsoleAccess = {
  user: CurrentUser;
  isPlatform: boolean;
  projectIds: string[] | null;
};

export async function getConsoleAccess(): Promise<ConsoleAccess | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (await isPlatformAdmin()) return { user, isPlatform: true, projectIds: null };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('user_id', user.id)
    .eq('role', 'admin');
  if (error || !data || data.length === 0) return null;
  return { user, isPlatform: false, projectIds: data.map((r) => r.project_id) };
}

export function canManageProject(access: ConsoleAccess, projectId: string): boolean {
  return access.projectIds === null || access.projectIds.includes(projectId);
}

// The two gates below are the authorization check in front of the
// admin pages' service-role reads and writes, so every page and Server
// Action calls one of them. notFound() rather than a redirect: a 404
// reveals nothing about whether the page exists.
export async function requireConsoleAccess(): Promise<ConsoleAccess> {
  await requireUser();
  const access = await getConsoleAccess();
  if (!access) {
    notFound();
  }
  return access;
}

export async function requirePlatformAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!(await isPlatformAdmin())) {
    notFound();
  }
  return user;
}

// Application-layer convenience only (auth.md) — RLS's has_role() is the
// actual security boundary. This exists to drive UI decisions and fail
// fast with a clear redirect, not to replace a missing RLS policy.
export async function requireRole(
  projectId: string,
  minRole: Role,
): Promise<{ userId: string; role: Role }> {
  const user = await requireUser();
  if (await isPlatformAdmin()) return { userId: user.id, role: 'admin' };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('project_members')
    .select('role')
    .eq('project_id', projectId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !data || !roleAtLeast(data.role, minRole)) {
    redirect('/');
  }
  return { userId: user.id, role: data.role };
}
