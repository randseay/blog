import ButtonLink from '@components/ButtonLink';
import Link from 'next/link';

import Logo from '@components/Logo';
import ThemeSwitch from '@components/ThemeSwitch';
import { WizardModeButton } from '@components/Wizard';

export default function Header() {
  return (
    // Same width as `PageWrap`, so the nav lines up with the content.
    <div className="mx-auto flex w-full max-w-5xl items-center justify-between p-4">
      {/* The wizard arrives level with this, in the middle of the screen. */}
      <Link href="/" data-wizard-spawn>
        <div className="flex items-center gap-x-2">
          <div className="h-10 w-10 text-blue-400 dark:text-amber-300">
            <Logo />
          </div>

          <h1 className="text-l font-display font-light sm:text-2xl">
            Rand Seay
          </h1>
        </div>
      </Link>

      <div className="flex items-center gap-x-3 sm:gap-x-6">
        <WizardModeButton />
        <nav className="flex items-center gap-x-2">
          <ButtonLink variant="secondary" href="/about">
            About
          </ButtonLink>
          <ButtonLink variant="secondary" href="/articles">
            Articles
          </ButtonLink>
        </nav>

        <ThemeSwitch />
      </div>
    </div>
  );
}
