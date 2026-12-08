import { expect, test } from 'bun:test';

import { EventBus } from './events';

test('delivers typed payloads until unsubscribed', () => {
  const bus = new EventBus<{ ping: number }>();
  const received: number[] = [];
  const off = bus.on('ping', (n) => received.push(n));
  bus.emit('ping', 1);
  off();
  bus.emit('ping', 2);
  expect(received).toEqual([1]);
});
