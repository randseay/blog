import * as GravityWellOfSuccessContent from '@articles/(posts)/gravity-well-of-success/content.mdx';
import GravityWellOfSuccessPost from '@articles/(posts)/gravity-well-of-success/content.mdx';
import * as IBuiltAPixelArtWizardContent from '@articles/(posts)/i-built-a-pixel-art-wizard/content.mdx';
import IBuiltAPixelArtWizardPost from '@articles/(posts)/i-built-a-pixel-art-wizard/content.mdx';
import * as ConnectionCapitalContent from '@articles/(posts)/connection-capital/content.mdx';
import ConnectionCapitalPost from '@articles/(posts)/connection-capital/content.mdx';
import * as HowIBuiltMyBlogContent from '@articles/(posts)/how-i-built-my-blog/content.mdx';
import HowIBuiltMyBlogPost from '@articles/(posts)/how-i-built-my-blog/content.mdx';
import * as InfiniteScrollContent from '@articles/(posts)/react-infinite-scroll/content.mdx';
import InfiniteScrollPost from '@articles/(posts)/react-infinite-scroll/content.mdx';
import { infiniteScrollFiles } from '@articles/(posts)/react-infinite-scroll/files';

export const posts = [
  {
    title: GravityWellOfSuccessContent?.title,
    published: GravityWellOfSuccessContent?.published,
    edited: GravityWellOfSuccessContent?.edited,
    author: GravityWellOfSuccessContent?.author,
    link: `/articles/${GravityWellOfSuccessContent?.slug}`,
    tags: GravityWellOfSuccessContent?.tags.toSorted((a, b) =>
      a.localeCompare(b),
    ),
    summary: GravityWellOfSuccessContent?.summary,
    emoji: GravityWellOfSuccessContent?.emoji,
    content: GravityWellOfSuccessPost,
  },
  {
    title: IBuiltAPixelArtWizardContent?.title,
    published: IBuiltAPixelArtWizardContent?.published,
    edited: IBuiltAPixelArtWizardContent?.edited,
    author: IBuiltAPixelArtWizardContent?.author,
    link: `/articles/${IBuiltAPixelArtWizardContent?.slug}`,
    tags: IBuiltAPixelArtWizardContent?.tags.toSorted((a, b) =>
      a.localeCompare(b),
    ),
    summary: IBuiltAPixelArtWizardContent?.summary,
    emoji: IBuiltAPixelArtWizardContent?.emoji,
    content: IBuiltAPixelArtWizardPost,
  },
  {
    title: HowIBuiltMyBlogContent?.title,
    published: HowIBuiltMyBlogContent?.published,
    edited: HowIBuiltMyBlogContent?.edited,
    author: HowIBuiltMyBlogContent?.author,
    link: `/articles/${HowIBuiltMyBlogContent?.slug}`,
    tags: HowIBuiltMyBlogContent?.tags.toSorted((a, b) => a.localeCompare(b)),
    summary: HowIBuiltMyBlogContent?.summary,
    emoji: HowIBuiltMyBlogContent?.emoji,
    content: HowIBuiltMyBlogPost,
  },
  {
    title: ConnectionCapitalContent?.title,
    published: ConnectionCapitalContent?.published,
    edited: ConnectionCapitalContent?.edited,
    author: ConnectionCapitalContent?.author,
    link: `/articles/${ConnectionCapitalContent?.slug}`,
    tags: ConnectionCapitalContent?.tags.toSorted((a, b) => a.localeCompare(b)),
    summary: ConnectionCapitalContent?.summary,
    emoji: ConnectionCapitalContent?.emoji,
    content: ConnectionCapitalPost,
  },
  {
    title: InfiniteScrollContent?.title,
    published: InfiniteScrollContent?.published,
    edited: InfiniteScrollContent?.edited,
    author: InfiniteScrollContent?.author,
    link: `/articles/${InfiniteScrollContent?.slug}`,
    tags: InfiniteScrollContent?.tags.toSorted((a, b) => a.localeCompare(b)),
    summary: InfiniteScrollContent?.summary,
    emoji: InfiniteScrollContent?.emoji,
    content: InfiniteScrollPost,
    files: infiniteScrollFiles,
  },
];

export const published = posts
  .filter((post) => !!post.published)
  .sort((a, b) => {
    const aDate =
      a.published && !isNaN(new Date(a.published).getTime())
        ? new Date(a.published).getTime()
        : 0;
    const bDate =
      b.published && !isNaN(new Date(b.published).getTime())
        ? new Date(b.published).getTime()
        : 0;
    return bDate - aDate;
  });

// Collect all unique tags
export const tags = Array.from(
  new Set(published.flatMap((post) => post.tags || [])),
).sort((a, b) => a.localeCompare(b));
