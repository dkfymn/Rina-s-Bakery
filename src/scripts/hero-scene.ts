import { AmbientLight, DirectionalLight, Group, Mesh, OrthographicCamera, Scene, Texture, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import model from '../assets/models/hero.glb?url';

export async function createScene(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, fallback: () => void) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.8, 1.8, 1.5, -1.5, .1, 20);
  camera.position.z = 5;
  const sun = new DirectionalLight(0xfff4df, 2.4);
  sun.position.set(-3, 5, 4);
  scene.add(sun, new AmbientLight(0xffffff, 1.7));

  // Wrap each quantized mesh to preserve the scale and offset baked into its node.
  function place(name: string, x: number, y: number, angle: number, scale = 1, tilt = 0) {
    const group = new Group();
    group.add(gltf.scene.getObjectByName(name)!);
    group.position.set(x, y, 0);
    group.rotation.z = angle;
    group.scale.setScalar(scale);
    scene.add(group);
    return { group, x, y, angle, tilt };
  }
  const left = place('pastel-left', -.19, -.12, .18, 1.12);
  const right = place('pastel-right', .19, .13, .18, 1.12);
  left.group.rotation.y = -.52;
  right.group.rotation.y = .52;
  const ingredients = [
    place('wortel', -1.35, -.45, .6),
    place('seledri', -.62, .93, -.65, 1.4),
    place('kentang', .18, -.97, .45),
    place('daun-bawang', 1.33, .62, -.45, 1.35, 1),
    place('telur', .93, -.65, -.4, 1.25),
  ];

  let x = 0, y = 0, targetX = 0, targetY = 0;
  let frame = 0, last = 0, slow = 0;
  let listeners: AbortController | undefined;

  function draw(time: number) {
    frame = 0;
    if (last && time - last > 55) slow++;
    else slow = 0;
    if (slow >= 8) return fallback();
    last = time;
    x += (targetX - x) * .13;
    y += (targetY - y) * .13;
    ingredients.forEach(({ group, x: baseX, y: baseY, angle, tilt }, i) => {
      const depth = i % 2 ? -.12 : .15;
      group.position.set(baseX + x * depth, baseY + y * depth, 0);
      group.rotation.set(tilt + y * depth, x * depth, angle + (x + y) * depth * 2);
    });
    try {
      renderer.render(scene, camera);
    } catch {
      return fallback();
    }
    if (canvas.dataset.ready === undefined) canvas.dataset.ready = '';
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .005) requestDraw();
    else last = 0;
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    requestDraw();
  }

  function scroll() {
    targetY = Math.min(1, window.scrollY / canvas.clientHeight);
    targetX = 0;
    requestDraw();
  }

  function pointer(event: PointerEvent) {
    targetX = 2 * event.clientX / innerWidth - 1;
    targetY = 1 - 2 * event.clientY / innerHeight;
    requestDraw();
  }

  function pause() {
    listeners?.abort();
    listeners = undefined;
    cancelAnimationFrame(frame);
    frame = last = slow = 0;
  }

  return {
    play() {
      if (listeners) return;
      listeners = new AbortController();
      const options = { signal: listeners.signal, passive: true };
      window.addEventListener('resize', resize, options);
      window.addEventListener('scroll', scroll, options);
      window.addEventListener('pointerdown', pointer, options);
      window.addEventListener('pointermove', pointer, options);
      window.addEventListener('pointercancel', scroll, options);
      resize();
      scroll();
    },
    pause,
    dispose() {
      pause();
      scene.traverse(node => {
        if (!(node instanceof Mesh)) return;
        node.geometry.dispose();
        for (const material of [node.material].flat()) {
          for (const value of Object.values(material)) {
            if (value instanceof Texture) value.dispose();
          }
          material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
