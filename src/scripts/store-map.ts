type MapConfig = { apiKey: string; mapId: string; lat: number; lng: number; label: string };

declare global {
  interface Window {
    google?: { maps?: { importLibrary?: (name: string) => Promise<Record<string, unknown>> } };
    gm_authFailure?: () => void;
  }
}

type MapState = 'idle' | 'loading' | 'ready' | 'error' | 'unavailable';
type MapConstructor = new (element: HTMLElement, options: Record<string, unknown>) => unknown;
type MarkerConstructor = new (options: Record<string, unknown>) => unknown;

const MAP_TOTAL = 3.4;
const MAP_ANCHOR = { x: 0.4785, y: 0.5447 };

let mapsPromise: Promise<void> | undefined;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readConfig(root: HTMLElement): MapConfig | undefined {
  const { mapKey, mapId, mapLat, mapLng, mapLabel } = root.dataset;
  if (!mapKey || !mapId || mapLat === undefined || mapLng === undefined) return undefined;
  const lat = Number(mapLat);
  const lng = Number(mapLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  return { apiKey: mapKey, mapId, lat, lng, label: mapLabel || "Rina's Bakery" };
}

function loadMaps(apiKey: string): Promise<void> {
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (!mapsPromise) {
    mapsPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&loading=async&libraries=marker`;
      script.async = true;
      script.dataset.storeMapApi = '';
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => {
        script.remove();
        reject(new Error('maps-load-failed'));
      }, { once: true });
      document.head.append(script);
    }).catch((error) => {
      mapsPromise = undefined;
      throw error;
    });
  }
  return mapsPromise;
}

function createPin(): HTMLElement {
  const pin = document.createElement('div');
  pin.setAttribute('aria-hidden', 'true');
  pin.style.cssText = 'display:flex;flex-direction:column;align-items:center;';

  const badge = document.createElement('span');
  badge.textContent = 'R';
  badge.style.cssText = [
    'display:grid',
    'place-items:center',
    'width:44px',
    'height:44px',
    'border-radius:999px',
    'background:#E59A38',
    'border:3px solid #FFFDF7',
    'color:#3A2213',
    'font:700 20px/1 "Fraunces Variable", Georgia, serif',
    'box-shadow:0 6px 14px rgba(74,46,27,0.35)',
  ].join(';');

  const tail = document.createElement('span');
  tail.style.cssText =
    'width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:13px solid #E59A38;margin-top:-2px;';

  pin.append(badge, tail);
  return pin;
}

async function createMap(root: HTMLElement, config: MapConfig): Promise<void> {
  const maps = window.google?.maps;
  if (!maps?.importLibrary) throw new Error('maps-unavailable');

  const [mapsLibrary, markerLibrary] = await Promise.all([
    maps.importLibrary('maps'),
    maps.importLibrary('marker'),
  ]);
  const MapCtor = mapsLibrary.Map as MapConstructor | undefined;
  const MarkerCtor = markerLibrary.AdvancedMarkerElement as MarkerConstructor | undefined;
  if (typeof MapCtor !== 'function' || typeof MarkerCtor !== 'function') throw new Error('maps-library-missing');

  const canvas = root.querySelector<HTMLElement>('[data-map-canvas]');
  if (!canvas) throw new Error('maps-canvas-missing');

  // Gaya warna merek diatur lewat Cloud Map ID karena Advanced Marker memerlukan map ID.
  const map = new MapCtor(canvas, {
    center: { lat: config.lat, lng: config.lng },
    zoom: 16,
    mapId: config.mapId,
    gestureHandling: 'cooperative',
    disableDefaultUI: true,
    zoomControl: true,
    clickableIcons: false,
  });

  new MarkerCtor({
    map,
    position: { lat: config.lat, lng: config.lng },
    title: config.label,
    content: createPin(),
  });
}

export function initStoreMap(root: HTMLElement): void {
  if (root.dataset.mapState !== 'idle') return;

  const config = readConfig(root);
  if (!config) {
    root.dataset.mapState = 'unavailable';
    return;
  }

  const status = root.querySelector<HTMLElement>('[data-map-status]');
  const setState = (state: MapState, message = '') => {
    root.dataset.mapState = state;
    if (status) status.textContent = message;
  };
  const showError = () => {
    if (root.dataset.mapState === 'error' || root.dataset.mapState === 'ready') return;
    setState('error', 'Peta gagal dimuat. Info lokasi lain di halaman ini tetap tersedia.');
  };
  window.gm_authFailure = showError;

  const load = async () => {
    setState('loading', 'Memuat peta...');
    try {
      await loadMaps(config.apiKey);
      await createMap(root, config);
      if (root.dataset.mapState !== 'error') setState('ready', '');
    } catch {
      showError();
    }
  };

  if (!('IntersectionObserver' in window)) {
    void load();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      void load();
    }
  }, { rootMargin: '240px 0px' });
  observer.observe(root);
}

type MapLineKind = 'water' | 'road' | 'building';

function prepareMapPaths(art: HTMLElement): void {
  const svg = art.querySelector<SVGSVGElement>('svg');
  if (!svg) return;

  const viewBox = svg.viewBox.baseVal;
  const width = viewBox?.width || Number(svg.getAttribute('width')) || 652;
  const height = viewBox?.height || Number(svg.getAttribute('height')) || 492;
  const anchorX = (viewBox?.x ?? 0) + width * MAP_ANCHOR.x;
  const anchorY = (viewBox?.y ?? 0) + height * MAP_ANCHOR.y;

  const items: { path: SVGPathElement; kind: MapLineKind; length: number; distance: number }[] = [];

  for (const path of Array.from(svg.querySelectorAll<SVGPathElement>('path'))) {
    const fill = path.getAttribute('fill');
    const stroke = path.getAttribute('stroke');
    if (!stroke) {
      if (fill === '#E59A38') path.dataset.mapGlow = '';
      continue;
    }
    if (fill === '#FFFDF7') continue;

    let kind: MapLineKind = 'road';
    if (fill && fill !== 'none') kind = 'building';
    else if (Number(path.getAttribute('stroke-width') || 0) >= 10) kind = 'water';

    const length = path.getTotalLength();
    if (!length) continue;

    let distance = Infinity;
    for (const ratio of [0, 0.25, 0.5, 0.75, 1]) {
      const point = path.getPointAtLength(length * ratio);
      distance = Math.min(distance, Math.hypot(point.x - anchorX, point.y - anchorY));
    }

    path.dataset.mapLine = '';
    if (kind === 'building') path.dataset.mapFill = '';
    items.push({ path, kind, length, distance });
  }

  if (items.length === 0) return;

  const maxDistance = Math.max(
    ...items.filter((item) => item.kind !== 'water').map((item) => item.distance),
    1,
  );

  for (const item of items) {
    let start: number;
    let duration: number;
    if (item.kind === 'water') {
      start = 0.2;
      duration = 2.2;
    } else if (item.kind === 'road') {
      start = (item.distance / maxDistance) * MAP_TOTAL * 0.55;
      duration = 0.35 + Math.min(1.1, item.length / 1300);
    } else {
      start = 0.25 + (item.distance / maxDistance) * MAP_TOTAL * 0.62;
      duration = 0.45;
    }
    item.path.style.setProperty('--map-len', `${item.length}px`);
    item.path.style.setProperty('--map-delay', `${start.toFixed(3)}s`);
    item.path.style.setProperty('--map-dur', `${duration.toFixed(3)}s`);
  }
}

export function initMapMotion(root: HTMLElement): void {
  const art = root.querySelector<HTMLElement>('[data-map-art]');
  if (!art || prefersReducedMotion()) return;

  try {
    prepareMapPaths(art);
  } catch {
    return;
  }
  root.classList.add('store-map--motion');

  const play = () => root.classList.add('is-drawing');
  if (!('IntersectionObserver' in window)) {
    play();
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      play();
    }
  }, { rootMargin: '0px 0px -28% 0px' });
  observer.observe(root);
}

export function initMapTilt(root: HTMLElement): void {
  const wrap = root.parentElement;
  if (!wrap || prefersReducedMotion()) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  let frame = 0;
  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;

  const step = () => {
    frame = 0;
    currentX += (targetX - currentX) * 0.18;
    currentY += (targetY - currentY) * 0.18;
    const settled = Math.abs(targetX - currentX) < 0.02 && Math.abs(targetY - currentY) < 0.02;
    if (settled) {
      currentX = targetX;
      currentY = targetY;
    }
    if (currentX === 0 && currentY === 0) {
      root.style.removeProperty('transform');
    } else {
      root.style.transform = `perspective(1400px) rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg)`;
    }
    if (!settled) frame = requestAnimationFrame(step);
  };

  const requestStep = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  wrap.addEventListener('pointermove', (event) => {
    if (root.dataset.mapState === 'ready') {
      if (targetX !== 0 || targetY !== 0) {
        targetX = 0;
        targetY = 0;
        requestStep();
      }
      return;
    }
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetY = ((event.clientX - rect.left) / rect.width - 0.5) * 9;
    targetX = -((event.clientY - rect.top) / rect.height - 0.5) * 7;
    requestStep();
  });

  wrap.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    requestStep();
  });
}
