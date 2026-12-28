const SCROLL_END_TOLERANCE = 1;
const ACTIVE_PAGE_RATIO = 0.45;
const HOLD_RATIO = 0.16;
const HOLD_MIN = 72;
const HOLD_MAX = 160;

export function enhanceHistory(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-history-stage]');
  const viewport = root.querySelector<HTMLElement>('[data-history-viewport]');
  const track = root.querySelector<HTMLElement>('[data-history-track]');
  if (!stage || !viewport || !track) return;

  const pages = Array.from(
    track.querySelectorAll<HTMLElement>('[data-history-page]'),
  );
  if (pages.length === 0) return;
  const pieces = Array.from(
    track.querySelectorAll<HTMLElement>('.history__piece'),
  );

  const yearLabels = Array.from(
    root.querySelectorAll<HTMLElement>('[data-history-year]'),
  );
  const bar = root.querySelector<HTMLElement>('[data-history-bar]');
  const prevButton = root.querySelector<HTMLButtonElement>('[data-history-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-history-next]');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let pinned = false;
  let activeIndex = 0;
  let renderedIndex = -1;
  let renderedPrevDisabled: boolean | null = null;
  let renderedNextDisabled: boolean | null = null;
  let frame = 0;
  let layoutFrame = 0;
  let currentTravel = 0;
  let currentHold = 0;
  let currentX = 0;
  let stageWidth = 0;

  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

  const prefersReducedMotion = () => motionQuery.matches;

  const maxViewportScroll = () =>
    Math.max(0, viewport.scrollWidth - viewport.clientWidth);

  const render = () => {
    if (activeIndex !== renderedIndex) {
      renderedIndex = activeIndex;
      yearLabels.forEach((label, index) => {
        const state =
          index === activeIndex
            ? 'active'
            : index < activeIndex
              ? 'before'
              : 'after';
        label.dataset.state = state;
        label.setAttribute(
          'aria-hidden',
          index === activeIndex ? 'false' : 'true',
        );
      });
    }

    const prevDisabled = activeIndex === 0;
    const nextDisabled = activeIndex === pages.length - 1;

    if (prevButton && prevDisabled !== renderedPrevDisabled) {
      prevButton.disabled = prevDisabled;
      renderedPrevDisabled = prevDisabled;
    }
    if (nextButton && nextDisabled !== renderedNextDisabled) {
      nextButton.disabled = nextDisabled;
      renderedNextDisabled = nextDisabled;
    }
  };

  const updateReveals = () => {
    if (!pinned) return;

    const rootRect = root.getBoundingClientRect();
    const sectionVisible =
      rootRect.top <= window.innerHeight * 0.55 && rootRect.bottom > 0;
    const threshold = window.innerWidth * 0.94;

    pieces.forEach((piece) => {
      const shouldReveal =
        sectionVisible && piece.getBoundingClientRect().left <= threshold;
      if (shouldReveal !== piece.classList.contains('is-visible')) {
        piece.classList.toggle('is-visible', shouldReveal);
      }
    });
  };

  const getPinnedActiveIndex = () => {
    const threshold = stageWidth * ACTIVE_PAGE_RATIO;
    let index = 0;
    pages.forEach((page, pageIndex) => {
      if (page.getBoundingClientRect().left <= threshold) index = pageIndex;
    });
    return index;
  };

  const measurePinned = () => {
    stageWidth = stage.clientWidth;
    const stageHeight = stage.clientHeight;
    currentTravel = Math.max(0, track.scrollWidth - stageWidth);
    currentHold = clamp(stageHeight * HOLD_RATIO, HOLD_MIN, HOLD_MAX);
    root.style.setProperty('--history-travel', `${currentTravel}px`);
    root.style.setProperty('--history-hold', `${currentHold}px`);
  };

  const updatePinnedProgress = () => {
    const rect = root.getBoundingClientRect();
    const scrolled = -rect.top;
    const progress =
      currentTravel <= SCROLL_END_TOLERANCE
        ? 0
        : clamp((scrolled - currentHold) / currentTravel, 0, 1);

    currentX = progress * currentTravel;
    track.style.transform = `translate3d(${-currentX}px, 0, 0)`;
    if (bar) bar.style.transform = `scaleX(${progress})`;
    updateReveals();
    activeIndex = getPinnedActiveIndex();
    render();
  };

  const goToPinned = (index: number) => {
    const page = pages[index];
    if (!page) return;

    const targetX = clamp(page.offsetLeft, 0, currentTravel);
    const sectionTop = root.getBoundingClientRect().top + window.scrollY;

    window.scrollTo({
      top: sectionTop + currentHold + targetX,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const updateFallbackScroll = () => {
    const limit = maxViewportScroll();
    const progress =
      limit <= SCROLL_END_TOLERANCE
        ? 0
        : clamp(viewport.scrollLeft / limit, 0, 1);

    if (bar) bar.style.transform = `scaleX(${progress})`;

    const threshold =
      viewport.getBoundingClientRect().left +
      viewport.clientWidth * ACTIVE_PAGE_RATIO;
    let index = 0;
    pages.forEach((page, pageIndex) => {
      if (page.getBoundingClientRect().left <= threshold) index = pageIndex;
    });
    activeIndex = index;
    render();
  };

  const goToFallback = (index: number) => {
    const page = pages[index];
    if (!page) return;

    const viewportRect = viewport.getBoundingClientRect();
    const pageRect = page.getBoundingClientRect();
    const paddingLeft = Number.parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const target = clamp(
      viewport.scrollLeft + pageRect.left - viewportRect.left - paddingLeft,
      0,
      maxViewportScroll(),
    );

    viewport.scrollTo({
      left: target,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const goTo = (index: number) => {
    const targetIndex = clamp(index, 0, pages.length - 1);
    if (pinned) {
      goToPinned(targetIndex);
    } else {
      goToFallback(targetIndex);
    }
  };

  const update = () => {
    if (pinned) {
      updatePinnedProgress();
    } else {
      updateFallbackScroll();
    }
  };

  const requestUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  const requestLayout = () => {
    if (layoutFrame) return;
    layoutFrame = window.requestAnimationFrame(() => {
      layoutFrame = 0;
      if (pinned) {
        measurePinned();
        updatePinnedProgress();
      } else {
        updateFallbackScroll();
      }
    });
  };

  const applyMode = () => {
    pinned = !motionQuery.matches;
    root.classList.toggle('is-pinned', pinned);
    root.classList.toggle('is-animated', pinned);
    if (!pinned) {
      pieces.forEach((piece) => piece.classList.remove('is-visible'));
    }
    renderedIndex = -1;
    renderedPrevDisabled = null;
    renderedNextDisabled = null;
    track.style.transform = '';
    currentX = 0;
    viewport.scrollLeft = 0;

    if (pinned) {
      measurePinned();
      updatePinnedProgress();
    } else {
      root.style.removeProperty('--history-travel');
      root.style.removeProperty('--history-hold');
      currentTravel = 0;
      currentHold = 0;
      stageWidth = 0;
      activeIndex = 0;
      updateFallbackScroll();
    }
  };

  prevButton?.addEventListener('click', () => goTo(activeIndex - 1));
  nextButton?.addEventListener('click', () => goTo(activeIndex + 1));

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestLayout);
  viewport.addEventListener('scroll', requestUpdate, { passive: true });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(requestLayout);
    observer.observe(track);
    observer.observe(stage);
  }
  motionQuery.addEventListener('change', applyMode);
  document.fonts?.ready.then(requestLayout).catch(() => {});

  applyMode();
}
