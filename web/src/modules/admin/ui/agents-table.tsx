import { EmptyState } from '@/shared/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { formatRelativeTime } from '@/shared/lib/format/date';
import { formatBytes } from '@/shared/lib/format/bytes';
import { Badge } from '@/shared/ui/badge';
import type { HeartbeatWithLogin } from '../types';

const STATUS_LABEL: Record<HeartbeatWithLogin['status'], string> = {
  online: 'Online',
  stale: 'Stale',
  offline: 'Offline',
};

// Badge and Table are both RSC-safe (no 'use client'), so this stays a
// Server Component.
const STATUS_CLASS: Record<HeartbeatWithLogin['status'], string> = {
  online: 'bg-success/10 text-success dark:bg-success/20',
  stale: 'bg-warning/10 text-warning dark:bg-warning/20',
  offline: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
};

export function AgentsTable({ heartbeats }: { heartbeats: HeartbeatWithLogin[] }) {
  if (heartbeats.length === 0) {
    return <EmptyState className="mt-4">No agent has checked in yet.</EmptyState>;
  }

  // A Server Component renders exactly once, server-side — computing
  // `now` here (rather than defaulting inside formatRelativeTime,
  // CO-601) is always safe, never hydrated against a second instant.
  const now = new Date();

  return (
    <TableCard className="mt-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Developer</TableHead>
            <TableHead>Machine</TableHead>
            <TableHead>OS</TableHead>
            <TableHead>Version</TableHead>
            <TableHead>Last check-in</TableHead>
            <TableHead>Last upload</TableHead>
            <TableHead>Bytes behind</TableHead>
            <TableHead>Blocked sessions</TableHead>
            {/* CO-504: counts since the last heartbeat, not an all-time
              total — see internal/upload.Uploader.TakeCounts' own
              doc comment. */}
            <TableHead>Errors</TableHead>
            <TableHead>Redactions</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {heartbeats.map((h) => (
            <TableRow key={`${h.user_id}-${h.machine_id}`}>
              <TableCell>{h.login ?? h.user_id}</TableCell>
              <TableCell>{h.hostname}</TableCell>
              <TableCell>{h.os ?? '—'}</TableCell>
              <TableCell>{h.version}</TableCell>
              <TableCell title={h.last_seen_at}>
                {formatRelativeTime(h.last_seen_at, now)}
              </TableCell>
              <TableCell title={h.last_upload_at ?? undefined}>
                {h.last_upload_at ? formatRelativeTime(h.last_upload_at, now) : '—'}
              </TableCell>
              <TableCell>{formatBytes(h.bytes_behind)}</TableCell>
              <TableCell>{h.blocked_sessions}</TableCell>
              <TableCell>{h.upload_errors}</TableCell>
              <TableCell>{h.redactions_applied}</TableCell>
              <TableCell>
                <Badge className={STATUS_CLASS[h.status]}>{STATUS_LABEL[h.status]}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
