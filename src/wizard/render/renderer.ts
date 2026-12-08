import type { SpriteFrame } from '../assets/types';
import type { Vec2 } from '../engine/vector';

export interface SpriteDraw {
  frame: SpriteFrame;
  /** Top-left corner in CSS pixels. */
  position: Vec2;
  /**
   * A soft ellipse centered on the frame's `ground` point, in art pixels. Kept
   * on the sprite so it snaps to the same pixel grid.
   */
  shadow?: { width: number; height: number };
  /** 0 to 1; defaults to fully opaque. */
  opacity?: number;
}

export interface LightDraw {
  /** Center in CSS pixels. */
  center: Vec2;
  /** Radius in art pixels. */
  radius: number;
  /** 0 is off, 1 is fully lit. */
  intensity: number;
}

/** Everything a renderer needs for one frame. Renderers hold no game state. */
export interface Scene {
  sprites: readonly SpriteDraw[];
  lights: readonly LightDraw[];
  /**
   * How lit the world is without any lights: 1 in light mode, lower in dark
   * mode. Sprites outside a light's reach are dimmed by this much.
   */
  ambient: number;
  /** Ground shadow opacity, 0 to 1. Dark backgrounds need a stronger one. */
  shadowOpacity: number;
}

export interface Viewport {
  width: number;
  height: number;
  pixelRatio: number;
}

/**
 * Drawing backend. The game builds a `Scene` and hands it over, so Canvas 2D
 * can be swapped for WebGL without touching game logic.
 */
export interface Renderer {
  resize(viewport: Viewport): void;
  render(scene: Scene): void;
  destroy(): void;
}
