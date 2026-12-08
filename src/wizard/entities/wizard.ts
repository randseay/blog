import type { Action, ClipLibrary, Direction } from '../assets/clips';
import type { SpriteFrame } from '../assets/types';
import { AnimationPlayer } from '../engine/animation';
import { StateMachine, type States } from '../engine/state-machine';
import { clamp, lerp, moveToward, sub, vec, type Vec2 } from '../engine/vector';
import type { LightDraw, SpriteDraw } from '../render/renderer';

/** Walking speed in CSS pixels per second. */
const WALK_SPEED = 60;
/** Speed when you're steering, a bit brisker than his stroll. */
const CONTROL_SPEED = 120;
/** Seconds the light takes to fully turn on or off. */
const LIGHT_FADE = 0.4;
/** Light bubble radius in art pixels. */
const LIGHT_RADIUS = 22;
/** How long he lingers between strolls, in seconds. */
const IDLE_MIN = 1.5;
const IDLE_MAX = 4;
/** Farthest a single stroll goes, in CSS pixels. */
const STROLL_MAX = 360;

export interface WorldBounds {
  width: number;
  height: number;
}

export interface WizardEnvironment {
  bounds(): WorldBounds;
  /** When true he doesn't wander or animate on his own. */
  reducedMotion(): boolean;
  random(): number;
}

export interface WizardSnapshot {
  x: number;
  y: number;
  facing: Direction;
}

type WizardState = 'idle' | 'walk' | 'controlled';

interface Context {
  wizard: Wizard;
  environment: WizardEnvironment;
}

export function facingFor(delta: Vec2, fallback: Direction): Direction {
  if (delta.x === 0 && delta.y === 0) return fallback;
  if (Math.abs(delta.x) > Math.abs(delta.y)) {
    return delta.x > 0 ? 'right' : 'left';
  }
  return delta.y > 0 ? 'front' : 'back';
}

const states: States<WizardState, Context> = {
  idle: {
    enter({ wizard, environment }) {
      wizard.play('idle');
      wizard.restTimer =
        IDLE_MIN + environment.random() * (IDLE_MAX - IDLE_MIN);
    },
    update({ wizard, environment }, step) {
      if (environment.reducedMotion()) return;
      wizard.restTimer -= step;
      if (wizard.restTimer <= 0) {
        wizard.target = wizard.pickStroll();
        return 'walk';
      }
    },
  },
  walk: {
    enter({ wizard }) {
      wizard.play('walk');
    },
    update({ wizard, environment }, step) {
      if (environment.reducedMotion() || !wizard.target) return 'idle';
      const next = moveToward(
        wizard.position,
        wizard.target,
        WALK_SPEED * step,
      );
      wizard.face(facingFor(sub(next, wizard.position), wizard.facing));
      wizard.position = next;
      if (next.x === wizard.target.x && next.y === wizard.target.y) {
        wizard.target = null;
        return 'idle';
      }
    },
  },
  controlled: {
    enter({ wizard }) {
      wizard.target = null;
      wizard.play('idle');
    },
    update({ wizard }, step) {
      const { intent } = wizard;
      if (intent.x === 0 && intent.y === 0) {
        wizard.play('idle');
        return;
      }
      wizard.play('walk');
      wizard.face(facingFor(intent, wizard.facing));
      wizard.moveTo(
        vec(
          wizard.position.x + intent.x * CONTROL_SPEED * step,
          wizard.position.y + intent.y * CONTROL_SPEED * step,
        ),
      );
    },
    exit({ wizard }) {
      wizard.intent = vec(0, 0);
    },
  },
};

/**
 * The wizard. Position is his feet, in viewport CSS pixels, so he stays put
 * while the page scrolls underneath him.
 */
export class Wizard {
  position: Vec2;
  /** Position at the previous step, for render interpolation. */
  previous: Vec2;
  facing: Direction;
  target: Vec2 | null = null;
  /** Unit-length direction you're steering him, when controlled. */
  intent: Vec2 = vec(0, 0);
  restTimer = 0;
  #light = 0;
  #lightTarget = 0;

  readonly #clips: ClipLibrary;
  readonly #animation: AnimationPlayer<SpriteFrame>;
  readonly #machine: StateMachine<WizardState, Context>;
  readonly #environment: WizardEnvironment;
  readonly #artScale: number;
  readonly #frameWidth: number;
  readonly #frameHeight: number;
  #action: Action = 'idle';

  constructor(options: {
    clips: ClipLibrary;
    environment: WizardEnvironment;
    artScale: number;
    frameWidth: number;
    frameHeight: number;
    snapshot: WizardSnapshot | null;
    lightOn: boolean;
  }) {
    this.#clips = options.clips;
    this.#environment = options.environment;
    this.#artScale = options.artScale;
    this.#frameWidth = options.frameWidth;
    this.#frameHeight = options.frameHeight;

    const { snapshot } = options;
    this.facing = snapshot?.facing ?? 'front';
    this.position = this.#clampToBounds(
      snapshot ? vec(snapshot.x, snapshot.y) : this.#spawnPoint(),
    );
    this.previous = this.position;
    this.#light = this.#lightTarget = options.lightOn ? 1 : 0;

    this.#animation = new AnimationPlayer(this.#clips('idle', this.facing));
    this.#machine = new StateMachine(states, 'idle', {
      wizard: this,
      environment: this.#environment,
    });
  }

  get state() {
    return this.#machine.current;
  }

  /** Sprite width and height in CSS pixels. */
  get #size() {
    return vec(
      this.#frameWidth * this.#artScale,
      this.#frameHeight * this.#artScale,
    );
  }

  play(action: Action) {
    this.#action = action;
    this.#animation.play(this.#clips(action, this.facing));
  }

  face(direction: Direction) {
    if (direction === this.facing) return;
    this.facing = direction;
    this.#animation.play(this.#clips(this.#action, direction));
  }

  /** Hands control to the player, or back to his own wandering. */
  setControlled(controlled: boolean) {
    if (controlled === (this.state === 'controlled')) return;
    this.#machine.transition(controlled ? 'controlled' : 'idle');
  }

  /** Moves him, kept fully on screen. */
  moveTo(point: Vec2) {
    this.position = this.#clampToBounds(point);
  }

  setLight(on: boolean) {
    this.#lightTarget = on ? 1 : 0;
  }

  /** A random nearby point that keeps him fully on screen. */
  pickStroll(): Vec2 {
    const angle = this.#environment.random() * Math.PI * 2;
    const distance = (0.3 + this.#environment.random() * 0.7) * STROLL_MAX;
    return this.#clampToBounds(
      vec(
        this.position.x + Math.cos(angle) * distance,
        this.position.y + Math.sin(angle) * distance,
      ),
    );
  }

  /** Keeps him on screen after the viewport changes size. */
  constrain() {
    this.position = this.#clampToBounds(this.position);
    this.previous = this.#clampToBounds(this.previous);
    if (this.target) this.target = this.#clampToBounds(this.target);
  }

  update(step: number) {
    this.previous = this.position;
    this.#machine.update(step);
    // Reduced motion stops motion he does on his own, not motion you ask for.
    if (this.state === 'controlled' || !this.#environment.reducedMotion()) {
      this.#animation.update(step);
    }

    const fade = this.#environment.reducedMotion() ? 1 : step / LIGHT_FADE;
    this.#light =
      this.#light < this.#lightTarget
        ? Math.min(this.#light + fade, this.#lightTarget)
        : Math.max(this.#light - fade, this.#lightTarget);
  }

  /** What to draw, interpolated `alpha` of the way to the current step. */
  draw(alpha: number): { sprite: SpriteDraw; light: LightDraw } {
    const feet = lerp(this.previous, this.position, alpha);
    const { x: width, y: height } = this.#size;
    const topLeft = vec(feet.x - width / 2, feet.y - height);
    const frame = this.#animation.frame;

    return {
      sprite: { frame, position: topLeft },
      light: {
        center: vec(
          topLeft.x + frame.staffTip.x * this.#artScale,
          topLeft.y + frame.staffTip.y * this.#artScale,
        ),
        radius: LIGHT_RADIUS,
        intensity: this.#light,
      },
    };
  }

  snapshot(): WizardSnapshot {
    return { x: this.position.x, y: this.position.y, facing: this.facing };
  }

  #spawnPoint(): Vec2 {
    const { width, height } = this.#environment.bounds();
    return vec(width - this.#size.x * 2, height - this.#size.y / 2);
  }

  #clampToBounds(point: Vec2): Vec2 {
    const { width, height } = this.#environment.bounds();
    const size = this.#size;
    return vec(
      clamp(point.x, size.x / 2, Math.max(size.x / 2, width - size.x / 2)),
      clamp(point.y, size.y, Math.max(size.y, height)),
    );
  }
}
