import { expect, test } from 'bun:test';

import { StateMachine } from './state-machine';

test('runs enter, update, and exit hooks across transitions', () => {
  const log: string[] = [];
  const machine = new StateMachine<'a' | 'b', string[]>(
    {
      a: {
        enter: (l) => l.push('enter a'),
        update: () => 'b',
        exit: (l) => l.push('exit a'),
      },
      b: { enter: (l) => l.push('enter b') },
    },
    'a',
    log,
  );

  machine.update(1);

  expect(machine.current).toBe('b');
  expect(log).toEqual(['enter a', 'exit a', 'enter b']);
});

test('stays put when update returns nothing', () => {
  const machine = new StateMachine<'a', null>({ a: {} }, 'a', null);
  machine.update(1);
  expect(machine.current).toBe('a');
});
