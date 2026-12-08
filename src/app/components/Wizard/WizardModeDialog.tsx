'use client';

import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
} from '@heroicons/react/16/solid';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { Fragment, useEffect, useRef } from 'react';

import Kbd from '@components/Kbd';

import { WIZARD_MODE_BUTTON_ANCHOR } from './WizardModeButton';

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
  { keys: [[{ label: 'G' }]], action: 'Ghost' },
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
      {/* An obstacle, so he can't walk behind the bar where you can't see him. */}
      <div
        data-wizard-obstacle
        className="pointer-events-auto absolute inset-x-4 bottom-6 flex items-center justify-center gap-3 max-sm:inset-x-2 max-sm:bottom-3 max-sm:gap-2"
      >
        <ul
          aria-label="Controls"
          className="wizard-mode-surface flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl px-5 py-3 max-sm:gap-x-3 max-sm:gap-y-1 max-sm:rounded-xl max-sm:px-3 max-sm:py-2 max-sm:text-sm"
        >
          {CONTROLS.map(({ keys, action }) => (
            <li key={action} className="flex items-center gap-2 max-sm:gap-1.5">
              {keys.map((group, index) => (
                <Fragment key={group[0].label}>
                  {index > 0 && <span aria-hidden>/</span>}
                  <span className="flex gap-1">
                    {group.map(({ label, Icon }) => (
                      <Kbd
                        key={label}
                        label={Icon ? label : undefined}
                        className="max-sm:h-5 max-sm:min-w-5 max-sm:px-1 max-sm:text-xs"
                      >
                        {Icon ? (
                          <Icon
                            aria-hidden
                            className="h-3.5 w-3.5 max-sm:h-3 max-sm:w-3"
                          />
                        ) : (
                          label
                        )}
                      </Kbd>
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
          className="wizard-mode-surface shrink-0 rounded-full p-3 hover:bg-amber-200 max-sm:p-2 dark:hover:bg-blue-100"
          aria-label="Exit wizard mode"
        >
          <XMarkIcon className="h-6 w-6 stroke-2 max-sm:h-5 max-sm:w-5" />
        </button>
      </div>
      {/*
        An invisible click target exactly on the header's portrait button,
        which is inert now. Invisible so the real button (and the wizard
        walking over it) shows through; the overlay draws above his canvas.
      */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Exit wizard mode"
        style={{ positionAnchor: WIZARD_MODE_BUTTON_ANCHOR }}
        className="wizard-mode-button-twin pointer-events-auto hidden h-10 w-10 rounded-full pointer-fine:block"
      />
      {children}
    </dialog>
  );
}
