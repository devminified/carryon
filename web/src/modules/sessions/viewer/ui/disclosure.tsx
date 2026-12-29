'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';

// A one-line row that renders its content only once opened.
export function Disclosure({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-muted-foreground h-auto max-w-full justify-start px-1 py-0.5 text-left text-xs font-normal whitespace-normal"
      >
        {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
        <span className="min-w-0 wrap-anywhere">{label}</span>
      </Button>
      {open && <div className="border-border mt-1 border-l-2 pl-3">{children}</div>}
    </div>
  );
}
