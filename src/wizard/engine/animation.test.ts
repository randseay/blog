import { describe, expect, test } from 'bun:test';

import { AnimationPlayer, type Clip } from './animation';

const looping: Clip<string> = {
  frames: ['a', 'b', 'c'],
  durations: [0.1, 0.2, 0.1],
  loop: true,
};
const once: Clip<string> = { ...looping, loop: false };

describe('AnimationPlayer', () => {
  test('honors per-frame durations', () => {
    const player = new AnimationPlayer(looping);
    player.update(0.1);
    expect(player.frame).toBe('b');
    player.update(0.15);
    expect(player.frame).toBe('b');
    player.update(0.05);
    expect(player.frame).toBe('c');
  });

  test('scales playback by rate', () => {
    const player = new AnimationPlayer(looping);
    player.rate = 2;
    player.update(0.05);
    expect(player.frame).toBe('b');
  });

  test('loops back to the first frame', () => {
    const player = new AnimationPlayer(looping);
    player.update(0.4);
    expect(player.frame).toBe('a');
  });

  test('holds the last frame of a one-shot clip', () => {
    const player = new AnimationPlayer(once);
    player.update(1);
    expect(player.frame).toBe('c');
    expect(player.finished).toBe(true);
  });

  test('restarts only when switching to a different clip', () => {
    const player = new AnimationPlayer(looping);
    player.update(0.1);
    player.play(looping);
    expect(player.frame).toBe('b');
    player.play(once);
    expect(player.frame).toBe('a');
  });
});
