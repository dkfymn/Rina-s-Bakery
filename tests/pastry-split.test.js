import { expect, test } from 'bun:test';
import { createSplit } from '../src/scripts/pastry-split';

test('short scroll completes the split with one burst and resets near the top', () => {
  const { update } = createSplit();
  expect(update(39, 800, .1, false).split).toBe(0);
  expect(update(40, 800, .1, false).burstAge).toBe(.1);
  expect(update(40, 800, .43, false).split).toBe(1);
  expect(update(20, 800, .5, false).split).toBe(1);
  expect(update(45, 800, .1, false).burstAge).toBeGreaterThan(1);
  expect(update(0, 800, .4, false).split).toBe(0);
  expect(update(50, 800, .1, false).burstAge).toBe(.1);
});

test('paused scrolling changes the state without a burst', () => {
  const { update } = createSplit();
  expect(update(24, 400, 0, true)).toEqual({ split: 1, burstAge: Infinity });
  expect(update(0, 400, 0, true).split).toBe(0);
});
