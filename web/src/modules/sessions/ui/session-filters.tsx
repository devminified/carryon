'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { FileCode, LoaderCircle, Search, X } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { NativeSelect } from '@/shared/ui/native-select';
import { SESSION_OUTCOMES, SESSION_STATUSES } from '../types';

const FILTER_KEYS = ['q', 'file', 'dev', 'status', 'outcome', 'branch', 'from', 'to'];

// Shortcuts for the two questions asked most, over the same URL params
// the selects below use.
const TABS: { label: string; status: string; outcome: string }[] = [
  { label: 'All', status: '', outcome: '' },
  { label: 'Live', status: 'live', outcome: '' },
  { label: 'Blocked', status: '', outcome: 'blocked' },
];

const OPTION_LABELS: Record<string, string> = {
  live: 'Live',
  ended: 'Ended',
  done: 'Done',
  in_progress: 'In progress',
  blocked: 'Blocked',
};

export function SessionFilters({
  developers,
  branches,
}: {
  developers: string[];
  branches: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const qInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const q = searchParams.get('q') ?? '';
  const file = searchParams.get('file') ?? '';
  const status = searchParams.get('status') ?? '';
  const outcome = searchParams.get('outcome') ?? '';
  const filtered = FILTER_KEYS.some((key) => searchParams.get(key));

  // The text boxes are uncontrolled, so follow the URL when it changes
  // from elsewhere ("Clear filters", the back button).
  useEffect(() => {
    if (qInputRef.current) qInputRef.current.value = q;
    if (fileInputRef.current) fileInputRef.current.value = file;
  }, [q, file]);

  function navigate(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete('cursor'); // any filter change restarts pagination
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  function commitSearch() {
    const value = qInputRef.current?.value.trim() ?? '';
    // Leaving the box without changing it must not reload the list.
    if (value === q) return;
    // See commitFile's own comment.
    navigate(value ? { q: value, file: '' } : { q: '' });
  }

  // CO-502: a file lookup and a semantic search are two different
  // questions ("who touched this file" vs. "find a session like
  // this") — committing one clears the other rather than trying to
  // combine two independent server-side lookups into one result set.
  function commitFile() {
    const value = fileInputRef.current?.value.trim() ?? '';
    if (value === file) return;
    navigate(value ? { file: value, q: '' } : { file: '' });
  }

  return (
    <div className="flex flex-col gap-3" aria-busy={isPending}>
      <div className="relative">
        {isPending ? (
          <LoaderCircle
            aria-hidden="true"
            className="text-primary absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin"
          />
        ) : (
          <Search
            aria-hidden="true"
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
        )}
        <Input
          ref={qInputRef}
          type="search"
          aria-label="Search sessions"
          placeholder="Search sessions, e.g. “duplicate webhooks”"
          defaultValue={q}
          onKeyDown={(e) => e.key === 'Enter' && commitSearch()}
          onBlur={commitSearch}
          className="h-10 pl-9"
        />
        <span role="status" className="sr-only">
          {isPending ? 'Updating results' : ''}
        </span>
      </div>

      <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        <div
          role="group"
          aria-label="Quick filters"
          className="border-border bg-muted col-span-2 flex gap-0.5 rounded-lg border p-0.5"
        >
          {TABS.map((tab) => {
            const active = status === tab.status && outcome === tab.outcome;
            return (
              <button
                key={tab.label}
                type="button"
                aria-pressed={active}
                onClick={() => navigate({ status: tab.status, outcome: tab.outcome })}
                className={cn(
                  'focus-visible:ring-ring/50 h-6.5 flex-1 rounded-md px-3 text-xs font-medium outline-none focus-visible:ring-3 sm:flex-none',
                  active
                    ? 'bg-background text-foreground border-border border'
                    : 'text-muted-foreground hover:text-foreground border border-transparent',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <NativeSelect
          aria-label="Filter by developer"
          value={searchParams.get('dev') ?? ''}
          onChange={(e) => navigate({ dev: e.target.value })}
        >
          <option value="">All developers</option>
          {developers.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Filter by status"
          value={status}
          onChange={(e) => navigate({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {SESSION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {OPTION_LABELS[s]}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Filter by outcome"
          value={outcome}
          onChange={(e) => navigate({ outcome: e.target.value })}
        >
          <option value="">All outcomes</option>
          {SESSION_OUTCOMES.map((o) => (
            <option key={o} value={o}>
              {OPTION_LABELS[o]}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          aria-label="Filter by branch"
          value={searchParams.get('branch') ?? ''}
          onChange={(e) => navigate({ branch: e.target.value })}
        >
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </NativeSelect>

        <div className="relative col-span-2 sm:w-56">
          <FileCode
            aria-hidden="true"
            className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          />
          <Input
            ref={fileInputRef}
            type="search"
            aria-label="Filter by file touched"
            placeholder="File touched (path)"
            defaultValue={file}
            onKeyDown={(e) => e.key === 'Enter' && commitFile()}
            onBlur={commitFile}
            className="pl-8"
          />
        </div>

        <div className="col-span-2 grid grid-cols-2 gap-2 sm:flex">
          <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
            From
            <Input
              aria-label="From date"
              type="date"
              value={searchParams.get('from')?.slice(0, 10) ?? ''}
              onChange={(e) =>
                navigate({ from: e.target.value ? `${e.target.value}T00:00:00Z` : '' })
              }
              className="w-full sm:w-36"
            />
          </label>
          <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
            To
            <Input
              aria-label="To date"
              type="date"
              value={searchParams.get('to')?.slice(0, 10) ?? ''}
              onChange={(e) =>
                navigate({ to: e.target.value ? `${e.target.value}T23:59:59Z` : '' })
              }
              className="w-full sm:w-36"
            />
          </label>
        </div>

        {filtered && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])))}
            className="text-muted-foreground col-span-2"
          >
            <X aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
