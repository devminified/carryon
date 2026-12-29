import { cn } from 'cn';

// A native <select> styled to match input.tsx. No 'use client', so
// Server Components (the zero-JS audit filters) can render it too. For
// Radix's richer menu use select.tsx instead.
export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        'border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 min-w-0 rounded-lg border px-2 text-sm transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}
