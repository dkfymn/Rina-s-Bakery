const SCROLL_END_TOLERANCE = 1;

export function enhanceHistory(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-history-track]');
  if (!track) return;

  const cards = Array.from(
    track.querySelectorAll<HTMLElement>('[data-history-card]'),
  );
  if (cards.length === 0) return;

  const markers = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-history-marker]'),
  );
  const prevButton = root.querySelector<HTMLButtonElement>('[data-history-prev]');
  const nextButton = root.querySelector<HTMLButtonElement>('[data-history-next]');
  const counter = root.querySelector<HTMLElement>('[data-history-counter]');

  let activeIndex = 0;
  let frame = 0;
  let programmatic = false;
  let programmaticTimer = 0;

  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const maxScroll = () =>
    Math.max(0, track.scrollWidth - track.clientWidth);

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
    const atStart = track.scrollLeft <= SCROLL_END_TOLERANCE;
    const limit = maxScroll();
    const atEnd =
      limit <= SCROLL_END_TOLERANCE ||
      track.scrollLeft >= limit - SCROLL_END_TOLERANCE;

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
    if (prevButton) prevButton.disabled = atStart;
    if (nextButton) nextButton.disabled = atEnd;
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

  const scrollToCard = (index: number) => {
    const card = cards[index];
    if (!card || maxScroll() <= SCROLL_END_TOLERANCE) return;

    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const target = Math.max(
      0,
      Math.min(
        maxScroll(),
        track.scrollLeft + cardRect.left - trackRect.left,
      ),
    );

    if (Math.abs(target - track.scrollLeft) < SCROLL_END_TOLERANCE) return;

    markProgrammatic();
    track.scrollTo({
      left: target,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  const goTo = (index: number) => {
    const targetIndex = Math.max(0, Math.min(cards.length - 1, index));
    activeIndex = targetIndex;
    render();
    scrollToCard(targetIndex);
  };

  const updateFromScroll = () => {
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

  markers.forEach((marker, index) => {
    marker.addEventListener('click', () => goTo(index));
  });
  prevButton?.addEventListener('click', () => goTo(activeIndex - 1));
  nextButton?.addEventListener('click', () => goTo(activeIndex + 1));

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

  window.addEventListener('resize', requestUpdate);
  if ('ResizeObserver' in window) {
    new ResizeObserver(requestUpdate).observe(track);
  }

  updateFromScroll();
}
