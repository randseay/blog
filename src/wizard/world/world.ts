import type { Entity, SceneBuilder } from '../engine/entity';
import { EventBus } from '../engine/events';
import { distanceToRect, intersects, type Rect } from '../engine/rect';
import { vec, clamp } from '../engine/vector';
import type { Entrance, Wizard, WizardEnvironment } from '../entities/wizard';
import type { Scene } from '../render/renderer';
import type { PageLink, PageSource } from './page';

/** How close (CSS pixels) his body has to be to a link to reach it. */
const REACH = 40;
/** Space between him and the spawn anchor when he arrives. */
const ARRIVAL_GAP = 24;

// A type alias, not an interface, so it satisfies `EventBus`'s record constraint.
export type WorldEvents = {
  /** Someone clicked the wizard. */
  activate: undefined;
  /** He opened a link. */
  navigate: { href: string };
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
  #target: PageLink | null = null;

  constructor(page: PageSource) {
    this.page = page;
  }

  /** The wizard's view of the world. */
  environment(base: Omit<WizardEnvironment, 'blocked'>): WizardEnvironment {
    return {
      ...base,
      blocked: (feet: Rect) =>
        this.page.obstacles().some((obstacle) => intersects(feet, obstacle)),
    };
  }

  /**
   * Walks him in from the left edge to just right of the spawn anchor (the
   * logo), the same spot on every page. Without an anchor he stops near the
   * top left corner.
   */
  entrance(
    bounds: { width: number; height: number },
    size: { width: number; height: number },
  ): Entrance {
    const anchor = this.page.spawnAnchor();
    const half = size.width / 2;
    const x = anchor
      ? anchor.x + anchor.width + ARRIVAL_GAP + half
      : ARRIVAL_GAP + half;
    // Position is his feet, so center his body on the anchor.
    const middle = anchor ? anchor.y + anchor.height / 2 : ARRIVAL_GAP;
    const to = vec(
      clamp(x, half, Math.max(half, bounds.width - half)),
      // Keep a margin above his hat so he isn't pressed against the top.
      clamp(middle + size.height / 2, size.height + ARRIVAL_GAP, bounds.height),
    );
    return { from: vec(-half, to.y), to };
  }

  add(entity: Entity) {
    this.#entities.push(entity);
  }

  /** The player character. Links are only reachable while you steer him. */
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

  /** The interact key: opens the link he's next to, if any. */
  interact() {
    if (this.#target) this.events.emit('navigate', { href: this.#target.href });
  }

  #updateTarget() {
    const wizard = this.#wizard;
    let next: PageLink | null = null;

    if (wizard?.state === 'controlled') {
      let nearest = REACH;
      for (const link of this.page.links()) {
        const distance = Math.min(
          ...link.rects.map((rect) => distanceToRect(wizard.center, rect)),
        );
        if (distance <= nearest) {
          nearest = distance;
          next = link;
        }
      }
    }

    if (next === this.#target) return;
    // Re-measured links are new objects for the same element, so turning the
    // old one off and the new one on in the same step never flickers.
    this.#target?.highlight(false);
    next?.highlight(true);
    this.#target = next;
  }

  destroy() {
    this.#target?.highlight(false);
    this.#target = null;
    this.events.clear();
  }
}
