import Link from 'next/link';
import { DevminifiedLogo } from './devminified-logo';
import { Wordmark } from './logo';
import { SidebarToggle } from './sidebar-state';

// The brand bar above every dashboard screen. Its height (h-12) is what
// rail.tsx's sticky offset and the transcript's height subtract.
export function AppHeader() {
  return (
    <header className="border-border bg-background sticky top-0 z-20 flex h-12 shrink-0 items-center gap-3 border-b px-3">
      {/* px-3 centres the toggle over the collapsed rail's icons. */}
      <SidebarToggle />
      <Link href="/" aria-label="Carryon" className="text-foreground text-sm">
        <Wordmark />
      </Link>
      <span aria-hidden="true" className="bg-border h-5 w-px" />
      <DevminifiedLogo />
    </header>
  );
}
