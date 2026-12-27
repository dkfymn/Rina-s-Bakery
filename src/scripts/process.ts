import type { createProcessScene } from './process-scene';
import { processTitleReveal, titleCharProgress } from './process-motion';

export function enhanceProcess(section: HTMLElement) {
  const panel = section.querySelector<HTMLElement>('.panel')!;
  const canvas = panel.querySelector('canvas')!;
  const titleChars = [...section.querySelectorAll<HTMLElement>('[data-title-char]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2) return;

  const events = new AbortController();
  const { signal } = events;
  let visible = false;
  let loading = false;
  let scene: Awaited<ReturnType<typeof createProcessScene>> | undefined;

  function updateTitle() {
    if (!section.hasAttribute('data-animated')) return;
    const t = processTitleReveal(section.getBoundingClientRect().top, window.innerHeight);
    titleChars.forEach((char, index) => {
      char.style.setProperty('--char', String(titleCharProgress(t, index, titleChars.length)));
    });
  }

  function reset() {
    scene?.pause();
    delete section.dataset.ready;
    delete section.dataset.animated;
    delete section.dataset.finished;
    section.querySelector('[aria-current]')?.removeAttribute('aria-current');
  }

  function stop() {
    events.abort();
    visibility.disconnect();
    resize.disconnect();
    removal.disconnect();
    reset();
    scene?.dispose();
  }

  async function update() {
    if (signal.aborted) return;
    if (motion.matches || panel.offsetHeight > window.innerHeight + 1) return reset();
    // Set the distance before the hero's #menu link can start scrolling.
    // Only the layout is prepared offscreen, never the WebGL renderer.
    if (!section.hasAttribute('data-animated')) {
      if (section.getBoundingClientRect().top < -1) return;
      section.dataset.animated = '';
    }
    updateTitle();
    if (!visible || document.hidden) return scene?.pause();
    if (scene) {
      scene.play();
      section.dataset.ready = '';
      return;
    }
    if (loading) return;
    loading = true;
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) return stop();
      const { createProcessScene } = await import('./process-scene');
      if (signal.aborted) return;
      scene = await createProcessScene(section, canvas, context, stop);
      if (signal.aborted) return scene.dispose();
      update();
    } catch {
      stop();
    }
  }

  const visibility = new IntersectionObserver(([entry]) => {
    // Before the hero loads the two sections touch at the viewport edge.
    visible = entry.intersectionRatio >= .001;
    update();
  }, { threshold: .001 });
  const resize = new ResizeObserver(update);
  const removal = new MutationObserver(() => {
    if (!section.isConnected) stop();
  });
  visibility.observe(section);
  window.addEventListener('scroll', () => {
    if (visible && !section.hasAttribute('data-animated')) update();
    updateTitle();
  }, { passive: true, signal });
  resize.observe(panel);
  removal.observe(document.body, { childList: true, subtree: true });
  motion.addEventListener('change', update, { signal });
  document.addEventListener('visibilitychange', update, { signal });
  window.addEventListener('pagehide', event => { if (!event.persisted) stop(); }, { signal });
  canvas.addEventListener('webglcontextlost', stop, { signal });
}
