import {
  InstancedMesh, MathUtils, Mesh, PerspectiveCamera, PlaneGeometry, Scene,
  ShaderMaterial, Texture, WebGLRenderer, WebGLRenderTarget,
} from 'three';

export async function createStage(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, url: string, backgroundResolution = 1) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.loadAsync(url);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  // Linear upsampling softens only the distant layer, including its outline.
  const distant = new WebGLRenderTarget(1, 1, { samples: 2 });
  // The filtered edge pixels are premultiplied. Convert their colour to sRGB
  // before reapplying alpha, otherwise a light fringe appears over dark text.
  const backdrop = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { image: { value: distant.texture } },
    depthWrite: false,
    vertexShader: `
      varying vec2 coords;
      void main() {
        coords = uv;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: `
      varying vec2 coords;
      uniform sampler2D image;
      void main() {
        vec4 pixel = texture2D(image, coords);
        if (pixel.a == 0.) discard;
        gl_FragColor = vec4(pixel.rgb / pixel.a, pixel.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= pixel.a;
      }`,
  }));
  backdrop.frustumCulled = false;
  scene.add(backdrop);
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
    distant.setSize(Math.max(1, Math.round(canvas.width * backgroundResolution)),
      Math.max(1, Math.round(canvas.height * backgroundResolution)));
    // The canvas covers the hero, but the pastry stays centred in its food frame.
    const frame = Math.max(1, frameHeight);
    camera.setViewOffset(width, frame, 0, -frameTop, width, height);
  }

  function render(soften = false) {
    backdrop.visible = soften;
    if (soften) {
      camera.layers.set(1);
      renderer.setRenderTarget(distant);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.set(0);
    } else {
      camera.layers.enable(1);
    }
    renderer.render(scene, camera);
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
    distant.dispose();
    renderer.dispose();
  }

  return { scene, model, camera, resize, dispose, render };
}
