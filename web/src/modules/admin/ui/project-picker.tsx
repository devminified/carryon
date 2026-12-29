'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { NativeSelect } from '@/shared/ui/native-select';

export function ProjectPicker({ projects }: { projects: { id: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <NativeSelect
      aria-label="Project"
      value={searchParams.get('project') ?? ''}
      onChange={(e) => router.push(`${pathname}?project=${e.target.value}`)}
      className="w-full sm:w-64"
    >
      <option value="">Select a project…</option>
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </NativeSelect>
  );
}
