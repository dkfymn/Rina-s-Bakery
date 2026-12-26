/**
 * Interaksi katalog menu dan dialog detail produk Rina's Bakery (Issue #5).
 *
 * Fitur:
 * - Judul interaktif per karakter sesuai docs/DESIGN_DECISIONS.md bagian 2.
 * - State hover kartu dikendalikan `data-on="true"` hanya dari mouse/pen/Tab.
 * - Badge kursor bulat "LIHAT" mengikuti pointer di atas kartu aktif desktop (`pointer: fine`).
 * - Dialog `<dialog>` full-viewport bergaya editorial 4-band dengan:
 *   - Loading overlay penuh berprogres nyata / indeterminate jujur + tombol Lewati.
 *   - Tanpa cache semu: loader tampil setiap kali model 3D benar-benar dimuat.
 *   - Viewer 3D lazy lebih besar dengan auto-fit sudut tanpa terpotong, rotasi scroll & putar 360°.
 *   - Judul animasi (masked line reveal bolak-balik + hover hop per karakter) dan parallax dekorasi 2D.
 *   - 4 stempel ringkasan interaktif + pita ticker 3 salinan (-33.333%) + 5 kartu menu lainnya.
 *   - Fallback foto WebP bila WebGL tidak tersedia, reduced-motion aktif, timeout, atau error.
 *   - Tutup via Tutup, Semua Menu, backdrop, Escape, atau tombol Back HP dengan pemulihan fokus & scroll.
 */

import {
  buildMenuWhatsAppUrl,
  formatMenuPrice,
  type MenuItem,
} from '../data/menu';
import type { DetailSceneController } from './menu-detail-scene';

type MenuPayloadItem = MenuItem & {
  number?: string;
  tagline?: string;
  imageAlt?: string;
  decoLeft?: string;
  decoRight?: string;
  decoImage?: string;
  modelUrl?: string | null;
  theme?: string;
};

type MenuPayload = {
  items: MenuPayloadItem[];
  whatsappE164: string | null;
  codArea: string;
};

const CLOSE_FALLBACK_MS = 280;
const HOP_DURATION_MS = 800;
const RESET_DELAY_MS = 500;
const RELATED_COUNT = 4;

function parseMenuPayload(element: Element | null): MenuPayload | null {
  if (!element?.textContent) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(element.textContent);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    if (!Array.isArray(record.items)) {
      return null;
    }

    const items = record.items
      .filter(
        (entry): entry is MenuPayloadItem =>
          Boolean(entry) &&
          typeof entry === 'object' &&
          typeof (entry as MenuItem).id === 'string' &&
          typeof (entry as MenuItem).name === 'string' &&
          typeof (entry as MenuItem).available === 'boolean',
      )
      .map((entry, idx) => ({
        ...entry,
        number:
          typeof entry.number === 'string'
            ? entry.number
            : String(idx + 1).padStart(2, '0'),
        tagline:
          typeof entry.tagline === 'string' ? entry.tagline : 'RINA’S BAKERY',
        imageAlt:
          typeof entry.imageAlt === 'string' ? entry.imageAlt : undefined,
        decoLeft:
          typeof entry.decoLeft === 'string' ? entry.decoLeft : '',
        decoRight:
          typeof entry.decoRight === 'string' ? entry.decoRight : '',
        decoImage:
          typeof entry.decoImage === 'string' ? entry.decoImage : '',
        modelUrl:
          typeof entry.modelUrl === 'string' ? entry.modelUrl : null,
        theme:
          typeof entry.theme === 'string' ? entry.theme : 'gold',
      }));

    const whatsappE164 =
      typeof record.whatsappE164 === 'string' ? record.whatsappE164 : null;
    const codArea =
      typeof record.codArea === 'string' && record.codArea.trim()
        ? record.codArea.trim()
        : 'Tulungagung';

    return { items, whatsappE164, codArea };
  } catch {
    return null;
  }
}

function createInfoParagraph(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'rb-detail-text';
  p.textContent = text;
  return p;
}

function renderIngredients(container: HTMLElement, item: MenuItem): void {
  if (item.ingredients === null) {
    container.replaceChildren(
      createInfoParagraph('Daftar bahan belum dikonfirmasi oleh toko.'),
    );
    return;
  }

  if (item.ingredients.length === 0) {
    container.replaceChildren(
      createInfoParagraph('Tidak ada daftar bahan yang tercatat.'),
    );
    return;
  }

  const list = document.createElement('ol');
  list.className = 'rb-ingredient-list';
  item.ingredients.forEach((ingredient, idx) => {
    const li = document.createElement('li');
    li.className = 'rb-ingredient-row';

    const num = document.createElement('span');
    num.className = 'rb-ingredient-num';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = String(idx + 1).padStart(2, '0');

    const name = document.createElement('span');
    name.className = 'rb-ingredient-name';
    name.textContent = ingredient;

    li.append(num, name);
    list.append(li);
  });

  container.replaceChildren(list);
}

function renderAllergens(container: HTMLElement, item: MenuItem): void {
  if (item.allergens === null) {
    container.replaceChildren(
      createInfoParagraph('Info alergen belum dikonfirmasi oleh toko.'),
    );
    return;
  }

  if (item.allergens.length === 0) {
    container.replaceChildren(
      createInfoParagraph('Tidak mengandung alergen yang tercatat.'),
    );
    return;
  }

  const list = document.createElement('ul');
  list.className = 'rb-dialog-tags';
  for (const allergen of item.allergens) {
    const li = document.createElement('li');
    li.className = 'rb-dialog-tag';
    li.textContent = allergen;
    list.append(li);
  }
  container.replaceChildren(list);
}

function renderPlaceholder(
  container: HTMLElement,
  itemName: string,
  placeholderTemplate: HTMLTemplateElement | null,
): void {
  if (placeholderTemplate) {
    const fragment = placeholderTemplate.content.cloneNode(true) as DocumentFragment;
    const frame = fragment.querySelector<HTMLElement>('[data-placeholder-frame]');
    const title = fragment.querySelector<HTMLElement>('[data-placeholder-title]');
    if (frame) {
      frame.setAttribute('aria-label', `Foto ${itemName} menyusul`);
    }
    if (title) {
      title.textContent = itemName;
    }
    container.replaceChildren(fragment);
    return;
  }

  container.replaceChildren(createInfoParagraph(`Foto ${itemName} menyusul.`));
}

function renderDialogMedia(
  container: HTMLElement,
  item: MenuPayloadItem,
  placeholderTemplate: HTMLTemplateElement | null,
): void {
  if (item.image) {
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.imageAlt ?? `Foto ${item.name} dari Rina's Bakery`;
    img.width = 720;
    img.height = 720;
    img.decoding = 'async';
    img.className = 'rb-dialog-img';
    img.addEventListener('error', () => {
      renderPlaceholder(container, item.name, placeholderTemplate);
    });
    container.replaceChildren(img);
    return;
  }

  renderPlaceholder(container, item.name, placeholderTemplate);
}

function setFlipOriginFromCard(shell: HTMLElement, trigger: HTMLButtonElement): void {
  const card = trigger.closest<HTMLElement>('[data-menu-card]');
  if (!card) {
    shell.style.removeProperty('--rb-flip-x');
    shell.style.removeProperty('--rb-flip-y');
    shell.style.removeProperty('--rb-flip-sx');
    shell.style.removeProperty('--rb-flip-sy');
    return;
  }

  const cardRect = card.getBoundingClientRect();
  const vw = window.innerWidth || 1;
  const vh = window.innerHeight || 1;
  const dx = cardRect.left + cardRect.width / 2 - vw / 2;
  const dy = cardRect.top + cardRect.height / 2 - vh / 2;
  const sx = Math.min(0.96, Math.max(0.75, cardRect.width / Math.min(vw, 1360)));
  const sy = Math.min(0.96, Math.max(0.75, cardRect.height / vh));

  shell.style.setProperty('--rb-flip-x', `${Math.round(dx * 0.25)}px`);
  shell.style.setProperty('--rb-flip-y', `${Math.round(dy * 0.25)}px`);
  shell.style.setProperty('--rb-flip-sx', sx.toFixed(3));
  shell.style.setProperty('--rb-flip-sy', sy.toFixed(3));
}

function attachCharHover(
  root: HTMLElement,
  selector: string,
  hopClass: string,
  animName: string,
  reducedMotion: boolean,
): void {
  if (reducedMotion) {
    return;
  }

  const chars = root.querySelectorAll<HTMLElement>(selector);
  const resetTimers = new WeakMap<HTMLElement, number>();

  const scheduleReset = (char: HTMLElement, delay: number): void => {
    const current = resetTimers.get(char);
    if (current !== undefined) {
      window.clearTimeout(current);
    }
    const timer = window.setTimeout(() => {
      char.classList.remove('is-lit');
      char.classList.remove(hopClass);
      resetTimers.delete(char);
    }, delay);
    resetTimers.set(char, timer);
  };

  chars.forEach((char) => {
    char.addEventListener('pointerenter', () => {
      char.classList.add('is-lit');
      char.classList.remove(hopClass);
      void char.offsetWidth;
      char.classList.add(hopClass);
      scheduleReset(char, HOP_DURATION_MS + RESET_DELAY_MS);
    });

    char.addEventListener('animationend', (event) => {
      if (event.animationName === animName) {
        char.classList.remove(hopClass);
        scheduleReset(char, RESET_DELAY_MS);
      }
    });
  });
}

function setAnimatedHeading(
  heading: HTMLElement,
  lines: string[],
  maskClass: string,
  lineClass: string,
  charClass: string,
  reducedMotion: boolean,
): void {
  const fullLabel = lines.join(' ').replace(/\s+/g, ' ').trim();
  heading.setAttribute('aria-label', fullLabel);

  const fragments: HTMLElement[] = [];
  lines.forEach((lineText) => {
    const mask = document.createElement('span');
    mask.className = maskClass;

    const line = document.createElement('span');
    line.className = lineClass;

    for (const ch of Array.from(lineText)) {
      const span = document.createElement('span');
      const isSpace = ch === ' ';
      span.className = isSpace ? `${charClass} ${charClass}--space` : charClass;
      span.setAttribute('aria-hidden', 'true');
      span.textContent = isSpace ? '\u00A0' : ch;
      line.append(span);
    }

    mask.append(line);
    fragments.push(mask);
  });

  heading.replaceChildren(...fragments);
  attachCharHover(
    heading,
    `.${charClass}:not(.${charClass}--space)`,
    'is-hopping',
    'rb-menu-title-hop',
    reducedMotion,
  );
}

/** Hover kartu hanya dari mouse/pen/Tab, plus badge kursor bulat LIHAT mengikuti pointer desktop. */
function bindCardHoverAndCursor(
  section: HTMLElement,
  cards: NodeListOf<HTMLElement>,
  cursorBadge: HTMLElement | null,
  reducedMotion: boolean,
): { hideCursor: () => void; resetAllCards: () => void } {
  const canHoverFine = window.matchMedia('(pointer: fine)').matches;
  const enableCursorBadge = Boolean(cursorBadge && canHoverFine && !reducedMotion);

  let rafId = 0;
  let visible = false;
  let pointerX = -120;
  let pointerY = -120;
  let lastInteractionKeyboard = false;

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') {
        lastInteractionKeyboard = true;
      }
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    () => {
      lastInteractionKeyboard = false;
    },
    true,
  );

  const paintCursor = () => {
    rafId = 0;
    if (!cursorBadge) {
      return;
    }
    const scale = visible ? 1 : 0.45;
    cursorBadge.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%) scale(${scale})`;
  };

  const scheduleCursor = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(paintCursor);
    }
  };

  const hideCursor = () => {
    visible = false;
    if (cursorBadge) {
      cursorBadge.dataset.visible = 'false';
      scheduleCursor();
    }
    delete document.documentElement.dataset.rbCursorOverride;
  };

  const resetAllCards = () => {
    cards.forEach((card) => {
      card.dataset.on = 'false';
    });
  };

  if (enableCursorBadge) {
    section.dataset.cursorReady = 'true';
  }

  cards.forEach((card) => {
    const isUnavailable = card.classList.contains('rb-menu-card--unavailable');

    const activate = () => {
      if (!isUnavailable) {
        card.dataset.on = 'true';
      }
    };
    const deactivate = () => {
      card.dataset.on = 'false';
    };

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
        activate();
        if (enableCursorBadge && !isUnavailable && cursorBadge) {
          cursorBadge.dataset.theme = card.dataset.theme ?? 'gold';
          pointerX = event.clientX;
          pointerY = event.clientY;
          visible = true;
          cursorBadge.dataset.visible = 'true';
          document.documentElement.dataset.rbCursorOverride = 'menu-card';
          scheduleCursor();
        }
      }
    });

    card.addEventListener('pointermove', (event) => {
      if (!enableCursorBadge || isUnavailable || !visible) {
        return;
      }
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
        pointerX = event.clientX;
        pointerY = event.clientY;
        scheduleCursor();
      }
    });

    card.addEventListener('pointerleave', () => {
      deactivate();
      if (enableCursorBadge) {
        hideCursor();
      }
    });

    card.addEventListener('focusin', () => {
      if (lastInteractionKeyboard) {
        activate();
      }
    });
    card.addEventListener('focusout', deactivate);
  });

  if (enableCursorBadge) {
    window.addEventListener('scroll', hideCursor, { passive: true });
    window.addEventListener('blur', hideCursor);
  }

  return { hideCursor, resetAllCards };
}

function bindScrollReveal(
  section: HTMLElement,
  reducedMotion: boolean,
): void {
  if (reducedMotion || typeof IntersectionObserver === 'undefined') {
    return;
  }

  const heading = section.querySelector<HTMLElement>('[data-menu-head]');
  const items = section.querySelectorAll<HTMLElement>('[data-menu-rise]');
  const vh = window.innerHeight || 900;

  section.dataset.revealInit = 'true';

  if (heading) {
    const headRect = heading.getBoundingClientRect();
    if (headRect.top < vh * 0.95) {
      heading.dataset.shown = 'true';
    }
  }

  items.forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top >= vh * 0.96) {
      item.dataset.reveal = 'pending';
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue;
        }
        const target = entry.target as HTMLElement;
        if (target === heading) {
          target.dataset.shown = 'true';
        } else {
          delete target.dataset.reveal;
        }
        observer.unobserve(target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
  );

  if (heading && heading.dataset.shown !== 'true') {
    observer.observe(heading);
  }
  items.forEach((item) => {
    if (item.dataset.reveal === 'pending') {
      observer.observe(item);
    }
  });
}

function getRelatedItems(
  allItems: MenuPayloadItem[],
  currentId: string,
): MenuPayloadItem[] {
  const currentIdx = allItems.findIndex((item) => item.id === currentId);
  if (currentIdx === -1) {
    return allItems.filter((item) => item.id !== currentId).slice(0, RELATED_COUNT);
  }

  const picked: MenuPayloadItem[] = [];
  for (let offset = 1; offset < allItems.length && picked.length < RELATED_COUNT; offset += 1) {
    const next = allItems[(currentIdx + offset) % allItems.length];
    if (next && next.id !== currentId) {
      picked.push(next);
    }
  }
  return picked;
}

export function initMenuCatalog(): void {
  const section = document.querySelector<HTMLElement>('#menu');
  const dialog = document.querySelector<HTMLDialogElement>('#rb-menu-dialog');
  if (!section || !dialog || dialog.dataset.rbMenuBound === 'true') {
    return;
  }

  const payload = parseMenuPayload(document.getElementById('rb-menu-payload'));
  if (!payload) {
    return;
  }

  const shell = dialog.querySelector<HTMLElement>('.rb-dialog-shell');
  const scrollEl = dialog.querySelector<HTMLElement>('[data-dialog-scroll]');
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-close]');
  const allMenuButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-all-menu]');
  const codeEl = dialog.querySelector<HTMLElement>('[data-dialog-code]');
  const progressFillEl = dialog.querySelector<HTMLElement>('[data-dialog-progress]');
  const spinButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-spin]');
  const mediaContainer = dialog.querySelector<HTMLElement>('[data-dialog-media]');
  const canvasEl = dialog.querySelector<HTMLCanvasElement>('[data-dialog-canvas]');
  const loaderEl = dialog.querySelector<HTMLElement>('[data-dialog-loader]');
  const loaderNameEl = dialog.querySelector<HTMLElement>('[data-loader-name]');
  const loaderTextEl = dialog.querySelector<HTMLElement>('[data-loader-text]');
  const loaderBarEl = dialog.querySelector<HTMLElement>('[data-loader-bar]');
  const skipButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-skip]');
  const modelNoteEl = dialog.querySelector<HTMLElement>('[data-dialog-3d-note]');
  const statusBadge = dialog.querySelector<HTMLElement>('[data-dialog-status]');
  const titleEl = dialog.querySelector<HTMLElement>('[data-dialog-title]');
  const metaLeftEl = dialog.querySelector<HTMLElement>('[data-dialog-hero-meta-left]');
  const metaCenterEl = dialog.querySelector<HTMLElement>('[data-dialog-hero-meta-center]');
  const metaRightEl = dialog.querySelector<HTMLElement>('[data-dialog-hero-meta-right]');
  const tickerCopies = dialog.querySelectorAll<HTMLElement>('[data-ticker-copy]');
  const descEl = dialog.querySelector<HTMLElement>('[data-dialog-desc]');
  const availabilityEl = dialog.querySelector<HTMLElement>('[data-dialog-availability-text]');
  const ingredientsEl = dialog.querySelector<HTMLElement>('[data-dialog-ingredients]');
  const allergensEl = dialog.querySelector<HTMLElement>('[data-dialog-allergens]');
  const stampButtons = dialog.querySelectorAll<HTMLButtonElement>('[data-stamp-btn]');
  const relatedGridEl = dialog.querySelector<HTMLElement>('[data-related-grid]');
  const waLink = dialog.querySelector<HTMLAnchorElement>('[data-dialog-wa]');
  const waLabel = dialog.querySelector<HTMLElement>('[data-dialog-wa-label]');
  const noteEl = dialog.querySelector<HTMLElement>('[data-dialog-note]');
  const cursorBadge = section.querySelector<HTMLElement>('[data-menu-cursor]');
  const decoEls = dialog.querySelectorAll<HTMLElement>('[data-deco-parallax]');
  const productDecoLeftImg = dialog.querySelector<HTMLImageElement>('[data-product-deco-left]');
  const productDecoRightImg = dialog.querySelector<HTMLImageElement>('[data-product-deco-right]');
  const productDecoImgs = dialog.querySelectorAll<HTMLImageElement>('[data-product-deco]');
  const relatedCursorBadge = dialog.querySelector<HTMLElement>('[data-related-cursor]');
  const footerDecoPrev = dialog.querySelector<HTMLImageElement>('[data-footer-deco="prev"]');
  const footerDecoCurrent = dialog.querySelector<HTMLImageElement>('[data-footer-deco="current"]');
  const footerDecoNext = dialog.querySelector<HTMLImageElement>('[data-footer-deco="next"]');
  const bandHeadings = dialog.querySelectorAll<HTMLElement>('[data-band-title]');
  const placeholderTemplate = document.getElementById(
    'rb-dialog-placeholder-tpl',
  ) as HTMLTemplateElement | null;

  if (
    !shell ||
    !scrollEl ||
    !closeButton ||
    !mediaContainer ||
    !statusBadge ||
    !titleEl ||
    !descEl ||
    !ingredientsEl ||
    !allergensEl ||
    !waLink ||
    !waLabel ||
    !noteEl
  ) {
    return;
  }

  dialog.dataset.rbMenuBound = 'true';

  const itemsById = new Map<string, MenuPayloadItem>(
    payload.items.map((item) => [item.id, item]),
  );

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeTrigger: HTMLButtonElement | null = null;
  let activeItemId = '';
  let savedScrollY = 0;
  let hasHistoryEntry = false;
  let ignoringNextPopstate = false;
  let isClosing = false;
  let scrollRafId = 0;
  let loaderHideTimer = 0;
  let loadToken = 0;
  let activeScene: DetailSceneController | null = null;
  let is3DActive = false;

  const cards = section.querySelectorAll<HTMLElement>('[data-menu-card]');
  attachCharHover(
    section,
    '.rb-menu-title-char:not(.rb-menu-title-char--space)',
    'is-hopping',
    'rb-menu-title-hop',
    reducedMotionQuery.matches,
  );
  const { hideCursor, resetAllCards } = bindCardHoverAndCursor(
    section,
    cards,
    cursorBadge,
    reducedMotionQuery.matches,
  );
  bindScrollReveal(section, reducedMotionQuery.matches);

  // Pecah judul band 2-4 menjadi span per karakter sekali saat inisialisasi.
  bandHeadings.forEach((heading) => {
    const raw = heading.dataset.bandTitle;
    if (!raw) {
      return;
    }
    setAnimatedHeading(
      heading,
      raw.split('|'),
      'rb-detail-head-mask',
      'rb-detail-head-line',
      'rb-detail-char',
      reducedMotionQuery.matches,
    );
  });

  // Observer animasi reveal bolak-balik di dalam scroll dialog.
  let bandObserver: IntersectionObserver | null = null;
  if (!reducedMotionQuery.matches && typeof IntersectionObserver !== 'undefined') {
    dialog.dataset.revealInit = 'true';
    bandObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          target.dataset.shown = entry.isIntersecting ? 'true' : 'false';
        }
      },
      { root: scrollEl, threshold: 0.14 },
    );
    bandHeadings.forEach((heading) => {
      bandObserver?.observe(heading);
    });
  }

  stampButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(next));
    });
  });

  const setModelButtonEnabled = (enabled: boolean, itemName: string) => {
    if (!spinButton) {
      return;
    }
    spinButton.disabled = !enabled;
    spinButton.setAttribute(
      'aria-label',
      enabled ? `Putar model 3D ${itemName}` : `Foto ${itemName}`,
    );
    if (metaRightEl) {
      metaRightEl.textContent = enabled ? 'Ketuk produk untuk putar' : 'Foto produk';
    }
  };

  const hideLoader = () => {
    window.clearTimeout(loaderHideTimer);
    if (!loaderEl) {
      return;
    }
    loaderEl.dataset.state = 'done';
    loaderHideTimer = window.setTimeout(() => {
      if (loaderEl.dataset.state === 'done') {
        loaderEl.hidden = true;
      }
    }, 280);
  };

  const reset3DState = (itemName = 'produk') => {
    loadToken += 1;
    window.clearTimeout(loaderHideTimer);
    is3DActive = false;
    activeScene?.dispose();
    activeScene = null;

    if (canvasEl) {
      canvasEl.dataset.ready = 'false';
      canvasEl.hidden = true;
    }
    if (loaderEl) {
      delete loaderEl.dataset.state;
      loaderEl.hidden = true;
    }
    if (modelNoteEl) {
      modelNoteEl.hidden = true;
      modelNoteEl.textContent = '';
    }
    setModelButtonEnabled(false, itemName);
  };

  const getNormalizedScroll = (): number => {
    const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    if (maxScroll <= 0) {
      return 0;
    }
    return Math.min(1, Math.max(0, scrollEl.scrollTop / maxScroll));
  };

  const syncDialogScroll = () => {
    scrollRafId = 0;
    const progress = getNormalizedScroll();

    if (progressFillEl) {
      progressFillEl.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (!reducedMotionQuery.matches) {
      dialog.style.setProperty('--rb-marquee', progress.toFixed(4));
      const heroProgress = Math.min(1, scrollEl.scrollTop / Math.max(scrollEl.clientHeight * 0.95, 360));
      dialog.style.setProperty('--rb-hero-lag', `${Math.round(heroProgress * 44)}px`);

      decoEls.forEach((deco) => {
        const factor = Number.parseFloat(deco.dataset.decoParallax ?? '0.3');
        const offset = Math.round((progress - 0.15) * factor * 90);
        deco.style.setProperty('--rb-float-y', `${offset}px`);
      });

      if (activeScene && is3DActive) {
        activeScene.setProgress(Math.min(1, scrollEl.scrollTop / Math.max(scrollEl.clientHeight * 1.15, 480)));
      }
    }
  };

  const scheduleScrollSync = () => {
    if (!scrollRafId) {
      scrollRafId = window.requestAnimationFrame(syncDialogScroll);
    }
  };

  scrollEl.addEventListener('scroll', scheduleScrollSync, { passive: true });

  const showFallbackNote = (message: string) => {
    if (modelNoteEl) {
      modelNoteEl.textContent = message;
      modelNoteEl.hidden = false;
    }
  };

  const mountProduct3D = async (item: MenuPayloadItem) => {
    reset3DState(item.name);
    const token = loadToken;

    if (!canvasEl || !item.modelUrl || reducedMotionQuery.matches) {
      return;
    }

    if (loaderEl) {
      loaderEl.hidden = false;
      delete loaderEl.dataset.state;
      if (loaderNameEl) {
        loaderNameEl.textContent = item.name;
      }
      if (loaderTextEl) {
        loaderTextEl.textContent = 'Memuat model 3D...';
      }
      if (loaderBarEl) {
        loaderBarEl.dataset.indeterminate = 'true';
        loaderBarEl.style.removeProperty('--rb-load-pct');
      }
      skipButton?.focus({ preventScroll: true });
    }

    try {
      const mod = await import('./menu-detail-scene');
      if (token !== loadToken || !dialog.open) {
        return;
      }

      if (!mod.canUse3D()) {
        hideLoader();
        showFallbackNote(
          'Tampilan foto statis aktif untuk menjaga kelancaran perangkat.',
        );
        closeButton.focus({ preventScroll: true });
        return;
      }

      const controller = mod.createDetailScene({
        canvas: canvasEl,
        modelUrl: item.modelUrl,
        onProgress: ({ loaded, total, computable }) => {
          if (token !== loadToken) {
            return;
          }
          if (computable && total > 0 && loaderBarEl && loaderTextEl) {
            const pct = Math.min(99, Math.round((loaded / total) * 100));
            loaderBarEl.dataset.indeterminate = 'false';
            loaderBarEl.style.setProperty('--rb-load-pct', `${pct}%`);
            loaderTextEl.textContent = `Memuat model 3D... ${pct}%`;
          }
        },
        onReady: () => {
          if (token !== loadToken || !dialog.open) {
            controller.dispose();
            return;
          }
          is3DActive = true;
          canvasEl.hidden = false;
          canvasEl.dataset.ready = 'true';
          setModelButtonEnabled(true, item.name);
          hideLoader();
          controller.setProgress(
            Math.min(1, scrollEl.scrollTop / Math.max(scrollEl.clientHeight * 1.15, 480)),
          );
          closeButton.focus({ preventScroll: true });
        },
        onError: () => {
          if (token !== loadToken) {
            return;
          }
          is3DActive = false;
          activeScene?.dispose();
          activeScene = null;
          canvasEl.dataset.ready = 'false';
          canvasEl.hidden = true;
          setModelButtonEnabled(false, item.name);
          hideLoader();
          showFallbackNote(
            'Model 3D tidak dapat dimuat. Menampilkan foto produk sebagai gantinya.',
          );
          closeButton.focus({ preventScroll: true });
        },
      });

      if (token === loadToken) {
        activeScene = controller;
      } else {
        controller.dispose();
      }
    } catch {
      if (token !== loadToken) {
        return;
      }
      hideLoader();
      showFallbackNote(
        'Model 3D tidak dapat dimuat. Menampilkan foto produk sebagai gantinya.',
      );
      closeButton.focus({ preventScroll: true });
    }
  };

  spinButton?.addEventListener('click', () => {
    if (is3DActive && activeScene) {
      activeScene.triggerSpin();
    }
  });

  skipButton?.addEventListener('click', () => {
    const itemName = titleEl.textContent ?? 'produk';
    reset3DState(itemName);
    closeButton.focus({ preventScroll: true });
  });

  const canHoverFineDialog = window.matchMedia('(pointer: fine)').matches;
  const enableRelatedCursor = Boolean(
    relatedCursorBadge && canHoverFineDialog && !reducedMotionQuery.matches,
  );
  let relCursorRaf = 0;
  let relCursorVisible = false;
  let relCursorX = -120;
  let relCursorY = -120;
  let lastDialogKeyTab = false;

  if (enableRelatedCursor) {
    dialog.dataset.relatedCursorReady = 'true';
  }

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') lastDialogKeyTab = true;
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    () => {
      lastDialogKeyTab = false;
    },
    true,
  );

  const paintRelatedCursor = () => {
    relCursorRaf = 0;
    if (!relatedCursorBadge) return;
    const scale = relCursorVisible ? 1 : 0.45;
    relatedCursorBadge.style.transform = `translate3d(${relCursorX}px, ${relCursorY}px, 0) translate(-50%, -50%) scale(${scale})`;
  };

  const scheduleRelatedCursor = () => {
    if (!relCursorRaf) {
      relCursorRaf = window.requestAnimationFrame(paintRelatedCursor);
    }
  };

  const hideRelatedCursor = () => {
    relCursorVisible = false;
    if (relatedCursorBadge) {
      relatedCursorBadge.dataset.visible = 'false';
      scheduleRelatedCursor();
    }
  };

  scrollEl.addEventListener('scroll', hideRelatedCursor, { passive: true });
  window.addEventListener('blur', hideRelatedCursor);

  const createCatalogMarqueeBg = (upperName: string, tagline: string): HTMLSpanElement => {
    const bg = document.createElement('span');
    bg.className = 'rb-menu-bg';
    bg.setAttribute('aria-hidden', 'true');

    const words = document.createElement('span');
    words.className = 'rb-menu-words';

    for (let row = 0; row < 5; row += 1) {
      const rowEl = document.createElement('span');
      rowEl.className = row % 2 === 1 ? 'rb-menu-words-row rb-menu-words-row--rev' : 'rb-menu-words-row';

      const track = document.createElement('span');
      track.className = 'rb-menu-words-track';
      const wordText = row % 2 === 0 ? upperName : tagline;

      for (let col = 0; col < 6; col += 1) {
        const wordItem = document.createElement('span');
        wordItem.className = 'rb-menu-words-item';
        wordItem.textContent = wordText;
        track.append(wordItem);
      }

      rowEl.append(track);
      words.append(rowEl);
    }

    bg.append(words);
    return bg;
  };

  const renderRelated = (currentId: string) => {
    if (!relatedGridEl) {
      return;
    }

    hideRelatedCursor();
    const picked = getRelatedItems(payload.items, currentId);
    const nodes = picked.map((item) => {
      const theme = item.theme ?? 'gold';
      const li = document.createElement('li');
      li.className = 'rb-related-item';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rb-related-card';
      btn.dataset.relatedId = item.id;
      btn.dataset.theme = theme;
      btn.setAttribute('aria-label', `Lihat detail ${item.name}`);

      const frame = document.createElement('span');
      frame.className = `rb-related-frame rb-related-frame--${theme}`;
      frame.dataset.on = 'false';
      frame.dataset.theme = theme;

      // Salinan 100% animasi kartu katalog: latar krem + 5 baris marquee arah bergantian.
      frame.append(
        createCatalogMarqueeBg(
          item.name.toUpperCase(),
          item.tagline ?? 'RINA’S BAKERY',
        ),
      );

      if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        img.width = 360;
        img.height = 360;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.className = 'rb-related-img';
        frame.append(img);
      }

      const meta = document.createElement('span');
      meta.className = 'rb-related-meta';

      const name = document.createElement('span');
      name.className = 'rb-related-name';
      name.textContent = item.name.toUpperCase();

      const price = document.createElement('span');
      price.className = 'rb-related-price';
      price.textContent = formatMenuPrice(item.priceIdr, item.unitLabel);

      meta.append(name, price);
      btn.append(frame, meta);

      btn.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
          frame.dataset.on = 'true';
          if (enableRelatedCursor && relatedCursorBadge) {
            relatedCursorBadge.dataset.theme = theme;
            relCursorX = event.clientX;
            relCursorY = event.clientY;
            relCursorVisible = true;
            relatedCursorBadge.dataset.visible = 'true';
            scheduleRelatedCursor();
          }
        }
      });

      btn.addEventListener('pointermove', (event) => {
        if (!enableRelatedCursor || !relCursorVisible) return;
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
          relCursorX = event.clientX;
          relCursorY = event.clientY;
          scheduleRelatedCursor();
        }
      });

      btn.addEventListener('pointerleave', () => {
        frame.dataset.on = 'false';
        if (enableRelatedCursor) {
          hideRelatedCursor();
        }
      });

      btn.addEventListener('focusin', () => {
        if (lastDialogKeyTab) {
          frame.dataset.on = 'true';
        }
      });

      btn.addEventListener('focusout', () => {
        frame.dataset.on = 'false';
      });

      btn.addEventListener('click', () => {
        frame.dataset.on = 'false';
        hideRelatedCursor();
        const nextItem = itemsById.get(item.id);
        if (!nextItem) {
          return;
        }
        switchProduct(nextItem);
      });

      li.append(btn);
      return li;
    });

    relatedGridEl.replaceChildren(...nodes);
  };

  const populateDialog = (item: MenuPayloadItem, theme: string) => {
    activeItemId = item.id;
    dialog.dataset.theme = theme;
    const code = `RB-${item.number ?? '01'}`;
    const priceText = formatMenuPrice(item.priceIdr, item.unitLabel);
    const statusText = item.available ? 'Tersedia' : 'Tidak tersedia';

    if (codeEl) {
      codeEl.textContent = code;
    }

    renderDialogMedia(mediaContainer, item, placeholderTemplate);
    statusBadge.hidden = item.available;

    // Pasang item tunggal kiri & kanan hero secara terpisah, serta cluster potongan kecil di Band 2-4.
    const leftSrc = item.decoLeft || item.decoImage || item.image || '';
    const rightSrc = item.decoRight || item.decoImage || item.image || '';
    const clusterSrc = item.decoImage || item.image || '';

    if (productDecoLeftImg) {
      productDecoLeftImg.src = leftSrc;
      productDecoLeftImg.hidden = !leftSrc;
    }
    if (productDecoRightImg) {
      productDecoRightImg.src = rightSrc;
      productDecoRightImg.hidden = !rightSrc;
    }
    productDecoImgs.forEach((img) => {
      if (clusterSrc) {
        img.src = clusterSrc;
        img.hidden = false;
      } else {
        img.hidden = true;
      }
    });

    const currentIdx = payload.items.findIndex((entry) => entry.id === item.id);
    const len = payload.items.length;
    const prevItem = currentIdx >= 0 ? payload.items[(currentIdx - 1 + len) % len] : null;
    const nextItem = currentIdx >= 0 ? payload.items[(currentIdx + 1) % len] : null;
    const setFooterDeco = (el: HTMLImageElement | null, target: MenuPayloadItem | null) => {
      if (!el) return;
      const src = target?.decoImage || target?.image || '';
      if (src) {
        el.src = src;
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    };
    setFooterDeco(footerDecoPrev, prevItem);
    setFooterDeco(footerDecoCurrent, item);
    setFooterDeco(footerDecoNext, nextItem);

    // Pecah judul hero raksasa menjadi span per karakter (aria-label utuh).
    setAnimatedHeading(
      titleEl,
      [item.name.toUpperCase()],
      'rb-detail-hero-mask',
      'rb-detail-hero-line',
      'rb-detail-hero-char',
      reducedMotionQuery.matches,
    );
    titleEl.dataset.shown = 'false';
    window.requestAnimationFrame(() => {
      if (activeItemId === item.id) {
        titleEl.dataset.shown = 'true';
      }
    });

    if (metaLeftEl) {
      metaLeftEl.textContent = `${code} · RINA’S BAKERY`;
    }
    if (metaCenterEl) {
      metaCenterEl.textContent = `${priceText} · ${statusText}`;
    }

    const tickerUnit = `${item.name.toUpperCase()} · ${item.tagline ?? 'RINA’S BAKERY'} · ${payload.codArea.toUpperCase()} · `;
    tickerCopies.forEach((span) => {
      span.textContent = tickerUnit;
    });

    descEl.textContent =
      item.description ?? 'Deskripsi produk belum dikonfirmasi oleh toko.';

    if (availabilityEl) {
      availabilityEl.textContent = item.available
        ? 'Status produk tercatat tersedia. Konfirmasi akhir jumlah dan jadwal dilakukan lewat WhatsApp toko.'
        : 'Produk ini sedang tidak tersedia dan tidak dapat dipilih pada pemesanan saat ini.';
    }

    renderIngredients(ingredientsEl, item);
    renderAllergens(allergensEl, item);
    setModelButtonEnabled(false, item.name);

    // Reset & perbarui 4 stempel ringkasan jujur sesuai data produk.
    stampButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
      const valueEl = btn.querySelector<HTMLElement>('[data-stamp-value]');
      if (!valueEl) {
        return;
      }
      const key = btn.dataset.stampKey;
      if (key === 'code') {
        valueEl.textContent = code;
      } else if (key === 'price') {
        valueEl.textContent = item.priceIdr === null ? 'Menyusul' : priceText;
      } else if (key === 'status') {
        valueEl.textContent = item.available ? 'Tersedia' : 'Kosong';
      } else if (key === 'area') {
        valueEl.textContent = payload.codArea;
      }
    });

    renderRelated(item.id);

    const waUrl = buildMenuWhatsAppUrl(item, payload.whatsappE164);
    waLink.dataset.unavailable = String(!item.available);
    if (waUrl) {
      waLink.setAttribute('href', waUrl);
      waLink.removeAttribute('aria-disabled');
      waLabel.textContent = 'Pesan via WhatsApp';
      noteEl.textContent =
        'Pesan siap kirim akan terbuka di WhatsApp. Anda masih bisa mengubah jumlah sebelum mengirim.';
    } else if (!item.available) {
      waLink.removeAttribute('href');
      waLink.setAttribute('aria-disabled', 'true');
      waLabel.textContent = 'Sedang Tidak Tersedia';
      noteEl.textContent =
        'Produk ini sedang tidak tersedia dan tidak dapat dipesan saat ini.';
    } else {
      waLink.removeAttribute('href');
      waLink.setAttribute('aria-disabled', 'true');
      waLabel.textContent = 'Pesan via WhatsApp';
      noteEl.textContent = 'Nomor WhatsApp toko belum dikonfirmasi.';
    }

    syncDialogScroll();
  };

  const switchProduct = (nextItem: MenuPayloadItem) => {
    const matchingTrigger = section.querySelector<HTMLButtonElement>(
      `[data-menu-trigger][data-product-id="${nextItem.id}"]`,
    );
    if (matchingTrigger) {
      activeTrigger = matchingTrigger;
    }

    populateDialog(nextItem, nextItem.theme ?? 'gold');
    scrollEl.scrollTo({ top: 0, behavior: 'instant' });
    syncDialogScroll();
    void mountProduct3D(nextItem);
  };

  const finishClose = (fromPopstate: boolean) => {
    reset3DState();
    hideRelatedCursor();
    scrollEl.scrollTop = 0;
    dialog.close();
    delete dialog.dataset.state;
    document.documentElement.classList.remove('rb-dialog-lock');
    isClosing = false;

    hideCursor();
    resetAllCards();

    if (Math.abs(window.scrollY - savedScrollY) > 1) {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    }

    if (activeTrigger) {
      activeTrigger.focus({ preventScroll: true });
      const parentCard = activeTrigger.closest<HTMLElement>('[data-menu-card]');
      if (parentCard) {
        parentCard.dataset.on = 'false';
      }
      activeTrigger = null;
    }

    if (!fromPopstate && hasHistoryEntry) {
      ignoringNextPopstate = true;
      hasHistoryEntry = false;
      window.history.back();
    }
  };

  const closeDialog = (fromPopstate = false) => {
    if (!dialog.open || isClosing) {
      return;
    }

    isClosing = true;
    reset3DState();
    if (fromPopstate) {
      hasHistoryEntry = false;
    }

    if (reducedMotionQuery.matches) {
      finishClose(fromPopstate);
      return;
    }

    dialog.dataset.state = 'closing';
    let settled = false;
    const onDone = () => {
      if (settled) {
        return;
      }
      settled = true;
      shell.removeEventListener('transitionend', onDone);
      window.clearTimeout(timer);
      finishClose(fromPopstate);
    };

    const timer = window.setTimeout(onDone, CLOSE_FALLBACK_MS);
    shell.addEventListener('transitionend', onDone);
  };

  const openDialog = (item: MenuPayloadItem, trigger: HTMLButtonElement) => {
    if (dialog.open || isClosing) {
      return;
    }

    hideCursor();
    resetAllCards();
    activeTrigger = trigger;
    savedScrollY = window.scrollY;
    const theme = trigger.dataset.theme ?? item.theme ?? 'gold';
    populateDialog(item, theme);

    if (!reducedMotionQuery.matches) {
      setFlipOriginFromCard(shell, trigger);
    }

    dialog.showModal();
    scrollEl.scrollTop = 0;
    document.documentElement.classList.add('rb-dialog-lock');
    syncDialogScroll();

    if (reducedMotionQuery.matches) {
      dialog.dataset.state = 'open';
    } else {
      window.requestAnimationFrame(() => {
        dialog.dataset.state = 'open';
        syncDialogScroll();
      });
    }

    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    window.history.pushState({ ...currentState, rbMenuDialogId: item.id }, '');
    hasHistoryEntry = true;

    closeButton.focus({ preventScroll: true });
    void mountProduct3D(item);
  };

  const triggers = section.querySelectorAll<HTMLButtonElement>('[data-menu-trigger]');
  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const productId = trigger.dataset.productId;
      if (!productId) {
        return;
      }

      const item = itemsById.get(productId);
      if (item) {
        openDialog(item, trigger);
      }
    });
  });

  closeButton.addEventListener('click', () => closeDialog(false));
  allMenuButton?.addEventListener('click', () => closeDialog(false));

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog(false);
    }
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog(false);
  });

  waLink.addEventListener('click', (event) => {
    if (waLink.getAttribute('aria-disabled') === 'true' || !waLink.hasAttribute('href')) {
      event.preventDefault();
    }
  });

  window.addEventListener('popstate', () => {
    if (ignoringNextPopstate) {
      ignoringNextPopstate = false;
      return;
    }

    if (dialog.open) {
      closeDialog(true);
    }
  });
}
