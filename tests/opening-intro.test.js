import { expect, test } from 'bun:test';
import {
  OPENING_INTRO_TIMING,
  openingIntroProgress,
} from '../src/lib/opening-intro';

test('opening intro progress follows font and poster readiness', () => {
  expect(openingIntroProgress(false, false)).toBe(0.08);
  expect(openingIntroProgress(true, false)).toBe(0.5);
  expect(openingIntroProgress(false, true)).toBe(0.5);
  expect(openingIntroProgress(true, true)).toBe(1);
});

test('opening intro stays visible long enough and has a safe fallback', () => {
  expect(OPENING_INTRO_TIMING.minVisible).toBeGreaterThanOrEqual(1500);
  expect(OPENING_INTRO_TIMING.maxWait).toBeGreaterThanOrEqual(OPENING_INTRO_TIMING.minVisible);
  expect(OPENING_INTRO_TIMING.maxWait + OPENING_INTRO_TIMING.exit).toBeLessThanOrEqual(3000);
  expect(OPENING_INTRO_TIMING.fallback).toBeGreaterThan(
    OPENING_INTRO_TIMING.maxWait + OPENING_INTRO_TIMING.exit,
  );
});
