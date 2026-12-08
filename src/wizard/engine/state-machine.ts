/**
 * A state owns its own behavior. `update` returns the next state's name to
 * transition, or nothing to stay put.
 */
export interface State<Name extends string, Context> {
  enter?(context: Context): void;
  update?(context: Context, step: number): Name | void;
  exit?(context: Context): void;
}

export type States<Name extends string, Context> = Record<
  Name,
  State<Name, Context>
>;

/** Minimal typed finite state machine. New behaviors are new entries in `states`. */
export class StateMachine<Name extends string, Context> {
  #states: States<Name, Context>;
  #context: Context;
  #current: Name;

  constructor(states: States<Name, Context>, initial: Name, context: Context) {
    this.#states = states;
    this.#context = context;
    this.#current = initial;
    this.#states[initial].enter?.(context);
  }

  get current() {
    return this.#current;
  }

  /** Transitions immediately, even to the current state (re-entering it). */
  transition(next: Name) {
    this.#states[this.#current].exit?.(this.#context);
    this.#current = next;
    this.#states[next].enter?.(this.#context);
  }

  update(step: number) {
    const next = this.#states[this.#current].update?.(this.#context, step);
    if (next !== undefined) this.transition(next);
  }
}
