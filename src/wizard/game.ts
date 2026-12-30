import { alphaMaskFromImage } from './assets/alpha-mask';
import { createClipLibrary } from './assets/clips';
import type { SpriteManifest } from './assets/types';
import manifestJson from './assets/wizard.sprites.json';
import type { EventBus } from './engine/events';
import { FixedStepLoop } from './engine/loop';
import { clamp, type Vec2 } from './engine/vector';
import { Wizard, type WizardTuning } from './entities/wizard';
import { KeyboardInput } from './input/keyboard';
import { PointerInput } from './input/pointer';
import { loadSnapshot, saveSnapshot } from './persistence';
import { Canvas2DRenderer } from './render/canvas2d';
import { DomPageSource } from './world/page';
import { World, type WorldEvents } from './world/world';

const manifest: SpriteManifest = manifestJson;

/** CSS pixels per art pixel. */
const ART_SCALE = 3;
/**
 * Where `follow()` puts things, relative to his feet, in CSS pixels. The left
 * side sits farther out to clear his staff. `room` is the space a follower
 * needs past its center before it flips to his left.
 */
const FOLLOW_OFFSET = { right: 40, left: 56, y: -12, room: 24 };
/** Gap above his hat, and from the screen edges, for `head` followers. */
const HEAD_GAP = 8;

/** Lighting per theme. Shadows need more weight to read on a dark page. */
const LIGHTING = {
  light: { ambient: 1, shadowOpacity: 0.22 },
  dark: { ambient: 0.55, shadowOpacity: 0.5 },
} as const;

export type { WorldEvents as GameEvents };

export type FollowAnchor = 'feet' | 'head';

export interface Game {
  /** What happens in the world, for the page to react to. */
  events: EventBus<WorldEvents>;
  setDarkMode(dark: boolean): void;
  /** Wizard mode: the keyboard steers him instead of him wandering. */
  setControlled(controlled: boolean): void;
  getTuning(): WizardTuning;
  /**
   * Live-adjusts how he moves. Used by the tuning panel. Unknown keys and
   * non-numbers (from old saved values) are ignored.
   */
  setTuning(tuning: Partial<Record<keyof WizardTuning, unknown>>): void;
  /**
   * Replays his entrance, as on a fresh visit. `delay` overrides the tuned
   * wait before he walks in.
   */
  enter(options?: { delay?: number }): void;
  /**
   * Keeps a fixed-position element beside him, moved every frame with a
   * transform. `feet` puts its center beside his feet: on his right, or his
   * left near the right edge of the screen. Center it yourself with
   * `-translate-x-1/2 -translate-y-1/2`. `head` puts its bottom center above
   * his hat, kept on screen: use `-translate-x-1/2 -translate-y-full`. Returns
   * a function that stops following.
   */
  follow(element: HTMLElement, anchor?: FollowAnchor): () => void;
  destroy(): void;
}

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/**
 * Wires the engine to the browser: canvas, timing, input, storage, and
 * preferences. Game behavior lives in the world and its entities.
 */
export async function createGame({
  canvas,
  darkMode,
}: {
  canvas: HTMLCanvasElement;
  darkMode: boolean;
}): Promise<Game> {
  const sheet = await loadImage(manifest.image);
  const mask = alphaMaskFromImage(sheet);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dark = darkMode;

  const page = new DomPageSource();
  const world = new World(page);
  function entrance() {
    return world.entrance(
      { width: canvas.clientWidth, height: canvas.clientHeight },
      {
        width: manifest.frameWidth * ART_SCALE,
        height: manifest.frameHeight * ART_SCALE,
      },
    );
  }

  const wizard = new Wizard({
    clips: createClipLibrary(manifest),
    environment: world.environment({
      bounds: () => ({
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      }),
      reducedMotion: () => reducedMotion.matches,
      random: Math.random,
    }),
    artScale: ART_SCALE,
    frameWidth: manifest.frameWidth,
    frameHeight: manifest.frameHeight,
    snapshot: loadSnapshot(sessionStorage),
    entrance: entrance(),
    lightOn: dark,
  });
  world.setWizard(wizard);

  const renderer = new Canvas2DRenderer({
    canvas,
    sheet,
    frameWidth: manifest.frameWidth,
    frameHeight: manifest.frameHeight,
    artScale: ART_SCALE,
  });
  function resize() {
    renderer.resize({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      pixelRatio: devicePixelRatio,
    });
  }
  resize();

  const keyboard = new KeyboardInput((action) => {
    if (action === 'interact') world.interact();
    if (action === 'ghost') wizard.ghost = !wizard.ghost;
  });

  /** Pixel-accurate: only his opaque pixels count, not his whole frame. */
  function hitsWizard({ x, y }: Vec2): boolean {
    const { frame, position } = wizard.parts(1).sprite;
    const artX = (x - position.x) / ART_SCALE;
    const artY = (y - position.y) / ART_SCALE;
    const inFrame =
      artX >= 0 &&
      artY >= 0 &&
      artX < manifest.frameWidth &&
      artY < manifest.frameHeight;
    return inFrame && mask.isOpaque(frame.x + artX, frame.y + artY);
  }
  const pointer = new PointerInput(
    hitsWizard,
    () => world.events.emit('activate', undefined),
    () => world.events.emit('poke', undefined),
  );

  const followers = new Map<HTMLElement, FollowAnchor>();
  function placeFollowers(alpha: number) {
    const { frame, position } = wizard.parts(alpha).sprite;
    const feet = {
      x: position.x + frame.ground.x * ART_SCALE,
      y: position.y + frame.ground.y * ART_SCALE,
    };
    const onRight =
      feet.x + FOLLOW_OFFSET.right + FOLLOW_OFFSET.room <= canvas.clientWidth;
    const beside = {
      x: onRight ? feet.x + FOLLOW_OFFSET.right : feet.x - FOLLOW_OFFSET.left,
      y: feet.y + FOLLOW_OFFSET.y,
    };
    for (const [element, anchor] of followers) {
      let { x, y } = beside;
      if (anchor === 'head') {
        const { offsetWidth: width, offsetHeight: height } = element;
        const half = width / 2 + HEAD_GAP;
        x = clamp(feet.x, half, Math.max(half, canvas.clientWidth - half));
        y = Math.max(position.y - HEAD_GAP, height + HEAD_GAP);
      }
      element.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  const loop = new FixedStepLoop({
    update: (step) => {
      if (wizard.state === 'controlled') {
        wizard.intent = keyboard.move;
        wizard.running = keyboard.running;
      }
      world.update(step);
    },
    render: (alpha) => {
      renderer.render(world.draw(alpha, dark ? LIGHTING.dark : LIGHTING.light));
      placeFollowers(alpha);
    },
  });

  const resizeObserver = new ResizeObserver(() => {
    resize();
    wizard.constrain();
  });
  resizeObserver.observe(canvas);

  function save() {
    saveSnapshot(sessionStorage, wizard.snapshot());
  }
  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      save();
      loop.stop();
    } else {
      loop.start();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
  addEventListener('pagehide', save);

  loop.start();

  return {
    events: world.events,
    enter: (options) => wizard.walkIn(entrance(), options?.delay),
    follow(element, anchor = 'feet') {
      followers.set(element, anchor);
      // Placed right away so it never paints a frame at the page's corner.
      placeFollowers(1);
      return () => followers.delete(element);
    },
    getTuning: () => ({ ...wizard.tuning }),
    setTuning(next) {
      const tuning = { ...wizard.tuning };
      for (const key of Object.keys(tuning) as (keyof WizardTuning)[]) {
        const value = next[key];
        if (typeof value === 'number' && Number.isFinite(value)) {
          tuning[key] = value;
        }
      }
      wizard.tuning = tuning;
    },
    setDarkMode(next) {
      dark = next;
      wizard.tapStaff(next);
    },
    setControlled(controlled) {
      if (controlled) keyboard.attach(window);
      else keyboard.detach();
      pointer.enabled = !controlled;
      wizard.setControlled(controlled);
    },
    destroy() {
      save();
      loop.stop();
      keyboard.detach();
      pointer.destroy();
      page.destroy();
      world.destroy();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      removeEventListener('pagehide', save);
      renderer.destroy();
    },
  };
}
