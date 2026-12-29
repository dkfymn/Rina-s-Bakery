import { gsap } from 'gsap';

const SCROLL_IDLE_DELTA = 6;
const SCROLL_HIDE_THRESHOLD = 140;

export function enhanceHeader(header: HTMLElement): void {
  const tag = header.querySelector<HTMLElement>('[data-header-tag]');
  const roll = header.querySelector<HTMLElement>('[data-header-roll]');
  const toggle = header.querySelector<HTMLButtonElement>('[data-header-toggle]');
  const panel = header.querySelector<HTMLElement>('[data-header-menu]');
  const backdrop = header.querySelector<HTMLElement>('[data-header-backdrop]');
  if (!toggle || !panel) return;

  const links = [...panel.querySelectorAll<HTMLAnchorElement>('a[href]')];
  const rises = [...panel.querySelectorAll<HTMLElement>('[data-rise]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  panel.inert = true;
  header.dataset.headerOpen = 'false';

  if (tag && roll && !reduced.matches) {
    gsap.set(tag, { rotation: -70, yPercent: -60, autoAlpha: 0 });
    gsap.set(roll, { x: 140, rotation: 300, autoAlpha: 0 });

    const playEntrance = () => {
      if (reduced.matches) {
        gsap.set(tag, { clearProps: 'all' });
        gsap.set(roll, { clearProps: 'all' });
        return;
      }
      gsap.to(tag, {
        rotation: 0,
        yPercent: 0,
        autoAlpha: 1,
        duration: 1.6,
        ease: 'elastic.out(1, 0.45)',
        delay: 0.35,
      });
      gsap.to(roll, {
        x: 0,
        rotation: 0,
        autoAlpha: 1,
        duration: 1.3,
        ease: 'power3.out',
        delay: 0.5,
      });
    };

    if (root.hasAttribute('data-opening-intro')) {
      const observer = new MutationObserver(() => {
        if (!root.hasAttribute('data-opening-intro')) {
          observer.disconnect();
          playEntrance();
        }
      });
      observer.observe(root, {
        attributes: true,
        attributeFilter: ['data-opening-intro'],
      });
    } else {
      window.requestAnimationFrame(playEntrance);
    }
  }

  const scrollContainer = header
    .closest('.rb-dialog')
    ?.querySelector<HTMLElement>('[data-dialog-scroll]');
  const getScrollY = () =>
    scrollContainer ? scrollContainer.scrollTop : window.scrollY;

  let lastY = getScrollY();
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      ticking = false;
      const y = getScrollY();
      if (Math.abs(y - lastY) < SCROLL_IDLE_DELTA) return;
      const down = y > lastY && y > SCROLL_HIDE_THRESHOLD;
      header.dataset.headerScrolled = down ? 'down' : 'up';
      lastY = y;
    });
  };
  if (scrollContainer) {
    scrollContainer.addEventListener('scroll', onScroll, { passive: true });
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  let open = false;

  const setOpen = (next: boolean, restoreFocus = false): void => {
    if (next === open) return;
    open = next;
    header.dataset.headerOpen = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      open ? 'Tutup navigasi halaman' : 'Buka navigasi halaman',
    );
    panel.toggleAttribute('inert', !open);

    if (reduced.matches) {
      panel.style.visibility = open ? 'visible' : 'hidden';
      panel.style.clipPath = open
        ? 'circle(150% at 100% 0%)'
        : 'circle(0px at 100% 0%)';
      if (open) {
        links[0]?.focus({ preventScroll: true });
      } else if (restoreFocus) {
        toggle.focus({ preventScroll: true });
      }
      return;
    }

    const panelRect = panel.getBoundingClientRect();
    const btnRect = toggle.getBoundingClientRect();
    const x = btnRect.left + btnRect.width / 2 - panelRect.left;
    const y = btnRect.top + btnRect.height / 2 - panelRect.top;
    const radius =
      Math.hypot(
        Math.max(x, panelRect.width - x),
        Math.max(y, panelRect.height - y),
      ) + 4;
    const small = `circle(${btnRect.width / 2}px at ${x}px ${y}px)`;
    const big = `circle(${radius}px at ${x}px ${y}px)`;

    gsap.killTweensOf(panel);
    if (open) {
      gsap.set(panel, { visibility: 'visible' });
      gsap.fromTo(
        panel,
        { clipPath: small },
        {
          clipPath: big,
          duration: 0.95,
          ease: 'power2.inOut',
          overwrite: true,
        },
      );
      gsap.killTweensOf(rises);
      gsap.fromTo(
        rises,
        { yPercent: 115 },
        {
          yPercent: 0,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.06,
          delay: 0.3,
          overwrite: true,
        },
      );
      links[0]?.focus({ preventScroll: true });
      return;
    }

    gsap.to(panel, {
      clipPath: small,
      duration: 0.5,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete: () => {
        gsap.set(panel, { visibility: 'hidden' });
      },
    });
    if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => setOpen(!open));
  backdrop?.addEventListener('click', () => setOpen(false, true));

  panel.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a[href]')) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    setOpen(false, true);
  });
}
