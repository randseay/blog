import DateTimeStamp, { formatDate } from '@components/DateTimeStamp';
import TaggedWith from '@components/TaggedWith';

export interface MetaProps {
  date: string | null;
  /** When the post last changed meaningfully, if ever. */
  edited: string | null;
  tags: string[];
}

export default function Meta({ date, edited, tags }: MetaProps) {
  return (
    <span className="flex flex-col items-start gap-x-4 gap-y-2 sm:flex-row sm:items-center">
      <DateTimeStamp date={date} />
      {edited && (
        <>
          <span className="hidden sm:flex">&bull;</span>
          <span className="text-base font-semibold sm:text-lg">
            Updated <time dateTime={edited}>{formatDate(edited)}</time>
          </span>
        </>
      )}
      <span className="hidden sm:flex">&bull;</span>
      <TaggedWith tags={tags} />
    </span>
  );
}
