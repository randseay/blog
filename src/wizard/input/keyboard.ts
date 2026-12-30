import { vec, type Vec2 } from '../engine/vector';

/** Physical key positions (`event.code`), so WASD works on any layout. */
const BINDINGS: Record<string, Vec2> = {
  ArrowUp: vec(0, -1),
  KeyW: vec(0, -1),
  ArrowDown: vec(0, 1),
  KeyS: vec(0, 1),
  ArrowLeft: vec(-1, 0),
  KeyA: vec(-1, 0),
  ArrowRight: vec(1, 0),
  KeyD: vec(1, 0),
};

export type KeyAction = 'interact' | 'ghost';

/** Held to run. */
const RUN_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

/** Keys that fire once per press rather than being held. */
const ACTIONS: Record<string, KeyAction> = {
  KeyE: 'interact',
  Enter: 'interact',
  KeyG: 'ghost',
};

/** Unit-length move direction for the held keys, so diagonals aren't faster. */
export function moveIntent(held: Iterable<string>): Vec2 {
  let x = 0;
  let y = 0;
  for (const code of held) {
    const binding = BINDINGS[code];
    if (!binding) continue;
    x += binding.x;
    y += binding.y;
  }
  // Opposite keys cancel; clamp so holding W and ArrowUp isn't double speed.
  x = Math.sign(x);
  y = Math.sign(y);
  const length = Math.hypot(x, y);
  return length === 0 ? vec(0, 0) : vec(x / length, y / length);
}

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

/** Tracks held movement keys and reports action presses while attached. */
export class KeyboardInput {
  #held = new Set<string>();
  #target: Window | null = null;
  #onAction: (action: KeyAction) => void;

  constructor(onAction: (action: KeyAction) => void) {
    this.#onAction = onAction;
  }

  get move(): Vec2 {
    return moveIntent(this.#held);
  }

  get running() {
    for (const code of RUN_KEYS) if (this.#held.has(code)) return true;
    return false;
  }

  attach(target: Window) {
    if (this.#target) return;
    this.#target = target;
    target.addEventListener('keydown', this.#onKeyDown);
    target.addEventListener('keyup', this.#onKeyUp);
    target.addEventListener('blur', this.#clear);
  }

  detach() {
    if (!this.#target) return;
    this.#target.removeEventListener('keydown', this.#onKeyDown);
    this.#target.removeEventListener('keyup', this.#onKeyUp);
    this.#target.removeEventListener('blur', this.#clear);
    this.#target = null;
    this.#clear();
  }

  #onKeyDown = (event: KeyboardEvent) => {
    // Leave browser and OS shortcuts alone.
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // Arrow keys belong to whatever form control has focus, like a slider.
    if (isEditable(event.target)) return;
    const action = ACTIONS[event.code];
    if (action) {
      event.preventDefault();
      if (!event.repeat) this.#onAction(action);
      return;
    }
    if (RUN_KEYS.has(event.code)) {
      this.#held.add(event.code);
      return;
    }
    if (!(event.code in BINDINGS)) return;
    // Arrow keys would otherwise scroll the page.
    event.preventDefault();
    this.#held.add(event.code);
  };

  #onKeyUp = (event: KeyboardEvent) => {
    this.#held.delete(event.code);
  };

  /** Keyup never arrives if focus leaves mid-press, so drop everything. */
  #clear = () => {
    this.#held.clear();
  };
}
