'use client';

import { WizardHat } from '@components/Icons';

import { useWizard } from './WizardProvider';

/** Enters wizard mode. Keyboard only for now, so hidden on touch devices. */
export default function WizardModeButton() {
  const { ready, setControlling } = useWizard();
  if (!ready) return null;

  return (
    <button
      type="button"
      // He'd only be entering the mode he's already in.
      data-wizard-ignore
      onClick={() => setControlling(true)}
      className="hidden rounded-full p-2 text-amber-600 hover:bg-gray-200 hover:text-gray-900 dark:text-blue-300 dark:hover:bg-gray-800 dark:hover:text-white pointer-fine:block"
      title="Wizard mode"
      aria-label="Enter wizard mode"
    >
      <WizardHat className="h-6 w-6" />
    </button>
  );
}
