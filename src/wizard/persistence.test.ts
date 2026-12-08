import { expect, test } from 'bun:test';

import { loadSnapshot, saveSnapshot } from './persistence';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

test('round trips a snapshot', () => {
  const storage = memoryStorage();
  saveSnapshot(storage, { x: 10, y: 20, facing: 'left' });
  expect(loadSnapshot(storage)).toEqual({ x: 10, y: 20, facing: 'left' });
});

test('ignores malformed data', () => {
  expect(loadSnapshot(memoryStorage({ 'wizard:v1': '{nope' }))).toBeNull();
  expect(
    loadSnapshot(memoryStorage({ 'wizard:v1': '{"x":1,"y":2,"facing":"up"}' })),
  ).toBeNull();
});
