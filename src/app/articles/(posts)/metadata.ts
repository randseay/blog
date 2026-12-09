import type { Metadata } from 'next';

import { pageMetadata } from '../../site';

/** The named exports every post's `content.mdx` has. */
export interface PostExports {
  title: string;
  summary: string;
  slug: string;
  author: string;
  tags: string[];
  /** `null` while it's a draft. */
  published: string | null;
  edited: string | null;
}

/** Title, summary, and article tags for a post's page and its previews. */
export function postMetadata(post: PostExports): Metadata {
  const metadata = pageMetadata({
    path: `/articles/${post.slug}`,
    title: post.title,
    description: post.summary,
    openGraph: {
      type: 'article',
      // The post's own title reads better in a card than the site suffix.
      title: post.title,
      publishedTime: post.published ?? undefined,
      modifiedTime: post.edited ?? undefined,
      authors: [post.author],
      tags: post.tags,
    },
  });
  // Drafts are reachable by URL for review, but shouldn't be indexed.
  return post.published ? metadata : { ...metadata, robots: { index: false } };
}
