'use client';

import {
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

function subscribeToNothing() {
  return () => {};
}

export default function ThemeSwitch() {
  // The theme is only known on the client, so render nothing during SSR and
  // hydration to avoid a mismatched icon.
  const mounted = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
  const { theme, setTheme } = useTheme();

  if (!mounted) {
    return null;
  }

  function changeTheme() {
    setTheme(
      theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark',
    );
  }

  return (
    <div className="flex items-center gap-x-2">
      <p className="hidden font-light text-gray-500 sm:block dark:text-gray-400">
        Theme
      </p>

      <button
        onClick={changeTheme}
        className="rounded-full p-2 text-amber-600 hover:bg-gray-200 hover:text-gray-900 dark:text-blue-300 dark:hover:bg-gray-800 dark:hover:text-white"
        title="Switch Theme Button"
        aria-label="Switch theme"
      >
        {theme === 'light' ? (
          <SunIcon className="h-6 w-6" />
        ) : theme === 'system' ? (
          <ComputerDesktopIcon className="h-6 w-6" />
        ) : (
          <MoonIcon className="h-6 w-6" />
        )}
      </button>
    </div>
  );
}
