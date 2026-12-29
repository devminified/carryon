import { LogOut } from 'lucide-react';
import { signOut } from '../data/actions';
import type { CurrentUser } from '@/shared/lib/auth';
import { Button } from '@/shared/ui/button';

// The signed-in person and the sign-out control, in the rail's bottom
// slot. The collapsed rail and the phone bar show the avatar alone; the
// expanded rail (rail.tsx) adds the name and handle. Signing out stays one
// click, with "Sign out" as the button's accessible name.
function Avatar({ name, url }: { name: string; url: string | null }) {
  return (
    <span className="bg-muted text-muted-foreground relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-medium uppercase">
      {/* Initials sit underneath, so they show if the picture can't load. */}
      <span aria-hidden="true">{name.slice(0, 2)}</span>
      {url?.startsWith('https://') && (
        // eslint-disable-next-line @next/next/no-img-element -- a tiny remote avatar; not worth an image-optimiser allowlist
        <img
          src={url}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}

export function UserMenu({ user }: { user: CurrentUser }) {
  const name = user.fullName ?? user.githubLogin ?? user.email ?? 'Signed in';
  const handle = user.githubLogin && user.githubLogin !== name ? `@${user.githubLogin}` : null;
  const details = [handle, user.email !== name ? user.email : null].filter(Boolean);
  const summary = [name, ...details].join(' · ');

  return (
    <div className="flex flex-row-reverse items-center gap-2 md:flex-col md:group-data-[expanded=true]/rail:items-stretch">
      <form action={signOut}>
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          aria-label="Sign out"
          title="Sign out"
          className="text-muted-foreground md:group-data-[expanded=true]/rail:w-full md:group-data-[expanded=true]/rail:justify-start md:group-data-[expanded=true]/rail:gap-2.5 md:group-data-[expanded=true]/rail:px-2.5"
        >
          <LogOut className="size-[18px]" />
          <span className="hidden md:group-data-[expanded=true]/rail:inline">Sign out</span>
        </Button>
      </form>
      <div
        title={`Signed in as ${summary}`}
        className="md:group-data-[expanded=true]/rail:border-border flex min-w-0 items-center gap-2.5 md:group-data-[expanded=true]/rail:border-t md:group-data-[expanded=true]/rail:px-1 md:group-data-[expanded=true]/rail:pt-3"
      >
        <Avatar name={user.githubLogin ?? name} url={user.avatarUrl} />
        <div className="hidden min-w-0 md:group-data-[expanded=true]/rail:block">
          <p className="text-foreground truncate text-sm font-medium">{name}</p>
          {details.map((detail) => (
            <p key={detail} className="text-muted-foreground truncate text-xs">
              {detail}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
