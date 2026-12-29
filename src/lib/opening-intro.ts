// Timing and progress helpers for the homepage opening intro (Issue #39).
// Keep the intro visible long enough even when the scene has finished rendering,
// while still bounding the wait when fonts or the hero poster are slow.
export const OPENING_INTRO_TIMING = {
  minVisible: 1600,
  maxWait: 1900,
  barFill: 180,
  barHide: 200,
  logoGrow: 600,
  logoExit: 1000,
  exit: 1050,
  revealCleanup: 1250,
  fallback: 5500,
} as const;

export function openingIntroProgress(
  elapsed: number,
  duration: number,
  assetsReady: boolean,
) {
  const timeRatio = duration > 0 ? Math.min(1, Math.max(0, elapsed / duration)) : 1;
  const cap = assetsReady ? 1 : 0.9;
  return Math.min(cap, timeRatio);
}
