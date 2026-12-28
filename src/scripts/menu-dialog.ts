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
 *   - 3 stempel ringkasan interaktif + pita ticker 3 salinan (-33.333%) + 4 kartu menu lainnya.
 *   - Fallback foto WebP bila WebGL tidak tersedia, reduced-motion aktif, timeout, atau error.
 *   - Tutup via Tutup, Semua Menu, backdrop, Escape, atau tombol Back HP dengan pemulihan fokus & scroll.
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatMenuPrice, type MenuItem } from '../data/menu';
import { createFloatingCursor } from './floating-cursor';
import type { DetailSceneController } from './menu-detail-scene';

gsap.registerPlugin(ScrollTrigger);

const BOB_DURATIONS = ['3.4s', '4.0s', '4.6s'] as const;

function getWordSizeCqw(text: string): number {
  const len = text.trim().length;
  if (len <= 5) return 24;
  if (len <= 7) return 20;
  if (len <= 9) return 16.5;
  return 14.2;
}

type MenuPayloadItem = MenuItem & {
  tagline?: string;
  editorialTitle?: string;
  handwrittenNote?: string;
  highlights?: string[];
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
const SELECT_PRODUCT_EVENT = 'rina-bakery:order-select-product';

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
      .map((entry) => ({
        ...entry,
        tagline:
          typeof entry.tagline === 'string' ? entry.tagline : 'RINA’S BAKERY',
        editorialTitle:
          typeof entry.editorialTitle === 'string' && entry.editorialTitle.trim()
            ? entry.editorialTitle.trim()
            : entry.name,
        handwrittenNote:
          typeof entry.handwrittenNote === 'string'
            ? entry.handwrittenNote.trim()
            : '',
        highlights: Array.isArray(entry.highlights)
          ? entry.highlights.filter(
              (phrase): phrase is string =>
                typeof phrase === 'string' && phrase.trim().length > 0,
            )
          : [],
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

function renderHighlightedDescription(
  container: HTMLElement,
  text: string,
  highlights: readonly string[],
): void {
  if (highlights.length === 0) {
    container.textContent = text;
    return;
  }

  const lowerText = text.toLowerCase();
  const ranges: Array<{ start: number; end: number }> = [];

  for (const rawPhrase of highlights) {
    const phrase = rawPhrase.trim();
    if (!phrase) continue;
    const idx = lowerText.indexOf(phrase.toLowerCase());
    if (idx === -1) continue;
    const end = idx + phrase.length;
    const overlaps = ranges.some((r) => idx < r.end && end > r.start);
    if (!overlaps) {
      ranges.push({ start: idx, end });
    }
  }

  if (ranges.length === 0) {
    container.textContent = text;
    return;
  }

  ranges.sort((a, b) => a.start - b.start);
  const nodes: Node[] = [];
  let cursor = 0;

  for (const range of ranges) {
    if (range.start > cursor) {
      nodes.push(document.createTextNode(text.slice(cursor, range.start)));
    }
    const strong = document.createElement('strong');
    strong.className = 'rb-desc-highlight';
    strong.textContent = text.slice(range.start, range.end);
    nodes.push(strong);
    cursor = range.end;
  }

  if (cursor < text.length) {
    nodes.push(document.createTextNode(text.slice(cursor)));
  }

  container.replaceChildren(...nodes);
}

function createAllergenIcon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'rb-allergen-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const tri = document.createElementNS(ns, 'path');
  tri.setAttribute('d', 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z');
  const line = document.createElementNS(ns, 'path');
  line.setAttribute('d', 'M12 9v4');
  const dot = document.createElementNS(ns, 'path');
  dot.setAttribute('d', 'M12 17h.01');
  svg.append(tri, line, dot);
  return svg;
}

function renderIngredients(
  container: HTMLElement,
  item: MenuItem,
  countEl: HTMLElement | null = null,
): void {
  if (countEl) {
    if (item.ingredients && item.ingredients.length > 0) {
      countEl.textContent = `${item.ingredients.length} BAHAN`;
      countEl.hidden = false;
    } else {
      countEl.hidden = true;
    }
  }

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
    li.style.setProperty('--rb-ing-i', String(idx));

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

function renderAllergens(
  container: HTMLElement,
  item: MenuItem,
  countEl: HTMLElement | null = null,
): void {
  if (countEl) {
    if (item.allergens && item.allergens.length > 0) {
      countEl.textContent = `${item.allergens.length} ALERGEN`;
      countEl.hidden = false;
    } else {
      countEl.hidden = true;
    }
  }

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

  const intro = document.createElement('p');
  intro.className = 'rb-detail-text';
  intro.textContent = 'Mengandung / berpotensi alergen:';

  const list = document.createElement('ul');
  list.className = 'rb-dialog-tags';
  for (const allergen of item.allergens) {
    const li = document.createElement('li');
    li.className = 'rb-dialog-tag';
    const text = document.createElement('span');
    text.textContent = allergen;
    li.append(createAllergenIcon(), text);
    list.append(li);
  }

  container.replaceChildren(intro, list);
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

function setArchedHeroHeading(
  heading: HTMLElement,
  text: string,
  reducedMotion: boolean,
): void {
  const cleanText = text.trim();
  heading.setAttribute('aria-label', cleanText);

  const mask = document.createElement('span');
  mask.className = 'rb-detail-hero-mask';

  const line = document.createElement('span');
  line.className = 'rb-detail-hero-line';

  const chars = Array.from(cleanText);
  const len = chars.length;
  const maxDrop = Math.min(0.46, Math.max(0.24, len * 0.045));
  const maxRot = Math.min(20, Math.max(10, len * 2.1));

  chars.forEach((ch, idx) => {
    const isSpace = ch === ' ';
    const t = len > 1 ? (idx / (len - 1)) * 2 - 1 : 0;
    const archY = t * t * maxDrop;
    const archRot = t * maxRot;

    const arch = document.createElement('span');
    arch.className = 'rb-detail-hero-arch';
    arch.style.setProperty('--rb-arch-y', `${archY.toFixed(3)}em`);
    arch.style.setProperty('--rb-arch-rot', `${archRot.toFixed(2)}deg`);

    const span = document.createElement('span');
    span.className = isSpace ? 'rb-detail-hero-char rb-detail-hero-char--space' : 'rb-detail-hero-char';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = isSpace ? '\u00A0' : ch;

    arch.append(span);
    line.append(arch);
  });

  mask.append(line);
  heading.replaceChildren(mask);
  attachCharHover(
    heading,
    '.rb-detail-hero-char:not(.rb-detail-hero-char--space)',
    'is-hopping',
    'rb-menu-title-hop',
    reducedMotion,
  );
}

/** Hover kartu hanya dari mouse/pen/Tab, plus badge kursor bulat krem LIHAT via GSAP quickTo. */
function bindCardHoverAndCursor(
  cards: NodeListOf<HTMLElement>,
  cursorBadge: HTMLElement | null,
  reducedMotion: boolean,
): { hideCursor: () => void; resetAllCards: () => void } {
  const canHoverFine = window.matchMedia('(pointer: fine)').matches;
  const enableCursorBadge = Boolean(cursorBadge && canHoverFine && !reducedMotion);
  const floatingCursor = createFloatingCursor(cursorBadge, enableCursorBadge);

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

  const hideCursor = () => {
    floatingCursor.hide();
  };

  const resetAllCards = () => {
    cards.forEach((card) => {
      card.dataset.on = 'false';
    });
  };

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
        if (enableCursorBadge && !isUnavailable) {
          floatingCursor.show(event.clientX, event.clientY);
        }
      }
    });

    card.addEventListener('pointermove', (event) => {
      if (!enableCursorBadge || isUnavailable) {
        return;
      }
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
        floatingCursor.move(event.clientX, event.clientY);
      }
    });

    card.addEventListener('pointerleave', (event) => {
      deactivate();
      if (enableCursorBadge) {
        const nextCard = (event.relatedTarget as Element | null)?.closest(
          '[data-menu-card]:not(.rb-menu-card--unavailable)',
        );
        if (!nextCard) {
          hideCursor();
        }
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

function bindCatalogScrollAnimations(section: HTMLElement): void {
  const heading = section.querySelector<HTMLElement>('[data-menu-head]');
  const headLines = section.querySelectorAll<HTMLElement>('.rb-menu-head-line');
  const items = Array.from(section.querySelectorAll<HTMLElement>('[data-menu-rise]'));

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (heading && headLines.length > 0) {
      gsap.fromTo(
        headLines,
        { yPercent: 112 },
        {
          yPercent: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: 'expo.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: heading,
            start: 'top 90%',
            once: true,
          },
        },
      );
    }

    if (items.length > 0) {
      gsap.set(items, { opacity: 0, y: 72 });

      const revealBatch = (batch: Element[]) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: 'expo.out',
          overwrite: 'auto',
          clearProps: 'transform,opacity',
        });

        batch.forEach((el, idx) => {
          const settle = el.querySelector<HTMLElement>('[data-menu-settle]');
          if (settle) {
            gsap.fromTo(
              settle,
              { scale: 1.09 },
              {
                scale: 1,
                duration: 1.05,
                delay: idx * 0.08,
                ease: 'expo.out',
                clearProps: 'transform',
              },
            );
          }
        });
      };

      ScrollTrigger.batch(items, {
        start: 'top 92%',
        once: true,
        onEnter: revealBatch,
        onEnterBack: revealBatch,
      });

      items.forEach((item) => {
        const drift = item.querySelector<HTMLElement>('[data-menu-drift]');
        if (!drift) {
          return;
        }
        gsap.fromTo(
          drift,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.45,
            },
          },
        );
      });
    }

    const onLoad = () => ScrollTrigger.refresh();
    if (document.readyState === 'complete') {
      ScrollTrigger.refresh();
    } else {
      window.addEventListener('load', onLoad, { once: true });
    }

    return () => {
      window.removeEventListener('load', onLoad);
    };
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
  const logoLink = dialog.querySelector<HTMLAnchorElement>('[data-dialog-logo]');
  const allMenuButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-all-menu]');
  const progressFillEl = dialog.querySelector<HTMLElement>('[data-dialog-progress]');
  const spinButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-spin]');
  const mediaContainer = dialog.querySelector<HTMLElement>('[data-dialog-media]');
  const canvasEl = dialog.querySelector<HTMLCanvasElement>('[data-dialog-canvas]');
  const loaderEl = dialog.querySelector<HTMLElement>('[data-dialog-loader]');
  const loaderPhotoEl = dialog.querySelector<HTMLImageElement>('[data-loader-photo]');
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
  const editorialTitleEl = dialog.querySelector<HTMLElement>('[data-dialog-editorial-title]');
  const handwrittenWrapEl = dialog.querySelector<HTMLElement>('[data-dialog-handwritten-wrap]');
  const handwrittenEl = dialog.querySelector<HTMLElement>('[data-dialog-handwritten]');
  const descEl = dialog.querySelector<HTMLElement>('[data-dialog-desc]');
  const statusLabelEl = dialog.querySelector<HTMLElement>('[data-dialog-status-label]');
  const availabilityEl = dialog.querySelector<HTMLElement>('[data-dialog-availability-text]');
  const statusPanelEl = dialog.querySelector<HTMLElement>('[data-dialog-status-panel]');
  const ingredientsEl = dialog.querySelector<HTMLElement>('[data-dialog-ingredients]');
  const allergensEl = dialog.querySelector<HTMLElement>('[data-dialog-allergens]');
  const allergensPanelEl = dialog.querySelector<HTMLElement>('[data-allergens-panel]');
  const ingredientsCountEl = dialog.querySelector<HTMLElement>('[data-ingredients-count]');
  const allergensCountEl = dialog.querySelector<HTMLElement>('[data-allergens-count]');
  const stampButtons = dialog.querySelectorAll<HTMLButtonElement>('[data-stamp-btn]');
  const stampRollEls = dialog.querySelectorAll<HTMLElement>('[data-stamp-roll]');
  const stampRimEls = dialog.querySelectorAll<HTMLElement>('[data-stamp-rim]');
  const orderBandEl = dialog.querySelector<HTMLElement>('.rb-detail-order-band');
  const clipRevealEls = dialog.querySelectorAll<HTMLElement>('[data-clip-reveal]');
  const relatedGridEl = dialog.querySelector<HTMLElement>('[data-related-grid]');
  const waLink = dialog.querySelector<HTMLButtonElement>('[data-dialog-wa]');
  const waLabel = dialog.querySelector<HTMLElement>('[data-dialog-wa-label]');
  const noteEl = dialog.querySelector<HTMLElement>('[data-dialog-note]');
  const orderCardTitleEl = dialog.querySelector<HTMLElement>('[data-order-card-title]');
  const orderCardPriceEl = dialog.querySelector<HTMLElement>('[data-order-card-price]');
  const orderCardCopyEl = dialog.querySelector<HTMLElement>('[data-order-card-copy]');
  const waCardLink = dialog.querySelector<HTMLButtonElement>('[data-dialog-wa-card]');
  const waCardLabel = dialog.querySelector<HTMLElement>('[data-dialog-wa-card-label]');
  const waCardNote = dialog.querySelector<HTMLElement>('[data-dialog-wa-card-note]');
  const cursorBadge = section.querySelector<HTMLElement>('[data-menu-cursor]');
  const decoEls = dialog.querySelectorAll<HTMLElement>('[data-deco-parallax]');
  const productDecoLeftImgs = dialog.querySelectorAll<HTMLImageElement>('[data-product-deco-left]');
  const productDecoRightImgs = dialog.querySelectorAll<HTMLImageElement>('[data-product-deco-right]');
  const productDecoImgs = dialog.querySelectorAll<HTMLImageElement>('[data-product-deco]');
  const relatedCursorBadge = dialog.querySelector<HTMLElement>('[data-related-cursor]');
  const bandHeadings = dialog.querySelectorAll<HTMLElement>('[data-band-title]');
  const placeholderTemplate = document.getElementById(
    'rb-dialog-placeholder-tpl',
  ) as HTMLTemplateElement | null;

  if (
    !shell ||
    !scrollEl ||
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
  let pendingOrderProductId: string | null = null;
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
    cards,
    cursorBadge,
    reducedMotionQuery.matches,
  );
  bindCatalogScrollAnimations(section);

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
    clipRevealEls.forEach((card) => {
      bandObserver?.observe(card);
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
    loaderEl.dataset.state = 'exiting';
    loaderHideTimer = window.setTimeout(() => {
      if (loaderEl.dataset.state === 'exiting') {
        loaderEl.hidden = true;
        delete loaderEl.dataset.state;
      }
    }, 1100);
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

      if (orderBandEl && stampRollEls.length > 0) {
        const sRect = scrollEl.getBoundingClientRect();
        const oRect = orderBandEl.getBoundingClientRect();
        const relTop = oRect.top - sRect.top;
        const viewH = Math.max(sRect.height, 1);
        const rawP = (viewH * 1.08 - relTop) / (viewH * 0.92);
        const band3P = Math.min(1, Math.max(0, rawP));
        stampRollEls.forEach((wrap, idx) => {
          const offset = 1 - band3P;
          const rollX = -offset * (30 - idx * 4);
          const rollRot = -offset * (160 - idx * 20);
          wrap.style.setProperty('--rb-roll-x', `${rollX.toFixed(2)}vw`);
          wrap.style.setProperty('--rb-roll-rot', `${rollRot.toFixed(1)}deg`);
        });
      }

      stampRimEls.forEach((rim, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        rim.style.setProperty('--rb-rim-rot', `${(progress * 320 * dir).toFixed(1)}deg`);
      });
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
      delete loaderEl.dataset.state;
      loaderEl.hidden = false;
      if (loaderPhotoEl) {
        if (item.image) {
          loaderPhotoEl.src = item.image;
          loaderPhotoEl.hidden = false;
        } else {
          loaderPhotoEl.hidden = true;
        }
      }
      if (loaderTextEl) {
        loaderTextEl.textContent = `Menyiapkan ${item.name}...`;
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
        scrollEl.focus({ preventScroll: true });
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
            loaderTextEl.textContent = `Menyiapkan ${item.name}... ${pct}%`;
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
          scrollEl.focus({ preventScroll: true });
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
          scrollEl.focus({ preventScroll: true });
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
      scrollEl.focus({ preventScroll: true });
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
    scrollEl.focus({ preventScroll: true });
  });

  const canHoverFineDialog = window.matchMedia('(pointer: fine)').matches;
  const enableRelatedCursor = Boolean(
    relatedCursorBadge && canHoverFineDialog && !reducedMotionQuery.matches,
  );
  const relatedFloatingCursor = createFloatingCursor(
    relatedCursorBadge,
    enableRelatedCursor,
  );
  let lastDialogKeyTab = false;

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

  const hideRelatedCursor = () => {
    relatedFloatingCursor.hide();
  };

  scrollEl.addEventListener('scroll', hideRelatedCursor, { passive: true });
  window.addEventListener('blur', hideRelatedCursor);

  const createCatalogWordsBackdrop = (
    upperName: string,
    tagline: string,
    priceText: string,
  ): HTMLSpanElement => {
    const backdrop = document.createElement('span');
    backdrop.className = 'rb-related-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const words = document.createElement('span');
    words.className = 'rb-menu-words';
    words.style.setProperty('--rb-word-size', `${getWordSizeCqw(upperName)}cqw`);

    for (let i = 0; i < 4; i += 1) {
      const block = document.createElement('span');
      block.className = 'rb-menu-words-block';

      const k1 = document.createElement('span');
      k1.className = 'rb-menu-words-kicker';
      k1.textContent = 'RINA’S BAKERY';

      const title = document.createElement('span');
      title.className = 'rb-menu-words-title';
      title.textContent = upperName;

      const k2 = document.createElement('span');
      k2.className = 'rb-menu-words-kicker';
      k2.textContent = tagline;

      const sub = document.createElement('span');
      sub.className = 'rb-menu-words-sub';
      sub.textContent = priceText.toUpperCase();

      block.append(k1, title, k2, sub);
      words.append(block);
    }

    backdrop.append(words);
    return backdrop;
  };

  const renderRelated = (currentId: string) => {
    if (!relatedGridEl) {
      return;
    }

    hideRelatedCursor();
    const picked = getRelatedItems(payload.items, currentId);
    const nodes = picked.map((item, idx) => {
      const theme = item.theme ?? 'gold';
      const li = document.createElement('li');
      li.className = 'rb-related-item';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rb-related-card';
      btn.dataset.relatedId = item.id;
      btn.dataset.theme = theme;
      btn.dataset.on = 'false';
      btn.setAttribute('aria-label', `Lihat detail ${item.name}`);

      const frame = document.createElement('span');
      frame.className = `rb-related-frame rb-related-frame--${theme}`;
      frame.dataset.theme = theme;

      // Salinan arsitektur Kesbeke: backdrop warna terklip terpisah + stage cutout mengambang.
      frame.append(
        createCatalogWordsBackdrop(
          item.name.toUpperCase(),
          item.tagline ?? 'RINA’S BAKERY',
          formatMenuPrice(item.priceIdr, null),
        ),
      );

      if (item.image) {
        const stage = document.createElement('span');
        stage.className = 'rb-related-stage';

        const bob = document.createElement('span');
        bob.className = 'rb-menu-bob';
        bob.style.setProperty('--rb-bob-dur', BOB_DURATIONS[idx % BOB_DURATIONS.length]);
        bob.style.setProperty('--rb-bob-delay', `${(-idx * 0.8).toFixed(1)}s`);

        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        img.width = 360;
        img.height = 360;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.className = 'rb-related-img';

        bob.append(img);
        stage.append(bob);
        frame.append(stage);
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
          btn.dataset.on = 'true';
          if (enableRelatedCursor) {
            relatedFloatingCursor.show(event.clientX, event.clientY);
          }
        }
      });

      btn.addEventListener('pointermove', (event) => {
        if (!enableRelatedCursor) return;
        if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
          relatedFloatingCursor.move(event.clientX, event.clientY);
        }
      });

      btn.addEventListener('pointerleave', (event) => {
        btn.dataset.on = 'false';
        if (enableRelatedCursor) {
          const nextBtn = (event.relatedTarget as Element | null)?.closest('.rb-related-card');
          if (!nextBtn) {
            hideRelatedCursor();
          }
        }
      });

      btn.addEventListener('focusin', () => {
        if (lastDialogKeyTab) {
          btn.dataset.on = 'true';
        }
      });

      btn.addEventListener('focusout', () => {
        btn.dataset.on = 'false';
      });

      btn.addEventListener('click', () => {
        btn.dataset.on = 'false';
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
    const priceText = formatMenuPrice(item.priceIdr, item.unitLabel);
    const statusText = item.available ? 'Tersedia' : 'Tidak tersedia';

    renderDialogMedia(mediaContainer, item, placeholderTemplate);
    statusBadge.hidden = item.available;

    // Pasang item tunggal kiri & kanan hero secara terpisah, serta cluster potongan kecil di Band 2-4.
    const leftSrc = item.decoLeft || item.decoImage || item.image || '';
    const rightSrc = item.decoRight || item.decoImage || item.image || '';
    const clusterSrc = item.decoImage || item.image || '';

    productDecoLeftImgs.forEach((img) => {
      img.src = leftSrc;
      img.hidden = !leftSrc;
    });
    productDecoRightImgs.forEach((img) => {
      img.src = rightSrc;
      img.hidden = !rightSrc;
    });
    productDecoImgs.forEach((img) => {
      if (clusterSrc) {
        img.src = clusterSrc;
        img.hidden = false;
      } else {
        img.hidden = true;
      }
    });

    // Pecah judul hero melengkung seperti pelangi di atas model 3D (aria-label utuh).
    setArchedHeroHeading(
      titleEl,
      item.name.toUpperCase(),
      reducedMotionQuery.matches,
    );
    titleEl.dataset.shown = 'false';
    window.requestAnimationFrame(() => {
      if (activeItemId === item.id) {
        titleEl.dataset.shown = 'true';
      }
    });

    if (metaLeftEl) {
      metaLeftEl.textContent = 'RINA’S BAKERY';
    }
    if (metaCenterEl) {
      metaCenterEl.textContent = `${priceText} · ${statusText}`;
    }

    const tickerUnit = `${item.name.toUpperCase()} · ${item.tagline ?? 'RINA’S BAKERY'} · ${payload.codArea.toUpperCase()} · `;
    tickerCopies.forEach((span) => {
      span.textContent = tickerUnit;
    });

    if (editorialTitleEl) {
      editorialTitleEl.textContent = item.editorialTitle ?? item.name;
    }

    if (handwrittenEl && handwrittenWrapEl) {
      const note = item.handwrittenNote?.trim() ?? '';
      handwrittenEl.textContent = note;
      handwrittenWrapEl.hidden = !note;
    }

    renderHighlightedDescription(
      descEl,
      item.description ?? 'Deskripsi produk belum dikonfirmasi oleh toko.',
      item.highlights ?? [],
    );

    if (statusLabelEl) {
      statusLabelEl.textContent = item.available ? 'Tersedia' : 'Tidak tersedia';
    }

    if (availabilityEl) {
      availabilityEl.textContent = item.available
        ? 'Pilih produk ini di formulir pemesanan untuk mengisi jumlah dan jadwal.'
        : 'Produk ini sedang tidak tersedia dan tidak dapat dipilih pada pemesanan saat ini.';
    }

    if (statusPanelEl) {
      statusPanelEl.dataset.available = String(item.available);
    }
    if (allergensPanelEl) {
      allergensPanelEl.dataset.hasAllergens = String(
        Boolean(item.allergens && item.allergens.length > 0),
      );
    }

    renderIngredients(ingredientsEl, item, ingredientsCountEl);
    renderAllergens(allergensEl, item, allergensCountEl);
    setModelButtonEnabled(false, item.name);

    // Reset & perbarui 3 stempel ringkasan jujur sesuai data produk.
    stampButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
      const valueEl = btn.querySelector<HTMLElement>('[data-stamp-value]');
      if (!valueEl) {
        return;
      }
      const key = btn.dataset.stampKey;
      if (key === 'price') {
        valueEl.textContent = item.priceIdr === null ? 'Menyusul' : priceText;
      } else if (key === 'status') {
        valueEl.textContent = item.available ? 'Tersedia' : 'Kosong';
      } else if (key === 'area') {
        valueEl.textContent = payload.codArea;
      }
    });

    renderRelated(item.id);

    const syncWaCta = (
      button: HTMLButtonElement | null,
      label: HTMLElement | null,
      note: HTMLElement | null,
    ) => {
      if (!button || !label || !note) return;
      button.dataset.unavailable = String(!item.available);
      if (item.available) {
        button.disabled = false;
        button.removeAttribute('aria-disabled');
        label.textContent = 'Pesan via WhatsApp';
        note.textContent =
          'Buka formulir pemesanan di halaman ini. Produk ini otomatis dipilih.';
      } else {
        button.disabled = true;
        button.setAttribute('aria-disabled', 'true');
        label.textContent = 'Sedang Tidak Tersedia';
        note.textContent =
          'Produk ini sedang tidak tersedia dan tidak dapat dipesan saat ini.';
      }
    };

    if (orderCardTitleEl) {
      orderCardTitleEl.textContent = `Mau Pesan ${item.name}?`;
    }
    if (orderCardPriceEl) {
      orderCardPriceEl.textContent = priceText;
    }
    if (orderCardCopyEl) {
      orderCardCopyEl.textContent = item.available
        ? `Pesan untuk area ${payload.codArea}. Lanjutkan ke formulir untuk mengisi jumlah dan jadwal.`
        : `Produk ${item.name} sedang tidak tersedia untuk dipesan saat ini.`;
    }

    syncWaCta(waLink, waLabel, noteEl);
    syncWaCta(waCardLink, waCardLabel, waCardNote);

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

  const isOrderHistoryEntry = (): boolean => {
    const state = window.history.state;
    return (
      window.location.hash === '#pesan' &&
      Boolean(state) &&
      typeof state === 'object' &&
      (state as Record<string, unknown>).rbOrderForm === true
    );
  };

  const revealOrderProduct = (productId: string) => {
    document.dispatchEvent(
      new CustomEvent(SELECT_PRODUCT_EVENT, {
        detail: { productId, focus: true },
      }),
    );
    document.getElementById('pesan')?.scrollIntoView({
      behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const scheduleOrderProductReveal = (productId: string) => {
    // history.back() memulihkan scroll/fokus setelah popstate; tunggu dua frame
    // agar pengalihan ke form dan fokus produk tidak ditimpa pemulihan browser.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => revealOrderProduct(productId));
    });
  };

  const finishClose = (fromPopstate: boolean, orderProductId: string | null = null) => {
    reset3DState();
    hideRelatedCursor();
    scrollEl.scrollTop = 0;
    dialog.close();
    delete dialog.dataset.state;
    document.documentElement.classList.remove('rb-dialog-lock');
    isClosing = false;

    hideCursor();
    resetAllCards();

    if (orderProductId) {
      activeTrigger = null;
      const hadHistoryEntry = hasHistoryEntry;
      hasHistoryEntry = false;
      const currentState =
        window.history.state && typeof window.history.state === 'object'
          ? { ...(window.history.state as Record<string, unknown>) }
          : {};
      const returnToOrderEntry =
        hadHistoryEntry &&
        !fromPopstate &&
        currentState.rbMenuDialogFromOrder === true;
      delete currentState.rbMenuDialogId;
      delete currentState.rbMenuDialogFromOrder;
      currentState.rbOrderForm = true;

      if (returnToOrderEntry) {
        document.dispatchEvent(
          new CustomEvent(SELECT_PRODUCT_EVENT, {
            detail: { productId: orderProductId, focus: false },
          }),
        );
        ignoringNextPopstate = true;
        pendingOrderProductId = orderProductId;
        window.history.back();
        return;
      }

      const nextUrl = new URL(window.location.href);
      nextUrl.hash = 'pesan';
      if (hadHistoryEntry && !fromPopstate) {
        window.history.replaceState(currentState, '', nextUrl);
      } else {
        window.history.pushState(currentState, '', nextUrl);
      }
      revealOrderProduct(orderProductId);
      return;
    }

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

  const closeDialog = (fromPopstate = false, orderProductId: string | null = null) => {
    if (!dialog.open || isClosing) {
      return;
    }

    isClosing = true;
    reset3DState();
    if (fromPopstate) {
      hasHistoryEntry = false;
    }

    if (reducedMotionQuery.matches) {
      finishClose(fromPopstate, orderProductId);
      return;
    }

    dialog.dataset.state = 'closing';
    let settled = false;
    const onDone = () => {
      if (settled) {
        return;
      }
      settled = true;
      shell.removeEventListener('transitionend', onTransitionEnd);
      window.clearTimeout(timer);
      finishClose(fromPopstate, orderProductId);
    };
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === shell) {
        onDone();
      }
    };

    const timer = window.setTimeout(onDone, CLOSE_FALLBACK_MS);
    shell.addEventListener('transitionend', onTransitionEnd);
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
    window.history.pushState(
      {
        ...currentState,
        rbMenuDialogId: item.id,
        rbMenuDialogFromOrder: isOrderHistoryEntry(),
      },
      '',
    );
    hasHistoryEntry = true;

    scrollEl.focus({ preventScroll: true });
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

  logoLink?.addEventListener('click', (event) => {
    event.preventDefault();
    closeDialog(false);
  });
  allMenuButton?.addEventListener('click', () => closeDialog(false));

  const dialogHeaderLinks =
    dialog.querySelectorAll<HTMLAnchorElement>('.site-header__menu-link');
  let pendingSectionHref: string | null = null;

  dialogHeaderLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      event.preventDefault();
      pendingSectionHref = href;
      closeDialog(false);
    });
  });

  dialog.addEventListener('close', () => {
    if (!pendingSectionHref) return;
    const href = pendingSectionHref;
    pendingSectionHref = null;
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      target.scrollIntoView({
        behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
        block: 'start',
      });
      if (window.location.hash !== href) {
        window.history.replaceState(window.history.state, '', href);
      }
    }, 150);
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog(false);
    }
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog(false);
  });

  [waLink, waCardLink].forEach((button) => {
    button?.addEventListener('click', (event) => {
      event.preventDefault();
      if (button.disabled || button.getAttribute('aria-disabled') === 'true') {
        return;
      }
      const item = itemsById.get(activeItemId);
      if (item?.available) {
        closeDialog(false, item.id);
      }
    });
  });

  window.addEventListener('popstate', () => {
    if (ignoringNextPopstate) {
      ignoringNextPopstate = false;
      if (pendingOrderProductId) {
        const productId = pendingOrderProductId;
        pendingOrderProductId = null;
        scheduleOrderProductReveal(productId);
      }
      return;
    }

    if (dialog.open) {
      closeDialog(true);
    }
  });
}
