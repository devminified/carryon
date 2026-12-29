import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { formatBytes } from '@/shared/lib/format/bytes';
import { AI_ENABLED } from '@/shared/lib/ai-enabled';
import { formatMillis, formatRate, formatSeconds } from '../lib/format-observability';
import type { ObservabilityDashboard } from '../types';

// A plain numbers-and-tables page, no charting library — CLAUDE.md's
// own "no speculative scale," applied to this admin page's own UI:
// the fleet is small enough today that a handful of real numbers
// read at a glance, same reasoning agents-table.tsx's own plain
// <table> already follows.
export function ObservabilityDashboardView({ dashboard }: { dashboard: ObservabilityDashboard }) {
  return (
    <div className="mt-4 flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="border-border bg-card rounded-lg border p-4">
          <div className="text-muted-foreground text-xs">Cloud lag (p50 / p95)</div>
          <div className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
            {formatSeconds(dashboard.lagP50Seconds)} / {formatSeconds(dashboard.lagP95Seconds)}
          </div>
        </div>
        <div className="border-border bg-card rounded-lg border p-4">
          <div className="text-muted-foreground text-xs">Fleet upload error rate</div>
          <div className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
            {formatRate(dashboard.fleetErrorRate)}
          </div>
        </div>
        {/* CO-506: these three tiles only ever show real numbers when
            an ANTHROPIC_API_KEY is configured — summarizeSession() is
            never called at all otherwise (edge-functions.md), so a
            deployment running without one (most commonly self-hosted,
            see ai-enabled.ts) would otherwise see nothing but $0.00
            and "No data yet" forever. */}
        {AI_ENABLED && (
          <>
            <div className="border-border bg-card rounded-lg border p-4">
              <div className="text-muted-foreground text-xs">
                AI cost, most recent day with usage
              </div>
              <div className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
                ${(dashboard.aiCostByDay[0]?.costUsd ?? 0).toFixed(2)}
              </div>
            </div>
            <div className="border-border bg-card rounded-lg border p-4">
              <div className="text-muted-foreground text-xs">
                Summary job latency (p50 / p95)
              </div>
              <div className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
                {formatMillis(dashboard.summarizeJobP50Ms)} /{' '}
                {formatMillis(dashboard.summarizeJobP95Ms)}
              </div>
            </div>
            <div className="border-border bg-card rounded-lg border p-4">
              <div className="text-muted-foreground text-xs">
                Summary job failure rate, last 24h
              </div>
              <div className="text-foreground mt-1 text-2xl font-semibold tabular-nums">
                {formatRate(dashboard.summarizeJobFailureRate)}
              </div>
            </div>
          </>
        )}
      </div>

      {AI_ENABLED && (
        <div>
          <h2 className="text-foreground mb-2 text-sm font-semibold">AI cost per day</h2>
          {dashboard.aiCostByDay.length === 0 ? (
            <p className="text-muted-foreground text-sm">No AI usage recorded yet.</p>
          ) : (
            <TableCard className="max-w-md">
<Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Cost (USD)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.aiCostByDay.map((d) => (
                  <TableRow key={d.date}>
                    <TableCell>{d.date}</TableCell>
                    <TableCell>${d.costUsd.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
</TableCard>
          )}
        </div>
      )}

      <div>
        <h2 className="text-foreground mb-2 text-sm font-semibold">Storage per project</h2>
        {dashboard.storageByProject.length === 0 ? (
          <p className="text-muted-foreground text-sm">No sessions recorded yet.</p>
        ) : (
          <TableCard className="max-w-md">
<Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Total bytes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dashboard.storageByProject.map((p) => (
                <TableRow key={p.projectId}>
                  <TableCell>{p.projectName}</TableCell>
                  <TableCell>{formatBytes(p.totalBytes)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
</TableCard>
        )}
      </div>
    </div>
  );
}
