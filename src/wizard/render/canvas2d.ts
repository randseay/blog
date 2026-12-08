import { lightFalloff } from './light';
import type {
  LightDraw,
  Renderer,
  Scene,
  SpriteDraw,
  Viewport,
} from './renderer';

/** Light color, a soft version of the staff gem. */
const LIGHT_RGB = [255, 140, 200] as const;
/** Peak opacity of the glow drawn on the page behind the wizard. */
const GLOW_OPACITY = 0.35;

interface Canvas2DRendererOptions {
  canvas: HTMLCanvasElement;
  sheet: CanvasImageSource;
  frameWidth: number;
  frameHeight: number;
  /** CSS pixels per art pixel. */
  artScale: number;
}

function createBuffer(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas 2D is not available');
  return { canvas, context };
}

/**
 * Canvas 2D backend. Sprites and light are composed at art resolution, then
 * scaled up with nearest neighbor so every art pixel is a crisp square.
 */
export class Canvas2DRenderer implements Renderer {
  #canvas: HTMLCanvasElement;
  #context: CanvasRenderingContext2D;
  #sheet: CanvasImageSource;
  #frameWidth: number;
  #frameHeight: number;
  #artScale: number;
  #viewport: Viewport = { width: 0, height: 0, pixelRatio: 1 };
  #sprite: ReturnType<typeof createBuffer>;
  #glow: { key: string; canvas: HTMLCanvasElement } | null = null;
  #shadow: { key: string; canvas: HTMLCanvasElement } | null = null;

  constructor({
    canvas,
    sheet,
    frameWidth,
    frameHeight,
    artScale,
  }: Canvas2DRendererOptions) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not available');
    this.#canvas = canvas;
    this.#context = context;
    this.#sheet = sheet;
    this.#frameWidth = frameWidth;
    this.#frameHeight = frameHeight;
    this.#artScale = artScale;
    this.#sprite = createBuffer(frameWidth, frameHeight);
  }

  /** Device pixels per art pixel, kept whole so art pixels stay square. */
  get #pixelSize() {
    return Math.max(1, Math.round(this.#artScale * this.#viewport.pixelRatio));
  }

  resize(viewport: Viewport) {
    this.#viewport = viewport;
    this.#canvas.width = Math.round(viewport.width * viewport.pixelRatio);
    this.#canvas.height = Math.round(viewport.height * viewport.pixelRatio);
  }

  render(scene: Scene) {
    const context = this.#context;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    context.imageSmoothingEnabled = false;

    for (const light of scene.lights) {
      if (light.intensity > 0) this.#drawGlow(light);
    }
    // Every shadow goes down before any sprite, so none lands on a character.
    for (const sprite of scene.sprites) {
      if (sprite.shadow) this.#drawShadow(sprite, scene.shadowOpacity);
    }
    for (const sprite of scene.sprites) {
      this.#drawSprite(sprite, scene);
    }
  }

  destroy() {
    this.#context.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
  }

  #toDevice(css: number) {
    return Math.round(css * this.#viewport.pixelRatio);
  }

  #drawGlow({ center, radius, intensity }: LightDraw) {
    const size = radius * 2 + 1;
    const canvas = this.#glowBuffer(radius, intensity);

    const pixelSize = this.#pixelSize;
    this.#context.globalCompositeOperation = 'lighter';
    this.#context.drawImage(
      canvas,
      this.#toDevice(center.x) - (radius + 0.5) * pixelSize,
      this.#toDevice(center.y) - (radius + 0.5) * pixelSize,
      size * pixelSize,
      size * pixelSize,
    );
    this.#context.globalCompositeOperation = 'source-over';
  }

  /** Glow is only rebuilt when its radius or (quantized) intensity changes. */
  #glowBuffer(radius: number, intensity: number) {
    const level = Math.round(intensity * 32) / 32;
    const key = `${radius}:${level}`;
    if (this.#glow?.key === key) return this.#glow.canvas;

    const size = radius * 2 + 1;
    const { canvas, context } = createBuffer(size, size);
    const image = context.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const falloff = lightFalloff(
          Math.hypot(x - radius, y - radius),
          radius,
        );
        const i = (y * size + x) * 4;
        image.data[i] = LIGHT_RGB[0];
        image.data[i + 1] = LIGHT_RGB[1];
        image.data[i + 2] = LIGHT_RGB[2];
        image.data[i + 3] = Math.round(255 * falloff * GLOW_OPACITY * level);
      }
    }
    context.putImageData(image, 0, 0);

    this.#glow = { key, canvas };
    return canvas;
  }

  #drawShadow({ frame, position, shadow }: SpriteDraw, opacity: number) {
    if (!shadow) return;
    const { width, height } = shadow;
    const pixelSize = this.#pixelSize;
    // Same origin as the sprite, offset in whole art pixels, so they share a grid.
    const left = Math.round(frame.ground.x - width / 2);
    const top = Math.round(frame.ground.y - height / 2);
    this.#context.drawImage(
      this.#shadowBuffer(width, height, opacity),
      this.#toDevice(position.x) + left * pixelSize,
      this.#toDevice(position.y) + top * pixelSize,
      width * pixelSize,
      height * pixelSize,
    );
  }

  /** A black pixel ellipse, rebuilt only when its size or opacity changes. */
  #shadowBuffer(width: number, height: number, opacity: number) {
    const key = `${width}x${height}@${opacity}`;
    if (this.#shadow?.key === key) return this.#shadow.canvas;

    const { canvas, context } = createBuffer(width, height);
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = (x + 0.5 - width / 2) / (width / 2);
        const dy = (y + 0.5 - height / 2) / (height / 2);
        if (dx * dx + dy * dy > 1) continue;
        const i = (y * width + x) * 4;
        image.data[i + 3] = Math.round(255 * opacity);
      }
    }
    context.putImageData(image, 0, 0);

    this.#shadow = { key, canvas };
    return canvas;
  }

  #drawSprite({ frame, position, opacity = 1 }: SpriteDraw, scene: Scene) {
    const { canvas, context } = this.#sprite;
    const width = this.#frameWidth;
    const height = this.#frameHeight;

    context.clearRect(0, 0, width, height);
    context.drawImage(
      this.#sheet,
      frame.x,
      frame.y,
      width,
      height,
      0,
      0,
      width,
      height,
    );

    if (scene.ambient < 1) {
      this.#shade(position, scene);
    }

    const pixelSize = this.#pixelSize;
    this.#context.globalAlpha = opacity;
    this.#context.drawImage(
      canvas,
      this.#toDevice(position.x),
      this.#toDevice(position.y),
      width * pixelSize,
      height * pixelSize,
    );
    this.#context.globalAlpha = 1;
  }

  /** Dims each art pixel by ambient light, brightened by nearby lights. */
  #shade(position: SpriteDraw['position'], { ambient, lights }: Scene) {
    const { context } = this.#sprite;
    const width = this.#frameWidth;
    const height = this.#frameHeight;
    const image = context.getImageData(0, 0, width, height);

    // Light centers relative to the sprite, in art pixels.
    const local = lights.map((light) => ({
      x: (light.center.x - position.x) / this.#artScale,
      y: (light.center.y - position.y) / this.#artScale,
      radius: light.radius,
      intensity: light.intensity,
    }));

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (image.data[i + 3] === 0) continue;

        let lit = 0;
        for (const light of local) {
          const distance = Math.hypot(x + 0.5 - light.x, y + 0.5 - light.y);
          lit = Math.max(
            lit,
            lightFalloff(distance, light.radius) * light.intensity,
          );
        }
        const brightness = ambient + (1 - ambient) * lit;
        image.data[i] *= brightness;
        image.data[i + 1] *= brightness;
        image.data[i + 2] *= brightness;
      }
    }
    context.putImageData(image, 0, 0);
  }
}
