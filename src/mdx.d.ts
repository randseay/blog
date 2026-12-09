declare module '*.mdx' {
  export const title: string;
  /** `null` while it's a draft. */
  export const published: string | null;
  /** When it last changed meaningfully; `null` if never. */
  export const edited: string | null;
  export const author: string;
  export const slug: string;
  export const tags: string[];
  export const summary: string;
  export const emoji: import('@components/PostEmoji').PostEmojiProps;
  const MDXComponent: (props: any) => JSX.Element;
  export default MDXComponent;
}
