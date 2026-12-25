export function enhanceHero(hero: HTMLElement) {
  const canvas = hero.querySelector('canvas')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

  function updateHeader() {
    hero.toggleAttribute('data-scrolled', window.scrollY > 20);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || navigator.hardwareConcurrency <= 2) return;

  const controller = new AbortController();
  const { signal } = controller;
  let visible = false;
  let loading = false;
  let scene: Awaited<ReturnType<typeof import('./hero-scene').createScene>> | undefined;

  function stop() {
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
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) stop();
  }, { signal });
}
