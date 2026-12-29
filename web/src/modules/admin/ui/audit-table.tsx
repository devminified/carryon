import { EmptyState } from '@/shared/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { formatRelativeTime } from '@/shared/lib/format/date';
import type { AuditLogEntry } from '../types';

export function AuditTable({ rows }: { rows: AuditLogEntry[] }) {
  if (rows.length === 0) {
    return <EmptyState className="mt-4">No audit rows match these filters.</EmptyState>;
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
            <TableHead>When</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Actor</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Reason</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell title={row.at}>{formatRelativeTime(row.at, now)}</TableCell>
              <TableCell>{row.action}</TableCell>
              <TableCell>{row.actorLogin ?? row.actor ?? '—'}</TableCell>
              <TableCell>{row.projectName ?? '—'}</TableCell>
              <TableCell className="text-muted-foreground min-w-48 whitespace-normal">
                {row.reason ?? ''}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
