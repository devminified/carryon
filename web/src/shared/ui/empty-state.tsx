import { cn } from 'cn';

// Every "nothing here" message looks the same (ui.md).
export function EmptyState({
  className,
  children,
  action,
}: {
  className?: string;
  children: React.ReactNode;
  // What to do about it: a button, a link or getting-started steps.
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'border-border text-muted-foreground flex flex-col items-center gap-4 rounded-lg border border-dashed px-6 py-10 text-center text-sm',
        className,
      )}
    >
      <p>{children}</p>
      {action}
    </div>
  );
}
