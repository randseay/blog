'use client';

import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
} from '@heroicons/react/16/solid';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { Fragment, useEffect, useRef } from 'react';

interface WizardModeDialogProps {
  onClose(): void;
  /** Extra controls; the page underneath is inert, so they must live in here. */
  children?: React.ReactNode;
}

interface Key {
  label: string;
  /** Drawn instead of the label. Font arrow glyphs vary wildly in size. */
  Icon?: typeof ArrowUpIcon;
}

/** Each inner array is one way to do the action; they're joined with "/". */
const CONTROLS: { keys: Key[][]; action: string }[] = [
  {
    keys: [
      [{ label: 'WASD' }],
      [
        { label: 'Left', Icon: ArrowLeftIcon },
        { label: 'Up', Icon: ArrowUpIcon },
        { label: 'Down', Icon: ArrowDownIcon },
        { label: 'Right', Icon: ArrowRightIcon },
      ],
    ],
    action: 'Move',
  },
  { keys: [[{ label: 'Shift' }]], action: 'Run' },
  { keys: [[{ label: 'E' }]], action: 'Use' },
  { keys: [[{ label: 'Esc' }]], action: 'Exit' },
];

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
      className="wizard-mode-frame pointer-events-none fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 outline-none backdrop:bg-transparent"
    >
      <div className="pointer-events-auto absolute inset-x-4 bottom-6 flex items-center justify-center gap-3">
        <ul
          aria-label="Controls"
          className="wizard-mode-glow flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl bg-wizard-bar px-5 py-3 text-gray-900 dark:bg-blue-200"
        >
          {CONTROLS.map(({ keys, action }) => (
            <li key={action} className="flex items-center gap-2">
              {keys.map((group, index) => (
                <Fragment key={group[0].label}>
                  {index > 0 && <span aria-hidden>/</span>}
                  <span className="flex gap-1">
                    {group.map(({ label, Icon }) => (
                      <kbd
                        key={label}
                        aria-label={Icon ? label : undefined}
                        className="flex h-6 min-w-6 items-center justify-center rounded-md bg-white/80 px-1.5 font-mono text-sm font-semibold shadow-[0_1px_0_rgb(0_0_0/0.25)]"
                      >
                        {Icon ? (
                          <Icon aria-hidden className="h-3.5 w-3.5" />
                        ) : (
                          label
                        )}
                      </kbd>
                    ))}
                  </span>
                </Fragment>
              ))}
              <span>{action}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onClose}
          className="wizard-mode-glow shrink-0 rounded-full bg-wizard-bar p-3 text-gray-900 hover:bg-amber-200 dark:bg-blue-200 dark:hover:bg-blue-100"
          aria-label="Exit wizard mode"
        >
          <XMarkIcon className="h-6 w-6 stroke-2" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
