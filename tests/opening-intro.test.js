import { expect, test } from 'bun:test';
import {
  OPENING_INTRO_TIMING,
  openingIntroProgress,
} from '../src/lib/opening-intro';

test('opening intro progress advances gradually and caps before assets are ready', () => {
  const duration = OPENING_INTRO_TIMING.minVisible;
  expect(openingIntroProgress(0, duration, false)).toBe(0);
  expect(openingIntroProgress(duration / 4, duration, false)).toBe(0.25);
  expect(openingIntroProgress(duration / 2, duration, false)).toBe(0.5);
  expect(openingIntroProgress(duration, duration, false)).toBe(0.9);
  expect(openingIntroProgress(duration * 2, duration, false)).toBe(0.9);
  expect(openingIntroProgress(duration / 2, duration, true)).toBe(0.5);
  expect(openingIntroProgress(duration, duration, true)).toBe(1);
  expect(openingIntroProgress(duration * 2, duration, true)).toBe(1);
  expect(openingIntroProgress(-100, duration, true)).toBe(0);
});

test('opening intro finishes within the 3 second budget', () => {
  expect(OPENING_INTRO_TIMING.minVisible).toBeGreaterThanOrEqual(1500);
  expect(OPENING_INTRO_TIMING.maxWait).toBeGreaterThanOrEqual(OPENING_INTRO_TIMING.minVisible);
  expect(OPENING_INTRO_TIMING.maxWait + OPENING_INTRO_TIMING.exit).toBeLessThanOrEqual(3000);
  expect(OPENING_INTRO_TIMING.logoExit).toBeLessThanOrEqual(OPENING_INTRO_TIMING.exit);
  expect(OPENING_INTRO_TIMING.fallback).toBeGreaterThan(
    OPENING_INTRO_TIMING.maxWait +
      OPENING_INTRO_TIMING.barFill +
      OPENING_INTRO_TIMING.barHide +
      OPENING_INTRO_TIMING.logoGrow +
      OPENING_INTRO_TIMING.exit,
  );
});
