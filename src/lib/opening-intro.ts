// Timing and progress helpers for the homepage opening intro (Issue #39).
// Keep the intro visible long enough even when the scene has finished rendering,
// while still bounding the wait when fonts or the hero poster are slow.
export const OPENING_INTRO_TIMING = {
  minVisible: 1600,
  maxWait: 1900,
  exit: 1050,
  revealCleanup: 1250,
  fallback: 3500,
} as const;

export function openingIntroProgress(fontsReady: boolean, posterReady: boolean) {
  const value = (fontsReady ? 0.5 : 0) + (posterReady ? 0.5 : 0);
  return Math.max(0.08, value);
}
