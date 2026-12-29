import { cn } from 'cn';

// Every "nothing here" message looks the same (ui.md).
export function EmptyState({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'border-border text-muted-foreground rounded-lg border border-dashed px-6 py-10 text-center text-sm',
        className,
      )}
    >
      <p>{children}</p>
    </div>
  );
}
