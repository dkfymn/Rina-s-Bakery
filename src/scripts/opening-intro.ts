import { OPENING_INTRO_TIMING, openingIntroProgress } from '../lib/opening-intro';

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

  function paintProgress(value = openingIntroProgress(fontsReady, posterReady)) {
    if (bar) {
      bar.style.transform = `scaleX(${value.toFixed(3)})`;
    }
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
  paintProgress();

  const fonts = (document.fonts?.ready ?? Promise.resolve())
    .then(() => {
      fontsReady = true;
      paintProgress();
    })
    .catch(() => {
      // A failed font request should not keep the intro waiting.
      fontsReady = true;
      paintProgress();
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
    paintProgress();
  })();

  const assets = Promise.all([fonts, posterDecoded]);
  const elapsed = performance.now() - startedAt;
  const minimum = wait(Math.max(0, OPENING_INTRO_TIMING.minVisible - elapsed));
  const maximum = wait(Math.max(0, OPENING_INTRO_TIMING.maxWait - elapsed));

  void Promise.race([Promise.all([assets, minimum]), maximum]).then(() => {
    if (finished || !root.hasAttribute(STATE_ATTRIBUTE)) return;
    paintProgress(1);
    root.dataset.openingIntro = 'exiting';
    hero?.setAttribute('data-opening-reveal', '');

    later(() => {
      overlay.hidden = true;
      delete root.dataset.openingIntro;
      delete root.dataset.openingIntroStarted;
    }, OPENING_INTRO_TIMING.exit);

    later(finish, OPENING_INTRO_TIMING.revealCleanup);
  });

  reducedMotion.addEventListener('change', onMotionChange);
  window.addEventListener('pagehide', finish, { once: true });
}
