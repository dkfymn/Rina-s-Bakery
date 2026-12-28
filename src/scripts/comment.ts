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

  const wipe = section.querySelector<HTMLElement>('[data-sign-wipe]');
  const wipeInner = wipe?.querySelector<HTMLElement>('.wipe__in');
  if (wipe && wipeInner) {
    gsap
      .timeline({
        scrollTrigger: {
          trigger: wipe,
          start: 'top 85%',
          once: true,
        },
      })
      .fromTo(
        wipe,
        { xPercent: -100 },
        { xPercent: 0, duration: 1.6, ease: 'power2.inOut' },
        0,
      )
      .fromTo(
        wipeInner,
        { xPercent: 100 },
        { xPercent: 0, duration: 1.6, ease: 'power2.inOut' },
        0,
      );
  }
}
