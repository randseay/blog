import {
  TAP_IMPACT_FRAME,
  type Action,
  type ClipLibrary,
  type Direction,
} from '../assets/clips';
import type { SpriteFrame } from '../assets/types';
import { AnimationPlayer } from '../engine/animation';
import type { Entity, SceneBuilder } from '../engine/entity';
import type { Rect } from '../engine/rect';
import { StateMachine, type States } from '../engine/state-machine';
import { clamp, lerp, moveToward, sub, vec, type Vec2 } from '../engine/vector';
import type { LightDraw, SpriteDraw } from '../render/renderer';

/** Feel knobs, in CSS pixels per second. Tune live with the dev panel. */
export interface WizardTuning {
  /** How fast he strolls on his own. */
  walkSpeed: number;
  /** How fast he moves when you steer him. */
  controlSpeed: number;
  /** Holding Shift multiplies steering speed by this. Always at least 1. */
  runFactor: number;
  /** The speed the walk cycle plays at its drawn timing. */
  strideSpeed: number;
  /**
   * Fraction of the viewport at the top and bottom where steering him further
   * scrolls the page instead of moving him, like a camera following him.
   */
  scrollEdge: number;
  /** How close (CSS pixels) his body has to be to something to use it. */
  reach: number;
  /** Staff light radius, in art pixels. */
  lightRadius: number;
  /** Seconds he waits off screen before walking in, so the page settles. */
  entranceDelay: number;
}

export const DEFAULT_TUNING: Readonly<WizardTuning> = {
  walkSpeed: 100,
  controlSpeed: 320,
  runFactor: 1.5,
  strideSpeed: 100,
  scrollEdge: 0.25,
  reach: 40,
  lightRadius: 22,
  entranceDelay: 1,
};

/**
 * How fast to play the walk cycle at a given speed. Grows with the square root
 * of speed rather than linearly: a front-facing walk hides a little foot
 * slide, and a linear cycle looks frantic once he's steered or running.
 */
export function strideRate(speed: number, strideSpeed: number): number {
  return Math.sqrt(speed / strideSpeed);
}

/** Seconds the light takes to fully turn on or off. */
const LIGHT_FADE = 0.4;
/** A beat after the staff lands before the light switches, so it lands first. */
const TAP_LIGHT_DELAY = 0.12;
/** How long he lingers between strolls, in seconds. */
const IDLE_MIN = 1.5;
const IDLE_MAX = 4;
/** Farthest a single stroll goes, in CSS pixels. */
const STROLL_MAX = 360;
/** How many random spots to try before giving up on a stroll. */
const STROLL_ATTEMPTS = 8;
/** The part of him that collides: his feet, in art pixels. */
const FEET_WIDTH = 14;
const FEET_HEIGHT = 4;
/** How see-through he is in ghost mode. */
const GHOST_OPACITY = 0.5;
/** Ground shadow under him, in art pixels. */
const SHADOW = { width: 18, height: 5 };

export interface WorldBounds {
  width: number;
  height: number;
}

export interface WizardEnvironment {
  bounds(): WorldBounds;
  /** When true he doesn't wander or animate on his own. */
  reducedMotion(): boolean;
  random(): number;
  /** Whether his feet would overlap something he can't walk over. */
  blocked(feet: Rect): boolean;
  /** Scrolls the page by up to `dy` CSS pixels; returns how far it went. */
  scroll(dy: number): number;
}

export interface WizardSnapshot {
  x: number;
  y: number;
  facing: Direction;
}

type WizardState = 'enter' | 'idle' | 'walk' | 'controlled' | 'tap';

/** Walking on screen from off the edge, for a fresh visit. */
export interface Entrance {
  from: Vec2;
  to: Vec2;
}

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
  // Ignores bounds and obstacles: he starts off screen and walks a set path.
  enter: {
    enter({ wizard }) {
      wizard.play('walk');
    },
    update({ wizard }, step) {
      // Read live, so a saved tuning value applies to the first entrance too.
      wizard.restTimer += step;
      if (wizard.restTimer < wizard.entranceDelay) return;
      const target = wizard.target;
      if (!target) return 'idle';
      const next = moveToward(
        wizard.position,
        target,
        wizard.tuning.walkSpeed * step,
      );
      wizard.face(facingFor(sub(next, wizard.position), wizard.facing));
      wizard.position = next;
      if (next.x === target.x && next.y === target.y) {
        wizard.target = null;
        return wizard.afterEntrance;
      }
    },
  },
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
        if (wizard.target) return 'walk';
        wizard.restTimer = IDLE_MIN;
      }
    },
  },
  walk: {
    enter({ wizard }) {
      wizard.play('walk');
    },
    update({ wizard, environment }, step) {
      if (environment.reducedMotion() || !wizard.target) return 'idle';
      const before = wizard.position;
      const next = moveToward(
        before,
        wizard.target,
        wizard.tuning.walkSpeed * step,
      );
      wizard.face(facingFor(sub(next, before), wizard.facing));
      wizard.moveTo(next);
      const arrived =
        wizard.position.x === wizard.target.x &&
        wizard.position.y === wizard.target.y;
      const stuck =
        wizard.position.x === before.x && wizard.position.y === before.y;
      if (arrived || stuck) {
        wizard.target = null;
        return 'idle';
      }
    },
  },
  // Taps his staff twice and flips his light on the second landing. Steering
  // waits until he's done; it's under a second.
  tap: {
    enter({ wizard }) {
      wizard.startingTap = false;
      wizard.sinceTapLanded = 0;
      wizard.target = null;
      wizard.play('tap');
    },
    update({ wizard }, step) {
      if (wizard.tapLanded) {
        wizard.sinceTapLanded += step;
        if (wizard.sinceTapLanded >= TAP_LIGHT_DELAY) {
          wizard.applyPendingLight();
        }
      }
      if (wizard.tapFinished) return wizard.afterTap;
    },
    // Cut short, say by a replayed entrance: the light still switches.
    exit({ wizard }) {
      wizard.applyPendingLight();
    },
  },
  controlled: {
    enter({ wizard }) {
      wizard.target = null;
      wizard.play('idle');
    },
    update({ wizard, environment }, step) {
      const { intent } = wizard;
      if (intent.x === 0 && intent.y === 0) {
        wizard.play('idle');
        return;
      }
      wizard.play('walk');
      wizard.face(facingFor(intent, wizard.facing));
      const dx = intent.x * wizard.steeringSpeed * step;
      // Near the top or bottom, the page scrolls first. Whatever it can't
      // scroll (at the end of the page) moves him instead.
      const dy = intent.y * wizard.steeringSpeed * step;
      const scrolled = wizard.inScrollZone(dy) ? environment.scroll(dy) : 0;
      wizard.moveTo(
        vec(wizard.position.x + dx, wizard.position.y + dy - scrolled),
      );
    },
    exit({ wizard }) {
      // A staff tap pauses steering without ending wizard mode.
      if (!wizard.startingTap) wizard.releaseControl();
    },
  },
};

/**
 * The wizard. Position is his feet, in viewport CSS pixels, so he stays put
 * while the page scrolls underneath him.
 */
export class Wizard implements Entity {
  position: Vec2;
  /** Position at the previous step, for render interpolation. */
  previous: Vec2;
  facing: Direction;
  target: Vec2 | null = null;
  /** Unit-length direction you're steering him, when controlled. */
  intent: Vec2 = vec(0, 0);
  /** Shift is held while you steer. */
  running = false;
  /** Ghost mode: walks through obstacles. Only while you steer him. */
  ghost = false;
  restTimer = 0;
  /** What he goes back to after an entrance. */
  afterEntrance: 'idle' | 'controlled' = 'idle';
  /** What he goes back to after a staff tap. */
  afterTap: 'idle' | 'controlled' = 'idle';
  /** Set while switching into a tap, so leaving steering keeps its state. */
  startingTap = false;
  /** Seconds since his staff landed for the last time in a tap. */
  sinceTapLanded = 0;
  /** The light he'll switch to when his staff lands. */
  #pendingLight: number | null = null;
  #entranceDelayOverride: number | null = null;
  tuning: WizardTuning = { ...DEFAULT_TUNING };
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
    /** Used when there's no snapshot, i.e. the first page of a visit. */
    entrance: Entrance | null;
    lightOn: boolean;
  }) {
    this.#clips = options.clips;
    this.#environment = options.environment;
    this.#artScale = options.artScale;
    this.#frameWidth = options.frameWidth;
    this.#frameHeight = options.frameHeight;

    const { snapshot, entrance } = options;
    // With reduced motion he's simply already there.
    const walkIn =
      !snapshot && entrance && !this.#environment.reducedMotion()
        ? entrance
        : null;

    this.facing = snapshot?.facing ?? 'front';
    if (snapshot) {
      this.position = this.#clampToBounds(vec(snapshot.x, snapshot.y));
    } else if (walkIn) {
      this.position = walkIn.from;
      this.target = walkIn.to;
      this.restTimer = 0;
    } else {
      this.position = this.#clampToBounds(entrance?.to ?? this.#spawnPoint());
    }
    this.previous = this.position;
    this.#light = this.#lightTarget = options.lightOn ? 1 : 0;

    this.#animation = new AnimationPlayer(this.#clips('idle', this.facing));
    this.#machine = new StateMachine(states, walkIn ? 'enter' : 'idle', {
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

  /** Replays the entrance from wherever he is. */
  /**
   * Replays the entrance from wherever he is. If you're steering him, he's
   * back in your hands when he lands. `delay` overrides the tuned wait, e.g.
   * a short one when he jumps back to the top with the page.
   */
  walkIn(entrance: Entrance, delay?: number) {
    this.afterEntrance = this.inYourHands ? 'controlled' : 'idle';
    this.#entranceDelayOverride = delay ?? null;
    if (this.#environment.reducedMotion()) {
      this.position = this.previous = this.#clampToBounds(entrance.to);
      this.target = null;
      this.#machine.transition(this.afterEntrance);
      return;
    }
    this.position = this.previous = entrance.from;
    this.target = entrance.to;
    this.#machine.transition('enter');
    this.restTimer = 0;
  }

  /** Seconds he waits off screen before walking in. */
  get entranceDelay() {
    return this.#entranceDelayOverride ?? this.tuning.entranceDelay;
  }

  /** Hands control to the player, or back to his own wandering. */
  setControlled(controlled: boolean) {
    // Mid-entrance, just decide what he does once he lands.
    if (this.state === 'enter') {
      this.afterEntrance = controlled ? 'controlled' : 'idle';
      return;
    }
    // Mid-tap, just decide what he does once it's done.
    if (this.state === 'tap') {
      if (!controlled && this.afterTap === 'controlled') this.releaseControl();
      this.afterTap = controlled ? 'controlled' : 'idle';
      return;
    }
    if (controlled === (this.state === 'controlled')) return;
    this.#machine.transition(controlled ? 'controlled' : 'idle');
  }

  /**
   * Moves him toward `point`, kept on screen and off obstacles. Each axis is
   * tried separately so he slides along an edge instead of sticking to it.
   */
  moveTo(point: Vec2) {
    const env = this.#environment;
    // Ghosts go through everything. And if the page scrolled an obstacle onto
    // him, let him walk out of it.
    if (this.ghost || env.blocked(this.#feet(this.position))) {
      this.position = this.#clampToBounds(point);
      return;
    }
    let next = this.position;
    const alongX = this.#clampToBounds(vec(point.x, next.y));
    if (!env.blocked(this.#feet(alongX))) next = alongX;
    const alongY = this.#clampToBounds(vec(next.x, point.y));
    if (!env.blocked(this.#feet(alongY))) next = alongY;
    this.position = next;
  }

  /** Whether moving `dy` vertically should scroll the page instead. */
  inScrollZone(dy: number) {
    const { height } = this.#environment.bounds();
    const edge = this.tuning.scrollEdge;
    if (dy > 0) return this.position.y > height * (1 - edge);
    if (dy < 0) return this.position.y - this.#size.y < height * edge;
    return false;
  }

  /** Where his body is, for proximity checks. */
  get center(): Vec2 {
    return vec(this.position.x, this.position.y - this.#size.y / 2);
  }

  setLight(on: boolean) {
    this.#pendingLight = null;
    this.#lightTarget = on ? 1 : 0;
  }

  /**
   * Taps his staff on the ground, and the light follows when it lands. Mid
   * entrance, or with reduced motion, the light just switches.
   */
  tapStaff(on: boolean) {
    const target = on ? 1 : 0;
    if (this.state === 'tap') {
      // Toggled again mid-tap: land on the latest choice.
      if (this.#pendingLight === null) this.#lightTarget = target;
      else this.#pendingLight = target;
      return;
    }
    if (target === this.#lightTarget) return;
    if (this.state === 'enter' || this.#environment.reducedMotion()) {
      this.setLight(on);
      return;
    }
    this.#pendingLight = target;
    this.afterTap = this.inYourHands ? 'controlled' : 'idle';
    this.startingTap = true;
    this.#machine.transition('tap');
  }

  /** You're steering him, even if he's paused for a staff tap. */
  get inYourHands() {
    return (
      this.state === 'controlled' ||
      (this.state === 'tap' && this.afterTap === 'controlled')
    );
  }

  /** Ends wizard mode's effects on him. */
  releaseControl() {
    this.intent = vec(0, 0);
    this.running = false;
    this.ghost = false;
  }

  /** The staff has landed for the last time in the tap. */
  get tapLanded() {
    return this.#animation.frameIndex >= TAP_IMPACT_FRAME;
  }

  get tapFinished() {
    return this.#animation.finished;
  }

  applyPendingLight() {
    if (this.#pendingLight === null) return;
    this.#lightTarget = this.#pendingLight;
    this.#pendingLight = null;
  }

  /** A random nearby open spot on screen, or null if none turned up. */
  pickStroll(): Vec2 | null {
    const env = this.#environment;
    for (let attempt = 0; attempt < STROLL_ATTEMPTS; attempt++) {
      const angle = env.random() * Math.PI * 2;
      const distance = (0.3 + env.random() * 0.7) * STROLL_MAX;
      const target = this.#clampToBounds(
        vec(
          this.position.x + Math.cos(angle) * distance,
          this.position.y + Math.sin(angle) * distance,
        ),
      );
      if (!env.blocked(this.#feet(target))) return target;
    }
    return null;
  }

  /** Keeps him on screen after the viewport changes size. */
  constrain() {
    if (this.target) this.target = this.#clampToBounds(this.target);
    // He starts the entrance off screen on purpose. The resize observer fires
    // right as the game starts, and clamping here would yank him on screen.
    if (this.state === 'enter') return;
    this.position = this.#clampToBounds(this.position);
    this.previous = this.#clampToBounds(this.previous);
  }

  update(step: number) {
    this.previous = this.position;
    this.#machine.update(step);
    // Reduced motion stops motion he does on his own, not motion you ask for.
    // The tap finishes even if reduced motion turns on partway through.
    if (
      this.state === 'controlled' ||
      this.state === 'tap' ||
      !this.#environment.reducedMotion()
    ) {
      this.#animation.rate = this.#animationRate();
      this.#animation.update(step);
    }

    const fade = this.#environment.reducedMotion() ? 1 : step / LIGHT_FADE;
    this.#light =
      this.#light < this.#lightTarget
        ? Math.min(this.#light + fade, this.#lightTarget)
        : Math.max(this.#light - fade, this.#lightTarget);
  }

  draw(alpha: number, scene: SceneBuilder) {
    const { sprite, light } = this.parts(alpha);
    scene.sprites.push(sprite);
    scene.lights.push(light);
  }

  /** What to draw, interpolated `alpha` of the way to the current step. */
  parts(alpha: number): { sprite: SpriteDraw; light: LightDraw } {
    const feet = lerp(this.previous, this.position, alpha);
    const { x: width, y: height } = this.#size;
    const topLeft = vec(feet.x - width / 2, feet.y - height);
    const frame = this.#animation.frame;

    return {
      sprite: {
        frame,
        position: topLeft,
        // Ghosts float: see-through, and no shadow.
        shadow: this.ghost ? undefined : SHADOW,
        opacity: this.ghost ? GHOST_OPACITY : 1,
      },
      light: {
        center: vec(
          topLeft.x + frame.staffTip.x * this.#artScale,
          topLeft.y + frame.staffTip.y * this.#artScale,
        ),
        radius: this.tuning.lightRadius,
        intensity: this.#light,
      },
    };
  }

  snapshot(): WizardSnapshot {
    return { x: this.position.x, y: this.position.y, facing: this.facing };
  }

  /** How fast you're moving him right now. Running is never slower. */
  get steeringSpeed() {
    const { controlSpeed, runFactor } = this.tuning;
    return this.running ? controlSpeed * Math.max(1, runFactor) : controlSpeed;
  }

  /** The walk cycle keeps pace with how fast he's moving. */
  #animationRate() {
    if (this.#action !== 'walk') return 1;
    const speed =
      this.state === 'controlled' ? this.steeringSpeed : this.tuning.walkSpeed;
    return strideRate(speed, this.tuning.strideSpeed);
  }

  #feet(position: Vec2): Rect {
    const width = FEET_WIDTH * this.#artScale;
    const height = FEET_HEIGHT * this.#artScale;
    return {
      x: position.x - width / 2,
      y: position.y - height,
      width,
      height,
    };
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
