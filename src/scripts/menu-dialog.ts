/**
 * Interaksi katalog menu dan dialog detail produk Rina's Bakery (Issue #5).
 *
 * Fitur sesuai PRD (AC4.1-AC4.8), TSD (bagian 4 & 6), dan referensi kesbeke.onform.studio/#zuur:
 * - Kartu 2D tanpa 3D tilt: state `data-on="true"` memicu `clip-path` mengecil, marquee naik,
 *   dan foto miring/terangkat saat hover maupun fokus keyboard.
 * - Reveal heading & staggered card rise sekali main via IntersectionObserver (aman tanpa JS).
 * - Drift vertikal halus pada foto saat scroll (rAF passive listener, mati pada reduced-motion).
 * - Dialog `<dialog>` full-viewport dengan animasi FLIP dari kartu pembuka tanpa kedipan.
 * - Pengisian konten aman via DOM API (`textContent` / `createElement`, tanpa `innerHTML`).
 * - Penutupan lewat tombol Tutup, backdrop, Escape, atau Back HP (`history.pushState`/`popstate`).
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

function renderDialogBackdrop(container: HTMLElement, productName: string): void {
  const upper = productName.toUpperCase();
  const lines = [
    `${upper} ${upper}`,
    'RINA’S BAKERY',
    `${upper} ${upper}`,
    'TULUNGAGUNG',
    `${upper} ${upper}`,
  ];

  const nodes = lines.map((line) => {
    const span = document.createElement('span');
    span.textContent = line;
    return span;
  });

  container.replaceChildren(...nodes);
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
  const sx = Math.min(0.96, Math.max(0.75, cardRect.width / Math.min(vw, 1280)));
  const sy = Math.min(0.96, Math.max(0.75, cardRect.height / vh));

  shell.style.setProperty('--rb-flip-x', `${Math.round(dx * 0.25)}px`);
  shell.style.setProperty('--rb-flip-y', `${Math.round(dy * 0.25)}px`);
  shell.style.setProperty('--rb-flip-sx', sx.toFixed(3));
  shell.style.setProperty('--rb-flip-sy', sy.toFixed(3));
}

function bindCardHoverState(cards: NodeListOf<HTMLElement>): void {
  cards.forEach((card) => {
    const activate = () => {
      card.dataset.on = 'true';
    };
    const deactivate = () => {
      card.dataset.on = 'false';
    };

    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
        activate();
      }
    });
    card.addEventListener('pointerleave', deactivate);
    card.addEventListener('focusin', activate);
    card.addEventListener('focusout', deactivate);
  });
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

  // Drift vertikal halus pada foto produk mengikuti scroll (seperti data-drift Kesbeke #zuur)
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
  const backdropContainer = dialog.querySelector<HTMLElement>('[data-dialog-backdrop]');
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
  const placeholderTemplate = document.getElementById(
    'rb-dialog-placeholder-tpl',
  ) as HTMLTemplateElement | null;

  if (
    !closeButton ||
    !dialogNoEl ||
    !backdropContainer ||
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

  const populateDialog = (item: MenuItem, theme: string, numberLabel: string) => {
    dialog.dataset.theme = theme;
    dialogNoEl.textContent = `No. ${numberLabel}`;
    renderDialogBackdrop(backdropContainer, item.name);
    renderDialogMedia(mediaContainer, item, numberLabel, placeholderTemplate);
    statusBadge.hidden = item.available;
    titleEl.textContent = item.name;
    priceEl.textContent = formatMenuPrice(item.priceIdr, item.unitLabel);
    descEl.textContent =
      item.description ?? 'Deskripsi produk belum dikonfirmasi oleh toko.';

    renderIngredients(ingredientsEl, item);
    renderAllergens(allergensEl, item);

    const waUrl = buildMenuWhatsAppUrl(item, payload.whatsappE164);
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
    document.documentElement.classList.remove('rb-dialog-lock');
    isClosing = false;

    if (Math.abs(window.scrollY - savedScrollY) > 1) {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
    }

    if (activeTrigger) {
      activeTrigger.focus({ preventScroll: true });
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

  const cards = section.querySelectorAll<HTMLElement>('[data-menu-card]');
  bindCardHoverState(cards);
  bindScrollRevealAndDrift(section, reducedMotionQuery.matches);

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
