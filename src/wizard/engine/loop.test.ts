import { describe, expect, test } from 'bun:test';

import { FixedStepLoop } from './loop';

function createLoop(stepsPerSecond = 60) {
  const updates: number[] = [];
  const alphas: number[] = [];
  const loop = new FixedStepLoop(
    {
      update: (step) => updates.push(step),
      render: (alpha) => alphas.push(alpha),
    },
    { stepsPerSecond, scheduler: { request: () => 1, cancel: () => {} } },
  );
  return { loop, updates, alphas };
}

describe('FixedStepLoop', () => {
  test('runs the same number of steps at 60Hz and 120Hz', () => {
    const at60 = createLoop();
    const at120 = createLoop();
    for (let frame = 0; frame <= 60; frame++)
      at60.loop.tick((frame * 1000) / 60);
    for (let frame = 0; frame <= 120; frame++)
      at120.loop.tick((frame * 1000) / 120);

    expect(at60.updates.length).toBeGreaterThanOrEqual(59);
    expect(
      Math.abs(at60.updates.length - at120.updates.length),
    ).toBeLessThanOrEqual(1);
  });

  test('reports how far into the next step it is rendering', () => {
    const { loop, updates, alphas } = createLoop(10);
    loop.tick(0);
    loop.tick(150);

    expect(updates).toEqual([0.1]);
    expect(alphas.at(-1)).toBeCloseTo(0.5);
  });

  test('caps catch-up work after a long stall', () => {
    const { loop, updates } = createLoop(60);
    loop.tick(0);
    loop.tick(10_000);

    expect(updates.length).toBe(Math.floor(FixedStepLoop.MAX_FRAME_TIME * 60));
  });
});
