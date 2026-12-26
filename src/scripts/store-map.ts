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

let mapsPromise: Promise<void> | undefined;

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
