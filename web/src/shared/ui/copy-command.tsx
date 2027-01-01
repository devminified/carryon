'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from 'cn';
import { Button } from './button';

// A command with a copy button. `iconOnly` is for dense places such as a
// table row, where the command itself would not fit.
export function CopyCommand({
  command,
  iconOnly = false,
  label = 'Copy command',
  className,
}: {
  command: string;
  iconOnly?: boolean;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard access can be denied (permissions, non-secure
      // context) — the command is still visible to copy by hand
    }
  }

  const Icon = copied ? Check : Copy;

  if (iconOnly) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={copy}
        aria-label={copied ? 'Copied' : label}
        title={copied ? 'Copied!' : `${label}: ${command}`}
        className={cn('text-muted-foreground', className)}
      >
        <Icon aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={copy}
      title={command}
      className={cn(
        'h-auto max-w-full shrink justify-start gap-2 px-2.5 py-1.5 font-mono text-xs',
        className,
      )}
    >
      <Icon aria-hidden="true" />
      <span className="truncate">{copied ? 'Copied!' : command}</span>
    </Button>
  );
}
