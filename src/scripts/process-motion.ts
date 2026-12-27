// Each pose depends only on scroll position, including when scrubbing backwards.
export function interval(value: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

export function processPose(progress: number) {
  const fall = interval(progress, 0, .16);
  const bounce = interval(progress, .16, .24);
  return {
    step: progress < .25 ? 0 : progress < .5 ? 1 : progress < .8 ? 2 : 3,
    lift: .47 * (1 - fall * fall) + .065 * 4 * bounce * (1 - bounce),
    crumbs: interval(progress, .16, .26),
    glaze: smooth(interval(progress, .25, .5)),
    sprinkles: interval(progress, .5, .8),
    finish: smooth(interval(progress, .8, .94)),
    reveal: smooth(interval(progress, .85, .95)),
  };
}
