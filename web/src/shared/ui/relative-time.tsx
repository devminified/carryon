import { formatRelativeTime } from '@/shared/lib/format/date';

// "3 hours ago", with the exact time on hover. UTC, so the server and the
// browser render the same text.
export function RelativeTime({ iso, now }: { iso: string; now: Date }) {
  const exact = `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
  return (
    <time dateTime={iso} title={exact}>
      {formatRelativeTime(iso, now)}
    </time>
  );
}
