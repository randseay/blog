import type { Rect } from '../engine/rect';

/** A link on the page the wizard can walk up to and open. */
export interface PageLink {
  /** One rect per line box, so a link that wraps isn't one giant block. */
  rects: readonly Rect[];
  href: string;
  highlight(on: boolean): void;
}

/** What the world needs to know about the page, in viewport CSS pixels. */
export interface PageSource {
  obstacles(): readonly Rect[];
  links(): readonly PageLink[];
  /** What he stops beside when he arrives, if the page marks something. */
  spawnAnchor(): Rect | null;
}

/** Things he can't walk over. Opt more in with `data-wizard-obstacle`. */
const OBSTACLE_SELECTOR = 'img, [data-wizard-obstacle]';
const LINK_SELECTOR = 'a[href]';
const SPAWN_SELECTOR = '[data-wizard-spawn]';
/** Set on the link he's next to; styled in `globals.css`. */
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

/**
 * Reads obstacles and links from the DOM. Layout is only measured again after
 * something could have moved them: scrolling, resizing, or DOM changes.
 */
export class DomPageSource implements PageSource {
  #dirty = true;
  #obstacles: Rect[] = [];
  #links: PageLink[] = [];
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

  links() {
    this.#refresh();
    return this.#links;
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

    this.#links = [
      ...document.querySelectorAll<HTMLAnchorElement>(LINK_SELECTOR),
    ]
      .map((element) => ({
        rects: [...element.getClientRects()].map(toRect).filter(isVisible),
        href: element.href,
        highlight: (on: boolean) =>
          element.toggleAttribute(TARGET_ATTRIBUTE, on),
      }))
      .filter((link) => link.rects.length > 0);
  }
}
