import {
  DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, MeshStandardMaterial,
  Object3D, OctahedronGeometry, OrthographicCamera, Scene, SphereGeometry, Texture, WebGLRenderer,
} from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import modelUrl from '../assets/models/donat-process.glb?url';
import {
  interval, processCameraZoom, processDonutRotation, processDonutScale, processPose,
  smooth, titleCharProgress,
} from './process-motion';

gsap.registerPlugin(ScrollTrigger);

function createGlaze(mesh: Mesh) {
  const spread = { value: 0 };
  const material = mesh.material as MeshStandardMaterial;
  // Even the Basis covers most of the bread. Reveal it from the crown towards
  // both lips. Periodic waves meet across the seam at U = 0 and U = 1.
  material.onBeforeCompile = shader => {
    shader.uniforms.spread = spread;
    shader.fragmentShader = 'uniform float spread;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
      float angle = vMapUv.x * 6.2831853;
      float crown = .48 + .045 * sin(angle * 3.) + .025 * cos(angle * 7.);
      float edge = abs(vMapUv.y - crown) + .035 * sin(angle * 5. + vMapUv.y * 3.)
                   + .018 * sin(angle * 11.) + .07 * cos(angle);
      float gap = mix(-.15, .75, spread) - edge;
      if (gap < 0.) discard;
      #include <map_fragment>
      diffuseColor.rgb *= .75 + .25 * smoothstep(0., .03, gap);
    `);
  };
  return (amount: number) => {
    mesh.visible = amount > 0;
    mesh.morphTargetInfluences![mesh.morphTargetDictionary!.GlazeSpread] = amount;
    spread.value = amount;
  };
}

function createDroplets(donut: Object3D) {
  // Chocolate drops fall and splat before the existing glaze shader spreads them.
  const specs = [
    { angle: .35, radius: .44, size: .058, delay: 0, height: 1.02 },
    { angle: 1.55, radius: .62, size: .046, delay: .1, height: .94 },
    { angle: 2.7, radius: .37, size: .052, delay: .22, height: 1.08 },
    { angle: 3.85, radius: .58, size: .042, delay: .34, height: .98 },
    { angle: 4.95, radius: .49, size: .055, delay: .47, height: 1.04 },
    { angle: 5.9, radius: .67, size: .04, delay: .6, height: .92 },
    { angle: 1.05, radius: .54, size: .048, delay: .74, height: 1 },
  ];
  const mesh = new InstancedMesh(
    new SphereGeometry(1, 14, 10),
    new MeshStandardMaterial({ color: 0x4f2a1e, roughness: .3, metalness: .03 }),
    specs.length,
  );
  mesh.frustumCulled = false;
  donut.add(mesh);
  const item = new Object3D();
  return (drops: number, glaze: number) => {
    mesh.visible = drops > 0 && glaze < 1;
    if (!mesh.visible) return;
    specs.forEach((spec, i) => {
      const start = spec.delay * .38;
      const local = interval(drops, start, start + .61);
      const x = Math.cos(spec.angle) * spec.radius;
      const z = Math.sin(spec.angle) * spec.radius;
      const landingY = .455 - .05 * Math.max(0, spec.radius - .5);
      item.position.set(x, landingY, z);
      item.rotation.set(0, 0, 0);
      if (local <= 0) {
        item.scale.setScalar(0);
      } else if (local < .72) {
        const fall = local / .72;
        const stretch = 1 - fall;
        item.position.y = landingY + spec.height * (1 - fall * fall);
        const side = spec.size * (1 - .18 * stretch);
        item.scale.set(side, spec.size * (1 + .85 * stretch), side);
      } else {
        const splat = smooth(interval(local, .72, 1));
        const melt = interval(glaze, .18 + spec.delay * .12, .62 + spec.delay * .12);
        const remain = 1 - melt;
        item.position.y = landingY - .004;
        item.scale.set(
          spec.size * (1 + .38 * splat) * remain,
          spec.size * (1 - .52 * splat) * remain,
          spec.size * (1 + .38 * splat) * remain,
        );
      }
      item.updateMatrix();
      mesh.setMatrixAt(i, item.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function createSprinkles(group: Object3D) {
  // The exporter shares one geometry and material per colour. Keep the
  // original local transforms as landing poses, batch each colour once.
  const batches = new Map<Mesh['geometry'], Mesh[]>();
  for (const node of group.children) {
    if (!(node instanceof Mesh)) continue;
    const batch = batches.get(node.geometry) ?? [];
    batch.push(node);
    batches.set(node.geometry, batch);
  }
  group.clear();
  const drops = Array.from(batches, ([geometry, nodes]) => {
    const mesh = new InstancedMesh(geometry, nodes[0].material, nodes.length);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, nodes };
  });
  const item = new Object3D();
  return (progress: number) => {
    group.visible = progress > 0;
    if (!group.visible) return;
    for (const { mesh, nodes } of drops) {
      nodes.forEach((node, i) => {
        const seed = Number(node.name.slice(-3));
        const delay = (seed * .618034 % 1) * .6;
        const t = interval(progress, delay, delay + .3);
        const bounce = Math.sin(Math.PI * interval(progress, delay + .3, delay + .39));
        item.position.copy(node.position);
        item.position.y += (1 - t * t) * (1.2 + .3 * Math.sin(seed)) + .048 * bounce;
        item.position.x += (1 - t) * .36 * Math.cos(seed);
        item.quaternion.copy(node.quaternion);
        item.rotateZ((1 - t) * (seed % 2 ? -5 : 4));
        item.scale.copy(node.scale).multiplyScalar(interval(t, 0, .22));
        item.updateMatrix();
        mesh.setMatrixAt(i, item.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

function createCrumbs(scene: Scene) {
  const crumbs = new InstancedMesh(new OctahedronGeometry(), new MeshStandardMaterial({ color: 0xe9a44e }), 16);
  const piece = new Object3D();
  scene.add(crumbs);
  return (t: number) => {
    crumbs.visible = t > 0;
    for (let i = 0; i < crumbs.count; i++) {
      const x = (.7 + (.3 + (i % 5) * .08) * t) * (i % 2 ? 1 : -1);
      piece.position.set(x, -.42 + t * (1 - t) * (.45 + .4 * Math.sin(i)), .17 + .36 * Math.cos(i * 2));
      piece.scale.setScalar((.012 + i % 3 * .01) * interval(t, 0, .2));
      piece.rotation.set(i, i + t * 4, t * 3);
      piece.updateMatrix();
      crumbs.setMatrixAt(i, piece.matrix);
    }
    crumbs.instanceMatrix.needsUpdate = true;
  };
}

export async function createProcessScene(section: HTMLElement, canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext, fallback: () => void) {
  const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/loaders/KTX2Loader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const ktx = new KTX2Loader().setWorkerLimit(2).detectSupport(renderer);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.8, 1.8, 1.2, -1.2, .1, 20);
  camera.position.set(0, 3.25, 5.6);
  camera.lookAt(0, .13, 0);
  const light = new DirectionalLight(0xfff4e5, 2.6);
  light.position.set(-3, 5, 4);
  const rim = new DirectionalLight(0xffedd9, 1.65);
  rim.position.set(2, 3, -3);
  scene.add(light, rim, new HemisphereLight(0xfff8ee, 0xffdcc2, 1.6));

  const donut = new Group();
  scene.add(donut);
  try {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
    donut.add((await loader.loadAsync(modelUrl)).scene);
  } catch (error) {
    renderer.dispose();
    throw error;
  } finally {
    ktx.dispose();
  }

  const glaze = createGlaze(donut.getObjectByName('donut-glaze') as Mesh);
  const droplets = createDroplets(donut);
  const sprinkle = createSprinkles(donut.getObjectByName('donut-sprinkles')!);
  const crumbs = createCrumbs(scene);
  const steps = section.querySelectorAll('li');
  const finishChars = section.querySelectorAll<HTMLElement>('[data-finish-char]');
  const state = { progress: 0 };
  let animation: gsap.core.Tween | undefined;
  let step = -1;

  function draw() {
    const progress = state.progress;
    const pose = processPose(progress);
    if (step !== pose.step) {
      steps[step]?.removeAttribute('aria-current');
      step = pose.step;
      steps[step].setAttribute('aria-current', 'step');
    }
    section.style.setProperty('--progress', String(progress));
    section.style.setProperty('--reveal', String(pose.reveal));
    section.style.setProperty('--caption', String(pose.caption));
    section.style.setProperty('--cta', String(pose.cta));
    section.style.setProperty('--impact', String(pose.impact));
    section.style.setProperty('--contact', String(1 - .65 * pose.lift));
    section.toggleAttribute('data-finished', pose.reveal > .2);
    finishChars.forEach((char, index) =>
      char.style.setProperty('--char', String(titleCharProgress(pose.finish, index, finishChars.length))),
    );
    const rotation = processDonutRotation(progress, pose);
    const scale = processDonutScale(pose);
    donut.position.y = pose.lift;
    donut.rotation.set(0, rotation.y, rotation.z);
    donut.scale.set(scale.x, scale.y, scale.z);
    const zoom = processCameraZoom(pose);
    if (Math.abs(camera.zoom - zoom) > 1e-4) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    droplets(pose.drops, pose.glaze);
    glaze(pose.glaze);
    sprinkle(pose.sprinkles);
    crumbs(pose.crumbs);
    try {
      renderer.render(scene, camera);
    } catch {
      fallback();
    }
  }

  function resize() {
    const limit = canvas.clientWidth <= 480 ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(devicePixelRatio, limit, 1400 / Math.max(1, canvas.clientWidth)));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  function pause() {
    observer.disconnect();
    animation?.scrollTrigger?.kill();
    animation?.kill();
    animation = undefined;
    steps[step]?.removeAttribute('aria-current');
    step = -1;
  }

  return {
    play() {
      if (animation) return;
      observer.observe(canvas);
      animation = gsap.fromTo(state, { progress: 0 }, {
        progress: 1, ease: 'none', onUpdate: draw,
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: .15 },
      });
      animation.progress(animation.scrollTrigger!.progress);
      resize();
    },
    pause,
    dispose() {
      pause();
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
    },
  };
}
