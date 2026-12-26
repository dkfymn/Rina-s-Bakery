import { expect, test } from 'bun:test';
import { createSplit } from '../src/scripts/pastry-split';

test('short scroll completes the split with one burst and resets near the top', () => {
  const { update } = createSplit();
  expect(update(39, 800, .1).split).toBe(0);
  expect(update(40, 800, .1).burstAge).toBe(.1);
  expect(update(40, 800, .43).split).toBe(1);
  expect(update(20, 800, .5).split).toBe(1);
  expect(update(45, 800, .1).burstAge).toBeGreaterThan(1);
  expect(update(0, 800, .4).split).toBe(0);
  expect(update(50, 800, .1).burstAge).toBe(.1);
});

test('reversing mid-split is continuous and reopens with a fresh burst', () => {
  const { update } = createSplit();
  const halfway = update(50, 800, .26);
  expect(halfway.split).toBeCloseTo(.5);
  expect(update(0, 800, 0)).toEqual({ split: halfway.split, burstAge: Infinity });
  expect(update(0, 800, .1).split).toBeLessThan(halfway.split);
  expect(update(50, 800, .01).burstAge).toBe(.01);
  expect(update(50, 800, .52).split).toBe(1);
  expect(update(0, 800, .4).split).toBe(0);
});
