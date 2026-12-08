import { expect, test } from 'bun:test';

import { distanceToRect, intersects } from './rect';

const box = { x: 10, y: 10, width: 10, height: 10 };

test('intersects overlapping rects but not touching edges', () => {
  expect(intersects(box, { x: 15, y: 15, width: 10, height: 10 })).toBe(true);
  expect(intersects(box, { x: 20, y: 10, width: 5, height: 5 })).toBe(false);
});

test('measures distance to the nearest edge', () => {
  expect(distanceToRect({ x: 15, y: 15 }, box)).toBe(0);
  expect(distanceToRect({ x: 23, y: 24 }, box)).toBe(5);
});
