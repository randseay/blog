import { ThemeProvider } from 'next-themes';

import { WizardProvider } from '@components/Wizard';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class">
      <WizardProvider>{children}</WizardProvider>
    </ThemeProvider>
  );
}
