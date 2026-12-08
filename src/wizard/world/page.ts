import type { Rect } from '../engine/rect';

/** What happens when he uses something. */
export type Interaction =
  /** Links go through the app's router, so it's reported as an event. */
  | { type: 'navigate'; href: string }
  /** Buttons are simply pressed. */
  | { type: 'press'; press(): void };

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
}

/** Things he can't walk over. Opt more in with `data-wizard-obstacle`. */
const OBSTACLE_SELECTOR = 'img, [data-wizard-obstacle]';
/**
 * Links and buttons, minus wizard mode's own controls (they live in the
 * dialog) and anything opted out with `data-wizard-ignore`.
 */
const INTERACTABLE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  '[role="button"]',
]
  .map((selector) => `${selector}:not(dialog *, [data-wizard-ignore])`)
  .join(', ');
const SPAWN_SELECTOR = '[data-wizard-spawn]';
/** Set on whatever he's next to; styled in `globals.css`. */
const TARGET_ATTRIBUTE = 'data-wizard-target';

const toRect = ({ x, y, width, height }: DOMRectReadOnly): Rect => ({
  x,
  y,
  width,
  height,
});

const isVisible = ({ x, y, width, height }: Rect) =>
  width > 0 &&
  height > 0 &&
  x + width > 0 &&
  y + height > 0 &&
  x < innerWidth &&
  y < innerHeight;

/** Longest label shown before truncating. */
const MAX_LABEL = 32;

/** The accessible name, roughly: aria-label, then text, then title, then host. */
function labelFor(element: HTMLElement): string {
  const name =
    element.getAttribute('aria-label') ??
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
        interaction:
          element instanceof HTMLAnchorElement
            ? { type: 'navigate', href: element.href }
            : { type: 'press', press: () => element.click() },
        highlight: (on: boolean) =>
          element.toggleAttribute(TARGET_ATTRIBUTE, on),
      }))
      .filter((interactable) => interactable.rects.length > 0);
  }
}
