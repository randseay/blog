import { Playful } from '@components/Playful';
import type { EffectName } from '@wizard/world/effects';

/** Each post's emoji, exported from its MDX as `emoji`. */
export interface PostEmojiProps {
  char: string;
  /** What the wizard's prompt calls it, e.g. "hammer". */
  label: string;
  /** What the wizard does to it. */
  effect: EffectName;
}

/**
 * A post's emoji, shown beside its title. Kept outside the title's link so the
 * wizard can play with it without opening the post.
 */
export default function PostEmoji({ emoji }: { emoji: PostEmojiProps }) {
  return (
    <Playful effect={emoji.effect} label={emoji.label}>
      {emoji.char}
    </Playful>
  );
}
