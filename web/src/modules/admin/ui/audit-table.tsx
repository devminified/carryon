import { Badge } from '@/shared/ui/badge';
import { EmptyState } from '@/shared/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { formatRelativeTime } from '@/shared/lib/format/date';
import type { AuditLogEntry } from '../types';

export function AuditTable({ rows, limit }: { rows: AuditLogEntry[]; limit: number }) {
  if (rows.length === 0) {
    return <EmptyState className="mt-4">No audit rows match these filters.</EmptyState>;
  }

  // A Server Component renders exactly once, server-side — computing
  // `now` here (rather than defaulting inside formatRelativeTime,
  // CO-601) is always safe, never hydrated against a second instant.
  const now = new Date();

  return (
    <>
      <p className="text-muted-foreground text-xs">
        {rows.length >= limit
          ? `Showing the latest ${limit} entries. Narrow the filters to see older ones.`
          : `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`}
      </p>
      <TableCard className="mt-2">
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
                <TableCell title={row.at}>
                  <div>{formatRelativeTime(row.at, now)}</div>
                  <div className="text-muted-foreground text-xs tabular-nums">
                    {new Date(row.at).toISOString().slice(0, 16).replace('T', ' ')} UTC
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="font-mono">
                    {row.action}
                  </Badge>
                </TableCell>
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
    </>
  );
}
