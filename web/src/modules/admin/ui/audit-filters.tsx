import Link from 'next/link';
import { Button, buttonVariants } from '@/shared/ui/button';
import { NativeSelect } from '@/shared/ui/native-select';
import { Input } from '@/shared/ui/input';

// A plain GET <form> — reloading the page with query params is the
// whole filter mechanism, no client JS needed (data-fetching.md:
// Server Components fetch, this page included). The CSV export link
// below carries the exact same query string, which is what makes
// "CSV export matches the filtered view" (this ticket's own testing
// point) true by construction rather than by keeping two filter
// implementations in sync.
//
// CO-604: the <select>s and <label>s here stay native, not shadcn's
// <Select>/<Label> — both of those are Radix-backed Client Components,
// and adopting them would force this whole page to become one too,
// defeating the zero-JS design above. Button and Input are both RSC-
// safe (no 'use client' in either's generated source) so those two
// swap in without that cost.
export function AuditFilters({
  actions,
  projects,
  current,
}: {
  actions: string[];
  projects: { id: string; name: string }[];
  current: {
    actorEmail?: string;
    action?: string;
    projectId?: string;
    since?: string;
    until?: string;
  };
}) {
  const exportQuery = new URLSearchParams(
    Object.fromEntries(Object.entries(current).filter(([, v]) => v !== undefined)) as Record<
      string,
      string
    >,
  ).toString();

  return (
    <form
      method="get"
      className="border-border bg-card mb-4 grid gap-3 rounded-lg border p-4 sm:flex sm:flex-wrap sm:items-end"
    >
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium">Actor email</span>
        <Input name="actorEmail" defaultValue={current.actorEmail ?? ''} className="sm:w-auto" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium">Action</span>
        <NativeSelect name="action" defaultValue={current.action ?? ''}>
          <option value="">All</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium">Project</span>
        <NativeSelect name="projectId" defaultValue={current.projectId ?? ''}>
          <option value="">All</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium">Since</span>
        <Input type="date" name="since" defaultValue={current.since ?? ''} className="sm:w-auto" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium">Until</span>
        <Input type="date" name="until" defaultValue={current.until ?? ''} className="sm:w-auto" />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Apply filters</Button>
        {Object.values(current).some(Boolean) && (
          <Link href="/admin/audit" className={buttonVariants({ variant: 'ghost' })}>
            Clear
          </Link>
        )}
      </div>
      <a
        href={`/api/admin/audit/export${exportQuery ? `?${exportQuery}` : ''}`}
        className={buttonVariants({ variant: 'outline', className: 'sm:ml-auto' })}
      >
        Export CSV
      </a>
    </form>
  );
}
