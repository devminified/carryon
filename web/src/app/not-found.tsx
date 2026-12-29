import { LogoMark } from '@/shared/ui/logo';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-xl">
        <LogoMark className="size-6" />
      </span>
      <p className="text-muted-foreground text-sm">This page could not be found.</p>
    </main>
  );
}
