import { expect, test } from 'bun:test';

import { createAlphaMask } from './alpha-mask';

test('reports opaque pixels and treats out of bounds as empty', () => {
  // 2x1 image: transparent, then opaque.
  const mask = createAlphaMask(
    new Uint8ClampedArray([0, 0, 0, 0, 9, 9, 9, 255]),
    2,
    1,
  );
  expect(mask.isOpaque(0.5, 0.5)).toBe(false);
  expect(mask.isOpaque(1.9, 0.2)).toBe(true);
  expect(mask.isOpaque(2, 0)).toBe(false);
  expect(mask.isOpaque(-0.1, 0)).toBe(false);
});
