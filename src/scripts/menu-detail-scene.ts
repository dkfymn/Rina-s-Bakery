/**
 * Viewer 3D lazy berbasis Three.js untuk dialog detail produk Rina's Bakery.
 *
 * Modul ini hanya diimpor dinamis (`import('./menu-detail-scene')`) saat dialog dibuka,
 * sehingga tidak menambah ukuran bundle awal katalog maupun memblokir LCP hero.
 */

import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  Vector3,
  WebGLRenderer,
  type Material,
  type Mesh,
  type Object3D,
  type Texture,
} from 'three';
import type { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type DetailLoadProgress = {
  loaded: number;
  total: number;
  computable: boolean;
};

export type DetailSceneOptions = {
  canvas: HTMLCanvasElement;
  modelUrl: string;
  onProgress: (info: DetailLoadProgress) => void;
  onReady: () => void;
  onError: (reason: string) => void;
};

export type DetailSceneController = {
  setProgress: (progress: number) => void;
  triggerSpin: () => void;
  resize: () => void;
  dispose: () => void;
};

const LOAD_TIMEOUT_MS = 12000;
const SCROLL_ROT_ARC = Math.PI * 1.35;
const LERP_ALPHA = 0.12;
const SETTLE_EPSILON = 0.0005;
const CAM_FOV_DEG = 34;
const CAM_ELEV_RATIO = 0.3;
const ZOOM_SCROLL_DELTA = 0.11;

let sharedLoader: GLTFLoader | null = null;
let sharedDracoLoader: DRACOLoader | null = null;

async function getGltfLoader(): Promise<GLTFLoader> {
  if (!sharedLoader) {
    const [{ DRACOLoader }, { GLTFLoader }] = await Promise.all([
      import('three/addons/loaders/DRACOLoader.js'),
      import('three/addons/loaders/GLTFLoader.js'),
    ]);
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/');
    sharedLoader = new GLTFLoader();
    sharedLoader.setDRACOLoader(sharedDracoLoader);
  }
  return sharedLoader;
}

/** Mengecek apakah perangkat aman menjalankan viewer 3D interaktif. */
export function canUse3D(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  const nav = navigator as Navigator & { deviceMemory?: number };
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

function disposeMaterial(material: Material): void {
  const matRecord = material as Material & Record<string, unknown>;
  for (const value of Object.values(matRecord)) {
    if (value && typeof value === 'object' && 'isTexture' in value) {
      (value as Texture).dispose();
    }
  }
  material.dispose();
}

function disposeObjectTree(root: Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) {
      return;
    }
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(disposeMaterial);
    } else if (mesh.material) {
      disposeMaterial(mesh.material);
    }
  });
}

function computeScrollYaw(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return p * SCROLL_ROT_ARC;
}

export function createDetailScene(
  options: DetailSceneOptions,
): DetailSceneController {
  const { canvas, modelUrl, onProgress, onReady, onError } = options;

  let disposed = false;
  let ready = false;
  let failed = false;
  let rafId = 0;
  let timeoutId = 0;
  let resizeObserver: ResizeObserver | null = null;
  let modelRoot: Object3D | null = null;

  let targetProgress = 0;
  let currentProgress = 0;
  let spinBonus = 0;
  let spinTarget = 0;
  let baseCamDist = 2.6;
  let modelSize = new Vector3(1, 1, 1);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'default',
    });
  } catch {
    onError('webgl-init-failed');
    return {
      setProgress: () => {},
      triggerSpin: () => {},
      resize: () => {},
      dispose: () => {},
    };
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const camera = new PerspectiveCamera(CAM_FOV_DEG, 1, 0.1, 30);
  camera.position.set(0, baseCamDist * CAM_ELEV_RATIO, baseCamDist);
  camera.lookAt(0, 0, 0);

  const keyLight = new DirectionalLight(0xfff4eb, 2.45);
  keyLight.position.set(-3, 5, 4);
  const rimLight = new DirectionalLight(0xffe6cc, 0.95);
  rimLight.position.set(3, 2.2, -3);
  const fillLight = new HemisphereLight(0xfff8ee, 0xe8c49e, 1.45);
  scene.add(keyLight, rimLight, fillLight);

  const pivot = new Group();
  scene.add(pivot);

  const updateCameraFit = () => {
    const vFovRad = (CAM_FOV_DEG * Math.PI) / 180;
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * Math.max(0.4, camera.aspect));
    const horizHalf = Math.hypot(modelSize.x, modelSize.z) * 0.5;
    const vertHalf = modelSize.y * 0.5 + horizHalf * 0.18;
    const fitX = (horizHalf / Math.tan(hFovRad / 2)) * 1.06;
    const fitY = (vertHalf / Math.tan(vFovRad / 2)) * 1.08;
    baseCamDist = Math.max(fitX, fitY, 1.45);
  };

  const applyCameraPose = (progress: number) => {
    const zoomFactor = 1 - progress * ZOOM_SCROLL_DELTA;
    const dist = baseCamDist * zoomFactor;
    const elev = CAM_ELEV_RATIO + progress * 0.1;
    camera.position.set(0, dist * elev, dist * 0.96);
    camera.lookAt(0, 0, 0);
  };

  const resize = () => {
    if (disposed) {
      return;
    }
    const width = Math.max(1, canvas.clientWidth || canvas.parentElement?.clientWidth || 320);
    const height = Math.max(1, canvas.clientHeight || canvas.parentElement?.clientHeight || 320);
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    updateCameraFit();
    if (ready) {
      applyCameraPose(currentProgress);
      renderer.render(scene, camera);
    }
  };

  const renderFrame = () => {
    rafId = 0;
    if (disposed || !ready || document.hidden) {
      return;
    }

    const dProg = targetProgress - currentProgress;
    const dSpin = spinTarget - spinBonus;

    const scrollSettled = Math.abs(dProg) < SETTLE_EPSILON;
    const spinSettled = Math.abs(dSpin) < 0.002;

    currentProgress = scrollSettled
      ? targetProgress
      : currentProgress + dProg * LERP_ALPHA;
    spinBonus = spinSettled ? spinTarget : spinBonus + dSpin * 0.1;

    pivot.rotation.set(0, computeScrollYaw(currentProgress) + spinBonus, 0);
    applyCameraPose(currentProgress);
    renderer.render(scene, camera);

    if (!scrollSettled || !spinSettled) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  const scheduleRender = () => {
    if (!disposed && ready && !document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  const setProgress = (progress: number) => {
    targetProgress = Math.min(1, Math.max(0, progress));
    scheduleRender();
  };

  const triggerSpin = () => {
    if (disposed || !ready) {
      return;
    }
    spinTarget += Math.PI * 2;
    scheduleRender();
  };

  const failOnce = (reason: string) => {
    if (disposed || failed || ready) {
      return;
    }
    failed = true;
    window.clearTimeout(timeoutId);
    onError(reason);
  };

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    if (!disposed && !failed) {
      failed = true;
      ready = false;
      window.clearTimeout(timeoutId);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      onError('webgl-context-lost');
    }
  };

  const handleVisibility = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      scheduleRender();
    }
  };

  canvas.addEventListener('webglcontextlost', handleContextLost);
  document.addEventListener('visibilitychange', handleVisibility);

  if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas.parentElement);
  }

  resize();

  timeoutId = window.setTimeout(() => {
    failOnce('model-load-timeout');
  }, LOAD_TIMEOUT_MS);

  void getGltfLoader().then(loader => {
    if (disposed || failed) return;
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed || failed) {
          disposeObjectTree(gltf.scene);
          return;
        }

        window.clearTimeout(timeoutId);
        const root = gltf.scene;
        modelRoot = root;

        const box = new Box3().setFromObject(root);
        const size = new Vector3();
        const center = new Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1 / maxDim;
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale,
        );
        modelSize = size.clone().multiplyScalar(scale);

        pivot.add(root);
        ready = true;
        currentProgress = targetProgress;
        resize();
        pivot.rotation.set(0, computeScrollYaw(currentProgress), 0);
        applyCameraPose(currentProgress);
        renderer.render(scene, camera);
        onReady();
      },
      (event) => {
        if (disposed || failed || ready) {
          return;
        }
        onProgress({
          loaded: event.loaded ?? 0,
          total: event.total ?? 0,
          computable: Boolean(event.lengthComputable && event.total > 0),
        });
      },
      () => {
        failOnce('model-load-failed');
      },
    );
  }).catch(() => failOnce('model-load-failed'));

  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    ready = false;
    window.clearTimeout(timeoutId);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    canvas.removeEventListener('webglcontextlost', handleContextLost);
    document.removeEventListener('visibilitychange', handleVisibility);

    if (modelRoot) {
      pivot.remove(modelRoot);
      disposeObjectTree(modelRoot);
      modelRoot = null;
    }
    scene.clear();
    renderer.dispose();
  };

  return { setProgress, triggerSpin, resize, dispose };
}
