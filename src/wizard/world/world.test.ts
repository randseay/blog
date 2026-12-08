import { describe, expect, test } from 'bun:test';

import { createClipLibrary } from '../assets/clips';
import type { SpriteManifest } from '../assets/types';
import { Wizard } from '../entities/wizard';
import type { Rect } from '../engine/rect';
import type { Interactable, PageSource } from './page';
import { World } from './world';

const frame = {
  x: 0,
  y: 0,
  staffTip: { x: 8, y: 4 },
  ground: { x: 16, y: 32 },
};
const manifest: SpriteManifest = {
  image: '',
  width: 64,
  height: 32,
  frameWidth: 32,
  frameHeight: 32,
  clips: { 'walk-front': [frame] },
};

function setup({
  links = [],
  obstacles = [],
}: {
  links?: Interactable[];
  obstacles?: Rect[];
} = {}) {
  const world = new World({
    interactables: () => links,
    obstacles: () => obstacles,
    spawnAnchor: () => null,
    scrollBy: () => 0,
  });
  const wizard = new Wizard({
    clips: createClipLibrary(manifest),
    environment: world.environment({
      bounds: () => ({ width: 800, height: 600 }),
      reducedMotion: () => false,
      random: () => 0.5,
    }),
    artScale: 2,
    frameWidth: 32,
    frameHeight: 32,
    // Body center is 32px above the feet: (400, 268).
    snapshot: { x: 400, y: 300, facing: 'front' },
    entrance: null,
    lightOn: false,
  });
  world.setWizard(wizard);
  return { world, wizard };
}

function fakeLink(href: string, x: number, y: number) {
  const calls: boolean[] = [];
  const link: Interactable = {
    label: href,
    interaction: { type: 'navigate', href },
    rects: [{ x, y, width: 40, height: 16 }],
    highlight: (on) => calls.push(on),
  };
  return { link, calls };
}

describe('World', () => {
  test('highlights the nearest link in reach only while steering', () => {
    const near = fakeLink('/near', 420, 260);
    const far = fakeLink('/far', 700, 50);
    const { world, wizard } = setup({ links: [near.link, far.link] });

    world.update(1 / 60);
    expect(world.target).toBeNull();

    wizard.setControlled(true);
    world.update(1 / 60);
    expect(world.target).toBe(near.link);
    expect(near.calls).toEqual([true]);

    wizard.setControlled(false);
    world.update(1 / 60);
    expect(near.calls).toEqual([true, false]);
  });

  test('measures wrapped links by their line boxes, not their bounding box', () => {
    // Ends one line on the far right and wraps to the far left of the next,
    // so its bounding box would cover the wizard.
    const wrapped = fakeLink('/wrapped', 0, 0);
    wrapped.link.rects = [
      { x: 700, y: 240, width: 80, height: 16 },
      { x: 20, y: 262, width: 80, height: 16 },
    ];
    const near = fakeLink('/near', 430, 262);
    const { world, wizard } = setup({ links: [wrapped.link, near.link] });

    wizard.setControlled(true);
    world.update(1 / 60);
    expect(world.target).toBe(near.link);
  });

  test('announces what the interact key would do', () => {
    const near = fakeLink('/near', 420, 260);
    const { world, wizard } = setup({ links: [near.link] });
    const targets: unknown[] = [];
    world.events.on('target', (target) => targets.push(target));

    wizard.setControlled(true);
    world.update(1 / 60);
    wizard.setControlled(false);
    world.update(1 / 60);
    expect(targets).toEqual([{ action: 'open', label: '/near' }, null]);
  });

  test('interacting opens the highlighted link', () => {
    const near = fakeLink('/near', 420, 260);
    const { world, wizard } = setup({ links: [near.link] });
    const opened: string[] = [];
    world.events.on('navigate', ({ href }) => opened.push(href));

    world.interact();
    expect(opened).toEqual([]);

    wizard.setControlled(true);
    world.update(1 / 60);
    world.interact();
    expect(opened).toEqual(['/near']);
  });

  test('presses buttons directly', () => {
    let presses = 0;
    const button: Interactable = {
      label: 'Button',
      rects: [{ x: 420, y: 260, width: 40, height: 16 }],
      interaction: { type: 'press', verb: 'press', press: () => presses++ },
      highlight: () => {},
    };
    const { world, wizard } = setup({ links: [button] });
    const opened: string[] = [];
    world.events.on('navigate', ({ href }) => opened.push(href));

    wizard.setControlled(true);
    world.update(1 / 60);
    world.interact();
    expect(presses).toBe(1);
    expect(opened).toEqual([]);
  });

  test('page obstacles block him', () => {
    const { world, wizard } = setup({
      obstacles: [{ x: 430, y: 0, width: 50, height: 600 }],
    });
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    for (let i = 0; i < 60; i++) world.update(1 / 60);
    expect(wizard.position.x).toBeLessThanOrEqual(430 - 14);
  });
});

describe('entrance', () => {
  const page = (anchor: Rect | null): PageSource => ({
    interactables: () => [],
    obstacles: () => [],
    spawnAnchor: () => anchor,
    scrollBy: () => 0,
  });
  const size = { width: 96, height: 96 };
  const bounds = { width: 1280, height: 800 };

  test('stops just right of the anchor, centered on it', () => {
    const world = new World(page({ x: 16, y: 16, width: 180, height: 40 }));
    expect(world.entrance(bounds, size)).toEqual({
      from: { x: -48, y: 120 },
      to: { x: 16 + 180 + 24 + 48, y: 120 },
    });
  });

  test('centers lower anchors vertically', () => {
    const world = new World(page({ x: 16, y: 200, width: 40, height: 40 }));
    expect(world.entrance(bounds, size).to.y).toBe(220 + 48);
  });

  test('falls back to the top left without an anchor', () => {
    expect(new World(page(null)).entrance(bounds, size).to).toEqual({
      x: 24 + 48,
      y: 120,
    });
  });
});
