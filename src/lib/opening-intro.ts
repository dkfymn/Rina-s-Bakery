// Timing and progress helpers for the homepage opening intro (Issue #39).
// The overlay must finish within ~2.5s even when fonts or the hero poster are slow.
export const OPENING_INTRO_TIMING = {
  minVisible: 800,
  maxWait: 1350,
  exit: 1050,
  revealCleanup: 1250,
  fallback: 3000,
} as const;

export function openingIntroProgress(fontsReady: boolean, posterReady: boolean) {
  const value = (fontsReady ? 0.5 : 0) + (posterReady ? 0.5 : 0);
  return Math.max(0.08, value);
}
