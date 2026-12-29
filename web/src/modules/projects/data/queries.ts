import 'server-only';
import { createClient } from '@/shared/lib/supabase/server';
import type { ProjectRow, ProjectStats } from '../types';

// RLS ("members_can_read_their_projects") is what actually scopes this to
// the caller's own projects — no membership list computed here.
export async function listProjectsForCurrentUser(): Promise<ProjectRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return data;
}

// Returns null for both "doesn't exist" and "not a member" — RLS already
// collapses those into the same empty result, which is exactly what lets
// a caller 404 instead of leaking which project IDs are real (CO-402's
// own "non-member gets a 404, not a 403" requirement).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getProjectForCurrentUser(projectId: string): Promise<ProjectRow | null> {
  if (!UUID_RE.test(projectId)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Count-only (head) queries, so no rows are downloaded and PostgREST's
// max_rows never truncates a total. RLS scopes every one of them.
export async function getProjectStats(projectId: string): Promise<ProjectStats> {
  const supabase = await createClient();
  const sessionCount = () =>
    supabase
      .from('sessions')
      .select('id', { count: 'exact', head: true })
      .eq('project_id', projectId);

  const [sessions, live, blocked, members, latest] = await Promise.all([
    sessionCount(),
    sessionCount().eq('status', 'live'),
    sessionCount().eq('outcome', 'blocked'),
    supabase
      .from('project_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('project_id', projectId),
    supabase
      .from('sessions')
      .select('last_activity_at')
      .eq('project_id', projectId)
      .order('last_activity_at', { ascending: false })
      .limit(1),
  ]);

  for (const { error } of [sessions, live, blocked, members, latest]) {
    if (error) throw error;
  }

  return {
    sessions: sessions.count ?? 0,
    live: live.count ?? 0,
    blocked: blocked.count ?? 0,
    members: members.count ?? 0,
    lastActivityAt: latest.data?.[0]?.last_activity_at ?? null,
  };
}
