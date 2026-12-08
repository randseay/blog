export interface Clip<Frame> {
  frames: readonly Frame[];
  /** Seconds per frame, one entry per frame. */
  durations: readonly number[];
  loop: boolean;
}

/** Plays one clip at a time, advanced by the simulation step. */
export class AnimationPlayer<Frame> {
  #clip: Clip<Frame>;
  #index = 0;
  #elapsed = 0;
  #finished = false;
  /** Playback speed multiplier, e.g. 2 plays the clip twice as fast. */
  rate = 1;

  constructor(clip: Clip<Frame>) {
    this.#clip = clip;
  }

  get frame(): Frame {
    return this.#clip.frames[this.#index];
  }

  get frameIndex() {
    return this.#index;
  }

  /** True once a non-looping clip has shown its last frame for its full duration. */
  get finished() {
    return this.#finished;
  }

  /** Switches clips. Playing the clip that's already playing is a no-op. */
  play(clip: Clip<Frame>) {
    if (clip === this.#clip) return;
    this.#clip = clip;
    this.#index = 0;
    this.#elapsed = 0;
    this.#finished = false;
  }

  update(step: number) {
    if (this.#finished) return;
    this.#elapsed += step * this.rate;

    while (this.#elapsed >= this.#clip.durations[this.#index]) {
      this.#elapsed -= this.#clip.durations[this.#index];
      if (this.#index < this.#clip.frames.length - 1) {
        this.#index++;
      } else if (this.#clip.loop) {
        this.#index = 0;
      } else {
        this.#finished = true;
        this.#elapsed = 0;
        return;
      }
    }
  }
}
