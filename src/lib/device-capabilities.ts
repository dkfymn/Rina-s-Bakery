/**
 * Pengecekan kapabilitas perangkat ringan tanpa import Three.js agar bisa
 * dipanggil sebelum modul 3D dimuat (menghemat unduhan chunk WebGL).
 */
export function canUse3D(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) {
    return false;
  }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
    return false;
  }
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) {
    return false;
  }

  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      return false;
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}
