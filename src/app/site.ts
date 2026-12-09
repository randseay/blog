import type { Metadata } from 'next';

/** Facts about the site that metadata, previews, and the feed share. */
export const SITE = {
  url: 'https://randseay.com',
  name: 'Rand Seay',
  description:
    'Husband, father, and software engineer who loves collaborating in the space where engineering meets design.',
  locale: 'en_US',
} as const;

/** The feed, advertised on every page so readers can find it. */
const FEED = { 'application/rss+xml': '/rss' };

/**
 * Per-page `alternates` and `openGraph`. Next replaces these objects instead
 * of merging them with the layout's, so every page builds them here to keep
 * the shared fields.
 */
export function pageMetadata({
  path,
  title,
  description = SITE.description,
  openGraph,
}: {
  path: string;
  title?: string;
  description?: string;
  openGraph?: Metadata['openGraph'];
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path, types: FEED },
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      locale: SITE.locale,
      url: path,
      title: title ? `${title} | ${SITE.name}` : SITE.name,
      description,
      ...openGraph,
    },
  };
}
