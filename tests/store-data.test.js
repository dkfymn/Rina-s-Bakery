import { expect, test } from 'bun:test';
import { store } from '../src/data/store';
import {
  safeSocialLinks,
  telHref,
  whatsappUrl,
} from '../src/lib/contact-links';
import {
  formatDaySchedule,
  getDaySchedule,
  weekdays,
} from '../src/lib/opening-hours';

test('confirmed store data fills address, WhatsApp, and social accounts', () => {
  expect(store.address).toBe(
    'Dsn. Bebekan, Ds. Balerejo, Kec. Kauman, Kab. Tulungagung',
  );
  expect(whatsappUrl(store.whatsappE164)).toBe('https://wa.me/6281331770225');
  expect(telHref(store.phoneE164)).toBeUndefined();
  expect(safeSocialLinks(store.socialLinks)).toEqual([
    {
      label: 'Instagram',
      url: 'https://www.instagram.com/rina.suryanti.58?avpt=MWE4ejVpMXdscWVzMQ==',
    },
    {
      label: 'Facebook',
      url: 'https://www.facebook.com/share/1ANorDXXeG/',
    },
  ]);
});

test('store opens 08:00-16:00 every day with no confirmed closed days', () => {
  expect(store.closedDays).toEqual([]);
  for (const day of weekdays) {
    const schedule = getDaySchedule(store, day);
    expect(schedule).toEqual({ state: 'open', open: '08:00', close: '16:00' });
    expect(formatDaySchedule(schedule)).toBe('08:00 - 16:00');
  }
});
