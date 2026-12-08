import type { EffectName } from '@wizard/world/effects';

interface PlayfulProps {
  /** What the wizard's prompt calls it, e.g. "waving hand". */
  label: string;
  children: React.ReactNode;
}

/**
 * Wraps anything so the wizard can play an effect on it with the interact key.
 * Inline-block so text and emoji can move; transforms skip plain inline boxes.
 */
export function Playful({
  effect,
  label,
  children,
}: PlayfulProps & { effect: EffectName }) {
  return (
    <span
      data-wizard-effect={effect}
      data-wizard-label={label}
      // Room on both sides so his highlight doesn't crowd nearby words.
      className="mx-1 inline-block"
    >
      {children}
    </span>
  );
}

/** He spins it a full turn, like he does images. */
export function Spinnable(props: PlayfulProps) {
  return <Playful effect="spin" {...props} />;
}

/** He bounces it like a ball. */
export function Bounceable(props: PlayfulProps) {
  return <Playful effect="bounce" {...props} />;
}

/** He makes it wave, rocking from the bottom. */
export function Wavable(props: PlayfulProps) {
  return <Playful effect="wave" {...props} />;
}
