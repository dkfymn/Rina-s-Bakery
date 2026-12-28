import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function enhanceComment(section: HTMLElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const words = Array.from(
    section.querySelectorAll<HTMLElement>('.split-word'),
  );
  const text = section.querySelector<HTMLElement>('[data-words]');
  if (words.length && text) {
    gsap.fromTo(
      words,
      { opacity: 0.12 },
      {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: {
          trigger: text,
          start: 'top 78%',
          end: 'bottom 50%',
          scrub: true,
        },
      },
    );
  }

  const stamp = section.querySelector<HTMLElement>('[data-stamp]');
  if (stamp) {
    gsap.from(stamp, {
      scale: 0.82,
      rotate: -4,
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top bottom',
        end: 'center center',
        scrub: true,
      },
    });
  }

  section.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    const amount = Number.parseFloat(el.dataset.parallax ?? '10') || 10;
    gsap.fromTo(
      el,
      { yPercent: -amount },
      {
        yPercent: amount,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      },
    );
  });

  const sign = section.querySelector<HTMLElement>('.comment__sign');
  const wipe = section.querySelector<HTMLElement>('[data-sign-wipe]');
  const wipeInner = wipe?.querySelector<HTMLElement>('.wipe__in');
  let requestSignUpdate: (() => void) | undefined;
  if (sign && wipe && wipeInner) {
    let frame = 0;

    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const easeInOut = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const easeOutBack = (t: number) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };
    const getDocumentTop = (el: HTMLElement) => {
      let top = 0;
      let node: HTMLElement | null = el;
      while (node) {
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return top;
    };

    const updateSign = () => {
      frame = 0;
      const vh = window.innerHeight;
      const top = getDocumentTop(sign);
      const height = sign.offsetHeight;
      const start = top - vh * 0.92;
      const end = top + height - vh * 0.58;
      const progress =
        end <= start ? 1 : clamp((window.scrollY - start) / (end - start));

      const wipeProgress = easeInOut(progress);
      const offset = (1 - wipeProgress) * 105;
      wipe.style.transform = `translateX(${(-offset).toFixed(2)}%)`;
      wipeInner.style.transform = `translateX(${offset.toFixed(2)}%)`;

      const signProgress = easeOutBack(progress);
      const y = (1 - signProgress) * 22;
      const rotate = -6 - (1 - signProgress) * 8;
      const scale = 0.92 + 0.08 * signProgress;
      sign.style.transform = `translateY(${y.toFixed(2)}px) rotate(${rotate.toFixed(
        2,
      )}deg) scale(${scale.toFixed(3)})`;
    };

    const requestUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateSign);
    };
    requestSignUpdate = requestUpdate;

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    updateSign();
  }

  let refreshTimer = 0;
  const scheduleRefresh = () => {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
      requestSignUpdate?.();
    }, 100);
  };

  scheduleRefresh();
  if (document.readyState === 'complete') {
    scheduleRefresh();
  } else {
    window.addEventListener('load', scheduleRefresh, { once: true });
  }
  document.fonts?.ready.then(scheduleRefresh).catch(() => {});

  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    const observer = new MutationObserver(scheduleRefresh);
    observer.observe(hero, {
      attributes: true,
      attributeFilter: ['data-ready'],
    });
  }
}
