import { expect, test } from 'bun:test';

import { moveIntent } from './keyboard';

test('maps arrows and WASD to directions', () => {
  expect(moveIntent(['ArrowUp'])).toEqual({ x: 0, y: -1 });
  expect(moveIntent(['KeyD'])).toEqual({ x: 1, y: 0 });
});

test('normalizes diagonals', () => {
  const { x, y } = moveIntent(['KeyW', 'KeyD']);
  expect(Math.hypot(x, y)).toBeCloseTo(1);
  expect(x).toBeGreaterThan(0);
  expect(y).toBeLessThan(0);
});

test('cancels opposites and ignores duplicates and unbound keys', () => {
  expect(moveIntent(['KeyA', 'KeyD'])).toEqual({ x: 0, y: 0 });
  expect(moveIntent(['KeyW', 'ArrowUp'])).toEqual({ x: 0, y: -1 });
  expect(moveIntent(['KeyQ'])).toEqual({ x: 0, y: 0 });
});
