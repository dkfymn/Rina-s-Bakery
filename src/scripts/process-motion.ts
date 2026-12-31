// Each pose depends only on scroll position, including when scrubbing backwards.
export function interval(value: number, start: number, end: number) {
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

export function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function pulse(value: number, start: number, end: number) {
  const t = interval(value, start, end);
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t);
}

export function easeOutBounce(value: number) {
  const t = Math.min(1, Math.max(0, value));
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) {
    const x = t - 1.5 / d;
    return n * x * x + .75;
  }
  if (t < 2.5 / d) {
    const x = t - 2.25 / d;
    return n * x * x + .9375;
  }
  const x = t - 2.625 / d;
  return n * x * x + .984375;
}

// Matches GSAP's back.out(1.4), used for the reference character reveal.
export function easeOutBack(value: number) {
  const t = Math.min(1, Math.max(0, value));
  const overshoot = 1.4;
  const x = t - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
}

const DROP_END = .2;
const TITLE_CHAR_WIDTH = .45;
// Scroll progress that shows each step clearly for the prev/next controls.
const STEP_PROGRESS = [.2, .375, .65, 1];

export const PROCESS_STEPS = STEP_PROGRESS.length;

export function processStep(progress: number) {
  return progress < .25 ? 0 : progress < .5 ? 1 : progress < .8 ? 2 : 3;
}

export function processStepProgress(step: number) {
  const index = Math.min(PROCESS_STEPS - 1, Math.max(0, step));
  return STEP_PROGRESS[index];
}

export function processTitleReveal(sectionTop: number, viewport: number) {
  return 1 - interval(sectionTop, viewport * .35, viewport * .85);
}

export function titleCharProgress(progress: number, index: number, total: number) {
  const stagger = total > 1 ? (1 - TITLE_CHAR_WIDTH) / (total - 1) : 0;
  const raw = interval(progress, index * stagger, index * stagger + TITLE_CHAR_WIDTH);
  return raw <= 0 ? 0 : raw >= 1 ? 1 : easeOutBack(raw);
}

export function processPose(progress: number) {
  const fall = interval(progress, 0, DROP_END);
  const wobbleT = interval(progress, .06, DROP_END);
  const impact = Math.max(
    pulse(progress, .06, .112),
    .32 * pulse(progress, .132, .172),
    .12 * pulse(progress, .175, .2),
  );
  return {
    step: processStep(progress),
    lift: .47 * (1 - easeOutBounce(fall)),
    wobble: wobbleT <= 0 || wobbleT >= 1 ? 0 : Math.sin(wobbleT * Math.PI * 5) * (1 - wobbleT) ** 2 * .055,
    impact,
    crumbs: interval(progress, .068, .2),
    drops: interval(progress, .19, .29),
    glaze: smooth(interval(progress, .29, .5)),
    sprinkles: interval(progress, .5, .8),
    settle: pulse(progress, .795, .87),
    finish: smooth(interval(progress, .81, .94)),
    overshoot: pulse(progress, .835, .98),
    caption: smooth(interval(progress, .85, .93)),
    cta: smooth(interval(progress, .89, .97)),
    reveal: smooth(interval(progress, .85, .95)),
  };
}

type ProcessPose = ReturnType<typeof processPose>;

export function processDonutRotation(progress: number, pose: ProcessPose) {
  return {
    // One full showcase turn during the finish, returning to the same yaw modulo 2π.
    y: -.52 + .97 * progress + Math.PI * 2 * pose.finish,
    z: -.13 * pose.lift + pose.wobble,
  };
}

export function processDonutScale(pose: ProcessPose) {
  const base = .98 + .1 * pose.finish + .04 * pose.overshoot;
  const squash = .05 * pose.impact + .018 * pose.settle;
  return {
    x: base * (1 + squash * .55),
    y: base * (1 - squash),
    z: base * (1 + squash * .55),
  };
}

export function processCameraZoom(pose: ProcessPose) {
  return 1 + .06 * pose.finish + .012 * pose.overshoot;
}
