import classNames from 'classnames';

interface ProseProps {
  children: React.ReactNode;
  className?: string;
}

export default function Prose({ children, className }: ProseProps) {
  return (
    <div
      className={classNames(
        'prose max-w-none sm:prose-2xl dark:prose-invert prose-headings:font-display prose-headings:font-medium prose-h1:text-balance prose-a:text-blue-500 prose-a:no-underline prose-a:hover:underline dark:prose-a:text-amber-300 prose-code:rounded-xs prose-code:px-2 prose-code:py-1 prose-code:before:content-none prose-code:after:content-none prose-inline-code:bg-gray-200/80 dark:prose-inline-code:bg-black/50',
        className,
      )}
    >
      {children}
    </div>
  );
}
