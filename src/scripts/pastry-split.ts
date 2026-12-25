export function createSplit() {
  let open = false;
  let progress = 0;
  let burstAge = Infinity;

  function update(scrollY: number, viewportHeight: number, dt: number, paused: boolean) {
    // Separate thresholds prevent trackpad jitter from retriggering the burst.
    const threshold = Math.min(48, Math.max(24, viewportHeight * .05));
    if (!open && scrollY >= threshold) {
      open = true;
      burstAge = paused ? Infinity : 0;
    } else if (open && scrollY <= 8) {
      open = false;
      burstAge = Infinity;
    }

    if (paused) {
      progress = Number(open);
      burstAge = Infinity;
    } else {
      progress = open ? Math.min(1, progress + dt / .52) : Math.max(0, progress - dt / .4);
      burstAge += dt;
    }
    return { split: progress * progress * (3 - 2 * progress), burstAge };
  }

  return { update };
}
