import { EmptyState } from '@/shared/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { RelativeTime } from '@/shared/ui/relative-time';
import { formatBytes } from '@/shared/lib/format/bytes';
import { Badge } from '@/shared/ui/badge';
import { StatTile } from '@/shared/ui/stat-tile';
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
  // `now` here (rather than defaulting inside RelativeTime,
  // CO-601) is always safe, never hydrated against a second instant.
  const now = new Date();
  const count = (status: HeartbeatWithLogin['status']) =>
    heartbeats.filter((h) => h.status === status).length;
  const blocked = heartbeats.reduce((sum, h) => sum + h.blocked_sessions, 0);
  const errors = heartbeats.reduce((sum, h) => sum + h.upload_errors, 0);
  const stale = count('stale');
  const offline = count('offline');

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Machines" value={heartbeats.length} />
        <StatTile label="Online" value={count('online')} tone="success" />
        <StatTile label="Stale" value={stale} tone={stale > 0 ? 'warning' : 'default'} />
        <StatTile label="Offline" value={offline} tone={offline > 0 ? 'destructive' : 'default'} />
        <StatTile
          label="Blocked sessions"
          value={blocked}
          tone={blocked > 0 ? 'destructive' : 'default'}
        />
        <StatTile label="Upload errors" value={errors} tone={errors > 0 ? 'warning' : 'default'} />
      </div>
      <TableCard className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Developer / machine</TableHead>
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
                <TableCell>
                  <div className="text-foreground font-medium">{h.login ?? h.user_id}</div>
                  <div className="text-muted-foreground font-mono text-xs">{h.hostname}</div>
                </TableCell>
                <TableCell>{h.os ?? '—'}</TableCell>
                <TableCell>{h.version}</TableCell>
                <TableCell>
                  <RelativeTime iso={h.last_seen_at} now={now} />
                </TableCell>
                <TableCell>
                  {h.last_upload_at ? <RelativeTime iso={h.last_upload_at} now={now} /> : '—'}
                </TableCell>
                <TableCell>{formatBytes(h.bytes_behind)}</TableCell>
                <TableCell
                  className={h.blocked_sessions > 0 ? 'text-destructive font-medium' : undefined}
                >
                  {h.blocked_sessions}
                </TableCell>
                <TableCell className={h.upload_errors > 0 ? 'text-warning font-medium' : undefined}>
                  {h.upload_errors}
                </TableCell>
                <TableCell>{h.redactions_applied}</TableCell>
                <TableCell>
                  <Badge className={STATUS_CLASS[h.status]}>{STATUS_LABEL[h.status]}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </>
  );
}
