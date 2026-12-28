const SCROLL_IDLE_MS = 220;
const MAX_TILT = 8;

export function enhanceHeader(header: HTMLElement) {
  const logo = header.querySelector<HTMLElement>('.site-header__logo');
  const toggle = header.querySelector<HTMLButtonElement>('[data-header-toggle]');
  const menu = header.querySelector<HTMLElement>('[data-header-menu]');

  const scrollContainer = header
    .closest('.rb-dialog')
    ?.querySelector<HTMLElement>('[data-dialog-scroll]');
  const getScrollY = () => (scrollContainer ? scrollContainer.scrollTop : window.scrollY);

  let lastY = getScrollY();
  let ticking = false;
  let idleTimer = 0;

  function setTilt(deg: number) {
    logo?.style.setProperty('--logo-tilt', `${deg}deg`);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = getScrollY();
      const delta = y - lastY;
      lastY = y;
      if (delta === 0) return;

      setTilt(delta > 0 ? MAX_TILT : -MAX_TILT);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => setTilt(0), SCROLL_IDLE_MS);
    });
  }

  if (scrollContainer) {
    scrollContainer.addEventListener('scroll', onScroll, { passive: true });
  } else {
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  if (!toggle || !menu) return;

  const links = [...menu.querySelectorAll<HTMLAnchorElement>('a[href]')];

  const setOpen = (open: boolean, restoreFocus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.toggleAttribute('hidden', !open);
    if (open) {
      links[0]?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  menu.addEventListener('click', (event) => {
    if ((event.target as Element).closest('a[href]')) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    event.preventDefault();
    setOpen(false, true);
  });

  document.addEventListener('pointerdown', (event) => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    const target = event.target as Node;
    if (!menu.contains(target) && !toggle.contains(target)) setOpen(false);
  });
}
