import classNames from 'classnames';

interface KbdProps {
  children: React.ReactNode;
  /** Accessible name, for keys drawn as icons. */
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

/** A keyboard key chip, like the ones in wizard mode's control bar. */
export default function Kbd({
  children,
  label,
  size = 'md',
  className,
}: KbdProps) {
  return (
    <kbd
      aria-label={label}
      className={classNames(
        'flex items-center justify-center bg-white/80 font-mono font-semibold shadow-[0_1px_0_rgb(0_0_0/0.25)]',
        {
          'h-6 min-w-6 rounded-md px-1.5 text-sm': size === 'md',
          'h-4 min-w-4 rounded px-1 text-[0.6875rem]': size === 'sm',
        },
        className,
      )}
    >
      {children}
    </kbd>
  );
}
