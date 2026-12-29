import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { Skeleton } from '@/shared/ui/skeleton';

const HEADERS = [
  'Developer / machine',
  'OS',
  'Version',
  'Last check-in',
  'Last upload',
  'Bytes behind',
  'Blocked sessions',
  'Errors',
  'Redactions',
  'Status',
];

// Matches agents-table.tsx's own 10-column plain <table> (Server
// Component, no new client boundary — CO-605's own rule).
export default function Loading() {
  return (
    <AdminPageShell>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[86px] rounded-lg" />
        ))}
      </div>
      <TableCard className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              {HEADERS.map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>
                {HEADERS.map((h) => (
                  <TableCell key={h}>
                    {h === 'Status' ? (
                      <Skeleton className="h-5 w-16 rounded-full" />
                    ) : (
                      <Skeleton className="h-4 w-16" />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </AdminPageShell>
  );
}
