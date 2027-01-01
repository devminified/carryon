import { cn } from 'cn';

// A person's initials, with their picture on top when we have one.
export function Avatar({
  name,
  url,
  className,
}: {
  name: string;
  url?: string | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-medium uppercase',
        className,
      )}
    >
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
