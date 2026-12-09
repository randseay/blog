import type { Entity, SceneBuilder } from '../engine/entity';
import { EventBus } from '../engine/events';
import { distanceToRect, intersects, type Rect } from '../engine/rect';
import { vec, clamp } from '../engine/vector';
import type { Entrance, Wizard, WizardEnvironment } from '../entities/wizard';
import type { Scene } from '../render/renderer';
import type { Interactable, Interaction, PageSource } from './page';

/** How far above the screen his feet start, in CSS pixels. */
const ENTRANCE_OFFSET = 24;
/** Room above his hat when he arrives near the top. */
const ARRIVAL_GAP = 24;

// A type alias, not an interface, so it satisfies `EventBus`'s record constraint.
export type WorldEvents = {
  /** Someone clicked the wizard. */
  activate: undefined;
  /** Someone tapped him on a touch screen, where wizard mode isn't ready yet. */
  poke: undefined;
  /** He opened a link. Buttons are pressed directly, without an event. */
  navigate: { href: string };
  /** What the interact key would do right now, or null when out of reach. */
  target: {
    action: 'open' | Extract<Interaction, { type: 'press' }>['verb'];
    label: string;
  } | null;
};

/**
 * Everything the wizard shares the page with. Owns the entities, knows about
 * the page through a `PageSource`, and reports what happens as events.
 */
export class World {
  readonly events = new EventBus<WorldEvents>();
  readonly page: PageSource;
  readonly #entities: Entity[] = [];
  #wizard: Wizard | null = null;
  #target: Interactable | null = null;

  constructor(page: PageSource) {
    this.page = page;
  }

  /** The wizard's view of the world. */
  environment(
    base: Omit<WizardEnvironment, 'blocked' | 'scroll'>,
  ): WizardEnvironment {
    return {
      ...base,
      blocked: (feet: Rect) =>
        this.page.obstacles().some((obstacle) => intersects(feet, obstacle)),
      scroll: (dy) => this.page.scrollBy(dy),
    };
  }

  /**
   * After a short delay, walks him down the middle of the screen from above
   * it, stopping level with the spawn anchor (the logo, the same height on
   * every page). Without an anchor he stops near the top.
   */
  entrance(
    bounds: { width: number; height: number },
    size: { width: number; height: number },
  ): Entrance {
    const anchor = this.page.spawnAnchor();
    // Position is his feet, so center his body on the anchor.
    const middle = anchor ? anchor.y + anchor.height / 2 : ARRIVAL_GAP;
    const to = vec(
      bounds.width / 2,
      // Keep a margin above his hat so he isn't pressed against the top.
      clamp(middle + size.height / 2, size.height + ARRIVAL_GAP, bounds.height),
    );
    // Just above the top edge, far enough that his shadow is hidden too.
    return { from: vec(to.x, -ENTRANCE_OFFSET), to };
  }

  add(entity: Entity) {
    this.#entities.push(entity);
  }

  /** The player character. Things are only reachable while you steer him. */
  setWizard(wizard: Wizard) {
    this.#wizard = wizard;
    this.add(wizard);
  }

  get target() {
    return this.#target;
  }

  update(step: number) {
    for (const entity of this.#entities) entity.update(step);
    this.#updateTarget();
  }

  draw(
    alpha: number,
    lighting: Pick<Scene, 'ambient' | 'shadowOpacity'>,
  ): Scene {
    const scene: SceneBuilder = { sprites: [], lights: [] };
    for (const entity of this.#entities) entity.draw(alpha, scene);
    return { ...scene, ...lighting };
  }

  /** The interact key: uses whatever he's next to, if anything. */
  interact() {
    const interaction = this.#target?.interaction;
    if (interaction?.type === 'navigate') {
      this.events.emit('navigate', { href: interaction.href });
    } else if (interaction?.type === 'press') {
      interaction.press();
    }
  }

  #updateTarget() {
    const wizard = this.#wizard;
    let next: Interactable | null = null;

    if (wizard?.inYourHands) {
      let nearest = wizard.tuning.reach;
      for (const candidate of this.page.interactables()) {
        const distance = Math.min(
          ...candidate.rects.map((rect) => distanceToRect(wizard.center, rect)),
        );
        if (distance <= nearest) {
          nearest = distance;
          next = candidate;
        }
      }
    }

    if (next === this.#target) return;
    // Re-measured links are new objects for the same element, so turning the
    // old one off and the new one on in the same step never flickers.
    this.#target?.highlight(false);
    next?.highlight(true);
    this.#target = next;
    this.#emitTarget();
  }

  #emitTarget() {
    const target = this.#target;
    this.events.emit(
      'target',
      target && {
        action:
          target.interaction.type === 'navigate'
            ? 'open'
            : target.interaction.verb,
        label: target.label,
      },
    );
  }

  destroy() {
    this.#target?.highlight(false);
    this.#target = null;
    this.events.clear();
  }
}
