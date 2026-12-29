'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from 'cn';
import { Button } from './button';

// One sidebar entry: an icon, with its label when the rail is expanded.
// Client-side only so it can mark the current section.
export function RailLink({
  href,
  label,
  section,
  children,
}: {
  href: string;
  label: string;
  // Path prefixes that count as "inside" this section, besides href.
  section: string[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = pathname === href || section.some((prefix) => pathname.startsWith(prefix));

  return (
    <Button
      asChild
      variant="ghost"
      size="icon"
      title={label}
      className={cn(
        'md:group-data-[expanded=true]/rail:w-full md:group-data-[expanded=true]/rail:justify-start md:group-data-[expanded=true]/rail:gap-2.5 md:group-data-[expanded=true]/rail:px-2.5',
        active ? 'bg-muted text-foreground' : 'text-muted-foreground',
      )}
    >
      <Link href={href} aria-label={label} aria-current={active ? 'page' : undefined}>
        {children}
        <span className="hidden md:group-data-[expanded=true]/rail:inline">{label}</span>
      </Link>
    </Button>
  );
}
