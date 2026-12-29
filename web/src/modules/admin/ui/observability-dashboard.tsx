import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { TableCard } from '@/shared/ui/table-card';
import { formatBytes } from '@/shared/lib/format/bytes';
import { StatTile } from '@/shared/ui/stat-tile';
import { AI_ENABLED } from '@/shared/lib/ai-enabled';
import { formatMillis, formatRate, formatSeconds } from '../lib/format-observability';
import type { ObservabilityDashboard } from '../types';

// A plain numbers-and-tables page, no charting library — CLAUDE.md's
// own "no speculative scale," applied to this admin page's own UI:
// the fleet is small enough today that a handful of real numbers
// read at a glance, same reasoning agents-table.tsx's own plain
// <table> already follows.
export function ObservabilityDashboardView({ dashboard }: { dashboard: ObservabilityDashboard }) {
  const largest = Math.max(1, ...dashboard.storageByProject.map((p) => p.totalBytes));

  return (
    <div className="mt-4 flex flex-col gap-6">
      <section>
        <h2 className="text-foreground mb-2 text-sm font-semibold">Fleet</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatTile
            label="Cloud lag (p50 / p95)"
            value={
              dashboard.lagP50Seconds === null && dashboard.lagP95Seconds === null
                ? null
                : `${formatSeconds(dashboard.lagP50Seconds)} / ${formatSeconds(dashboard.lagP95Seconds)}`
            }
            hint="Delay between work on a laptop and its upload."
          />
          <StatTile
            label="Fleet upload error rate"
            value={dashboard.fleetErrorRate === null ? null : formatRate(dashboard.fleetErrorRate)}
            hint="Failed upload attempts reported by agents."
          />
        </div>
      </section>

      {/* CO-506: these tiles only ever show real numbers when an
          ANTHROPIC_API_KEY is configured — summarizeSession() is never
          called at all otherwise (edge-functions.md), so a deployment
          running without one (most commonly self-hosted, see
          ai-enabled.ts) would otherwise see nothing but $0.00 and
          "No data yet" forever. */}
      {AI_ENABLED && (
        <section>
          <h2 className="text-foreground mb-2 text-sm font-semibold">AI summaries</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatTile
              label="AI cost, most recent day with usage"
              value={`$${(dashboard.aiCostByDay[0]?.costUsd ?? 0).toFixed(2)}`}
              hint="Approximate, from token counts."
            />
            <StatTile
              label="Summary job latency (p50 / p95)"
              value={
                dashboard.summarizeJobP50Ms === null && dashboard.summarizeJobP95Ms === null
                  ? null
                  : `${formatMillis(dashboard.summarizeJobP50Ms)} / ${formatMillis(dashboard.summarizeJobP95Ms)}`
              }
              hint="Time taken by one summary run."
            />
            <StatTile
              label="Summary job failure rate, last 24h"
              value={
                dashboard.summarizeJobFailureRate === null
                  ? null
                  : formatRate(dashboard.summarizeJobFailureRate)
              }
              hint="Runs that gave up without a summary."
            />
          </div>
        </section>
      )}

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
                    <TableCell>
                      <div className="tabular-nums">{formatBytes(p.totalBytes)}</div>
                      <div aria-hidden="true" className="bg-muted mt-1 h-1.5 w-32 rounded-full">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${(p.totalBytes / largest) * 100}%` }}
                        />
                      </div>
                    </TableCell>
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
