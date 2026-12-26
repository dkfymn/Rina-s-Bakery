import type { StoreInfo } from '../data/store';

const WA_DIGITS = /^[1-9]\d{7,14}$/;
const PHONE = /^\+?[1-9]\d{7,14}$/;
const GOOGLE_MAPS_HOSTS = new Set(['google.com', 'www.google.com', 'maps.google.com']);

export function whatsappUrl(value: string | null): string | undefined {
  const digits = value?.trim();
  if (!digits || !WA_DIGITS.test(digits)) return undefined;
  return `https://wa.me/${digits}`;
}

export function telHref(value: string | null): string | undefined {
  const phone = value?.trim();
  if (!phone || !PHONE.test(phone)) return undefined;
  return `tel:${phone.startsWith('+') ? phone : `+${phone}`}`;
}

function validCoordinates(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function directionsUrl(store: {
  address: string | null;
  map: { lat: number | null; lng: number | null };
}): string | undefined {
  const { lat, lng } = store.map;
  if (lat !== null && lng !== null && validCoordinates(lat, lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const address = store.address?.trim();
  if (!address) return undefined;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function mapsLink(store: {
  address: string | null;
  map: { lat: number | null; lng: number | null; placeUrl?: string | null };
}): string | undefined {
  const placeUrl = store.map.placeUrl?.trim();
  if (placeUrl) {
    try {
      const parsed = new URL(placeUrl);
      if (
        parsed.protocol === 'https:' &&
        GOOGLE_MAPS_HOSTS.has(parsed.hostname) &&
        parsed.pathname.startsWith('/maps')
      ) {
        return parsed.href;
      }
    } catch {
      // URL tempat yang tidak valid diabaikan.
    }
  }
  const { lat, lng } = store.map;
  if (lat !== null && lng !== null && validCoordinates(lat, lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }
  const address = store.address?.trim();
  if (!address) return undefined;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export type MapConfig = { apiKey: string; mapId: string; lat: number; lng: number };

export function getMapConfig(map: StoreInfo['map'], apiKey: string | undefined): MapConfig | undefined {
  const key = apiKey?.trim();
  const mapId = map.mapId?.trim();
  if (!key || !mapId || map.lat === null || map.lng === null) return undefined;
  if (!validCoordinates(map.lat, map.lng)) return undefined;
  return { apiKey: key, mapId, lat: map.lat, lng: map.lng };
}

export function safeSocialLinks(links: StoreInfo['socialLinks']): { label: string; url: string }[] {
  const safe: { label: string; url: string }[] = [];
  for (const link of links) {
    const label = link.label.trim();
    if (!label) continue;
    try {
      const parsed = new URL(link.url);
      if (parsed.protocol === 'https:') safe.push({ label, url: parsed.href });
    } catch {
      // URL yang tidak valid diabaikan.
    }
  }
  return safe;
}
