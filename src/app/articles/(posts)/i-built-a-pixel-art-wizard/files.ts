/** Sandboxes for "I Built a Pixel Art Wizard Who Lives on My Blog". */

const loop = {
  '/App.tsx': `import { useEffect, useRef, useState } from 'react';

const WIDTH = 480;
const SPEED = 120; // px per second
const STEP = 1 / 60; // fixed simulation step, in seconds

export default function App() {
  const [fps, setFps] = useState(60);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current!.getContext('2d')!;
    let naiveX = 0;
    let fixedX = 0;
    let previousX = 0;
    let accumulator = 0;
    let lastRender: number | null = null;
    let handle = 0;

    const frame = (now: number) => {
      handle = requestAnimationFrame(frame);
      // Pretend the screen only refreshes at the chosen rate.
      if (lastRender !== null && now - lastRender < 1000 / fps - 1) return;
      const elapsed = lastRender === null ? 0 : (now - lastRender) / 1000;
      lastRender = now;

      // Naive: move a fixed amount every frame. Speed depends on frame rate.
      naiveX = (naiveX + SPEED / 60) % WIDTH;

      // Fixed timestep: simulate in equal steps, however long the frame was.
      accumulator += Math.min(elapsed, 0.25);
      while (accumulator >= STEP) {
        previousX = fixedX;
        fixedX = (fixedX + SPEED * STEP) % WIDTH;
        accumulator -= STEP;
      }
      // Draw between the last two steps so motion stays smooth.
      const alpha = accumulator / STEP;
      const drawX =
        fixedX < previousX ? fixedX : previousX + (fixedX - previousX) * alpha;

      context.clearRect(0, 0, WIDTH, 120);
      context.fillStyle = '#f59e0b';
      context.fillRect(naiveX, 20, 24, 24);
      context.fillStyle = '#93c5fd';
      context.fillRect(drawX, 76, 24, 24);
    };
    handle = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(handle);
  }, [fps]);

  return (
    <div style={{ fontFamily: 'sans-serif' }}>
      <label>
        Screen refresh rate{' '}
        <select value={fps} onChange={(e) => setFps(Number(e.target.value))}>
          <option value={20}>20 Hz</option>
          <option value={30}>30 Hz</option>
          <option value={60}>60 Hz</option>
        </select>
      </label>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={120}
        style={{ display: 'block', marginTop: 12, background: '#111827' }}
      />
      <p>
        <b style={{ color: '#f59e0b' }}>Top:</b> moves per frame.{' '}
        <b style={{ color: '#3b82f6' }}>Bottom:</b> fixed timestep.
      </p>
    </div>
  );
}
`,
};

const light = {
  '/App.tsx': `import { useEffect, useRef, useState } from 'react';

// The scene is drawn at "art" resolution, then scaled up with crisp pixels.
const ART_WIDTH = 64;
const ART_HEIGHT = 40;

/** Stepped falloff: light comes in bands instead of a smooth gradient. */
function stepped(distance: number, radius: number) {
  const t = distance / radius;
  if (t <= 0.4) return 1;
  if (t <= 0.7) return 0.6;
  if (t <= 1) return 0.3;
  return 0;
}

const smooth = (distance: number, radius: number) =>
  Math.max(0, 1 - distance / radius);

export default function App() {
  const [radius, setRadius] = useState(14);
  const [bands, setBands] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current!.getContext('2d')!;
    const image = context.createImageData(ART_WIDTH, ART_HEIGHT);
    const falloff = bands ? stepped : smooth;
    for (let y = 0; y < ART_HEIGHT; y++) {
      for (let x = 0; x < ART_WIDTH; x++) {
        const lit = falloff(Math.hypot(x - 32, y - 20), radius);
        const i = (y * ART_WIDTH + x) * 4;
        // A dark page, brightened toward a soft pink by the light.
        image.data[i] = 17 + lit * (255 - 17) * 0.45;
        image.data[i + 1] = 24 + lit * (140 - 24) * 0.45;
        image.data[i + 2] = 39 + lit * (200 - 39) * 0.45;
        image.data[i + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }, [radius, bands]);

  return (
    <div style={{ fontFamily: 'sans-serif' }}>
      <canvas
        ref={canvasRef}
        width={ART_WIDTH}
        height={ART_HEIGHT}
        style={{ width: 384, imageRendering: 'pixelated' }}
      />
      <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
        <label>
          Radius{' '}
          <input
            type="range"
            min={4}
            max={30}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={bands}
            onChange={(e) => setBands(e.target.checked)}
          />{' '}
          Pixel art bands
        </label>
      </div>
    </div>
  );
}
`,
};

const effects = {
  '/App.tsx': `import { useRef } from 'react';

import { playEffect, type EffectName } from './effects';

const toys: { emoji: string; effect: EffectName }[] = [
  { emoji: '🖼️', effect: 'spin' },
  { emoji: '👋', effect: 'wave' },
  { emoji: '🏀', effect: 'bounce' },
  { emoji: '🔨', effect: 'wiggle' },
  { emoji: '🔄', effect: 'rotate' },
];

function Toy({ emoji, effect }: { emoji: string; effect: EffectName }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <button
      onClick={() => playEffect(ref.current!, effect)}
      style={{ fontSize: 40, background: 'none', border: 0, cursor: 'pointer' }}
      title={\`\${effect} (try mashing it)\`}
    >
      <span ref={ref} style={{ display: 'inline-block' }}>
        {emoji}
      </span>
      <div style={{ fontSize: 14 }}>{effect}</div>
    </button>
  );
}

export default function App() {
  return (
    <div style={{ fontFamily: 'sans-serif', display: 'flex', gap: 8 }}>
      {toys.map((toy) => (
        <Toy key={toy.effect} {...toy} />
      ))}
    </div>
  );
}
`,
  '/effects.ts': `export const EFFECTS = {
  spin: {
    keyframes: [
      { transform: 'perspective(800px) rotateY(0turn)' },
      { transform: 'perspective(800px) rotateY(1turn)' },
    ],
    options: { duration: 900, easing: 'ease-in-out' },
  },
  wave: {
    keyframes: [0, 14, -8, 14, -4, 10, 0].map((deg) => ({
      transform: \`rotate(\${deg}deg)\`,
    })),
    options: { duration: 1200, easing: 'ease-in-out' },
    transformOrigin: '70% 70%',
  },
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
  wiggle: {
    keyframes: [0, -28, 8, -24, 6, -12, 0].map((deg) => ({
      transform: \`rotate(\${deg}deg)\`,
    })),
    options: { duration: 700, easing: 'ease-in-out' },
    transformOrigin: '25% 80%',
  },
  rotate: {
    keyframes: [{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }],
    options: { duration: 800, easing: 'ease-in-out' },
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

/** Plays an effect unless one is already playing, so mashing doesn't stack. */
export function playEffect(element: HTMLElement, name: EffectName) {
  if (element.getAnimations().length > 0) return;
  const effect: { transformOrigin?: string } & (typeof EFFECTS)[EffectName] =
    EFFECTS[name];
  if (effect.transformOrigin) {
    element.style.transformOrigin = effect.transformOrigin;
  }
  // 'add' keeps any transform the element already has.
  element.animate(effect.keyframes, { ...effect.options, composite: 'add' });
}
`,
};

export const wizardFiles = { loop, light, effects };
export type WizardExample = keyof typeof wizardFiles;
