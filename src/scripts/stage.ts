import { InstancedMesh, MathUtils, Mesh, PerspectiveCamera, Scene, Texture, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function createStage(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, url: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(url);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  scene.add(model);
  // Keep the pastry plane two world units high while allowing real depth parallax.
  const distance = 5;
  const camera = new PerspectiveCamera(MathUtils.radToDeg(2 * Math.atan(1 / distance)), 1, .1, 20);
  camera.position.z = distance;

  function resize(limit: number, frameHeight: number, frameTop: number) {
    const width = canvas.clientWidth;
    const height = Math.max(canvas.clientHeight, 1);
    renderer.setPixelRatio(Math.min(devicePixelRatio, limit, Math.sqrt(2_000_000 / (width * height))));
    renderer.setSize(width, height, false);
    // The canvas covers the hero, but the pastry stays centred in its food frame.
    const frame = Math.max(1, frameHeight);
    camera.setViewOffset(width, frame, 0, -frameTop, width, height);
  }

  function dispose() {
    scene.traverse(node => {
      if (!(node instanceof Mesh)) return;
      if (node instanceof InstancedMesh) node.dispose();
      node.geometry.dispose();
      for (const material of [node.material].flat()) {
        for (const value of Object.values(material)) {
          if (value instanceof Texture) value.dispose();
        }
        material.dispose();
      }
    });
    renderer.dispose();
  }

  return { scene, model, camera, resize, dispose, render: () => renderer.render(scene, camera) };
}
