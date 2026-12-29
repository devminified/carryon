import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { AdminPageShell } from '@/modules/admin/ui/admin-page-shell';
import { Skeleton } from '@/shared/ui/skeleton';

const HEADERS = ['When', 'Action', 'Actor', 'Project', 'Reason'];

// Matches admin/audit/page.tsx: audit-filters.tsx's own row of 5
// fields + export link, then audit-table.tsx's plain <table> (a
// Server Component, no new client boundary — same reasoning this
// skeleton stays a plain <table> too, matching CO-605's own rule).
export default function Loading() {
  return (
    <AdminPageShell>
      <div className="border-border bg-card mb-4 flex flex-wrap items-end gap-3 rounded-lg border p-4">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-9 w-40" />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-9 w-28" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <Skeleton className="h-4 w-20" />
      <TableCard className="mt-2">
        <Table>
          <TableHeader>
            <TableRow>
              {HEADERS.map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 8 }).map((_, i) => (
              <TableRow key={i}>
                {HEADERS.map((h) => (
                  <TableCell key={h}>
                    <Skeleton className="h-4 w-20" />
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
