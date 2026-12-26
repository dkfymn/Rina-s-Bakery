/**
 * Interaksi katalog menu dan dialog detail produk Rina's Bakery (Issue #5).
 *
 * Fitur:
 * - Auto-fit font-size pada baris marquee `[data-fit]` agar tulisan latar selalu terstruktur
 *   dan tidak pernah menabrak pinggir kartu (seperti `data-fit` di kesbeke.onform.studio/#zuur).
 * - State hover kartu murni dikendalikan `data-on="true"` (reset penuh saat dialog buka/tutup
 *   sehingga kartu kembali normal setelah keluar dari detail produk).
 * - Badge kursor bulat `"LIHAT"` mengikuti pointer di atas kartu desktop aktif (`pointer: fine`).
 * - Kartu produk di dalam `<dialog>` memakai animasi `clip-path` + marquee + tilt seperti katalog.
 * - Dialog `<dialog>` full-viewport dengan FLIP, DOM API aman (tanpa `innerHTML`), dan tutup via
 *   tombol Tutup, backdrop, Escape, atau Back HP (`history.pushState`/`popstate`).
 */

import {
  buildMenuWhatsAppUrl,
  formatMenuPrice,
  type MenuItem,
} from '../data/menu';

type MenuPayload = {
  items: MenuItem[];
  whatsappE164: string | null;
};

const CLOSE_FALLBACK_MS = 280;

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

    const items = record.items.filter(
      (entry): entry is MenuItem =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as MenuItem).id === 'string' &&
        typeof (entry as MenuItem).name === 'string' &&
        typeof (entry as MenuItem).available === 'boolean',
    );

    const whatsappE164 =
      typeof record.whatsappE164 === 'string' ? record.whatsappE164 : null;

    return { items, whatsappE164 };
  } catch {
    return null;
  }
}

function createInfoParagraph(text: string): HTMLParagraphElement {
  const p = document.createElement('p');
  p.className = 'rb-dialog-body-text';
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

  const list = document.createElement('ul');
  list.className = 'rb-dialog-list';
  for (const ingredient of item.ingredients) {
    const li = document.createElement('li');
    li.textContent = ingredient;
    list.append(li);
  }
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

function renderDialogMarquee(container: HTMLElement, productName: string): void {
  const upper = productName.toUpperCase();
  const halves: HTMLElement[] = [];

  for (let h = 0; h < 2; h += 1) {
    const half = document.createElement('span');
    half.className = 'rb-menu-words-half';

    for (let b = 0; b < 2; b += 1) {
      const block = document.createElement('span');
      block.className = 'rb-menu-words-block';

      const rows: Array<{ cls: string; text: string; fit?: boolean }> = [
        { cls: 'rb-menu-words-sub', text: 'RINA’S BAKERY' },
        { cls: 'rb-menu-words-big', text: upper, fit: true },
        { cls: 'rb-menu-words-sub', text: 'TULUNGAGUNG' },
        { cls: 'rb-menu-words-big', text: 'JAJANAN', fit: true },
      ];

      for (const row of rows) {
        const span = document.createElement('span');
        span.className = row.cls;
        span.textContent = row.text;
        if (row.fit) {
          span.dataset.fit = 'true';
        }
        block.append(span);
      }

      half.append(block);
    }

    halves.push(half);
  }

  container.replaceChildren(...halves);
}

/**
 * Menyesuaikan ukuran font baris `[data-fit]` agar pas di dalam lebar kartu dengan margin aman
 * di kiri & kanan (tidak pernah menabrak pinggir kartu untuk nama pendek maupun panjang).
 */
function fitMarqueeLines(root: ParentNode): void {
  const marquees = root.querySelectorAll<HTMLElement>('[data-marquee]');
  marquees.forEach((marquee) => {
    const hostWidth = marquee.clientWidth;
    if (hostWidth <= 0) {
      return;
    }

    // Sisakan ruang aman ~14% total (7% kiri + 7% kanan) agar huruf tidak menyentuh tepi clip-path.
    const safeWidth = hostWidth * 0.82;
    const maxFontSize = hostWidth * 0.21;
    const fitNodes = marquee.querySelectorAll<HTMLElement>('[data-fit]');

    fitNodes.forEach((node) => {
      node.style.fontSize = `${maxFontSize.toFixed(1)}px`;
      const measuredWidth = node.scrollWidth;
      if (measuredWidth > safeWidth && measuredWidth > 0) {
        const scaled = (maxFontSize * (safeWidth / measuredWidth)) * 0.98;
        node.style.fontSize = `${Math.max(14, scaled).toFixed(1)}px`;
      }
    });
  });
}

function renderDialogMedia(
  container: HTMLElement,
  item: MenuItem,
  numberLabel: string,
  placeholderTemplate: HTMLTemplateElement | null,
): void {
  if (item.image) {
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = `Foto ${item.name} dari Rina's Bakery`;
    img.width = 720;
    img.height = 720;
    img.className = 'rb-dialog-img';
    container.replaceChildren(img);
    return;
  }

  if (placeholderTemplate) {
    const fragment = placeholderTemplate.content.cloneNode(true) as DocumentFragment;
    const frame = fragment.querySelector<HTMLElement>('[data-placeholder-frame]');
    const seal = fragment.querySelector<HTMLElement>('[data-placeholder-seal]');
    const title = fragment.querySelector<HTMLElement>('[data-placeholder-title]');
    if (frame) {
      frame.setAttribute('aria-label', `Foto ${item.name} menyusul`);
    }
    if (seal) {
      seal.textContent = `RB · ${numberLabel}`;
    }
    if (title) {
      title.textContent = item.name;
    }
    container.replaceChildren(fragment);
    return;
  }

  container.replaceChildren(createInfoParagraph(`Foto ${item.name} menyusul.`));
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

    // Aktifkan efek kartu saat fokus hanya bila pengguna berpindah dengan tombol Tab,
    // bukan saat fokus dipulihkan secara programatik sesudah dialog ditutup.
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

function bindScrollRevealAndDrift(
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

  const driftTargets = Array.from(
    section.querySelectorAll<HTMLElement>('[data-menu-drift]'),
  );
  if (driftTargets.length === 0) {
    return;
  }

  let rafId = 0;
  const updateDrift = () => {
    rafId = 0;
    const viewportHeight = window.innerHeight || 1;
    for (const el of driftTargets) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > viewportHeight + 80) {
        continue;
      }
      const progress = (rect.top + rect.height / 2) / viewportHeight;
      const clamped = Math.max(0, Math.min(1, progress));
      const driftPct = ((0.5 - clamped) * 5).toFixed(2);
      el.style.setProperty('--rb-drift', `${driftPct}%`);
    }
  };

  const scheduleDrift = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(updateDrift);
    }
  };

  updateDrift();
  window.addEventListener('scroll', scheduleDrift, { passive: true });
  window.addEventListener('resize', scheduleDrift, { passive: true });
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
  const closeButton = dialog.querySelector<HTMLButtonElement>('[data-dialog-close]');
  const dialogNoEl = dialog.querySelector<HTMLElement>('[data-dialog-no]');
  const dialogStamp = dialog.querySelector<HTMLElement>('[data-dialog-stamp]');
  const dialogVisual = dialog.querySelector<HTMLElement>('[data-dialog-visual]');
  const accordions = dialog.querySelectorAll<HTMLDetailsElement>('[data-dialog-accordion]');
  const wordsContainer = dialog.querySelector<HTMLElement>('[data-dialog-words]');
  const mediaContainer = dialog.querySelector<HTMLElement>('[data-dialog-media]');
  const statusBadge = dialog.querySelector<HTMLElement>('[data-dialog-status]');
  const titleEl = dialog.querySelector<HTMLElement>('[data-dialog-title]');
  const priceEl = dialog.querySelector<HTMLElement>('[data-dialog-price]');
  const descEl = dialog.querySelector<HTMLElement>('[data-dialog-desc]');
  const ingredientsEl = dialog.querySelector<HTMLElement>('[data-dialog-ingredients]');
  const allergensEl = dialog.querySelector<HTMLElement>('[data-dialog-allergens]');
  const waLink = dialog.querySelector<HTMLAnchorElement>('[data-dialog-wa]');
  const waLabel = dialog.querySelector<HTMLElement>('[data-dialog-wa-label]');
  const noteEl = dialog.querySelector<HTMLElement>('[data-dialog-note]');
  const cursorBadge = section.querySelector<HTMLElement>('[data-menu-cursor]');
  const placeholderTemplate = document.getElementById(
    'rb-dialog-placeholder-tpl',
  ) as HTMLTemplateElement | null;

  if (
    !closeButton ||
    !dialogNoEl ||
    !dialogVisual ||
    !wordsContainer ||
    !mediaContainer ||
    !statusBadge ||
    !titleEl ||
    !priceEl ||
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

  const itemsById = new Map<string, MenuItem>(
    payload.items.map((item) => [item.id, item]),
  );

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeTrigger: HTMLButtonElement | null = null;
  let savedScrollY = 0;
  let hasHistoryEntry = false;
  let ignoringNextPopstate = false;
  let isClosing = false;

  const cards = section.querySelectorAll<HTMLElement>('[data-menu-card]');
  const { hideCursor, resetAllCards } = bindCardHoverAndCursor(
    section,
    cards,
    cursorBadge,
    reducedMotionQuery.matches,
  );
  bindScrollRevealAndDrift(section, reducedMotionQuery.matches);

  // Pasang auto-fit teks marquee saat muat awal, font siap, dan perubahan ukuran layar
  const refitAll = () => {
    fitMarqueeLines(section);
    if (dialog.open) {
      fitMarqueeLines(dialog);
    }
  };
  refitAll();
  window.addEventListener('resize', refitAll, { passive: true });
  if (document.fonts?.ready) {
    document.fonts.ready.then(refitAll).catch(() => {});
  }

  // Interaksi kartu produk di dalam dialog (clip-path mengecil + marquee naik + tilt seperti katalog)
  dialogVisual.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      dialogVisual.dataset.on = 'true';
    }
  });
  dialogVisual.addEventListener('pointerleave', () => {
    dialogVisual.dataset.on = 'false';
  });

  const populateDialog = (item: MenuItem, theme: string, numberLabel: string) => {
    dialog.dataset.theme = theme;
    dialogVisual.dataset.on = 'false';
    dialogNoEl.textContent = `No. ${numberLabel}`;
    if (dialogStamp) {
      dialogStamp.textContent = item.available ? `RB · ${numberLabel}` : 'Habis';
    }
    accordions.forEach((accordion) => {
      accordion.open = true;
    });
    renderDialogMarquee(wordsContainer, item.name);
    renderDialogMedia(mediaContainer, item, numberLabel, placeholderTemplate);
    statusBadge.hidden = item.available;
    titleEl.textContent = item.name;
    priceEl.textContent = formatMenuPrice(item.priceIdr, item.unitLabel);
    descEl.textContent =
      item.description ?? 'Deskripsi produk belum dikonfirmasi oleh toko.';

    renderIngredients(ingredientsEl, item);
    renderAllergens(allergensEl, item);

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
  };

  const finishClose = (fromPopstate: boolean) => {
    dialog.close();
    delete dialog.dataset.state;
    dialogVisual.dataset.on = 'false';
    document.documentElement.classList.remove('rb-dialog-lock');
    isClosing = false;

    // Pastikan seluruh kartu katalog kembali ke state diam saat kembali dari detail produk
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
    if (fromPopstate) {
      hasHistoryEntry = false;
    }

    if (reducedMotionQuery.matches || !shell) {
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

  const openDialog = (item: MenuItem, trigger: HTMLButtonElement) => {
    if (dialog.open || isClosing) {
      return;
    }

    hideCursor();
    resetAllCards();
    activeTrigger = trigger;
    savedScrollY = window.scrollY;
    const theme = trigger.dataset.theme ?? 'gold';
    const numberLabel = trigger.dataset.number ?? '01';
    populateDialog(item, theme, numberLabel);

    if (shell && !reducedMotionQuery.matches) {
      setFlipOriginFromCard(shell, trigger);
    }

    dialog.showModal();
    document.documentElement.classList.add('rb-dialog-lock');
    fitMarqueeLines(dialog);

    const scrollContainer = dialog.querySelector<HTMLElement>('.rb-dialog-scroll');
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }

    if (reducedMotionQuery.matches) {
      dialog.dataset.state = 'open';
    } else {
      window.requestAnimationFrame(() => {
        dialog.dataset.state = 'open';
      });
    }

    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};
    window.history.pushState({ ...currentState, rbMenuDialogId: item.id }, '');
    hasHistoryEntry = true;

    closeButton.focus({ preventScroll: true });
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
