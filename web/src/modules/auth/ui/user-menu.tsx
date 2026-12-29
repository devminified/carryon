import { LogOut } from 'lucide-react';
import { signOut } from '../data/actions';
import type { CurrentUser } from '@/shared/lib/auth';
import { Button } from '@/shared/ui/button';

// CO-703: moved into the rail's bottom slot as an icon-sized trigger —
// one click signs out directly, no menu first. The visible identity
// text this used to show is now just a hover title; the accessible
// name stays the literal action ("Sign out", via aria-label, which
// always wins over visible content for name computation) so the
// existing e2e assertion needs no change.
export function UserMenu({ user }: { user: CurrentUser }) {
  const name = user.githubLogin ?? user.email ?? 'Signed in';
  return (
    <form action={signOut}>
      {/* Only the expanded sidebar (rail.tsx) has room for these. */}
      <p className="text-muted-foreground mb-1 hidden truncate px-2.5 text-xs md:group-data-[expanded=true]/rail:block">
        {name}
      </p>
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        aria-label="Sign out"
        title={`Signed in as ${name} · Sign out`}
        className="md:group-data-[expanded=true]/rail:w-full md:group-data-[expanded=true]/rail:justify-start md:group-data-[expanded=true]/rail:gap-2.5 md:group-data-[expanded=true]/rail:px-2.5"
      >
        <LogOut className="size-[18px]" />
        <span className="hidden md:group-data-[expanded=true]/rail:inline">Sign out</span>
      </Button>
    </form>
  );
}
