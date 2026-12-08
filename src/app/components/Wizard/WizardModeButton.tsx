'use client';

import WizardPortrait from './WizardPortrait';
import { useWizard } from './WizardProvider';

/** Lets the overlay pin its exit twin exactly on top of this button. */
export const WIZARD_MODE_BUTTON_ANCHOR = '--wizard-mode-button';

/**
 * Toggles wizard mode. In wizard mode the page is inert, so clicks land on a
 * twin of this button in the overlay; the wizard himself can still press this
 * one. Keyboard only for now, so hidden on touch devices.
 */
export default function WizardModeButton() {
  const { ready, controlling, setControlling } = useWizard();
  if (!ready) return null;

  return (
    <button
      type="button"
      onClick={() => setControlling(!controlling)}
      aria-pressed={controlling}
      style={{ anchorName: WIZARD_MODE_BUTTON_ANCHOR }}
      className="wizard-mode-button hidden rounded-full p-1 hover:bg-gray-200 dark:hover:bg-gray-800 pointer-fine:block"
      title="Wizard mode"
      aria-label="Wizard mode"
    >
      <WizardPortrait />
    </button>
  );
}
