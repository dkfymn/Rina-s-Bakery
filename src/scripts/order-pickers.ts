import { getDaySchedule, type ScheduleSource } from '../lib/opening-hours';
import { checkSchedule, todayInJakarta } from '../lib/order-message';
import {
  formatDateLabel,
  formatTimeLabel,
  getTimeSlots,
  monthDays,
  MONTH_NAMES,
  normalizeTimeInput,
  WEEKDAY_SHORT,
  weekdayKeyForIso,
} from '../lib/order-picker';

type PickerOptions = {
  store: ScheduleSource;
  dateInput: HTMLInputElement;
  timeInput: HTMLInputElement;
  dateTrigger: HTMLButtonElement;
  dateLabel: HTMLElement;
  datePanel: HTMLElement;
  timeTrigger: HTMLButtonElement;
  timeLabel: HTMLElement;
  timePanel: HTMLElement;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

function icon(pathData: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathData);
  svg.append(path);
  return svg;
}

export function initOrderPickers(options: PickerOptions) {
  const {
    store,
    dateInput,
    timeInput,
    dateTrigger,
    dateLabel,
    datePanel,
    timeTrigger,
    timeLabel,
    timePanel,
  } = options;
  let openPanel: 'date' | 'time' | null = null;
  let viewYear = 0;
  let viewMonth = 0;

  function expand(trigger: HTMLButtonElement, open: boolean) {
    trigger.setAttribute('aria-expanded', String(open));
  }

  function positionPanel(panel: HTMLElement, trigger: HTMLButtonElement) {
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const needed = (panel.offsetHeight || 320) + 12;
    panel.classList.toggle('picker-panel--up', spaceBelow < needed && rect.top > needed);
  }

  function sync() {
    if (dateInput.value) {
      dateLabel.textContent = formatDateLabel(dateInput.value);
      dateTrigger.dataset.empty = 'false';
    } else {
      dateLabel.textContent = 'Pilih tanggal';
      dateTrigger.dataset.empty = 'true';
    }
    if (timeInput.value) {
      timeLabel.textContent = formatTimeLabel(timeInput.value);
      timeTrigger.dataset.empty = 'false';
    } else {
      timeLabel.textContent = 'Pilih jam';
      timeTrigger.dataset.empty = 'true';
    }
  }

  function closeAll(focusTrigger = false) {
    if (openPanel === 'date') {
      datePanel.hidden = true;
      expand(dateTrigger, false);
      if (focusTrigger) dateTrigger.focus({ preventScroll: true });
    } else if (openPanel === 'time') {
      timePanel.hidden = true;
      expand(timeTrigger, false);
      if (focusTrigger) timeTrigger.focus({ preventScroll: true });
    }
    openPanel = null;
  }

  function commit(input: HTMLInputElement) {
    sync();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function isTimeAvailable(date: string, time: string): boolean {
    const schedule = checkSchedule(store, date, '');
    return getTimeSlots(date, schedule.minTime, schedule.maxTime).some(
      (slot) => slot.value === time && !slot.disabled,
    );
  }

  function selectDate(iso: string) {
    const changed = dateInput.value !== iso;
    dateInput.value = iso;
    if (timeInput.value && !isTimeAvailable(iso, timeInput.value)) {
      timeInput.value = '';
    }
    closeAll();
    if (changed) commit(dateInput);
    else sync();
    dateTrigger.focus({ preventScroll: true });
  }

  function selectTime(value: string) {
    const changed = timeInput.value !== value;
    timeInput.value = value;
    closeAll();
    if (changed) commit(timeInput);
    else sync();
    timeTrigger.focus({ preventScroll: true });
  }

  function renderDatePanel() {
    datePanel.replaceChildren();
    const today = todayInJakarta();
    const [todayYear, todayMonth] = today.split('-').map(Number);
    const currentIndex = todayYear * 12 + (todayMonth - 1);
    const viewIndex = viewYear * 12 + viewMonth;

    const header = document.createElement('div');
    header.className = 'picker-head';

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'picker-nav';
    prev.setAttribute('aria-label', 'Bulan sebelumnya');
    prev.append(icon('m10 4-4 4 4 4'));
    prev.disabled = viewIndex <= currentIndex;
    prev.addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) {
        viewMonth = 11;
        viewYear -= 1;
      }
      renderDatePanel();
    });

    const title = document.createElement('span');
    title.className = 'picker-title';
    title.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'picker-nav';
    next.setAttribute('aria-label', 'Bulan berikutnya');
    next.append(icon('m6 4 4 4-4 4'));
    next.disabled = viewIndex >= currentIndex + 12;
    next.addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) {
        viewMonth = 0;
        viewYear += 1;
      }
      renderDatePanel();
    });

    header.append(prev, title, next);
    datePanel.append(header);

    const grid = document.createElement('div');
    grid.className = 'picker-grid';
    for (const label of WEEKDAY_SHORT) {
      const span = document.createElement('span');
      span.className = 'picker-weekday';
      span.textContent = label;
      span.setAttribute('aria-hidden', 'true');
      grid.append(span);
    }
    const { blanks, days } = monthDays(viewYear, viewMonth);
    for (let index = 0; index < blanks; index += 1) {
      const blank = document.createElement('span');
      blank.className = 'picker-blank';
      blank.setAttribute('aria-hidden', 'true');
      grid.append(blank);
    }
    for (const { iso, day } of days) {
      const schedule = getDaySchedule(store, weekdayKeyForIso(iso));
      const disabled = iso < today || schedule.state === 'closed';
      const selected = iso === dateInput.value;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'picker-day';
      if (selected) button.classList.add('is-selected');
      if (iso === today) button.classList.add('is-today');
      button.disabled = disabled;
      button.textContent = String(day);
      button.setAttribute('aria-label', formatDateLabel(iso));
      button.setAttribute('aria-pressed', String(selected));
      if (iso === today) button.setAttribute('aria-current', 'date');
      button.addEventListener('click', () => selectDate(iso));
      grid.append(button);
    }
    datePanel.append(grid);

    const footer = document.createElement('div');
    footer.className = 'picker-footer';
    const todayButton = document.createElement('button');
    todayButton.type = 'button';
    todayButton.className = 'picker-action';
    todayButton.textContent = 'Hari ini';
    todayButton.disabled = getDaySchedule(store, weekdayKeyForIso(today)).state === 'closed';
    todayButton.addEventListener('click', () => {
      if (!todayButton.disabled) selectDate(today);
    });
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'picker-action';
    closeButton.textContent = 'Tutup';
    closeButton.addEventListener('click', () => closeAll(true));
    footer.append(todayButton, closeButton);
    datePanel.append(footer);
  }

  function appendCustomTimeSection() {
    const wrap = document.createElement('div');
    wrap.className = 'picker-custom';

    const label = document.createElement('label');
    label.className = 'picker-custom-label';
    label.htmlFor = 'order-time-custom';
    label.textContent = 'Isi sendiri';

    const row = document.createElement('div');
    row.className = 'picker-custom-row';

    const input = document.createElement('input');
    input.id = 'order-time-custom';
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.placeholder = '09:30';
    input.maxLength = 5;
    input.className = 'picker-custom-input';
    input.value = timeInput.value || '';
    input.setAttribute('aria-label', 'Jam custom (HH:MM)');

    const apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'picker-action picker-custom-apply';
    apply.textContent = 'Pakai';

    const error = document.createElement('p');
    error.className = 'picker-custom-error';
    error.hidden = true;

    const submit = () => {
      const normalized = normalizeTimeInput(input.value);
      if (!normalized) {
        error.textContent = 'Format jam HH:MM, contoh 09.30.';
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.focus({ preventScroll: true });
        return;
      }
      error.hidden = true;
      input.removeAttribute('aria-invalid');
      selectTime(normalized);
    };

    apply.addEventListener('click', submit);
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      submit();
    });
    input.addEventListener('input', () => {
      if (error.hidden) return;
      error.hidden = true;
      input.removeAttribute('aria-invalid');
    });

    row.append(input, apply);
    wrap.append(label, row, error);
    timePanel.append(wrap);
  }

  function renderTimePanel() {
    timePanel.replaceChildren();
    const dateValue = dateInput.value;
    if (!dateValue) {
      const note = document.createElement('p');
      note.className = 'picker-note';
      note.textContent = 'Pilih tanggal terlebih dahulu.';
      timePanel.append(note);
      appendCustomTimeSection();
      return;
    }
    const schedule = checkSchedule(store, dateValue, '');
    const slots = getTimeSlots(dateValue, schedule.minTime, schedule.maxTime);
    if (slots.length === 0) {
      const note = document.createElement('p');
      note.className = 'picker-note';
      note.textContent = 'Tidak ada jam tersedia untuk tanggal ini.';
      timePanel.append(note);
      appendCustomTimeSection();
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'picker-slots';
    for (const slot of slots) {
      const selected = slot.value === timeInput.value;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'picker-slot';
      if (selected) button.classList.add('is-selected');
      button.textContent = slot.label;
      button.disabled = slot.disabled;
      button.setAttribute('aria-label', `Pilih jam ${slot.label} WIB`);
      button.setAttribute('aria-pressed', String(selected));
      button.addEventListener('click', () => selectTime(slot.value));
      grid.append(button);
    }
    timePanel.append(grid);
    appendCustomTimeSection();
  }

  function openDate() {
    if (openPanel === 'date') {
      closeAll();
      return;
    }
    closeAll();
    const today = todayInJakarta();
    const [todayYear, todayMonth] = today.split('-').map(Number);
    const source =
      dateInput.value && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.value)
        ? dateInput.value
        : today;
    const [year, month] = source.split('-').map(Number);
    viewYear = Number.isFinite(year) ? year : todayYear;
    viewMonth = Number.isFinite(month)
      ? Math.min(11, Math.max(0, month - 1))
      : todayMonth - 1;
    renderDatePanel();
    datePanel.hidden = false;
    openPanel = 'date';
    expand(dateTrigger, true);
    positionPanel(datePanel, dateTrigger);
    const target =
      datePanel.querySelector<HTMLButtonElement>('.picker-day.is-selected:not(:disabled)') ??
      datePanel.querySelector<HTMLButtonElement>('.picker-day:not(:disabled)');
    target?.focus({ preventScroll: true });
  }

  function openTime() {
    if (openPanel === 'time') {
      closeAll();
      return;
    }
    closeAll();
    renderTimePanel();
    timePanel.hidden = false;
    openPanel = 'time';
    expand(timeTrigger, true);
    positionPanel(timePanel, timeTrigger);
    const target =
      timePanel.querySelector<HTMLButtonElement>('.picker-slot.is-selected:not(:disabled)') ??
      timePanel.querySelector<HTMLButtonElement>('.picker-slot:not(:disabled)');
    if (target) {
      target.focus({ preventScroll: true });
    } else {
      timePanel.querySelector<HTMLInputElement>('.picker-custom-input')?.focus({ preventScroll: true });
    }
  }

  dateTrigger.addEventListener('click', openDate);
  timeTrigger.addEventListener('click', openTime);

  datePanel.addEventListener('keydown', (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (!keys.includes(event.key)) return;
    const buttons = [...datePanel.querySelectorAll<HTMLButtonElement>('.picker-day:not(:disabled)')];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index === -1) return;
    const delta =
      event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' ? -7 : 7;
    const next = buttons[index + delta];
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
  });

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!openPanel) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        datePanel.contains(target) ||
        timePanel.contains(target) ||
        dateTrigger.contains(target) ||
        timeTrigger.contains(target)
      ) {
        return;
      }
      closeAll();
    },
    true,
  );

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !openPanel) return;
    event.preventDefault();
    closeAll(true);
  });

  sync();

  return { sync };
}
