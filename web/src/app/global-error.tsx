'use client';

import { Button } from '@/shared/ui/button';
// global-error replaces the root layout, so it loads the styles itself.
import './globals.css';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p className="text-destructive text-sm">
          Something went wrong{error.digest ? ` (${error.digest})` : ''}.
        </p>
        <Button type="button" variant="outline" onClick={reset}>
          Try again
        </Button>
      </body>
    </html>
  );
}
