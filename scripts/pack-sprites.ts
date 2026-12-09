/**
 * Packs exported animation frames into one sprite sheet plus a manifest.
 *
 * Source frames live in `sprites/<character>/` and are named the way Procreate
 * exports layers: `<character>-<animation>-<direction>-<frame>.png`.
 *
 * Usage: `bun run sprites`
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import sharp, { type OverlayOptions } from 'sharp';

import type { SpriteManifest, SpriteFrame } from '../src/wizard/assets/types';
import { DEFAULT_TUNING } from '../src/wizard/entities/wizard';
import {
  GLOW_OPACITY,
  LIGHT_RGB,
  lightFalloff,
} from '../src/wizard/render/light';

const CHARACTER = 'wizard';
const SOURCE_DIR = join('sprites', CHARACTER);
const SHEET_PATH = join('public', 'sprites', `${CHARACTER}.png`);
const MANIFEST_PATH = join(
  'src',
  'wizard',
  'assets',
  `${CHARACTER}.sprites.json`,
);

/**
 * A big still of him with his staff lit, for link preview cards. Pre-scaled
 * here because the card renderer smooths images it scales.
 */
const PORTRAIT_PATH = join('assets', `${CHARACTER}-portrait.png`);
const PORTRAIT_CLIP = 'walk-front';
/** CSS pixels per art pixel on the card. */
const PORTRAIT_SCALE = 10;

/** The staff gem is drawn in a color used nowhere else, so it marks the tip. */
const STAFF_TIP_COLOR = 0xe01073;

const FILE_PATTERN = new RegExp(
  `^${CHARACTER}-([a-z]+)-([a-z]+)-(\\d+)\\.png$`,
);

interface SourceFrame {
  clip: string;
  index: number;
  file: string;
}

async function readSourceFrames(): Promise<Map<string, SourceFrame[]>> {
  const clips = new Map<string, SourceFrame[]>();

  for (const file of await readdir(SOURCE_DIR)) {
    const match = FILE_PATTERN.exec(file);
    if (!match) {
      if (file.endsWith('.png')) {
        throw new Error(`Unexpected sprite file name: ${file}`);
      }
      continue;
    }
    const [, animation, direction, index] = match;
    const clip = `${animation}-${direction}`;
    const frames = clips.get(clip) ?? [];
    frames.push({ clip, index: Number(index), file: join(SOURCE_DIR, file) });
    clips.set(clip, frames);
  }

  for (const frames of clips.values()) {
    frames.sort((a, b) => a.index - b.index);
  }
  return clips;
}

interface DecodedFrame {
  pixels: Buffer;
  width: number;
  height: number;
}

async function decode(file: string): Promise<DecodedFrame> {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { pixels: data, width: info.width, height: info.height };
}

/** Centroid of the staff gem pixels, in frame-local art pixels. */
function findStaffTip(
  { pixels, width, height }: DecodedFrame,
  file: string,
): SpriteFrame['staffTip'] {
  let sumX = 0;
  let sumY = 0;
  let count = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
      if (pixels[i + 3] > 0 && rgb === STAFF_TIP_COLOR) {
        sumX += x;
        sumY += y;
        count++;
      }
    }
  }

  if (count === 0) {
    throw new Error(`No staff tip pixels found in ${file}`);
  }
  // +0.5 centers the light on the pixels rather than their top-left corners.
  return { x: sumX / count + 0.5, y: sumY / count + 0.5 };
}

/** Rows at the bottom of the sprite that count as "feet". */
const GROUND_ROWS = 3;

/**
 * Average x of the opaque pixels in the bottom rows, so a thin staff touching
 * the ground barely moves it, and the bottom edge of the sprite.
 */
function findGround(
  { pixels, width, height }: DecodedFrame,
  file: string,
): SpriteFrame['ground'] {
  let bottom = -1;
  for (let y = height - 1; y >= 0 && bottom < 0; y--) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 0) {
        bottom = y;
        break;
      }
    }
  }
  if (bottom < 0) throw new Error(`${file} is empty`);

  let sumX = 0;
  let count = 0;
  for (let y = Math.max(0, bottom - GROUND_ROWS + 1); y <= bottom; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 0) {
        sumX += x;
        count++;
      }
    }
  }
  return { x: sumX / count + 0.5, y: bottom + 1 };
}

/** Pixel art should be fully opaque or fully transparent. */
function warnOnPartialAlpha({ pixels }: DecodedFrame, file: string) {
  let partial = 0;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] > 0 && pixels[i] < 255) partial++;
  }
  if (partial > 0) {
    console.warn(`${file}: ${partial} semi-transparent pixel(s)`);
  }
}

/**
 * His first front frame over the same stepped glow the game draws in dark
 * mode, at art resolution, then scaled up with nearest neighbor. The canvas
 * grows to fit the glow, which reaches past the frame.
 */
async function writePortrait(file: string, tip: SpriteFrame['staffTip']) {
  const frame = await decode(file);
  const radius = DEFAULT_TUNING.lightRadius;
  const center = { x: Math.floor(tip.x), y: Math.floor(tip.y) };
  const pad = {
    left: Math.max(0, radius - center.x),
    top: Math.max(0, radius - center.y),
    right: Math.max(0, center.x + radius + 1 - frame.width),
    bottom: 0,
  };
  const width = frame.width + pad.left + pad.right;
  const height = frame.height + pad.top + pad.bottom;
  const glow = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const falloff = lightFalloff(
        Math.hypot(x - (center.x + pad.left), y - (center.y + pad.top)),
        radius,
      );
      const i = (y * width + x) * 4;
      glow[i] = LIGHT_RGB[0];
      glow[i + 1] = LIGHT_RGB[1];
      glow[i + 2] = LIGHT_RGB[2];
      glow[i + 3] = Math.round(255 * falloff * GLOW_OPACITY);
    }
  }

  // Composited at art size first so the scale-up keeps every pixel square.
  const composed = await sharp(glow, { raw: { width, height, channels: 4 } })
    .composite([{ input: file, left: pad.left, top: pad.top }])
    .png()
    .toBuffer();
  await mkdir('assets', { recursive: true });
  await sharp(composed)
    .resize(width * PORTRAIT_SCALE, height * PORTRAIT_SCALE, {
      kernel: 'nearest',
    })
    .png()
    .toFile(PORTRAIT_PATH);
}

async function main() {
  const clips = await readSourceFrames();
  if (clips.size === 0) {
    throw new Error(`No frames found in ${SOURCE_DIR}`);
  }

  const clipNames = [...clips.keys()].sort();
  const columns = Math.max(...[...clips.values()].map((f) => f.length));

  let frameSize: { width: number; height: number } | undefined;
  const composites: OverlayOptions[] = [];
  const manifest: SpriteManifest = {
    image: `/sprites/${CHARACTER}.png`,
    width: 0,
    height: 0,
    frameWidth: 0,
    frameHeight: 0,
    clips: {},
  };

  for (const [row, clip] of clipNames.entries()) {
    const frames: SpriteFrame[] = [];

    for (const [column, source] of clips.get(clip)!.entries()) {
      const decoded = await decode(source.file);
      frameSize ??= { width: decoded.width, height: decoded.height };
      if (
        decoded.width !== frameSize.width ||
        decoded.height !== frameSize.height
      ) {
        throw new Error(
          `${source.file} is ${decoded.width}x${decoded.height}, expected ${frameSize.width}x${frameSize.height}`,
        );
      }
      warnOnPartialAlpha(decoded, source.file);

      const x = column * frameSize.width;
      const y = row * frameSize.height;
      composites.push({ input: source.file, left: x, top: y });
      frames.push({
        x,
        y,
        staffTip: findStaffTip(decoded, source.file),
        ground: findGround(decoded, source.file),
      });
    }

    manifest.clips[clip] = frames;
  }

  manifest.frameWidth = frameSize!.width;
  manifest.frameHeight = frameSize!.height;
  manifest.width = columns * frameSize!.width;
  manifest.height = clipNames.length * frameSize!.height;

  await mkdir(join('public', 'sprites'), { recursive: true });
  await sharp({
    create: {
      width: columns * frameSize!.width,
      height: clipNames.length * frameSize!.height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(SHEET_PATH);

  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  const portrait = clips.get(PORTRAIT_CLIP)?.[0];
  if (!portrait) throw new Error(`No ${PORTRAIT_CLIP} frames for the portrait`);
  await writePortrait(portrait.file, manifest.clips[PORTRAIT_CLIP][0].staffTip);

  console.log(
    `Packed ${composites.length} frames in ${clipNames.length} clip(s) into ${SHEET_PATH}`,
  );
}

await main();
