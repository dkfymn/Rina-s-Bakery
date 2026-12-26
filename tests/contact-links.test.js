import { expect, test } from 'bun:test';
import {
  directionsUrl,
  getMapConfig,
  mapsLink,
  safeSocialLinks,
  telHref,
  whatsappUrl,
} from '../src/lib/contact-links';

test('whatsapp and phone links only use confirmed values', () => {
  expect(whatsappUrl(null)).toBeUndefined();
  expect(whatsappUrl('')).toBeUndefined();
  expect(whatsappUrl('0812')).toBeUndefined();
  expect(whatsappUrl('628123456789')).toBe('https://wa.me/628123456789');

  expect(telHref(null)).toBeUndefined();
  expect(telHref('bukan-nomor')).toBeUndefined();
  expect(telHref('+628123456789')).toBe('tel:+628123456789');
  expect(telHref('628123456789')).toBe('tel:+628123456789');
});

test('directions prefer valid coordinates, fall back to address, never guess', () => {
  expect(directionsUrl({ map: { lat: null, lng: null }, address: null })).toBeUndefined();
  expect(directionsUrl({ map: { lat: null, lng: null }, address: '   ' })).toBeUndefined();
  expect(directionsUrl({ map: { lat: null, lng: null }, address: 'Jl. Raya Tulungagung' })).toBe(
    'https://www.google.com/maps/dir/?api=1&destination=Jl.%20Raya%20Tulungagung',
  );
  expect(directionsUrl({ map: { lat: -8.065, lng: 111.902 }, address: 'Jl. Lain' })).toBe(
    'https://www.google.com/maps/dir/?api=1&destination=-8.065,111.902',
  );
  expect(directionsUrl({ map: { lat: 999, lng: 111 }, address: null })).toBeUndefined();
});

test('map config requires key, map ID, and valid coordinates', () => {
  const map = { lat: -8.065, lng: 111.902, mapId: 'map-id' };
  expect(getMapConfig(map, undefined)).toBeUndefined();
  expect(getMapConfig(map, '   ')).toBeUndefined();
  expect(getMapConfig({ ...map, mapId: null }, 'key')).toBeUndefined();
  expect(getMapConfig({ ...map, mapId: '  ' }, 'key')).toBeUndefined();
  expect(getMapConfig({ lat: null, lng: 111, mapId: 'map-id' }, 'key')).toBeUndefined();
  expect(getMapConfig({ lat: 999, lng: 111, mapId: 'map-id' }, 'key')).toBeUndefined();
  expect(getMapConfig(map, 'key')).toEqual({ apiKey: 'key', mapId: 'map-id', lat: -8.065, lng: 111.902 });
});

test('social links only accept non-empty https URLs', () => {
  expect(safeSocialLinks([
    { label: 'Instagram', url: 'https://instagram.com/rina' },
    { label: 'HTTP', url: 'http://example.com' },
    { label: 'XSS', url: 'javascript:alert(1)' },
    { label: '   ', url: 'https://example.com' },
    { label: 'Rusak', url: 'bukan url' },
  ])).toEqual([{ label: 'Instagram', url: 'https://instagram.com/rina' }]);
});

test('maps link prefers a validated place URL, then coordinates, then address', () => {
  expect(mapsLink({ map: { lat: null, lng: null, placeUrl: null }, address: null })).toBeUndefined();
  expect(mapsLink({
    map: { lat: null, lng: null, placeUrl: 'https://evil.example/maps/x' },
    address: 'Jl. Raya',
  })).toBe('https://www.google.com/maps/search/?api=1&query=Jl.%20Raya');
  expect(mapsLink({
    map: { lat: -8.0612821, lng: 111.8738753, placeUrl: 'https://www.google.com/maps/place/Bu+RINA' },
    address: null,
  })).toBe('https://www.google.com/maps/place/Bu+RINA');
  expect(mapsLink({
    map: { lat: -8.0612821, lng: 111.8738753, placeUrl: null },
    address: null,
  })).toBe('https://www.google.com/maps/search/?api=1&query=-8.0612821,111.8738753');
});
