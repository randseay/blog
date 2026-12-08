export interface LoopCallbacks {
  /** Advances the simulation by exactly `step` seconds. */
  update(step: number): void;
  /** Draws the current state. `alpha` is how far we are into the next step. */
  render(alpha: number): void;
}

export interface Scheduler {
  request(callback: (now: number) => void): number;
  cancel(handle: number): void;
}

const browserScheduler: Scheduler = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

/**
 * Fixed timestep game loop.
 *
 * Simulation runs at a constant rate regardless of display refresh rate, so
 * movement speed is identical on 60Hz and 120Hz screens. Rendering happens
 * once per animation frame.
 */
export class FixedStepLoop {
  /** Avoids a spiral of death after the tab was throttled or a long stall. */
  static readonly MAX_FRAME_TIME = 0.25;

  readonly step: number;
  #callbacks: LoopCallbacks;
  #scheduler: Scheduler;
  #handle: number | null = null;
  #last: number | null = null;
  #accumulator = 0;

  constructor(
    callbacks: LoopCallbacks,
    { stepsPerSecond = 60, scheduler = browserScheduler } = {},
  ) {
    this.step = 1 / stepsPerSecond;
    this.#callbacks = callbacks;
    this.#scheduler = scheduler;
  }

  get running() {
    return this.#handle !== null;
  }

  start() {
    if (this.running) return;
    this.#last = null;
    this.#accumulator = 0;
    this.#handle = this.#scheduler.request(this.#tick);
  }

  stop() {
    if (this.#handle !== null) this.#scheduler.cancel(this.#handle);
    this.#handle = null;
  }

  /** Runs one frame. Public so tests can drive the loop deterministically. */
  tick(now: number) {
    const seconds = now / 1000;
    const frameTime =
      this.#last === null
        ? 0
        : Math.min(seconds - this.#last, FixedStepLoop.MAX_FRAME_TIME);
    this.#last = seconds;

    this.#accumulator += frameTime;
    while (this.#accumulator >= this.step) {
      this.#callbacks.update(this.step);
      this.#accumulator -= this.step;
    }
    this.#callbacks.render(this.#accumulator / this.step);
  }

  #tick = (now: number) => {
    this.tick(now);
    if (this.#handle !== null) {
      this.#handle = this.#scheduler.request(this.#tick);
    }
  };
}
