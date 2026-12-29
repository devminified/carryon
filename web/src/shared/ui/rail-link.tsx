'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from './button';

// One rail icon. Client-side only so it can mark the current section.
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
      className={active ? 'bg-muted text-foreground' : 'text-muted-foreground'}
    >
      <Link href={href} aria-label={label} aria-current={active ? 'page' : undefined}>
        {children}
      </Link>
    </Button>
  );
}
