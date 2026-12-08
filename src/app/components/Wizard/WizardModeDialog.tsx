'use client';

import { XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef } from 'react';

interface WizardModeDialogProps {
  onClose(): void;
  /** Extra controls; the page underneath is inert, so they must live in here. */
  children?: React.ReactNode;
}

/**
 * A see-through modal for wizard mode. The native dialog makes the page inert,
 * and returns focus to the button when it closes.
 *
 * Escape is handled through `cancel`, not `close`: the effect cleanup closes
 * the dialog too, and its queued `close` event would otherwise turn wizard mode
 * right back off when React re-runs effects (Strict Mode, Fast Refresh).
 */
export default function WizardModeDialog({
  onClose,
  children,
}: WizardModeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    // Focus the dialog itself so Space and Enter don't press the close button.
    dialog.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-label="Wizard mode"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="pointer-events-none fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 ring-4 ring-amber-500/60 outline-none ring-inset backdrop:bg-transparent dark:ring-blue-300/60"
    >
      <button
        type="button"
        onClick={onClose}
        className="pointer-events-auto absolute top-4 right-4 rounded-full bg-gray-900/80 p-2 text-white hover:bg-gray-900 dark:bg-white/80 dark:text-gray-900 dark:hover:bg-white"
        aria-label="Exit wizard mode"
      >
        <XMarkIcon className="h-6 w-6 stroke-2" />
      </button>

      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-gray-900/80 px-4 py-2 text-sm whitespace-nowrap text-white dark:bg-white/80 dark:text-gray-900">
        Move with <kbd className="font-mono font-semibold">WASD</kbd> or the{' '}
        <kbd className="font-mono font-semibold">arrow keys</kbd>, and hold{' '}
        <kbd className="font-mono font-semibold">Shift</kbd> to run. Press{' '}
        <kbd className="font-mono font-semibold">E</kbd> to use whatever&apos;s
        highlighted, <kbd className="font-mono font-semibold">Esc</kbd> to exit.
      </p>
      {children}
    </dialog>
  );
}
