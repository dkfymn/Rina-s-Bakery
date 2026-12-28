const SCROLL_END_TOLERANCE = 1;
const ACTIVE_FOCUS_RATIO = 0.35;

export function enhanceHistory(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-history-stage]');
  const track = root.querySelector<HTMLElement>('[data-history-track]');
  if (!stage || !track) return;

  const cards = Array.from(
    track.querySelectorAll<HTMLElement>('[data-history-card]'),
  );
  if (cards.length === 0) return;

  const slides = cards.map(
    (card) => card.closest<HTMLElement>('.history__slide') ?? card,
  );
  const markers = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-history-marker]'),
  );
  const prevButton = root.querySelector<HTMLButtonElement>('[data-history-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-history-next]');
  const counter = root.querySelector<HTMLElement>('[data-history-counter]');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let pinned = false;
  let activeIndex = 0;
  let renderedIndex = -1;
  let renderedPrevDisabled: boolean | null = null;
  let renderedNextDisabled: boolean | null = null;
  let frame = 0;
  let layoutFrame = 0;
  let programmatic = false;
  let programmaticTimer = 0;

  // Geometri mode pinned (sticky horizontal scroll).
  let currentTravel = 0;
  let currentX = 0;
  let staticLeft = 0;
  let stageWidth = 0;

  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));

  const prefersReducedMotion = () => motionQuery.matches;

  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);

  const getNearestCardIndex = () => {
    const trackLeft = track.getBoundingClientRect().left;
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const distance = Math.abs(card.getBoundingClientRect().left - trackLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    return nearestIndex;
  };

  const render = () => {
    if (activeIndex !== renderedIndex) {
      renderedIndex = activeIndex;
      markers.forEach((marker, index) => {
        if (index === activeIndex) {
          marker.setAttribute('aria-current', 'true');
        } else {
          marker.removeAttribute('aria-current');
        }
      });
      if (counter) {
        counter.textContent = `${activeIndex + 1} / ${cards.length} momen`;
      }
    }

    let prevDisabled: boolean;
    let nextDisabled: boolean;

    if (pinned) {
      prevDisabled = activeIndex === 0;
      nextDisabled = activeIndex === cards.length - 1;
    } else {
      const limit = maxScroll();
      prevDisabled = track.scrollLeft <= SCROLL_END_TOLERANCE;
      nextDisabled =
        limit <= SCROLL_END_TOLERANCE ||
        track.scrollLeft >= limit - SCROLL_END_TOLERANCE;
    }

    if (prevButton && prevDisabled !== renderedPrevDisabled) {
      prevButton.disabled = prevDisabled;
      renderedPrevDisabled = prevDisabled;
    }
    if (nextButton && nextDisabled !== renderedNextDisabled) {
      nextButton.disabled = nextDisabled;
      renderedNextDisabled = nextDisabled;
    }
  };

  const releaseProgrammatic = () => {
    if (!programmatic) return;
    programmatic = false;
    window.clearTimeout(programmaticTimer);
    render();
  };

  const markProgrammatic = () => {
    programmatic = true;
    window.clearTimeout(programmaticTimer);
    programmaticTimer = window.setTimeout(releaseProgrammatic, 900);
  };

  const scrollToCardFallback = (index: number) => {
    const card = cards[index];
    if (!card || maxScroll() <= SCROLL_END_TOLERANCE) return;

    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const target = clamp(
      track.scrollLeft + cardRect.left - trackRect.left,
      0,
      maxScroll(),
    );

    if (Math.abs(target - track.scrollLeft) < SCROLL_END_TOLERANCE) return;

    markProgrammatic();
    track.scrollTo({
      left: target,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const measurePinned = () => {
    const stageRect = stage.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    stageWidth = stage.clientWidth;
    const trackWidth = track.scrollWidth;
    staticLeft = trackRect.left - stageRect.left + currentX;
    currentTravel = Math.max(0, staticLeft + trackWidth - stageWidth);
    root.style.setProperty('--history-travel', `${currentTravel}px`);
  };

  const getPinnedActiveIndex = (progress: number) => {
    if (progress >= 0.995) return cards.length - 1;
    const focusX = stageWidth * ACTIVE_FOCUS_RATIO;
    let index = 0;
    cards.forEach((card, cardIndex) => {
      if (card.getBoundingClientRect().left <= focusX + 1) index = cardIndex;
    });
    return index;
  };

  const updatePinnedProgress = () => {
    const rect = root.getBoundingClientRect();
    const progress =
      currentTravel <= SCROLL_END_TOLERANCE
        ? 0
        : clamp(-rect.top / currentTravel, 0, 1);

    currentX = progress * currentTravel;
    track.style.transform = `translate3d(${-currentX}px, 0, 0)`;
    activeIndex = getPinnedActiveIndex(progress);
    render();
  };

  const goToPinned = (index: number) => {
    const slide = slides[index];
    if (!slide) return;

    const focusX = stageWidth * ACTIVE_FOCUS_RATIO;
    const targetX = clamp(
      staticLeft + slide.offsetLeft - focusX + 1,
      0,
      currentTravel,
    );
    const sectionTop = root.getBoundingClientRect().top + window.scrollY;

    window.scrollTo({
      top: sectionTop + targetX,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const goToFallback = (index: number) => {
    activeIndex = index;
    render();
    scrollToCardFallback(index);
  };

  const goTo = (index: number) => {
    const targetIndex = clamp(index, 0, cards.length - 1);
    if (pinned) {
      goToPinned(targetIndex);
    } else {
      goToFallback(targetIndex);
    }
  };

  const updateFromScroll = () => {
    if (pinned) {
      updatePinnedProgress();
      return;
    }

    if (!programmatic && maxScroll() > SCROLL_END_TOLERANCE) {
      activeIndex = getNearestCardIndex();
    }
    render();
  };

  const requestUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      updateFromScroll();
    });
  };

  const applyMode = () => {
    pinned = !motionQuery.matches;
    root.classList.toggle('is-pinned', pinned);
    programmatic = false;
    window.clearTimeout(programmaticTimer);
    renderedIndex = -1;
    renderedPrevDisabled = null;
    renderedNextDisabled = null;
    track.style.transform = '';
    currentX = 0;

    if (pinned) {
      measurePinned();
      updatePinnedProgress();
    } else {
      root.style.removeProperty('--history-travel');
      currentTravel = 0;
      stageWidth = 0;
      staticLeft = 0;
      activeIndex = 0;
      updateFromScroll();
    }
  };

  const requestLayout = () => {
    if (layoutFrame) return;
    layoutFrame = window.requestAnimationFrame(() => {
      layoutFrame = 0;
      if (pinned) {
        measurePinned();
        updatePinnedProgress();
      } else {
        updateFromScroll();
      }
    });
  };

  markers.forEach((marker, index) => {
    marker.addEventListener('click', () => goTo(index));
  });
  prevButton?.addEventListener('click', () => goTo(activeIndex - 1));
  nextButton?.addEventListener('click', () => goTo(activeIndex + 1));

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestLayout);
  track.addEventListener('scroll', requestUpdate, { passive: true });
  track.addEventListener('scrollend', releaseProgrammatic);
  track.addEventListener('pointerdown', releaseProgrammatic, { passive: true });
  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(activeIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(activeIndex + 1);
    }
  });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(requestLayout);
    observer.observe(track);
    observer.observe(stage);
  }
  motionQuery.addEventListener('change', applyMode);
  document.fonts?.ready.then(requestLayout).catch(() => {});

  applyMode();
}
