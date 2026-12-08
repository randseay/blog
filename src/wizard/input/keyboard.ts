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

/** Tracks held movement keys while attached. */
export class KeyboardInput {
  #held = new Set<string>();
  #target: Window | null = null;

  get move(): Vec2 {
    return moveIntent(this.#held);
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
