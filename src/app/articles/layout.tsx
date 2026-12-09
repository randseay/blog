import type { Metadata } from 'next';

import { pageMetadata, SITE } from '../site';

/** Metadata for the articles list, which is a client component. */
export const metadata: Metadata = {
  ...pageMetadata({ path: '/articles', title: 'Articles' }),
  // Restated so posts below this layout keep the site's title suffix.
  title: { default: 'Articles', template: `%s | ${SITE.name}` },
};

export default function ArticlesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
