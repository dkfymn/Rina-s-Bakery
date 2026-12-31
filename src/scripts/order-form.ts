import { formatMenuPrice, getAvailableMenuItems } from '../data/menu';
import { store } from '../data/store';
import { whatsappUrl } from '../lib/contact-links';
import { checkSchedule, orderMessageFrom, orderTotal, orderUrl, validQuantity } from '../lib/order-message';
import { initOrderPickers } from './order-pickers';
import { navigateWithTransition } from './page-transition';

const draftKey = 'rina-bakery:order:v1';
const SELECT_PRODUCT_EVENT = 'rina-bakery:order-select-product';
const REVEAL_SELECTOR = '[data-order-reveal]';
const FIELD_ENTER_CLASS = 'order-field-enter';

export function initOrderForm(form: HTMLFormElement) {
  const input = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
  const customer = input('customer');
  const date = input('date');
  const time = input('time');
  const addressGroup = form.querySelector<HTMLElement>('[data-address]')!;
  const address = form.querySelector<HTMLTextAreaElement>('[name="address"]')!;
  const notes = form.querySelector<HTMLTextAreaElement>('[name="notes"]')!;
  const preview = form.querySelector<HTMLTextAreaElement>('[name="preview"]')!;
  const hint = form.querySelector<HTMLElement>('#preview-hint')!;
  const hours = form.querySelector<HTMLElement>('#hours-hint')!;
  const errorSummary = form.querySelector<HTMLElement>('[data-errors]')!;
  const dateTrigger = form.querySelector<HTMLButtonElement>('[data-date-trigger]')!;
  const timeTrigger = form.querySelector<HTMLButtonElement>('[data-time-trigger]')!;
  const dateLabel = form.querySelector<HTMLElement>('[data-date-label]')!;
  const timeLabel = form.querySelector<HTMLElement>('[data-time-label]')!;
  const datePanel = form.querySelector<HTMLElement>('[data-date-panel]')!;
  const timePanel = form.querySelector<HTMLElement>('[data-time-panel]')!;
  const totalRow = form.querySelector<HTMLElement>('[data-order-total]')!;
  const totalValue = form.querySelector<HTMLElement>('[data-order-total-value]')!;
  const methods = [...form.querySelectorAll<HTMLInputElement>('[name="method"]')];
  const products = getAvailableMenuItems().map(({ id, name, priceIdr }) => ({
    name,
    priceIdr,
    check: form.querySelector<HTMLInputElement>(`[name="product"][value="${id}"]`)!,
    group: form.querySelector<HTMLElement>(`[data-quantity="${id}"]`)!,
    qty: input(`qty-${id}`),
    decrement: form.querySelector<HTMLButtonElement>(`[data-qty-step="-1"][data-qty-target="qty-${id}"]`)!,
    increment: form.querySelector<HTMLButtonElement>(`[data-qty-step="1"][data-qty-target="qty-${id}"]`)!,
  }));
  const controls = [customer, date, time, address, notes, ...products.map(({ qty }) => qty)];
  const section = form.closest<HTMLElement>('section');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pickers = initOrderPickers({
    store,
    dateInput: date,
    timeInput: time,
    dateTrigger,
    dateLabel,
    datePanel,
    timeTrigger,
    timeLabel,
    timePanel,
  });
  let submitted = false;
  let initialized = false;
  let generated = '';

  function setupMotion() {
    if (!section || motion.matches) return;
    const revealItems = [...section.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)];
    revealItems.forEach((item, index) =>
      item.style.setProperty('--order-reveal-index', String(index)),
    );
    section.classList.add('order--motion');

    const reveal = () => section.classList.add('is-revealed');
    if (!('IntersectionObserver' in window)) {
      reveal();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        reveal();
        observer.disconnect();
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(section);
  }

  function animateField(field: HTMLElement) {
    if (motion.matches || !section?.classList.contains('order--motion')) return;
    field.classList.remove(FIELD_ENTER_CLASS);
    void field.offsetWidth;
    field.classList.add(FIELD_ENTER_CLASS);
  }

  setupMotion();
  for (const field of [addressGroup, ...products.map(({ group }) => group)]) {
    field.addEventListener('animationend', (event) => {
      if (event.animationName === 'order-field-in') field.classList.remove(FIELD_ENTER_CLASS);
    });
  }

  function save() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({
        values: Object.fromEntries(controls.map(field => [field.name, field.value])),
        selected: products.filter(p => p.check.checked).map(p => p.check.value),
        method: methods.find(field => field.checked)?.value,
        generated,
        preview: preview.value,
      }));
    } catch {
      // Private browsing or a full storage quota must not prevent an order.
    }
  }

  function restore() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
      if (!draft?.values || !Array.isArray(draft.selected)) return;
      for (const field of controls) {
        const value = draft.values[field.name];
        if (typeof value === 'string') field.value = value;
      }
      for (const { check } of products) check.checked = draft.selected.includes(check.value);
      for (const field of methods) field.checked = field.value === draft.method;
      if (typeof draft.generated === 'string' && typeof draft.preview === 'string') {
        generated = draft.generated;
        preview.value = draft.preview;
      }
    } catch {
      // Ignore unreadable drafts.
    }
  }

  function update() {
    let firstInvalid: HTMLElement | undefined;
    function validate(field: HTMLInputElement | HTMLTextAreaElement, errorId: string, error: string) {
      field.setCustomValidity(error);
      if (error) firstInvalid ??= field;
      // Explain invalid selections before submit without flagging untouched required fields.
      const enteredQuantity = field.type === 'number' && (field.value !== '' || field.validity.badInput);
      const visible = submitted || enteredQuantity ? error : '';
      if (visible) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
      const message = form.querySelector<HTMLElement>(`#${errorId}`)!;
      if (message.textContent !== visible) message.textContent = visible;
    }
    function validatePicker(field: HTMLElement, errorId: string, error: string, entered: boolean) {
      if (error) firstInvalid ??= field;
      const visible = submitted || entered ? error : '';
      if (visible) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
      const message = form.querySelector<HTMLElement>(`#${errorId}`)!;
      if (message.textContent !== visible) message.textContent = visible;
    }

    validate(customer, 'name-error', customer.value.trim() ? '' : 'Isi nama pemesan.');
    const selected = products.filter(p => p.check.checked);
    if (products.length) {
      validate(products[0].check, 'products-error', selected.length ? '' : 'Pilih minimal satu jajanan.');
    }
    for (const { check, qty, group, decrement, increment } of products) {
      const wasHidden = group.hidden;
      group.hidden = !check.checked;
      if (initialized && wasHidden && !group.hidden) animateField(group);
      qty.disabled = !check.checked;
      decrement.disabled = !check.checked || !validQuantity(qty.value) || Number(qty.value) <= 1;
      increment.disabled = !check.checked;
      validate(qty, `${qty.id}-error`, check.checked && !validQuantity(qty.value)
        ? 'Isi jumlah dengan bilangan bulat minimal 1.' : '');
    }

    const validSelected = selected.filter(({ qty }) => validQuantity(qty.value));
    const total = orderTotal(
      validSelected.map(({ priceIdr, qty }) => ({
        priceIdr,
        quantity: Number(qty.value),
      })),
    );
    if (validSelected.length > 0) {
      totalRow.hidden = false;
      totalValue.textContent = total !== null ? formatMenuPrice(total, null) : 'Harga menyusul';
    } else {
      totalRow.hidden = true;
      totalValue.textContent = '';
    }

    const slot = checkSchedule(store, date.value, time.value);
    if (hours.textContent !== slot.hint) hours.textContent = slot.hint;
    validatePicker(dateTrigger, 'date-error', slot.dateError, date.value !== '');
    validatePicker(timeTrigger, 'time-error', slot.timeError, time.value !== '');

    const method = methods.find(field => field.checked)?.value;
    validate(methods[0], 'method-error', method ? '' : 'Pilih cara terima pesanan.');
    const cod = method === 'cod';
    address.required = cod;
    const wasAddressHidden = addressGroup.hidden;
    addressGroup.hidden = !cod;
    if (initialized && wasAddressHidden && !addressGroup.hidden) animateField(addressGroup);
    address.disabled = !cod;
    validate(address, 'address-error', cod && !address.value.trim() ? 'Isi alamat lengkap untuk COD.' : '');

    const ready = !firstInvalid && selected.length > 0;
    const message = orderMessageFrom({
      name: customer.value,
      products: validSelected.map(({ name, qty, priceIdr }) => ({
        name,
        quantity: Number(qty.value),
        priceIdr,
      })),
      day:
        !slot.dateError && Number.isFinite(slot.day.getTime()) ? slot.day : null,
      time: !slot.timeError ? time.value : null,
      method: method === 'cod' ? 'cod' : method === 'pickup' ? 'pickup' : null,
      address: address.value,
      notes: notes.value,
    });

    // Keep manual edits on submit and reload, but never reuse a preview for different order details.
    if (generated !== message) preview.value = message;
    generated = message;
    const instructions =
      'Kamu bisa mengedit pesan di sini. Jika rincian pesanan berubah, pesan akan disusun ulang.';
    if (hint.textContent !== instructions) hint.textContent = instructions;
    validate(preview, 'preview-error', ready && !preview.value.trim() ? 'Isi pesan untuk toko.' : '');
    if (!firstInvalid) errorSummary.textContent = '';
    pickers.sync();
    return firstInvalid;
  }

  document.addEventListener(SELECT_PRODUCT_EVENT, (event) => {
    const detail = (event as CustomEvent<{ productId?: unknown; focus?: unknown }>).detail;
    const productId = detail?.productId;
    if (typeof productId !== 'string') return;
    const product = products.find(({ check }) => check.value === productId);
    if (!product) return;

    if (!product.check.checked) {
      product.check.checked = true;
      product.qty.value = '1';
    }
    update();
    save();
    if (detail.focus === true) product.check.focus({ preventScroll: true });
  });

  restore();
  update();
  initialized = true;
  form.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-qty-step]');
    if (!button || button.disabled) return;
    const qty = form.querySelector<HTMLInputElement>(`#${button.dataset.qtyTarget}`);
    const step = Number(button.dataset.qtyStep);
    if (!qty || !Number.isInteger(step) || step === 0) return;
    const valid = validQuantity(qty.value);
    const current = valid ? Number(qty.value) : 1;
    qty.value = String(valid ? Math.max(1, current + step) : current);
    qty.dispatchEvent(new Event('input', { bubbles: true }));
  });
  form.addEventListener('input', () => {
    update();
    save();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    submitted = true;
    const invalid = update();
    save();
    if (invalid || !form.checkValidity()) {
      errorSummary.textContent = 'Periksa kembali isian yang ditandai.';
      invalid?.focus();
      return;
    }
    const url = orderUrl(store.whatsappE164, preview.value);
    if (url) navigateWithTransition(url, { newTab: true });
  });
  form.noValidate = true;
  form.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled = !products.length || !whatsappUrl(store.whatsappE164);
}
