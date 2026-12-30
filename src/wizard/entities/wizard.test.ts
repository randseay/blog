import { describe, expect, test } from 'bun:test';

import { createClipLibrary } from '../assets/clips';
import type { SpriteManifest } from '../assets/types';
import { Wizard, facingFor, type WizardEnvironment } from './wizard';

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
  clips: { 'walk-front': [frame, { ...frame, x: 32 }] },
};

function createWizard(overrides: Partial<WizardEnvironment> = {}) {
  const environment: WizardEnvironment = {
    bounds: () => ({ width: 800, height: 600 }),
    reducedMotion: () => false,
    random: () => 0,
    blocked: () => false,
    scroll: () => 0,
    ...overrides,
  };
  const wizard = new Wizard({
    clips: createClipLibrary(manifest),
    environment,
    artScale: 2,
    frameWidth: 32,
    frameHeight: 32,
    snapshot: { x: 400, y: 300, facing: 'front' },
    entrance: null,
    lightOn: false,
  });
  // Pinned so tuning the defaults doesn't break the math in these tests.
  wizard.tuning = {
    walkSpeed: 60,
    controlSpeed: 120,
    runFactor: 2,
    strideSpeed: 60,
    scrollEdge: 0.25,
    reach: 40,
    lightRadius: 22,
    entranceDelay: 1,
  };
  return wizard;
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
    expect(wizard.parts(1).light.intensity).toBeCloseTo(0.5);
    wizard.update(1);
    expect(wizard.parts(1).light.intensity).toBe(1);
  });

  test('centers the light on the staff tip', () => {
    const { sprite, light } = createWizard().parts(1);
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
    const first = wizard.parts(1).sprite.frame;
    wizard.update(0.1);
    expect(wizard.parts(1).sprite.frame).not.toBe(first);
  });
});

describe('tuning', () => {
  test('uses the tuned steering speed', () => {
    const wizard = createWizard();
    wizard.tuning.controlSpeed = 200;
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    wizard.update(0.5);
    expect(wizard.position.x).toBe(500);
  });

  test('plays the walk cycle faster when he moves faster', () => {
    const slow = createWizard();
    const fast = createWizard();
    fast.tuning.controlSpeed = slow.tuning.controlSpeed * 2;
    for (const wizard of [slow, fast]) {
      wizard.setControlled(true);
      wizard.intent = { x: 1, y: 0 };
    }
    // Walk frames are 0.1s at stride speed. Rate is sqrt(speed / stride):
    // about 1.41x for slow and 2x for fast here.
    slow.update(0.06);
    fast.update(0.06);
    expect(slow.parts(1).sprite.frame.x).toBe(0);
    expect(fast.parts(1).sprite.frame.x).toBe(32);
  });
});

describe('running', () => {
  test('runs at run speed while running', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    wizard.running = true;
    wizard.update(0.5);
    expect(wizard.position.x).toBe(520);
  });

  test('never runs slower than steering', () => {
    const wizard = createWizard();
    wizard.tuning.runFactor = 0.5;
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    wizard.running = true;
    wizard.update(0.5);
    expect(wizard.position.x).toBe(460);
  });

  test('stops running when control ends', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.running = true;
    wizard.setControlled(false);
    expect(wizard.running).toBe(false);
  });
});

describe('entrance', () => {
  const entrance = {
    from: { x: 100, y: -24 },
    to: { x: 100, y: 200 },
  };

  function fresh(overrides: Partial<WizardEnvironment> = {}) {
    return new Wizard({
      clips: createClipLibrary(manifest),
      environment: {
        bounds: () => ({ width: 800, height: 600 }),
        reducedMotion: () => false,
        random: () => 0,
        blocked: () => false,
        scroll: () => 0,
        ...overrides,
      },
      artScale: 2,
      frameWidth: 32,
      frameHeight: 32,
      snapshot: null,
      entrance,
      lightOn: false,
    });
  }

  test('walks in from off screen, then settles', () => {
    const wizard = fresh();
    expect(wizard.state).toBe('enter');
    expect(wizard.position).toEqual(entrance.from);
    expect(wizard.facing).toBe('front');

    // Waits off screen for the 1s delay, then walks down toward the camera.
    for (let i = 0; i < 59; i++) wizard.update(1 / 60);
    expect(wizard.position).toEqual(entrance.from);
    wizard.update(1 / 30);
    expect(wizard.facing).toBe('front');
    expect(wizard.position.y).toBeGreaterThan(entrance.from.y);

    for (let i = 0; i < 60 * 5 && wizard.state === 'enter'; i++) {
      wizard.update(1 / 60);
    }
    expect(wizard.position).toEqual(entrance.to);
    expect(wizard.state).toBe('idle');
  });

  test('stays off screen through a resize during the entrance', () => {
    const wizard = fresh();
    wizard.constrain();
    expect(wizard.position).toEqual(entrance.from);
  });

  test('can replay the entrance later', () => {
    const wizard = createWizard();
    wizard.walkIn(entrance);
    expect(wizard.state).toBe('enter');
    expect(wizard.position).toEqual(entrance.from);
  });

  test('picks up a delay change made mid-wait', () => {
    const wizard = fresh();
    wizard.tuning.entranceDelay = 0.25;
    wizard.update(0.3);
    expect(wizard.position.y).toBeGreaterThan(entrance.from.y);
  });

  test('goes back to steering after a replayed entrance', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.walkIn(entrance, 0);
    expect(wizard.state).toBe('enter');
    // Arrow keys don't move him mid-entrance.
    wizard.intent = { x: 1, y: 0 };
    for (let i = 0; i < 60 * 5 && wizard.state === 'enter'; i++) {
      wizard.update(1 / 60);
    }
    expect(wizard.position).toEqual(entrance.to);
    expect(wizard.state).toBe('controlled');
  });

  test('leaving wizard mode mid-entrance lands him wandering', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.walkIn(entrance, 0);
    wizard.setControlled(false);
    for (let i = 0; i < 60 * 5 && wizard.state === 'enter'; i++) {
      wizard.update(1 / 60);
    }
    expect(wizard.state).toBe('idle');
  });

  test('just appears with reduced motion', () => {
    const wizard = fresh({ reducedMotion: () => true });
    expect(wizard.state).toBe('idle');
    expect(wizard.position).toEqual(entrance.to);
  });
});

describe('scrolling', () => {
  test('scrolls the page instead of walking near the bottom', () => {
    let scrolled = 0;
    const wizard = createWizard({
      scroll: (dy) => {
        scrolled += dy;
        return dy;
      },
    });
    wizard.setControlled(true);
    wizard.intent = { x: 0, y: 1 };
    // Bottom quarter of a 600px viewport starts at 450; he reaches it at
    // 120px/s after 1.25s, then the page scrolls instead.
    for (let i = 0; i < 120; i++) wizard.update(1 / 60);
    expect(wizard.position.y).toBeCloseTo(452, 0);
    expect(scrolled).toBeGreaterThan(0);
  });

  test('walks the rest of the way once the page cannot scroll', () => {
    const wizard = createWizard({ scroll: () => 0 });
    wizard.setControlled(true);
    wizard.intent = { x: 0, y: 1 };
    // 2s at 120px/s from 300 walks him the full 240px.
    wizard.update(2);
    expect(wizard.position.y).toBe(540);
  });

  test('scrolls up near the top, and never sideways', () => {
    const scrolls: number[] = [];
    const wizard = createWizard({
      scroll: (dy) => {
        scrolls.push(dy);
        return dy;
      },
    });
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    wizard.update(0.5);
    expect(scrolls).toEqual([]);

    wizard.intent = { x: 0, y: -1 };
    for (let i = 0; i < 120; i++) wizard.update(1 / 60);
    expect(scrolls.every((dy) => dy < 0)).toBe(true);
    // His body's top stops at the edge of the top quarter (150px).
    expect(wizard.position.y - 64).toBeCloseTo(148, 0);
  });
});

describe('ghost mode', () => {
  test('walks through obstacles and floats see-through', () => {
    const wizard = createWizard({
      blocked: (feet) => feet.x + feet.width > 450,
    });
    wizard.setControlled(true);
    wizard.ghost = true;
    wizard.intent = { x: 1, y: 0 };
    wizard.update(1);
    expect(wizard.position.x).toBe(520);
    const { sprite } = wizard.parts(1);
    expect(sprite.opacity).toBe(0.5);
    expect(sprite.shadow).toBeUndefined();
  });

  test('ends with wizard mode', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.ghost = true;
    wizard.setControlled(false);
    expect(wizard.ghost).toBe(false);
  });
});

describe('obstacles', () => {
  const wall = { x: 450, y: 0, width: 100, height: 600 };
  function blocked(feet: {
    x: number;
    y: number;
    width: number;
    height: number;
  }): boolean {
    return feet.x < wall.x + wall.width && wall.x < feet.x + feet.width;
  }

  test('stops at an obstacle and slides along it', () => {
    const wizard = createWizard({ blocked });
    wizard.setControlled(true);
    wizard.intent = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    for (let i = 0; i < 60; i++) wizard.update(1 / 60);
    expect(wizard.position.x).toBeLessThanOrEqual(450 - 14);
    expect(wizard.position.y).toBeGreaterThan(300);
  });

  test('can walk out of an obstacle that scrolled onto him', () => {
    const wizard = createWizard({ blocked: () => true });
    wizard.setControlled(true);
    wizard.intent = { x: 1, y: 0 };
    wizard.update(0.5);
    expect(wizard.position.x).toBe(460);
  });

  test('never picks a stroll target inside an obstacle', () => {
    let calls = 0;
    const wizard = createWizard({
      random: () => (calls++ % 7) / 7,
      blocked: (feet) => feet.x > 420,
    });
    for (let i = 0; i < 20; i++) {
      const target = wizard.pickStroll();
      if (target) expect(target.x - 14).toBeLessThanOrEqual(420);
    }
  });
});

describe('staff tap', () => {
  function steps(wizard: Wizard, seconds: number) {
    for (let i = 0; i < Math.round(seconds * 60); i++) wizard.update(1 / 60);
  }
  function intensity(wizard: Wizard): number {
    return wizard.parts(1).light.intensity;
  }

  test('taps twice, then lights up on the second landing', () => {
    const wizard = createWizard();
    wizard.tapStaff(true);
    expect(wizard.state).toBe('tap');

    // The second landing is 0.48s in, and the light waits a beat after it.
    steps(wizard, 0.55);
    expect(intensity(wizard)).toBe(0);
    steps(wizard, 0.1);
    expect(intensity(wizard)).toBeGreaterThan(0);

    steps(wizard, 0.4);
    expect(wizard.state).toBe('idle');
  });

  test('skips the tap when the light already matches', () => {
    const wizard = createWizard();
    wizard.tapStaff(false);
    expect(wizard.state).toBe('idle');
  });

  test('just switches the light with reduced motion', () => {
    const wizard = createWizard({ reducedMotion: () => true });
    wizard.tapStaff(true);
    expect(wizard.state).toBe('idle');
    wizard.update(1 / 60);
    expect(intensity(wizard)).toBe(1);
  });

  test('lands on the latest choice when toggled mid-tap', () => {
    const wizard = createWizard();
    wizard.tapStaff(true);
    steps(wizard, 0.1);
    wizard.tapStaff(false);
    steps(wizard, 1);
    expect(intensity(wizard)).toBe(0);
  });

  test('pauses steering without ending wizard mode', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.ghost = true;
    wizard.tapStaff(true);
    expect(wizard.inYourHands).toBe(true);
    expect(wizard.ghost).toBe(true);
    steps(wizard, 1);
    expect(wizard.state).toBe('controlled');
    expect(wizard.ghost).toBe(true);
  });

  test('leaving wizard mode mid-tap lands him wandering', () => {
    const wizard = createWizard();
    wizard.setControlled(true);
    wizard.ghost = true;
    wizard.tapStaff(true);
    wizard.setControlled(false);
    expect(wizard.ghost).toBe(false);
    steps(wizard, 1);
    expect(wizard.state).toBe('idle');
  });

  test('still switches the light when an entrance cuts the tap short', () => {
    const wizard = createWizard();
    wizard.tapStaff(true);
    wizard.walkIn({ from: { x: 400, y: -50 }, to: { x: 400, y: 300 } });
    steps(wizard, 1);
    expect(intensity(wizard)).toBe(1);
  });
});
