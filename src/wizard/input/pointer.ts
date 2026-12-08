import type { Vec2 } from '../engine/vector';

/**
 * Makes the wizard clickable even though the canvas ignores pointer events.
 * Hovering him shows a pointer cursor, and clicking him is swallowed so a link
 * underneath doesn't fire too.
 */
export class PointerInput {
  /** Set on <html> while hovering him; see `globals.css`. */
  static readonly HOVER_CLASS = 'wizard-hover';

  #hitTest: (point: Vec2) => boolean;
  #onActivate: () => void;
  #enabled = true;
  #fine = matchMedia('(pointer: fine)');

  constructor(hitTest: (point: Vec2) => boolean, onActivate: () => void) {
    this.#hitTest = hitTest;
    this.#onActivate = onActivate;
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

  #active(point: Vec2) {
    // Wizard mode is keyboard only for now, so taps on touch screens pass through.
    return this.#enabled && this.#fine.matches && this.#hitTest(point);
  }

  #onMove = (event: PointerEvent) => {
    this.#setHover(this.#active({ x: event.clientX, y: event.clientY }));
  };

  #onClick = (event: MouseEvent) => {
    if (!this.#active({ x: event.clientX, y: event.clientY })) return;
    event.preventDefault();
    event.stopPropagation();
    this.#setHover(false);
    this.#onActivate();
  };

  #setHover(hovering: boolean) {
    document.documentElement.classList.toggle(
      PointerInput.HOVER_CLASS,
      hovering,
    );
  }
}
