import { CalendarIcon } from '@heroicons/react/24/outline';

/** Formats a `YYYY-MM-DD` date in local time, like "December 9, 2026". */
export function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  // Parsed as local parts; `new Date('YYYY-MM-DD')` would be UTC midnight.
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function DateTimeStamp({ date }: { date?: string | null }) {
  if (!date) {
    return null;
  }

  return (
    <div className="flex items-center gap-x-2">
      <CalendarIcon className="h-5 w-5 stroke-2" />
      <time dateTime={date} className="text-base font-semibold sm:text-xl">
        {formatDate(date)}
      </time>
    </div>
  );
}
