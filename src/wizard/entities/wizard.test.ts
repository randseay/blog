import { describe, expect, test } from 'bun:test';

import { createClipLibrary } from '../assets/clips';
import type { SpriteManifest } from '../assets/types';
import { Wizard, facingFor, type WizardEnvironment } from './wizard';

const frame = { x: 0, y: 0, staffTip: { x: 8, y: 4 } };
const manifest: SpriteManifest = {
  image: '',
  frameWidth: 32,
  frameHeight: 32,
  clips: { 'walk-front': [frame, { ...frame, x: 32 }] },
};

function createWizard(overrides: Partial<WizardEnvironment> = {}) {
  const environment: WizardEnvironment = {
    bounds: () => ({ width: 800, height: 600 }),
    reducedMotion: () => false,
    random: () => 0,
    ...overrides,
  };
  return new Wizard({
    clips: createClipLibrary(manifest),
    environment,
    artScale: 2,
    frameWidth: 32,
    frameHeight: 32,
    snapshot: { x: 400, y: 300, facing: 'front' },
    lightOn: false,
  });
}

describe('facingFor', () => {
  test('picks the dominant axis', () => {
    expect(facingFor({ x: 5, y: 1 }, 'front')).toBe('right');
    expect(facingFor({ x: -5, y: 1 }, 'front')).toBe('left');
    expect(facingFor({ x: 1, y: 5 }, 'back')).toBe('front');
    expect(facingFor({ x: 1, y: -5 }, 'front')).toBe('back');
    expect(facingFor({ x: 0, y: 0 }, 'left')).toBe('left');
  });
});

describe('Wizard', () => {
  test('rests, strolls, and stays on screen', () => {
    const wizard = createWizard();
    expect(wizard.state).toBe('idle');

    for (let i = 0; i < 60 * 2; i++) wizard.update(1 / 60);
    expect(wizard.state).toBe('walk');

    for (let i = 0; i < 60 * 20; i++) {
      wizard.update(1 / 60);
      expect(wizard.position.x).toBeGreaterThanOrEqual(32);
      expect(wizard.position.x).toBeLessThanOrEqual(800 - 32);
      expect(wizard.position.y).toBeGreaterThanOrEqual(64);
      expect(wizard.position.y).toBeLessThanOrEqual(600);
    }
  });

  test('never wanders with reduced motion', () => {
    const wizard = createWizard({ reducedMotion: () => true });
    for (let i = 0; i < 60 * 10; i++) wizard.update(1 / 60);
    expect(wizard.state).toBe('idle');
    expect(wizard.position).toEqual({ x: 400, y: 300 });
  });

  test('fades the light toward its target', () => {
    const wizard = createWizard();
    wizard.setLight(true);
    wizard.update(0.2);
    expect(wizard.draw(1).light.intensity).toBeCloseTo(0.5);
    wizard.update(1);
    expect(wizard.draw(1).light.intensity).toBe(1);
  });

  test('centers the light on the staff tip', () => {
    const { sprite, light } = createWizard().draw(1);
    expect(light.center).toEqual({
      x: sprite.position.x + 8 * 2,
      y: sprite.position.y + 4 * 2,
    });
  });
});

describe('controlled', () => {
  test('moves with intent, stays on screen, and stops wandering', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    expect(wizard.state).toBe('controlled');

    wizard.intent = { x: 1, y: 0 };
    wizard.update(1);
    expect(wizard.position.x).toBe(520);
    expect(wizard.facing).toBe('right');

    wizard.update(10);
    expect(wizard.position.x).toBe(800 - 32);

    wizard.intent = { x: 0, y: 0 };
    for (let i = 0; i < 60 * 10; i++) wizard.update(1 / 60);
    expect(wizard.state).toBe('controlled');
    expect(wizard.position.x).toBe(800 - 32);
  });

  test('goes back to wandering when released', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.intent = { x: 0, y: 1 };
    wizard.setControlled(false);
    expect(wizard.state).toBe('idle');
    expect(wizard.intent).toEqual({ x: 0, y: 0 });
  });

  test('still animates under reduced motion because you asked him to move', () => {
    const wizard = createWizard({ reducedMotion: () => true });
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    const first = wizard.draw(1).sprite.frame;
    wizard.update(0.15);
    expect(wizard.draw(1).sprite.frame).not.toBe(first);
  });
});
