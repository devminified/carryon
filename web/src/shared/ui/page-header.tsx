import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

// The one heading block every dashboard screen starts with (ui.md).
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="text-muted-foreground hover:text-foreground mb-1 inline-flex items-center gap-1 text-xs"
          >
            <ChevronLeft aria-hidden="true" className="size-3.5" />
            {back.label}
          </Link>
        )}
        <h1 className="text-foreground text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
