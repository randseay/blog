import type { Rect } from '../engine/rect';

/** A link on the page the wizard can walk up to and open. */
export interface PageLink {
  rect: Rect;
  href: string;
  highlight(on: boolean): void;
}

/** What the world needs to know about the page, in viewport CSS pixels. */
export interface PageSource {
  obstacles(): readonly Rect[];
  links(): readonly PageLink[];
}

/** Things he can't walk over. Opt more in with `data-wizard-obstacle`. */
const OBSTACLE_SELECTOR = 'img, [data-wizard-obstacle]';
const LINK_SELECTOR = 'a[href]';
/** Set on the link he's next to; styled in `globals.css`. */
const TARGET_ATTRIBUTE = 'data-wizard-target';

const toRect = (element: Element): Rect => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
};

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
      .map(toRect)
      .filter(isVisible);

    this.#links = [
      ...document.querySelectorAll<HTMLAnchorElement>(LINK_SELECTOR),
    ]
      .map((element) => ({
        rect: toRect(element),
        href: element.href,
        highlight: (on: boolean) =>
          element.toggleAttribute(TARGET_ATTRIBUTE, on),
      }))
      .filter((link) => isVisible(link.rect));
  }
}
