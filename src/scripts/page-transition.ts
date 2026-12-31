const OVERLAY_SELECTOR = '[data-opening-intro-overlay]';
const STATE_ATTRIBUTE = 'data-opening-intro';
const COVER_MS = 560;
const EXIT_MS = 720;

type TransitionNavigation =
  | { kind: 'hash'; hash: string }
  | { kind: 'url'; url: string; newTab: boolean };

let busy = false;
let initialized = false;

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const nextFrame = () =>
  new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function getOverlay(): HTMLElement | null {
  return document.querySelector<HTMLElement>(OVERLAY_SELECTOR);
}

function resetProgress(overlay: HTMLElement | null): void {
  const bar = overlay?.querySelector<HTMLElement>('[data-opening-progress]');
  if (!bar) return;
  bar.style.transition = 'none';
  bar.style.transform = 'scaleX(0)';
}

function scrollToHash(hash: string): void {
  let target: Element | null = null;
  try {
    target = document.querySelector(hash);
  } catch {
    target = null;
  }
  if (!target) return;
  const html = document.documentElement;
  const previousBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  target.scrollIntoView({ block: 'start' });
  html.style.scrollBehavior = previousBehavior;
  if (window.location.hash !== hash) {
    window.history.pushState(window.history.state, '', hash);
  }
}

function openNewTab(url: string): boolean {
  const opened = window.open(url, '_blank');
  if (!opened) return false;
  try {
    opened.opener = null;
  } catch {
    // Cross-origin or already-closed window: opener was still cleared on open.
  }
  return true;
}

function performNavigation(navigation: TransitionNavigation): void {
  if (navigation.kind === 'hash') {
    scrollToHash(navigation.hash);
    return;
  }
  if (navigation.newTab) {
    if (!openNewTab(navigation.url)) {
      window.location.href = navigation.url;
    }
    return;
  }
  window.location.href = navigation.url;
}

async function cover(overlay: HTMLElement): Promise<void> {
  const root = document.documentElement;
  resetProgress(overlay);
  overlay.hidden = false;
  root.setAttribute(STATE_ATTRIBUTE, 'cover');
  void overlay.offsetWidth;
  await nextFrame();
  await nextFrame();
  root.setAttribute(STATE_ATTRIBUTE, 'covered');

  const bar = overlay.querySelector<HTMLElement>('[data-opening-progress]');
  if (bar) {
    bar.style.transition = 'transform 380ms linear';
    bar.style.transform = 'scaleX(1)';
  }
  await wait(COVER_MS);
}

async function reveal(overlay: HTMLElement): Promise<void> {
  const root = document.documentElement;
  root.setAttribute(STATE_ATTRIBUTE, 'page-exit');
  await wait(EXIT_MS);
  overlay.hidden = true;
  root.removeAttribute(STATE_ATTRIBUTE);
  resetProgress(overlay);
}

export async function runPageTransition(
  navigation: TransitionNavigation,
): Promise<void> {
  if (busy || prefersReducedMotion()) {
    performNavigation(navigation);
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute(STATE_ATTRIBUTE)) {
    performNavigation(navigation);
    return;
  }
  const overlay = getOverlay();
  if (!overlay) {
    performNavigation(navigation);
    return;
  }

  busy = true;
  try {
    await cover(overlay);
    if (navigation.kind === 'hash') {
      scrollToHash(navigation.hash);
      await reveal(overlay);
      return;
    }

    if (navigation.newTab) {
      if (!openNewTab(navigation.url)) {
        window.location.href = navigation.url;
        return;
      }
      await reveal(overlay);
      return;
    }

    window.location.href = navigation.url;
  } finally {
    busy = false;
  }
}

export async function runDialogCoveredAction(
  dialog: HTMLDialogElement,
  action: () => void | Promise<void>,
): Promise<void> {
  if (busy || prefersReducedMotion()) {
    await action();
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute(STATE_ATTRIBUTE)) {
    await action();
    return;
  }
  const overlay = getOverlay();
  if (!overlay || !dialog.open) {
    await action();
    return;
  }

  busy = true;
  const parent = overlay.parentElement;
  const next = overlay.nextSibling;
  dialog.appendChild(overlay);
  try {
    await cover(overlay);
    if (parent) {
      parent.insertBefore(overlay, next);
    } else {
      document.body.appendChild(overlay);
    }
    await action();
    await reveal(overlay);
  } finally {
    busy = false;
    if (parent && overlay.parentElement !== parent) {
      parent.insertBefore(overlay, next);
    }
  }
}

export async function runDialogOpenTransition(
  dialog: HTMLDialogElement,
  action: () => void | Promise<void>,
  waitForReady?: () => Promise<void>,
): Promise<void> {
  const runDirect = async () => {
    await action();
    if (waitForReady) {
      await waitForReady();
    }
  };
  if (busy || prefersReducedMotion()) {
    await runDirect();
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute(STATE_ATTRIBUTE)) {
    await runDirect();
    return;
  }
  const overlay = getOverlay();
  if (!overlay) {
    await runDirect();
    return;
  }

  busy = true;
  const parent = overlay.parentElement;
  const next = overlay.nextSibling;
  try {
    dialog.dataset.covering = '';
    await action();
    dialog.appendChild(overlay);
    const ready = waitForReady?.();
    await cover(overlay);
    if (ready) {
      let timer = 0;
      await Promise.race([
        ready,
        new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, 8000);
        }),
      ]);
      window.clearTimeout(timer);
    }
    delete dialog.dataset.covering;
    await reveal(overlay);
  } finally {
    busy = false;
    delete dialog.dataset.covering;
    if (parent) {
      parent.insertBefore(overlay, next);
    } else {
      document.body.appendChild(overlay);
    }
  }
}

export async function runDialogSwapTransition(
  dialog: HTMLDialogElement,
  action: () => Promise<void> | void,
): Promise<void> {
  if (busy || prefersReducedMotion()) {
    await action();
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute(STATE_ATTRIBUTE)) {
    await action();
    return;
  }
  const overlay = getOverlay();
  if (!overlay || !dialog.open) {
    await action();
    return;
  }

  busy = true;
  const parent = overlay.parentElement;
  const next = overlay.nextSibling;
  try {
    dialog.appendChild(overlay);
    await cover(overlay);
    let timer = 0;
    try {
      await Promise.race([
        Promise.resolve().then(() => action()),
        new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, 8000);
        }),
      ]);
    } catch {
      // Keep the reveal running even if the swap itself fails.
    } finally {
      window.clearTimeout(timer);
    }
    await reveal(overlay);
  } finally {
    busy = false;
    if (parent) {
      parent.insertBefore(overlay, next);
    } else {
      document.body.appendChild(overlay);
    }
  }
}

export async function runCoveredAction(
  action: () => void | Promise<void>,
): Promise<void> {
  if (busy || prefersReducedMotion()) {
    await action();
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute(STATE_ATTRIBUTE)) {
    await action();
    return;
  }
  const overlay = getOverlay();
  if (!overlay) {
    await action();
    return;
  }
  busy = true;
  try {
    await cover(overlay);
    await action();
    await reveal(overlay);
  } finally {
    busy = false;
  }
}

export function navigateWithTransition(
  url: string,
  options: { newTab?: boolean } = {},
): void {
  void runPageTransition({
    kind: 'url',
    url,
    newTab: options.newTab === true,
  });
}

export function initPageTransitions(): void {
  if (initialized) return;
  initialized = true;

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target as Element | null;
    const link = target?.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    if (link.hasAttribute('download') || link.dataset.skipTransition !== undefined) {
      return;
    }

    const href = link.getAttribute('href');
    if (
      !href ||
      href === '#' ||
      href.startsWith('javascript:') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:')
    ) {
      return;
    }

    let url: URL;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

    if (prefersReducedMotion()) return;

    const root = document.documentElement;
    if (root.hasAttribute(STATE_ATTRIBUTE)) return;
    if (busy) {
      event.preventDefault();
      return;
    }

    const isSamePage =
      url.origin === window.location.origin &&
      url.pathname === window.location.pathname &&
      url.search === window.location.search;

    if (isSamePage && url.hash) {
      try {
        if (!document.querySelector(url.hash)) return;
      } catch {
        return;
      }
      event.preventDefault();
      void runPageTransition({ kind: 'hash', hash: url.hash });
      return;
    }

    event.preventDefault();
    void runPageTransition({
      kind: 'url',
      url: url.href,
      newTab: link.target === '_blank',
    });
  });
}
