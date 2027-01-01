import { buttonVariants } from '@/shared/ui/button';
import { LogoMark } from '@/shared/ui/logo';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl">
        <LogoMark className="size-6" />
      </span>
      <p className="text-muted-foreground text-sm">This page could not be found.</p>
      {/* A plain anchor: this page must work even if its scripts don't run. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={buttonVariants({ variant: 'outline' })}>
        Back to projects
      </a>
    </main>
  );
}
