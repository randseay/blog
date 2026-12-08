'use client';

import { createContext, useContext, useMemo, useState } from 'react';

interface WizardContextValue {
  /** The game has loaded, so wizard mode can be offered. */
  ready: boolean;
  setReady(ready: boolean): void;
  /** Wizard mode: the keyboard steers him. */
  controlling: boolean;
  setControlling(controlling: boolean): void;
}

const WizardContext = createContext<WizardContextValue | null>(null);

/** Shares wizard state between the header button and the game canvas. */
export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [controlling, setControlling] = useState(false);
  const value = useMemo(
    () => ({ ready, setReady, controlling, setControlling }),
    [ready, controlling],
  );
  return <WizardContext value={value}>{children}</WizardContext>;
}

export function useWizard() {
  const context = useContext(WizardContext);
  if (!context) throw new Error('useWizard must be used inside WizardProvider');
  return context;
}
