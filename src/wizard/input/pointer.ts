import type { Vec2 } from '../engine/vector';

/**
 * Makes the wizard clickable even though the canvas ignores pointer events.
 * Hovering him shows a pointer cursor, and clicking him is swallowed so a link
 * underneath doesn't fire too. Wizard mode is keyboard only for now, so on
 * touch screens a tap pokes him instead.
 */
export class PointerInput {
  /** Set on <html> while hovering him; see `globals.css`. */
  static readonly HOVER_CLASS = 'wizard-hover';

  #hitTest: (point: Vec2) => boolean;
  #onActivate: () => void;
  #onPoke: () => void;
  #enabled = true;
  #fine = matchMedia('(pointer: fine)');

  constructor(
    hitTest: (point: Vec2) => boolean,
    onActivate: () => void,
    onPoke: () => void,
  ) {
    this.#hitTest = hitTest;
    this.#onActivate = onActivate;
    this.#onPoke = onPoke;
    addEventListener('pointermove', this.#onMove, { passive: true });
    addEventListener('click', this.#onClick, { capture: true });
  }

  /** Off while you're already steering him. */
  set enabled(enabled: boolean) {
    this.#enabled = enabled;
    if (!enabled) this.#setHover(false);
  }

  destroy() {
    removeEventListener('pointermove', this.#onMove);
    removeEventListener('click', this.#onClick, { capture: true });
    this.#setHover(false);
  }

  #hits(point: Vec2) {
    return this.#enabled && this.#hitTest(point);
  }

  #onMove = (event: PointerEvent) => {
    const point = { x: event.clientX, y: event.clientY };
    this.#setHover(this.#fine.matches && this.#hits(point));
  };

  #onClick = (event: MouseEvent) => {
    if (!this.#hits({ x: event.clientX, y: event.clientY })) return;
    event.preventDefault();
    event.stopPropagation();
    this.#setHover(false);
    if (this.#fine.matches) this.#onActivate();
    else this.#onPoke();
  };

  #setHover(hovering: boolean) {
    document.documentElement.classList.toggle(
      PointerInput.HOVER_CLASS,
      hovering,
    );
  }
}
