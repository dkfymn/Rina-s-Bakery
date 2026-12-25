import { DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createFlight } from './ingredient-flight';
import { createCrumbs } from './pastry-crumbs';
import { createSplit } from './pastry-split';
import { createStage } from './stage';
import modelUrl from '../assets/models/hero.glb?url';

gsap.registerPlugin(ScrollTrigger);

export async function createScene(hero: HTMLElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext, fallback: () => void) {
  const stage = await createStage(canvas, context, modelUrl);
  const { scene, camera, model } = stage;
  const sun = new DirectionalLight(0xfff4eb, 2.5);
  sun.position.set(-3, 5, 4);
  scene.add(sun, new HemisphereLight(0xfff8ee, 0xffd0a6, 1.55));

  // Keep the transforms baked into each quantized glTF node intact.
  const pastry = new Group();
  scene.add(pastry);
  function part(name: string, parent: Group) {
    const group = new Group();
    group.add(model.getObjectByName(name)!);
    parent.add(group);
    return group;
  }
  const whole = part('pastel-whole', pastry);
  const left = part('pastel-left', pastry);
  const right = part('pastel-right', pastry);
  const opening = createSplit();
  const crumbs = createCrumbs(pastry);
  const orbit = new Group();
  scene.add(orbit);

  const ingredients = [
    { source: part('wortel', orbit), scale: 1.19 },
    { source: part('telur', orbit), scale: 1.32 },
    { source: part('daun-bawang', orbit), scale: 1.48 },
    { source: part('kentang', orbit), scale: 1.25 },
    { source: part('seledri', orbit), scale: 1.05 },
  ];
  // Cloning only the transforms keeps the geometry, textures and materials shared.
  const count = ingredients.length * 3;
  const flights = Array.from({ length: count }, (_, i) => {
    const { source, scale } = ingredients[i % ingredients.length];
    const copy = Math.floor(i / ingredients.length);
    const group = copy ? source.clone() : source;
    if (copy) orbit.add(group);
    return createFlight(group, i, count, scale * (1 - .16 * copy));
  });
  const pointer = new Vector3(10, 10, 0);
  const hit = new Vector3();
  const progress = { exit: 0 };
  let time = 0;
  let last = 0;
  let frame = 0;
  let slow = 0;
  let resolution = 1.5;
  const toggle = hero.querySelector('button')!;
  const food = canvas.parentElement!;
  let timeline: gsap.core.Timeline | undefined;
  let events: AbortController | undefined;

  function resize() {
    stage.resize(resolution, food.clientHeight);
  }

  function float(dt: number, size: number, split: number) {
    for (const flight of flights) {
      flight.move(time, camera.aspect, split, size, camera.position.z);
    }
    for (const flight of flights) {
      const { position, scale } = flight.group;
      const radius = .18 * scale.x;
      // Project the pointer onto each ingredient's depth plane.
      hit.copy(pointer).multiplyScalar(1 - position.z / camera.position.z);
      hit.z = position.z;
      flight.repel(hit, radius + .36, dt);
      for (const other of flights) {
        if (flight !== other) flight.repel(other.group.position, radius + .18 * other.group.scale.x, dt);
      }
      flight.settle(dt);
    }
  }

  function draw(now: number) {
    const paused = toggle.getAttribute('aria-pressed') === 'true';
    const elapsed = paused ? 0 : last ? now - last : 16;
    last = now;
    slow = elapsed > 65 ? slow + elapsed : 0;
    if (slow > 1800) {
      if (resolution < 1) return fallback();
      resolution = .75;
      slow = 0;
      resize();
    }
    const dt = Math.min(.05, elapsed / 1000);
    time += dt;
    const { exit } = progress;
    const { split, burstAge } = opening.update(window.scrollY, window.innerHeight, elapsed / 1000, paused);
    const size = Math.min(1.22 - .12 * split, camera.aspect * (.65 - .18 * split));
    pastry.scale.setScalar(size);
    pastry.position.y = .025 * Math.sin(time * 1.2) + (1 - size / 1.22) * .27;
    pastry.rotation.set(.12 * Math.sin(time * .62), .09 * Math.cos(time * .8), -.33 + split * .23);
    whole.visible = split < .001;
    left.visible = right.visible = !whole.visible;
    left.position.x = -.48 * split;
    right.position.x = .48 * split;
    left.rotation.y = -.72 * split;
    right.rotation.y = .72 * split;
    crumbs(burstAge);
    float(dt, size, split);
    scene.position.y = exit * .5;
    scene.scale.setScalar(1 - exit * .35);
    try {
      stage.render();
    } catch {
      return fallback();
    }
    if (!paused) frame = requestAnimationFrame(draw);
  }

  function point(event: PointerEvent) {
    if (toggle.getAttribute('aria-pressed') === 'true') return;
    const rect = canvas.getBoundingClientRect();
    const frame = food.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width * 2 - 1) * camera.aspect,
      1 - (event.clientY - frame.top) / frame.height * 2,
      0,
    );
    for (const { group, velocity, push } of flights) {
      if (event.type === 'pointerdown') {
        hit.subVectors(group.position, pointer);
        velocity.addScaledVector(hit.normalize(), 1.1);
      } else if (event.pointerType === 'mouse') {
        const depth = 1 - group.position.z / camera.position.z;
        const distance = Math.hypot(group.position.x / depth - pointer.x, group.position.y / depth - pointer.y);
        const influence = Math.max(0, 1 - distance / (.25 + .21 * group.scale.x));
        const factor = 2 * influence * depth / frame.height;
        push(event.movementX * factor, -event.movementY * factor);
      }
    }
  }

  function pause() {
    events?.abort();
    events = undefined;
    cancelAnimationFrame(frame);
    last = slow = 0;
    timeline?.revert();
    timeline = undefined;
  }

  return {
    play() {
      if (events) return;
      events = new AbortController();
      const options = { signal: events.signal, passive: true };
      function refresh() {
        if (toggle.getAttribute('aria-pressed') === 'true') draw(performance.now());
      }
      toggle.addEventListener('click', () => {
        const paused = toggle.getAttribute('aria-pressed') !== 'true';
        toggle.setAttribute('aria-pressed', String(paused));
        cancelAnimationFrame(frame);
        last = 0;
        if (!paused) draw(performance.now());
      }, options);
      window.addEventListener('resize', () => { resize(); refresh(); }, options);
      window.addEventListener('pointerdown', point, options);
      window.addEventListener('pointermove', point, options);
      window.addEventListener('pointerup', () => pointer.set(10, 10, 0), options);
      window.addEventListener('pointercancel', () => pointer.set(10, 10, 0), options);
      resize();
      timeline = gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .25 },
        onUpdate: refresh,
        defaults: { ease: 'none' },
      });
      timeline.to(hero.querySelector('h1'), { scale: .84, yPercent: -23, duration: .8 }, 0)
        .to(hero.querySelector('p'), { opacity: 0, duration: .26 }, .31)
        .to(progress, { exit: 1, duration: .57 }, .43)
        .to(food, { opacity: 0, duration: .32 }, .56);
      draw(performance.now());
    },
    pause,
    dispose() {
      pause();
      stage.dispose();
    },
  };
}
