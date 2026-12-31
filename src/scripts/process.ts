import type { createProcessScene } from './process-scene';
import {
  PROCESS_STEPS, processStep, processStepProgress, processTitleReveal, titleCharProgress,
} from './process-motion';

export function enhanceProcess(section: HTMLElement) {
  const panel = section.querySelector<HTMLElement>('.panel')!;
  const canvas = panel.querySelector('canvas')!;
  const titleChars = [...section.querySelectorAll<HTMLElement>('[data-title-char]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (
    device.connection?.saveData ||
    /^(slow-2g|2g|3g)$/.test(device.connection?.effectiveType ?? '') ||
    (device.deviceMemory ?? 8) <= 2 ||
    device.hardwareConcurrency <= 2
  ) return;

  const events = new AbortController();
  const { signal } = events;
  const prevButton = section.querySelector<HTMLButtonElement>('[data-process-prev]');
  const nextButton = section.querySelector<HTMLButtonElement>('[data-process-next]');
  // Load the scene only once the section is mostly in view, not at the first pixel.
  const LOAD_RATIO = .15;
  let visible = false;
  let near = false;
  let loading = false;
  let scene: Awaited<ReturnType<typeof createProcessScene>> | undefined;

  function scrollProgress() {
    const travel = section.offsetHeight - window.innerHeight;
    if (travel <= 0) return 0;
    return Math.min(1, Math.max(0, -section.getBoundingClientRect().top / travel));
  }

  function updateControls() {
    const step = processStep(scrollProgress());
    if (prevButton) prevButton.disabled = step === 0;
    if (nextButton) nextButton.disabled = step === PROCESS_STEPS - 1;
  }

  function goToStep(step: number) {
    const target = Math.min(PROCESS_STEPS - 1, Math.max(0, step));
    const travel = Math.max(0, section.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY + processStepProgress(target) * travel,
      behavior: motion.matches ? 'auto' : 'smooth',
    });
  }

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
    updateControls();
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
    if (!near || loading) return;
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
    visible = entry.isIntersecting;
    near = entry.intersectionRatio >= LOAD_RATIO;
    update();
  }, { threshold: [0, LOAD_RATIO] });
  const resize = new ResizeObserver(update);
  const removal = new MutationObserver(() => {
    if (!section.isConnected) stop();
  });
  visibility.observe(section);
  prevButton?.addEventListener('click', () => {
    goToStep(processStep(scrollProgress()) - 1);
  }, { signal });
  nextButton?.addEventListener('click', () => {
    goToStep(processStep(scrollProgress()) + 1);
  }, { signal });
  window.addEventListener('scroll', () => {
    if (visible && !section.hasAttribute('data-animated')) update();
    updateTitle();
    updateControls();
  }, { passive: true, signal });
  resize.observe(panel);
  removal.observe(document.body, { childList: true, subtree: true });
  motion.addEventListener('change', update, { signal });
  document.addEventListener('visibilitychange', update, { signal });
  window.addEventListener('pagehide', event => { if (!event.persisted) stop(); }, { signal });
  canvas.addEventListener('webglcontextlost', stop, { signal });
}
