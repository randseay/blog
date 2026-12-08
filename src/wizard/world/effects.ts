/**
 * Little animations the wizard can play on page elements with the interact
 * key. Opt an element in with `data-wizard-effect="<name>"`; images spin by
 * default. Adding an effect is adding an entry here.
 */
export const EFFECTS = {
  /** One full turn around the vertical axis, with a little depth. */
  spin: {
    keyframes: [
      { transform: 'perspective(800px) rotateY(0turn)' },
      { transform: 'perspective(800px) rotateY(1turn)' },
    ],
    options: { duration: 900, easing: 'ease-in-out' },
  },
  /** A friendly wave, rocking from the bottom like a wrist. */
  wave: {
    keyframes: [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(14deg)' },
      { transform: 'rotate(-8deg)' },
      { transform: 'rotate(14deg)' },
      { transform: 'rotate(-4deg)' },
      { transform: 'rotate(10deg)' },
      { transform: 'rotate(0deg)' },
    ],
    options: { duration: 1200, easing: 'ease-in-out' },
    transformOrigin: '70% 70%',
  },
  /** Two bounces, the second smaller, like a dropped ball. */
  bounce: {
    keyframes: [
      { transform: 'translateY(0)', easing: 'ease-out' },
      { transform: 'translateY(-0.6em)', easing: 'ease-in' },
      { transform: 'translateY(0)', easing: 'ease-out' },
      { transform: 'translateY(-0.25em)', easing: 'ease-in' },
      { transform: 'translateY(0)' },
    ],
    options: { duration: 700 },
  },
} satisfies Record<
  string,
  {
    keyframes: Keyframe[];
    options: KeyframeAnimationOptions;
    transformOrigin?: string;
  }
>;

export type EffectName = keyof typeof EFFECTS;

export const isEffectName = (name: string | null): name is EffectName =>
  name !== null && Object.hasOwn(EFFECTS, name);

/** Plays an effect unless one is already playing, so mashing doesn't stack. */
export function playEffect(element: HTMLElement, name: EffectName) {
  if (element.getAnimations().length > 0) return;
  const effect: { transformOrigin?: string } & (typeof EFFECTS)[EffectName] =
    EFFECTS[name];
  if (effect.transformOrigin) {
    element.style.transformOrigin = effect.transformOrigin;
  }
  // `add` keeps any transform the element already has.
  element.animate(effect.keyframes, { ...effect.options, composite: 'add' });
}
