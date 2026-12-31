import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { canUse3D } from '../lib/device-capabilities';
import type { FooterDonutConfig } from './footer-scene';

gsap.registerPlugin(ScrollTrigger);

export function enhanceFooter(footer: HTMLElement): void {
  footer
    .querySelectorAll<HTMLAnchorElement>('[data-footer-menu-link]')
    .forEach((link) => {
      link.addEventListener('click', (event) => {
        const productId = link.dataset.productId;
        if (!productId) return;
        const dialog = footer.closest<HTMLDialogElement>('dialog');
        if (dialog?.open) {
          event.preventDefault();
          document.dispatchEvent(
            new CustomEvent('rina-bakery:menu-switch-product', {
              detail: { productId },
            }),
          );
          return;
        }
        const trigger = document.querySelector<HTMLButtonElement>(
          `[data-menu-trigger][data-product-id="${CSS.escape(productId)}"]`,
        );
        if (!trigger) return;
        event.preventDefault();
        trigger.click();
      });
    });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const dialog = footer.closest<HTMLDialogElement>('dialog');
  const dialogScroller =
    footer
      .closest('.rb-dialog')
      ?.querySelector<HTMLElement>('[data-dialog-scroll]') ?? undefined;
  const scrollerConfig = dialogScroller ? { scroller: dialogScroller } : {};

  const rise = footer.querySelectorAll<HTMLElement>('[data-footer-rise]');
  if (rise.length) {
    gsap.from(rise, {
      autoAlpha: 0,
      y: 30,
      duration: 0.8,
      ease: 'power3.out',
      stagger: 0.05,
      scrollTrigger: {
        trigger: footer,
        start: 'top 86%',
        ...scrollerConfig,
      },
    });
  }

  const fly = footer.querySelectorAll<HTMLElement>('[data-footer-fly]');
  if (fly.length) {
    const origins = Array.from(fly, (el) => {
      const [x = '0', y = '0'] = (el.dataset.from ?? '').split(',');
      return [Number(x) || 0, Number(y) || 0] as const;
    });

    gsap.from(fly, {
      x: (index) => (origins[index]?.[0] ?? 0) * window.innerWidth,
      y: (index) => (origins[index]?.[1] ?? 0) * window.innerHeight,
      rotation: (index) => (index % 2 ? 200 : -200),
      scale: 0.4,
      autoAlpha: 0,
      duration: 1.3,
      ease: 'back.out(1.15)',
      stagger: 0.09,
      scrollTrigger: {
        trigger: footer,
        start: 'top 72%',
        ...scrollerConfig,
      },
    });
  }

  footer
    .querySelectorAll<HTMLElement>('[data-footer-float]')
    .forEach((el, index) => {
      gsap.fromTo(
        el,
        { yPercent: 18 + (index % 3) * 14 },
        {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: footer,
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: true,
            ...scrollerConfig,
          },
        },
      );
    });

  const swing = footer.querySelector<HTMLElement>('[data-footer-swing]');
  if (swing) {
    gsap.fromTo(
      swing,
      { rotation: -9 },
      {
        rotation: 5,
        ease: 'none',
        scrollTrigger: {
          trigger: footer,
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
          ...scrollerConfig,
        },
      },
    );
  }

  const sceneCanvas = footer.querySelector<HTMLCanvasElement>(
    '[data-footer-scene]',
  );
  const compactLayout = window.matchMedia(
    '(max-width: 760px), (max-aspect-ratio: 4/5)',
  ).matches;
  if (sceneCanvas && !compactLayout) {
    let sceneStarted = false;
    const startScene = () => {
      if (sceneStarted) return;
      sceneStarted = true;
      if (!canUse3D()) {
        footer.removeAttribute('data-footer-3d');
        return;
      }
      let parsed: unknown = [];
      try {
        parsed = sceneCanvas.dataset.donuts
          ? JSON.parse(sceneCanvas.dataset.donuts)
          : [];
      } catch {
        parsed = [];
      }
      const donuts = Array.isArray(parsed)
        ? (parsed as FooterDonutConfig[])
        : [];
      void import('./footer-scene')
        .then(({ createFooterScene }) => {
          createFooterScene({
            canvas: sceneCanvas,
            footer,
            donuts,
            onReady: () => {
              footer.setAttribute('data-footer-3d', 'on');
            },
            onError: () => {
              footer.removeAttribute('data-footer-3d');
            },
          });
        })
        .catch(() => {
          footer.removeAttribute('data-footer-3d');
        });
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            startScene();
          }
        },
        { rootMargin: '1000px 0px' },
      );
      observer.observe(footer);
    } else {
      startScene();
    }
  }

  let refreshTimer = 0;
  const scheduleRefresh = () => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 100);
  };
  document.fonts?.ready.then(scheduleRefresh).catch(() => {});
  if (document.readyState === 'complete') {
    scheduleRefresh();
  } else {
    window.addEventListener('load', scheduleRefresh, { once: true });
  }

  if (dialog) {
    const observer = new MutationObserver(() => {
      if (dialog.open) scheduleRefresh();
    });
    observer.observe(dialog, {
      attributes: true,
      attributeFilter: ['open'],
    });
    if (dialog.open) scheduleRefresh();
  }
}
