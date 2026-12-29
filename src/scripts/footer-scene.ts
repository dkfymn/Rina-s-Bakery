import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import type { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import donutModelUrl from '../assets/models/donat_cokelatV2-v1.glb?url';
import kueLumpurModelUrl from '../assets/models/kue_lumpurV2-v2.glb?url';
import pastelModelUrl from '../assets/models/pastel-whole.glb?url';
import risolModelUrl from '../assets/models/RisolesV2-v5.glb?url';
import sosisSoloModelUrl from '../assets/models/lumpiaV2-v4.glb?url';

const MODEL_URLS: Record<string, string> = {
  donat: donutModelUrl,
  'kue-lumpur': kueLumpurModelUrl,
  pastel: pastelModelUrl,
  risol: risolModelUrl,
  'sosis-solo': sosisSoloModelUrl,
};

export type FooterDonutConfig = {
  model?: string;
  left: string;
  top: string;
  width: string;
  turn: number;
  from: string;
  duration: number;
  delay: number;
};

export type FooterSceneOptions = {
  canvas: HTMLCanvasElement;
  footer: HTMLElement;
  donuts: FooterDonutConfig[];
  onReady: () => void;
  onError: (reason?: string) => void;
};

type DonutItem = {
  cfg: FooterDonutConfig;
  index: number;
  group: Group;
  baseX: number;
  baseY: number;
  size: number;
  fromX: number;
  fromY: number;
  phase: number;
  bobSpeed: number;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  delay: number;
  duration: number;
};

const CAM_FOV_DEG = 35;
const CAM_Z = 8;
const INTRO_DURATION = 1.3;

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

function canUse3D(): boolean {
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
    const test = document.createElement('canvas');
    const gl = test.getContext('webgl2') || test.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function disposeMaterial(material: Material): void {
  const record = material as Material & Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value && typeof value === 'object' && 'isTexture' in value) {
      (value as Texture).dispose();
    }
  }
  material.dispose();
}

function disposeObjectTree(root: Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(disposeMaterial);
    } else if (mesh.material) {
      disposeMaterial(mesh.material);
    }
  });
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function easeOutBack(value: number): number {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(value - 1, 3) + c1 * Math.pow(value - 1, 2);
}

const parsePct = (value: string | number): number =>
  Number.parseFloat(String(value)) || 0;

export function createFooterScene(options: FooterSceneOptions) {
  const { canvas, footer, donuts, onReady, onError } = options;
  if (!donuts.length || !canUse3D()) {
    onError('3d-unavailable');
    return { dispose: () => {} };
  }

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
    return { dispose: () => {} };
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new Scene();
  const camera = new PerspectiveCamera(CAM_FOV_DEG, 1, 0.1, 50);
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);

  const keyLight = new DirectionalLight(0xfff4eb, 2.25);
  keyLight.position.set(-3, 5, 4);
  const rimLight = new DirectionalLight(0xffe6cc, 0.9);
  rimLight.position.set(3, 2.2, -3);
  const fillLight = new HemisphereLight(0xfff8ee, 0xe8c49e, 1.35);
  scene.add(keyLight, rimLight, fillLight);

  const host = canvas.parentElement ?? footer;
  let visibleWidth = 1;
  let visibleHeight = 1;
  let ready = false;
  let disposed = false;
  let visible = true;
  let introStart: number | null = null;
  let rafId = 0;
  let resizeObserver: ResizeObserver | null = null;
  let intersectionObserver: IntersectionObserver | null = null;

  const items: DonutItem[] = donuts.map((cfg, index) => {
    const group = new Group();
    scene.add(group);
    return {
      cfg,
      index,
      group,
      baseX: 0,
      baseY: 0,
      size: 1,
      fromX: 0,
      fromY: 0,
      phase: index * 1.35,
      bobSpeed: (Math.PI * 2) / Math.max(1.2, Number(cfg.duration) || 3.2),
      baseRotX: 0.5,
      baseRotY: (index % 2 ? 1 : -1) * (0.45 + (index % 3) * 0.08),
      baseRotZ: ((Number(cfg.turn) || 0) * Math.PI) / 180,
      delay: index * 0.09,
      duration: INTRO_DURATION,
    };
  });

  const layout = () => {
    if (disposed) return;
    const width = Math.max(1, host.clientWidth || footer.clientWidth || 1);
    const height = Math.max(1, host.clientHeight || footer.clientHeight || 1);
    const maxDpr = window.innerWidth < 768 ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const vFov = (CAM_FOV_DEG * Math.PI) / 180;
    visibleHeight = 2 * CAM_Z * Math.tan(vFov / 2);
    visibleWidth = visibleHeight * camera.aspect;

    for (const item of items) {
      const left = parsePct(item.cfg.left);
      const top = parsePct(item.cfg.top);
      const widthPct = parsePct(item.cfg.width);
      const heightPct = widthPct * camera.aspect;
      item.size = (widthPct / 100) * visibleWidth;
      item.baseX = ((left + widthPct / 2) / 100 - 0.5) * visibleWidth;
      item.baseY = (0.5 - (top + heightPct / 2) / 100) * visibleHeight;
      const [fromX = '0', fromY = '0'] = String(item.cfg.from ?? '')
        .split(',')
        .map((part) => part.trim());
      item.fromX = (Number(fromX) || 0) * visibleWidth;
      item.fromY = (Number(fromY) || 0) * visibleHeight;
    }
  };

  const render = (nowMs: number) => {
    rafId = 0;
    if (disposed || !ready || !visible || document.hidden) return;

    const time = nowMs / 1000;
    const rect = footer.getBoundingClientRect();
    const viewport = window.innerHeight || 1;
    const enter = clamp((viewport - rect.top) / Math.max(rect.height, 1));

    if (introStart === null && rect.top < viewport * 0.72) {
      introStart = time;
    }
    const sinceIntro = introStart === null ? 0 : time - introStart;

    for (const item of items) {
      const progress =
        introStart === null
          ? 0
          : clamp((sinceIntro - item.delay) / item.duration);
      const eased =
        progress <= 0 ? 0 : progress >= 1 ? 1 : easeOutBack(progress);
      const parallax =
        (1 - enter) * (0.18 + (item.index % 3) * 0.14) * item.size;
      const bob =
        Math.sin(time * item.bobSpeed + item.phase) * item.size * 0.065;
      const x = item.baseX + item.fromX * (1 - eased);
      const y = item.baseY + item.fromY * (1 - eased) - parallax + bob;
      const scale =
        introStart === null ? 0 : item.size * (0.4 + 0.6 * eased);

      item.group.position.set(x, y, 0);
      item.group.rotation.set(
        item.baseRotX,
        item.baseRotY + Math.sin(time * 0.45 + item.phase) * 0.35,
        item.baseRotZ +
          (((item.index % 2 ? 200 : -200) * (1 - eased) * Math.PI) / 180),
      );
      item.group.scale.setScalar(Math.max(0.0001, scale));
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(render);
  };

  const requestRender = () => {
    if (
      disposed ||
      !ready ||
      !visible ||
      document.hidden ||
      rafId ||
      typeof window.requestAnimationFrame !== 'function'
    ) {
      return;
    }
    rafId = window.requestAnimationFrame(render);
  };

  const handleVisibility = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      requestRender();
    }
  };

  const handleResize = () => {
    layout();
    requestRender();
  };

  const resize = handleResize;

  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('resize', handleResize);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(host);
  }
  if ('IntersectionObserver' in window) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) requestRender();
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(footer);
  }

  const loadModelTemplate = async (
    loader: GLTFLoader,
    url: string,
  ): Promise<Group> => {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;
    const box = new Box3().setFromObject(root);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const norm = 1 / maxDim;
    root.scale.setScalar(norm);
    root.position.set(
      -center.x * norm,
      -center.y * norm,
      -center.z * norm,
    );
    const template = new Group();
    template.add(root);
    return template;
  };

  void getGltfLoader()
    .then(async (loader) => {
      if (disposed) return;
      const keys = Array.from(
        new Set(items.map((item) => item.cfg.model ?? 'donat')),
      );
      const templates = new Map<string, Group>();
      await Promise.all(
        keys.map(async (key) => {
          const template = await loadModelTemplate(
            loader,
            MODEL_URLS[key] ?? donutModelUrl,
          );
          templates.set(key, template);
        }),
      );
      if (disposed) {
        for (const template of templates.values()) {
          disposeObjectTree(template);
        }
        return;
      }

      for (const item of items) {
        const key = item.cfg.model ?? 'donat';
        const template = templates.get(key) ?? templates.get('donat');
        if (template) {
          item.group.add(template.clone(true));
        }
      }

      ready = true;
      layout();
      onReady();
      requestRender();
    })
    .catch(() => {
      if (!disposed) onError('loader-failed');
    });

  layout();

  return {
    dispose: () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      for (const item of items) {
        disposeObjectTree(item.group);
      }
      renderer.dispose();
    },
  };
}
