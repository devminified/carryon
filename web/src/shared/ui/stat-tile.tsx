import { cn } from 'cn';

const TONES = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
} as const;

// One number with its label, for the admin summaries (ui.md).
export function StatTile({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="border-border bg-card min-w-0 rounded-lg border p-4">
      <p className="text-muted-foreground text-xs">{label}</p>
      {value === null ? (
        // Kept at the number's height so tiles line up, but quiet.
        <p className="text-muted-foreground mt-1 text-sm leading-8">No data yet</p>
      ) : (
        <p className={cn('mt-1 text-2xl font-semibold tabular-nums', TONES[tone])}>{value}</p>
      )}
      {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
    </div>
  );
}
