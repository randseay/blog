'use client';

import { ArrowUpIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';

import { useWizard } from '@components/Wizard';

/** Seconds before the wizard walks back in after jumping to the top. */
const JUMP_DELAY = 0.25;

/**
 * Scrolls back to the top from the bottom of any page. Smooth for people. When
 * the wizard presses it (only he can, since wizard mode makes the page inert),
 * the page jumps and he jumps away with it, then walks back in from the top.
 * Hidden when the page doesn't scroll.
 */
export default function BackToTop() {
  const { controlling, game } = useWizard();
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    function measure() {
      setScrollable(root.scrollHeight > innerHeight + 1);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      removeEventListener('resize', measure);
    };
  }, []);

  if (!scrollable) return null;

  function toTop() {
    if (controlling && game) {
      scrollTo({ top: 0, behavior: 'instant' });
      game.enter({ delay: JUMP_DELAY });
      return;
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl justify-center px-4 pb-16">
      <button
        type="button"
        onClick={toTop}
        className="flex items-center gap-2 rounded-md p-2 text-base font-semibold text-gray-800 hover:bg-gray-200 hover:text-amber-600 sm:text-lg dark:text-white dark:hover:bg-gray-800 dark:hover:text-blue-300"
      >
        <ArrowUpIcon className="h-5 w-5 stroke-2" />
        Back to top
      </button>
    </div>
  );
}
