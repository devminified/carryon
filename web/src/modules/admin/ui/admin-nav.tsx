'use client';

import { FolderGit2, LayoutDashboard, Laptop, ScrollText, Settings2, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/admin/projects', label: 'Projects', icon: FolderGit2, platformOnly: false },
  { href: '/admin/members', label: 'Members', icon: Users, platformOnly: false },
  { href: '/admin/audit', label: 'Audit', icon: ScrollText, platformOnly: true },
  { href: '/admin/agents', label: 'Agents', icon: Laptop, platformOnly: true },
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, platformOnly: true },
  { href: '/admin/config', label: 'Config', icon: Settings2, platformOnly: true },
] as const;

export function AdminNav({ isPlatform }: { isPlatform: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin sections"
      className="border-border my-4 flex gap-1 overflow-x-auto border-b text-sm"
    >
      {TABS.filter((tab) => isPlatform || !tab.platformOnly).map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 whitespace-nowrap ${
              active
                ? 'border-primary text-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            }`}
          >
            <tab.icon aria-hidden="true" className="size-4" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
