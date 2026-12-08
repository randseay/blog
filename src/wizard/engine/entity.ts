import type { LightDraw, SpriteDraw } from '../render/renderer';

/** Collects what entities want drawn this frame. */
export interface SceneBuilder {
  sprites: SpriteDraw[];
  lights: LightDraw[];
}

/** Anything that lives in the world: the wizard, and later fireballs or sparkles. */
export interface Entity {
  update(step: number): void;
  /** `alpha` is how far between the previous and current step to draw. */
  draw(alpha: number, scene: SceneBuilder): void;
}
