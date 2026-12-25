/**
 * Interaksi katalog menu dan dialog detail produk Rina's Bakery (Issue #5).
 *
 * Fitur sesuai PRD (AC4.2-AC4.7) & TSD (bagian 4 & 6):
 * - Efek 3D tilt ringan pada kartu menu untuk perangkat pointer presisi (`pointer: fine`).
 * - Dialog `<dialog>` full-viewport dengan animasi ekspansi kartu-ke-dialog (FLIP) tanpa kedipan.
 * - Pengisian konten aman via DOM API (`textContent` / `createElement`, tanpa `innerHTML`).
 * - Penutupan lewat tombol Tutup, backdrop, Escape, atau tombol Back HP (`history.pushState`/`popstate`).
 * - Pemulihan posisi scroll dan fokus keyboard kembali ke kartu pembuka.
 * - Menghormati `prefers-reduced-motion: reduce`.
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

const MAX_TILT_DEG = 4;
const CARD_LIFT_PX = -4;
const CLOSE_FALLBACK_MS = 300;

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
    const title = fragment.querySelector<HTMLElement>('[data-placeholder-title]');
    if (frame) {
      frame.setAttribute('aria-label', `Foto ${item.name} menyusul`);
    }
    if (title) {
      title.textContent = `Foto ${item.name}`;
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

function bindCardTilt(cards: NodeListOf<HTMLElement>): void {
  const canHoverFine = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHoverFine || reducedMotion) {
    return;
  }

  cards.forEach((card) => {
    let rafId = 0;

    const resetTilt = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      card.style.removeProperty('--rb-rx');
      card.style.removeProperty('--rb-ry');
      card.style.removeProperty('--rb-lift');
    };

    card.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
        return;
      }

      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return;
      }

      const relX = (event.clientX - rect.left) / rect.width - 0.5;
      const relY = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateY = (relX * 2 * MAX_TILT_DEG).toFixed(2);
      const rotateX = (-relY * 2 * MAX_TILT_DEG).toFixed(2);

      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }

      rafId = window.requestAnimationFrame(() => {
        card.style.setProperty('--rb-rx', `${rotateX}deg`);
        card.style.setProperty('--rb-ry', `${rotateY}deg`);
        card.style.setProperty('--rb-lift', `${CARD_LIFT_PX}px`);
        rafId = 0;
      });
    });

    card.addEventListener('pointerleave', resetTilt);
    card.addEventListener('pointercancel', resetTilt);
  });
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

  const populateDialog = (item: MenuItem, theme: string) => {
    dialog.dataset.theme = theme;
    renderDialogBackdrop(backdropContainer, item.name);
    renderDialogMedia(mediaContainer, item, placeholderTemplate);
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
    populateDialog(item, theme);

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
  bindCardTilt(cards);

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
