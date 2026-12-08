import { alphaMaskFromImage } from './assets/alpha-mask';
import { createClipLibrary } from './assets/clips';
import type { SpriteManifest } from './assets/types';
import manifestJson from './assets/wizard.sprites.json';
import { FixedStepLoop } from './engine/loop';
import { Wizard, type WizardEnvironment } from './entities/wizard';
import { KeyboardInput } from './input/keyboard';
import { PointerInput } from './input/pointer';
import { loadSnapshot, saveSnapshot } from './persistence';
import { Canvas2DRenderer } from './render/canvas2d';

const manifest: SpriteManifest = manifestJson;

/** CSS pixels per art pixel. */
const ART_SCALE = 3;
/** How lit the wizard is in dark mode away from his staff. */
const DARK_AMBIENT = 0.55;

export interface Game {
  setDarkMode(dark: boolean): void;
  /** Wizard mode: the keyboard steers him instead of him wandering. */
  setControlled(controlled: boolean): void;
  destroy(): void;
}

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Wires the engine to the browser: canvas, timing, storage, and preferences. */
export async function createGame({
  canvas,
  darkMode,
  onActivate,
}: {
  canvas: HTMLCanvasElement;
  darkMode: boolean;
  /** Called when someone clicks the wizard. */
  onActivate(): void;
}): Promise<Game> {
  const sheet = await loadImage(manifest.image);
  const mask = alphaMaskFromImage(sheet);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dark = darkMode;

  const environment: WizardEnvironment = {
    bounds: () => ({ width: canvas.clientWidth, height: canvas.clientHeight }),
    reducedMotion: () => reducedMotion.matches,
    random: Math.random,
  };

  const renderer = new Canvas2DRenderer({
    canvas,
    sheet,
    frameWidth: manifest.frameWidth,
    frameHeight: manifest.frameHeight,
    artScale: ART_SCALE,
  });

  const resize = () => {
    renderer.resize({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      pixelRatio: devicePixelRatio,
    });
  };
  resize();

  const wizard = new Wizard({
    clips: createClipLibrary(manifest),
    environment,
    artScale: ART_SCALE,
    frameWidth: manifest.frameWidth,
    frameHeight: manifest.frameHeight,
    snapshot: loadSnapshot(sessionStorage),
    lightOn: dark,
  });

  const keyboard = new KeyboardInput();
  const pointer = new PointerInput(({ x, y }) => {
    const { frame, position } = wizard.draw(1).sprite;
    const artX = (x - position.x) / ART_SCALE;
    const artY = (y - position.y) / ART_SCALE;
    if (artX < 0 || artY < 0) return false;
    if (artX >= manifest.frameWidth || artY >= manifest.frameHeight)
      return false;
    return mask.isOpaque(frame.x + artX, frame.y + artY);
  }, onActivate);

  const loop = new FixedStepLoop({
    update: (step) => {
      if (wizard.state === 'controlled') wizard.intent = keyboard.move;
      wizard.update(step);
    },
    render: (alpha) => {
      const { sprite, light } = wizard.draw(alpha);
      renderer.render({
        sprites: [sprite],
        lights: [light],
        ambient: dark ? DARK_AMBIENT : 1,
      });
    },
  });

  const resizeObserver = new ResizeObserver(() => {
    resize();
    wizard.constrain();
  });
  resizeObserver.observe(canvas);

  const save = () => saveSnapshot(sessionStorage, wizard.snapshot());
  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      save();
      loop.stop();
    } else {
      loop.start();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  addEventListener('pagehide', save);

  loop.start();

  return {
    setDarkMode(next) {
      dark = next;
      wizard.setLight(next);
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
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      removeEventListener('pagehide', save);
      renderer.destroy();
    },
  };
}
