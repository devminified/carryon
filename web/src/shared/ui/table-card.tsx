import { cn } from 'cn';

// The bordered surface every data table sits in (ui.md). The table
// inside keeps its own horizontal scroll on narrow screens.
export function TableCard({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'border-border bg-card [&_thead]:bg-muted overflow-hidden rounded-lg border [&_td]:px-3 [&_th]:px-3',
        className,
      )}
      {...props}
    />
  );
}
