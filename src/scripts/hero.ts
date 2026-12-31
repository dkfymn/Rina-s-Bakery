import { createFloatingCursor } from './floating-cursor';

export function enhanceHero(hero: HTMLElement) {
  const stopCursor = mountScrollCursor(hero);
  const stopScene = mountScene(hero);
  const removal = new MutationObserver(() => {
    if (!hero.isConnected) cleanup();
  });
  removal.observe(document.body, { childList: true, subtree: true });
  function onPageHide(event: PageTransitionEvent) {
    if (!event.persisted) cleanup();
  }
  function cleanup() {
    removal.disconnect();
    window.removeEventListener('pagehide', onPageHide);
    stopCursor();
    stopScene?.();
  }
  window.addEventListener('pagehide', onPageHide);
  return cleanup;
}

function mountScrollCursor(hero: HTMLElement) {
  const cue = hero.querySelector<HTMLElement>('.scroll-cue')!;
  const badge = hero.querySelector<HTMLElement>('[data-scroll-cursor]')!;
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const cursor = createFloatingCursor(badge, true);
  const controller = new AbortController();
  const { signal } = controller;

  function hide() {
    cue.removeAttribute('data-cursor-active');
    cursor.hide();
  }
  function track(event: PointerEvent) {
    if (!enabled.matches || event.pointerType === 'touch') return hide();
    if (cue.hasAttribute('data-cursor-active')) {
      cursor.move(event.clientX, event.clientY);
    } else {
      cue.setAttribute('data-cursor-active', '');
      cursor.show(event.clientX, event.clientY);
    }
  }

  cue.addEventListener('pointerenter', track, { signal });
  cue.addEventListener('pointermove', track, { signal });
  cue.addEventListener('pointerleave', hide, { signal });
  cue.addEventListener('pointercancel', hide, { signal });
  cue.addEventListener('click', hide, { signal });
  enabled.addEventListener('change', hide, { signal });
  window.addEventListener('scroll', hide, { passive: true, signal });
  window.addEventListener('blur', hide, { signal });
  return () => {
    controller.abort();
    hide();
  };
}

function mountScene(hero: HTMLElement) {
  const canvas = hero.querySelector('canvas')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (
    device.connection?.saveData ||
    /^(slow-2g|2g|3g)$/.test(device.connection?.effectiveType ?? '') ||
    (device.deviceMemory ?? 8) <= 2 ||
    navigator.hardwareConcurrency <= 2
  ) return;

  const controller = new AbortController();
  const { signal } = controller;
  let visible = false;
  let loading = false;
  let scene: Awaited<ReturnType<typeof import('./hero-scene').createScene>> | undefined;

  function stop() {
    if (signal.aborted) return;
    observer.disconnect();
    controller.abort();
    scene?.dispose();
    delete hero.dataset.ready;
  }

  async function update() {
    if (motion.matches || document.hidden || !visible) {
      scene?.pause();
      if (motion.matches) delete hero.dataset.ready;
      return;
    }
    if (scene) {
      // Never extend the page under someone who already followed the menu link.
      if (!hero.hasAttribute('data-ready') && window.scrollY > 20 && location.hash === '#menu') return;
      hero.dataset.ready = '';
      scene.play();
      return;
    }
    if (loading) return;
    loading = true;
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return stop();
      const { createScene } = await import('./hero-scene');
      if (signal.aborted) return;
      scene = await createScene(hero, canvas, context, stop);
      if (signal.aborted) return scene.dispose();
      update();
    } catch {
      stop();
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(hero);
  window.addEventListener('scroll', () => {
    if (scene && !hero.hasAttribute('data-ready') && window.scrollY <= 20) update();
  }, { passive: true, signal });
  motion.addEventListener('change', update, { signal });
  document.addEventListener('visibilitychange', update, { signal });
  canvas.addEventListener('webglcontextlost', stop, { signal });
  return stop;
}
