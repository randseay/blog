import type { Clip } from '../engine/animation';
import type { SpriteFrame, SpriteManifest } from './types';

/** Named the way the artist names the Procreate files. */
export type Direction = 'front' | 'back' | 'left' | 'right';
export type Action = 'idle' | 'walk';

interface Timing {
  /** Seconds per frame. A number applies to every frame. */
  durations: number | readonly number[];
  loop: boolean;
}

/** Hand-tuned timing. Geometry comes from the generated manifest. */
const TIMING: Record<Action, Timing> = {
  idle: { durations: 0.2, loop: true },
  walk: { durations: 0.1, loop: true },
};

export type ClipLibrary = (
  action: Action,
  direction: Direction,
) => Clip<SpriteFrame>;

/**
 * Builds clips from the manifest. Missing art falls back so the wizard works
 * while sprites are still being drawn: other directions use `front`, and
 * idle holds the first walk frame.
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
