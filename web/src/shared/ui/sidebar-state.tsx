'use client';

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import { SIDEBAR_COOKIE } from '@/shared/constants/sidebar';
import { Button } from './button';

// Whether the sidebar is expanded, shared by the header's toggle and the
// rail. The choice is kept in a cookie so the server renders the right
// width first time.
const SidebarContext = createContext({ expanded: false, toggle: () => {} });

export function useSidebar() {
  return useContext(SidebarContext);
}

export function SidebarProvider({
  defaultExpanded,
  children,
}: {
  defaultExpanded: boolean;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  function toggle() {
    const next = !expanded;
    setExpanded(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? 'expanded' : 'collapsed'}; path=/; max-age=31536000; samesite=lax`;
  }

  return <SidebarContext value={{ expanded, toggle }}>{children}</SidebarContext>;
}

// Hidden on phones, where the sidebar is a horizontal bar.
export function SidebarToggle() {
  const { expanded, toggle } = useSidebar();
  const label = expanded ? 'Collapse sidebar' : 'Expand sidebar';

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      onClick={toggle}
      className="text-muted-foreground hidden md:inline-flex"
    >
      {expanded ? (
        <PanelLeftClose className="size-[18px]" />
      ) : (
        <PanelLeftOpen className="size-[18px]" />
      )}
    </Button>
  );
}
