export function enhanceHero(canvas: HTMLCanvasElement) {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || navigator.hardwareConcurrency <= 2) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  let visible = false;
  let loading = false;
  let scene: Awaited<ReturnType<typeof import('./hero-scene').createScene>> | undefined;

  function stop() {
    observer.disconnect();
    controller.abort();
    scene?.dispose();
    delete canvas.dataset.ready;
  }

  async function update() {
    if (!visible || document.hidden || motion.matches) {
      scene?.pause();
      delete canvas.dataset.ready;
      return;
    }
    if (scene) return scene.play();
    if (loading) return;
    loading = true;
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return stop();
      const { createScene } = await import('./hero-scene');
      if (signal.aborted) return;
      scene = await createScene(canvas, context, stop);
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
  observer.observe(canvas);
  motion.addEventListener('change', update, { signal });
  document.addEventListener('visibilitychange', update, { signal });
  canvas.addEventListener('webglcontextlost', stop, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) stop();
  }, { signal });
}
