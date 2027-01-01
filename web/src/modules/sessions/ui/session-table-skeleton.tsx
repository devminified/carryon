import { Skeleton } from '@/shared/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';

// Mirrors session-table.tsx's own column set and row shape cell-for-
// cell (loading.md's own rule), so swapping this out for the real
// table never shifts layout.
const HEADERS = [
  { label: 'Session', className: '', bar: 'h-4 w-48' },
  { label: 'Developer', className: 'hidden sm:table-cell', bar: 'h-6 w-20' },
  { label: 'Branch', className: 'hidden md:table-cell', bar: 'h-4 w-24' },
  { label: 'State', className: '', bar: 'h-5 w-24 rounded-full' },
  { label: 'Last activity', className: '', bar: 'h-4 w-20' },
  { label: 'Size', className: 'hidden xl:table-cell', bar: 'h-4 w-12' },
];

export function SessionTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <TableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-6" aria-label="Pinned" />
            {HEADERS.map((h) => (
              <TableHead key={h.label} className={h.className}>
                {h.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, i) => (
            <TableRow key={i}>
              <TableCell>
                <Skeleton className="size-4" />
              </TableCell>
              {HEADERS.map((h) => (
                <TableCell key={h.label} className={h.className}>
                  <Skeleton className={h.bar} />
                  {h.label === 'Session' && <Skeleton className="mt-1.5 h-3 w-32" />}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableCard>
  );
}
