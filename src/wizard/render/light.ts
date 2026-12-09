/** Light color, a soft version of the staff gem. */
export const LIGHT_RGB = [255, 140, 200] as const;
/** Peak opacity of the glow drawn on the page behind the wizard. */
export const GLOW_OPACITY = 0.35;

/**
 * Stepped falloff so light reads as pixel art bands instead of a smooth
 * gradient. Returns 0 to 1 for a distance in art pixels.
 */
export function lightFalloff(distance: number, radius: number): number {
  const t = distance / radius;
  if (t <= 0.4) return 1;
  if (t <= 0.7) return 0.6;
  if (t <= 1) return 0.3;
  return 0;
}
