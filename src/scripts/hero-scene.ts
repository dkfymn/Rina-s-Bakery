import { DirectionalLight, Group, HemisphereLight, Vector2 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createFlight, type FlightView } from './ingredient-flight';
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

  // Radius in hero.glb coordinates before applying the visual scale.
  const ingredients = [
    { source: part('wortel', orbit), radius: .15, scale: 1.85 },
    { source: part('telur', orbit), radius: .263, scale: .65 },
    { source: part('daun-bawang', orbit), radius: .164, scale: 1.58 },
    { source: part('kentang', orbit), radius: .161, scale: 1.05 },
    { source: part('seledri', orbit), radius: .226, scale: 1.22 },
  ];
  // Cloning only the transforms keeps the geometry, textures and materials shared.
  const count = ingredients.length * 3;
  const flights = Array.from({ length: count }, (_, i) => {
    const { source, scale, radius } = ingredients[i % ingredients.length];
    const copy = Math.floor(i / ingredients.length);
    const group = copy ? source.clone() : source;
    if (copy) orbit.add(group);
    return createFlight(group, i, count, scale * (1 - .11 * copy), radius);
  });
  const pointer = new Vector2(10, 10);
  const movement = new Vector2();
  let pending: PointerEvent | undefined;
  let view: FlightView;
  const progress = { exit: 0 };
  let time = 0;
  let last = 0;
  let frame = 0;
  let slow = 0;
  let resolution = 1.25;
  const toggle = hero.querySelector('button')!;
  const food = hero.querySelector<HTMLElement>('.food')!;
  const copy = hero.querySelector<HTMLElement>('.copy')!;
  const wave = hero.querySelector('.wave')!;
  const header = hero.querySelector('header')!;
  let timeline: gsap.core.Timeline | undefined;
  let events: AbortController | undefined;

  function resize() {
    const frame = food.getBoundingClientRect();
    const screen = canvas.getBoundingClientRect();
    const text = copy.getBoundingClientRect();
    const unit = frame.height / 2;
    const center = frame.top + unit;
    const top = screen.top + header.getBoundingClientRect().height;
    const bottom = wave.getBoundingClientRect().top;
    stage.resize(resolution, frame.height, frame.top - screen.top);
    view = {
      width: camera.aspect, distance: camera.position.z,
      top: (center - top) / unit,
      bottom: (center - bottom) / unit,
      copyTop: (center - text.top) / unit,
      copyWidth: text.width / (2 * unit),
    };
  }

  function locate(event: PointerEvent) {
    const rect = food.getBoundingClientRect();
    const unit = rect.height / 2;
    pointer.set((event.clientX - rect.left - rect.width / 2) / unit, 1 - (event.clientY - rect.top) / unit);
    return unit;
  }

  function float(dt: number, split: number) {
    // Coalesce input so a fast mouse only needs one layout read per frame.
    if (pending) movement.divideScalar(locate(pending));
    for (const flight of flights) {
      const { radius } = flight;
      if (movement.lengthSq()) flight.sweep(pointer, movement);
      flight.repel(pointer, radius + .42, dt);
      for (const other of flights) {
        if (flight !== other) flight.repel(other.position, radius + other.radius, dt);
      }
      flight.settle(dt);
    }
    for (const flight of flights) flight.move(time, view, split);
    movement.set(0, 0);
    pending = undefined;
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
    pastry.scale.setScalar(size * (1 - exit * .35));
    pastry.position.y = exit * .5 + .025 * Math.sin(time * 1.2) + (1 - size / 1.22) * .27;
    pastry.rotation.set(.12 * Math.sin(time * .62), .09 * Math.cos(time * .8), -.33 + split * .23);
    whole.visible = split < .001;
    left.visible = right.visible = !whole.visible;
    left.position.x = -.48 * split;
    right.position.x = .48 * split;
    left.rotation.y = -.72 * split;
    right.rotation.y = .72 * split;
    crumbs(burstAge);
    float(dt, split);
    try {
      stage.render();
    } catch {
      return fallback();
    }
    if (!paused) frame = requestAnimationFrame(draw);
  }

  function point(event: PointerEvent) {
    if (toggle.getAttribute('aria-pressed') === 'true') return;
    if (event.type === 'pointerdown') {
      // A tap may end before the next animation frame.
      locate(event);
      for (const flight of flights) flight.repel(pointer, flight.radius + .55, .1);
      return;
    }
    pending = event;
    if (event.pointerType === 'mouse') {
      movement.x += event.movementX;
      movement.y -= event.movementY;
    }
  }

  function release() {
    pointer.set(10, 10);
    pending = undefined;
    movement.set(0, 0);
  }

  function pause() {
    release();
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
      hero.addEventListener('pointerdown', point, options);
      hero.addEventListener('pointermove', point, options);
      hero.addEventListener('pointerleave', release, options);
      window.addEventListener('pointerup', release, options);
      window.addEventListener('pointercancel', release, options);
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
