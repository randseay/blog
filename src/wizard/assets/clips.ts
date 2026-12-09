import type { Clip } from '../engine/animation';
import type { SpriteFrame, SpriteManifest } from './types';

/** Named the way the artist names the Procreate files. */
export type Direction = 'front' | 'back' | 'left' | 'right';
export type Action = 'idle' | 'walk' | 'tap';

interface Timing {
  /** Seconds per frame. A number applies to every frame. */
  durations: number | readonly number[];
  loop: boolean;
}

/** Hand-tuned timing. Geometry comes from the generated manifest. */
const TIMING: Record<Action, Timing> = {
  idle: { durations: 0.2, loop: true },
  walk: { durations: 0.1, loop: true },
  // A quick double tap; each landing holds, and the second lands hardest.
  tap: { durations: [0.08, 0.08, 0.08, 0.16, 0.08, 0.32], loop: false },
};

/**
 * Until the staff tap has its own art, it borrows the walk frames where he
 * lifts and plants his staff (1, 2, 3, then 6), planting it twice.
 */
const TAP_FROM_WALK = [0, 1, 2, 5, 2, 5];
/** The tap frame where the staff lands the second time. */
export const TAP_IMPACT_FRAME = 5;

export type ClipLibrary = (
  action: Action,
  direction: Direction,
) => Clip<SpriteFrame>;

/**
 * Builds clips from the manifest. Missing art falls back so the wizard works
 * while sprites are still being drawn: other directions use `front`, idle
 * holds the first walk frame, and the tap borrows walk frames.
 */
export function createClipLibrary(manifest: SpriteManifest): ClipLibrary {
  const cache = new Map<string, Clip<SpriteFrame>>();

  function build(action: Action, frames: SpriteFrame[]): Clip<SpriteFrame> {
    const { durations, loop } = TIMING[action];
    return {
      frames,
      durations:
        typeof durations === 'number' ? frames.map(() => durations) : durations,
      loop,
    };
  }

  function resolve(action: Action, direction: Direction): Clip<SpriteFrame> {
    if (action === 'tap' && !manifest.clips[`tap-${direction}`]) {
      const walk =
        manifest.clips[`walk-${direction}`] ?? manifest.clips['walk-front'];
      if (walk) {
        return build(
          'tap',
          TAP_FROM_WALK.map((index) => walk[Math.min(index, walk.length - 1)]),
        );
      }
    }
    const frames =
      manifest.clips[`${action}-${direction}`] ??
      manifest.clips[`${action}-front`];
    if (frames) return build(action, frames);

    const walk =
      manifest.clips[`walk-${direction}`] ?? manifest.clips['walk-front'];
    if (action === 'idle' && walk) return build('idle', walk.slice(0, 1));

    throw new Error(`No sprite frames for ${action}-${direction}`);
  }

  return (action, direction) => {
    const key = `${action}-${direction}`;
    let clip = cache.get(key);
    if (!clip) {
      clip = resolve(action, direction);
      cache.set(key, clip);
    }
    return clip;
  };
}
