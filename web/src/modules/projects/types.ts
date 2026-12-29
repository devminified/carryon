import type { Database } from '@/shared/types/database.types';

export type ProjectRow = Database['public']['Tables']['projects']['Row'];

export type ProjectStats = {
  sessions: number;
  live: number;
  blocked: number;
  members: number;
  lastActivityAt: string | null;
};
