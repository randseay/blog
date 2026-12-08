'use client';

import WizardPortrait from './WizardPortrait';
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
      className="hidden rounded-full p-1 hover:bg-gray-200 dark:hover:bg-gray-800 pointer-fine:block"
      title="Wizard mode"
      aria-label="Enter wizard mode"
    >
      <WizardPortrait />
    </button>
  );
}
