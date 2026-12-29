import Image from 'next/image';
import { cn } from '@/shared/lib/cn';
import onDark from './brand/devminified-on-dark.webp';
import onLight from './brand/devminified-on-light.webp';

// Static imports, so both files are served from /_next/static, which
// proxy.ts never redirects (the login page is seen signed out). The
// hidden one is display:none, so only one "Devminified" is announced.
export function DevminifiedLogo({ className }: { className?: string }) {
  return (
    <>
      <Image
        src={onLight}
        alt="Devminified"
        unoptimized
        className={cn('h-5 w-auto dark:hidden', className)}
      />
      <Image
        src={onDark}
        alt="Devminified"
        unoptimized
        className={cn('hidden h-5 w-auto dark:block', className)}
      />
    </>
  );
}
