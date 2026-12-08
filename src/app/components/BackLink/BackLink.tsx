import { ArrowLeftIcon } from '@heroicons/react/24/outline';

import ButtonLink from '@components/ButtonLink';

interface BackLinkProps {
  href: string;
  children: React.ReactNode;
}

/** The "← Back Home" style link at the top of interior pages. */
export default function BackLink({ href, children }: BackLinkProps) {
  return (
    <ButtonLink href={href} variant="secondary" className="gap-2">
      <ArrowLeftIcon className="h-5 w-5 stroke-2" />
      {children}
    </ButtonLink>
  );
}
