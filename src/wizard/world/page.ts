import type { Rect } from '../engine/rect';
import { isEffectName, playEffect, type EffectName } from './effects';

/** What happens when he uses something. */
export type Interaction =
  /** Links go through the app's router, so it's reported as an event. */
  | { type: 'navigate'; href: string }
  /** Everything else happens right on the page; `verb` names it for prompts. */
  | { type: 'press'; verb: 'press' | 'restart' | EffectName; press(): void };

/** Something on the page he can walk up to and use. */
export interface Interactable {
  /** One rect per line box, so a link that wraps isn't one giant block. */
  rects: readonly Rect[];
  /** What it's called, for prompts like "Open About". */
  label: string;
  interaction: Interaction;
  highlight(on: boolean): void;
}

/** What the world needs to know about the page, in viewport CSS pixels. */
export interface PageSource {
  obstacles(): readonly Rect[];
  interactables(): readonly Interactable[];
  /** What he stops beside when he arrives, if the page marks something. */
  spawnAnchor(): Rect | null;
  /** Scrolls the page by up to `dy`; returns how far it actually went. */
  scrollBy(dy: number): number;
}

/** Things he can't walk over. Opt more in with `data-wizard-obstacle`. */
const OBSTACLE_SELECTOR = 'img, video, [data-wizard-obstacle]';
/**
 * Links and buttons, minus wizard mode's own controls (they live in the
 * dialog) and anything opted out with `data-wizard-ignore`.
 */
const INTERACTABLE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  '[role="button"]',
  'img',
  'video',
  '[data-wizard-effect]',
]
  .map((selector) => `${selector}:not(dialog *, [data-wizard-ignore])`)
  .join(', ');
const SPAWN_SELECTOR = '[data-wizard-spawn]';
/** Gives anything an effect he can play, like `spin`; see `effects.ts`. */
const EFFECT_ATTRIBUTE = 'data-wizard-effect';
/** Overrides the name used in prompts, for things without good text. */
const LABEL_ATTRIBUTE = 'data-wizard-label';
/** Set on whatever he's next to; styled in `globals.css`. */
const TARGET_ATTRIBUTE = 'data-wizard-target';

function toRect({ x, y, width, height }: DOMRectReadOnly): Rect {
  return { x, y, width, height };
}

function isVisible({ x, y, width, height }: Rect): boolean {
  return (
    width > 0 &&
    height > 0 &&
    x + width > 0 &&
    y + height > 0 &&
    x < innerWidth &&
    y < innerHeight
  );
}

function interactionFor(element: HTMLElement): Interaction {
  if (element instanceof HTMLAnchorElement) {
    return { type: 'navigate', href: element.href };
  }
  if (element instanceof HTMLVideoElement) {
    return {
      type: 'press',
      verb: 'restart',
      press() {
        element.currentTime = 0;
        // Rejected when the browser blocks playback; it just stays paused.
        element.play().catch(() => undefined);
      },
    };
  }
  const named = element.getAttribute(EFFECT_ATTRIBUTE);
  const effect: EffectName | null = isEffectName(named)
    ? named
    : element instanceof HTMLImageElement
      ? 'spin'
      : null;
  if (effect) {
    return {
      type: 'press',
      verb: effect,
      press: () => playEffect(element, effect),
    };
  }
  return { type: 'press', verb: 'press', press: () => element.click() };
}

/** Longest label shown before truncating. */
const MAX_LABEL = 32;

/**
 * The accessible name, roughly: an explicit wizard label, aria-label, alt
 * text, text, title, then host.
 */
function labelFor(element: HTMLElement): string {
  const name =
    element.getAttribute(LABEL_ATTRIBUTE) ??
    element.getAttribute('aria-label') ??
    (element instanceof HTMLImageElement ? element.alt || null : null) ??
    (element.textContent?.trim() || null) ??
    element.getAttribute('title') ??
    (element instanceof HTMLAnchorElement ? element.hostname : '');
  const clean = name.replace(/\s+/g, ' ').trim();
  return clean.length > MAX_LABEL ? `${clean.slice(0, MAX_LABEL - 1)}…` : clean;
}

/**
 * Reads obstacles and links from the DOM. Layout is only measured again after
 * something could have moved them: scrolling, resizing, or DOM changes.
 */
export class DomPageSource implements PageSource {
  #dirty = true;
  #obstacles: Rect[] = [];
  #interactables: Interactable[] = [];
  #mutations: MutationObserver;
  #resizes: ResizeObserver;

  constructor() {
    addEventListener('scroll', this.#invalidate, {
      capture: true,
      passive: true,
    });
    addEventListener('resize', this.#invalidate);
    // Route changes and late-loading content.
    this.#mutations = new MutationObserver(this.#invalidate);
    this.#mutations.observe(document.body, { childList: true, subtree: true });
    // Images finishing loading and other reflows.
    this.#resizes = new ResizeObserver(this.#invalidate);
    this.#resizes.observe(document.body);
  }

  obstacles() {
    this.#refresh();
    return this.#obstacles;
  }

  interactables() {
    this.#refresh();
    return this.#interactables;
  }

  /** Sub-pixel scroll requests, carried until they add up to a whole pixel. */
  #scrollRemainder = 0;

  scrollBy(dy: number) {
    const root = document.scrollingElement ?? document.documentElement;
    const atEnd =
      dy > 0 ? scrollY + innerHeight >= root.scrollHeight - 1 : scrollY <= 0;
    if (atEnd) {
      this.#scrollRemainder = 0;
      return 0;
    }
    this.#scrollRemainder += dy;
    const whole = Math.trunc(this.#scrollRemainder);
    if (whole === 0) return dy;
    const before = scrollY;
    // Instant, so a smooth `scroll-behavior` doesn't lag behind his steps.
    scrollBy({ top: whole, behavior: 'instant' });
    const moved = scrollY - before;
    this.#scrollRemainder -= whole;
    // At the end of the page: report the shortfall so he walks instead.
    if (moved !== whole) {
      this.#scrollRemainder = 0;
      return moved;
    }
    return dy;
  }

  spawnAnchor() {
    const anchor = document.querySelector(SPAWN_SELECTOR);
    return anchor ? toRect(anchor.getBoundingClientRect()) : null;
  }

  destroy() {
    removeEventListener('scroll', this.#invalidate, { capture: true });
    removeEventListener('resize', this.#invalidate);
    this.#mutations.disconnect();
    this.#resizes.disconnect();
    for (const element of document.querySelectorAll(`[${TARGET_ATTRIBUTE}]`)) {
      element.removeAttribute(TARGET_ATTRIBUTE);
    }
  }

  #invalidate = () => {
    this.#dirty = true;
  };

  #refresh() {
    if (!this.#dirty) return;
    this.#dirty = false;

    this.#obstacles = [...document.querySelectorAll(OBSTACLE_SELECTOR)]
      .map((element) => toRect(element.getBoundingClientRect()))
      .filter(isVisible);

    this.#interactables = [
      ...document.querySelectorAll<HTMLElement>(INTERACTABLE_SELECTOR),
    ]
      .map((element): Interactable => ({
        rects: [...element.getClientRects()].map(toRect).filter(isVisible),
        label: labelFor(element),
        interaction: interactionFor(element),
        highlight: (on: boolean) =>
          element.toggleAttribute(TARGET_ATTRIBUTE, on),
      }))
      .filter((interactable) => interactable.rects.length > 0);
  }
}
