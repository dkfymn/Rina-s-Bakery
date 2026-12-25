import { Mesh, OrthographicCamera, Scene, Texture, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function createStage(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, url: string) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(url);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  scene.add(model);
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 20);
  camera.position.z = 5;

  function resize(limit = 1.5) {
    const width = canvas.clientWidth;
    const height = Math.max(canvas.clientHeight, 1);
    renderer.setPixelRatio(Math.min(devicePixelRatio, limit));
    renderer.setSize(width, height, false);
    camera.right = width / height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }

  function dispose() {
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
  }

  return { scene, model, camera, resize, dispose, render: () => renderer.render(scene, camera) };
}
