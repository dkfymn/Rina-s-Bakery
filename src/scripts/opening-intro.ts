import { OPENING_INTRO_TIMING } from '../lib/opening-intro';

const STATE_ATTRIBUTE = 'data-opening-intro';

export function mountOpeningIntro(overlay: HTMLElement) {
  const root = document.documentElement;
  if (!root.hasAttribute(STATE_ATTRIBUTE)) {
    overlay.hidden = true;
    return;
  }

  const startedAt = Number(root.dataset.openingIntroStarted) || performance.now();
  const hero = document.querySelector<HTMLElement>('.hero');
  const bar = overlay.querySelector<HTMLElement>('[data-opening-progress]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const timers = new Set<number>();
  let fontsReady = false;
  let posterReady = false;
  let finished = false;
  let progressDuration = OPENING_INTRO_TIMING.minVisible;

  function later(callback: () => void, delay: number) {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);
    timers.add(timer);
    return timer;
  }

  function wait(delay: number) {
    return new Promise<void>((resolve) => later(resolve, delay));
  }

  function startProgress() {
    if (!bar) return;
    bar.style.transition = 'none';
    bar.style.transform = 'scaleX(0)';
    void bar.offsetWidth;
    bar.style.transition = `transform ${progressDuration}ms linear`;
    bar.style.transform = 'scaleX(0.9)';
  }

  function finishProgress() {
    if (!bar) return;
    bar.style.transition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
    bar.style.transform = 'scaleX(1)';
  }

  function finish() {
    if (finished) return;
    finished = true;
    for (const timer of timers) window.clearTimeout(timer);
    timers.clear();
    overlay.hidden = true;
    delete root.dataset.openingIntro;
    delete root.dataset.openingIntroStarted;
    hero?.removeAttribute('data-opening-reveal');
    reducedMotion.removeEventListener('change', onMotionChange);
  }

  function onMotionChange() {
    if (reducedMotion.matches) finish();
  }

  if (reducedMotion.matches) {
    finish();
    return;
  }

  root.dataset.openingIntro = 'running';
  const elapsed = performance.now() - startedAt;
  progressDuration = Math.max(
    600,
    Math.min(OPENING_INTRO_TIMING.minVisible, OPENING_INTRO_TIMING.minVisible - elapsed),
  );
  startProgress();

  const fonts = (document.fonts?.ready ?? Promise.resolve())
    .then(() => {
      fontsReady = true;
    })
    .catch(() => {
      // A failed font request should not keep the intro waiting.
      fontsReady = true;
    });

  const poster = hero?.querySelector<HTMLImageElement>('.food img');
  const posterDecoded = (async () => {
    if (poster) {
      if (!poster.complete) {
        await new Promise<void>((resolve) => {
          poster.addEventListener('load', () => resolve(), { once: true });
          poster.addEventListener('error', () => resolve(), { once: true });
        });
      }
      try {
        await poster.decode();
      } catch {
        // Broken or unsupported image: continue with the text fallback.
      }
    }
    posterReady = true;
  })();

  const assets = Promise.all([fonts, posterDecoded]);
  const minimum = wait(progressDuration);
  const maximum = wait(
    Math.max(0, OPENING_INTRO_TIMING.maxWait - elapsed, progressDuration),
  );

  void Promise.race([Promise.all([assets, minimum]), maximum]).then(() => {
    if (finished || !root.hasAttribute(STATE_ATTRIBUTE)) return;
    finishProgress();

    later(() => {
      if (finished) return;
      root.dataset.openingIntro = 'bar-out';

      later(() => {
        if (finished) return;
        root.dataset.openingIntro = 'logo-grow';

        later(() => {
          if (finished) return;
          root.dataset.openingIntro = 'exiting';
          hero?.setAttribute('data-opening-reveal', '');

          later(() => {
            overlay.hidden = true;
            delete root.dataset.openingIntro;
            delete root.dataset.openingIntroStarted;
          }, OPENING_INTRO_TIMING.exit);

          later(finish, OPENING_INTRO_TIMING.revealCleanup);
        }, OPENING_INTRO_TIMING.logoGrow);
      }, OPENING_INTRO_TIMING.barHide);
    }, OPENING_INTRO_TIMING.barFill);
  });

  reducedMotion.addEventListener('change', onMotionChange);
  window.addEventListener('pagehide', finish, { once: true });
}
