import { DirectionalLight, Group, HemisphereLight, Vector2 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createFlight, type FlightView } from './ingredient-flight';
import { createParallax, ingredients, motion } from './ingredient-motion';
import { createCrumbs } from './pastry-crumbs';
import { createSplit } from './pastry-split';
import { createStage } from './stage';
import modelUrl from '../assets/models/hero.glb?url';

gsap.registerPlugin(ScrollTrigger);

export async function createScene(hero: HTMLElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext, fallback: () => void) {
  const stage = await createStage(canvas, context, modelUrl, motion.depth.backgroundResolution);
  const { scene, camera, model } = stage;
  const sun = new DirectionalLight(0xfff4eb, 2.5);
  sun.position.set(-3, 5, 4);
  const fill = new HemisphereLight(0xfff8ee, 0xffd0a6, 1.55);
  sun.layers.enable(1);
  fill.layers.enable(1);
  scene.add(sun, fill);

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

  const sources = ingredients.map(({ name }) => part(name, orbit));
  // Cloning only the transforms keeps the geometry, textures and materials shared.
  const count = ingredients.length * ingredients[0].placements.length;
  const flights = Array.from({ length: count }, (_, i) => {
    const source = sources[i % ingredients.length];
    const copy = Math.floor(i / ingredients.length);
    const group = copy ? source.clone() : source;
    if (copy) orbit.add(group);
    return createFlight(group, i, count);
  });
  let active = flights;
  const parallax = createParallax();
  const pointer = new Vector2(10, 10);
  const movement = new Vector2();
  let mouse: PointerEvent | undefined;
  let tap: PointerEvent | undefined;
  let frameCenter = 0;
  let screenHeight = 0;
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
    frameCenter = center - screen.top;
    screenHeight = screen.height;
    const compact = screen.width <= motion.mobile.width;
    active = flights.filter(({ group }, i) => {
      group.visible = !compact || (i + 1) % motion.mobile.hideEvery !== 0;
      return group.visible;
    });
    const top = screen.top + header.getBoundingClientRect().height;
    const bottom = wave.getBoundingClientRect().top;
    stage.resize(resolution, frame.height, frame.top - screen.top);
    view = {
      width: camera.aspect, distance: camera.position.z, unit, compact,
      top: (center - top) / unit,
      bottom: (center - bottom) / unit,
      copyTop: (center - text.top) / unit,
      copyWidth: text.width / (2 * unit),
    };
  }

  function float(dt: number, split: number, section: DOMRect) {
    // One section measurement covers every ingredient, including the sticky exit.
    const top = Math.min(Math.max(0, section.top), section.bottom - screenHeight);
    const event = tap ?? mouse;
    if (event) {
      pointer.set((event.clientX - section.left - section.width / 2) / view.unit,
        (top + frameCenter - event.clientY) / view.unit);
    } else {
      pointer.set(10, 10);
    }
    if (mouse) {
      parallax.mouse.set(pointer.x / view.width, 1 - 2 * (mouse.clientY - top) / screenHeight);
    } else {
      parallax.mouse.set(0, 0);
    }
    const shift = parallax.update(dt, Math.max(0, -section.top), view.compact);
    movement.divideScalar(view.unit);
    for (const flight of active) {
      if (mouse && movement.lengthSq()) flight.sweep(pointer, movement);
      if (event) flight.repel(pointer, dt, !!tap);
      for (const other of active) {
        if (flight !== other) flight.avoid(other.position, flight.radius + other.radius);
      }
      flight.settle(dt);
    }
    for (const flight of active) flight.move(time, view, split, shift);
    movement.set(0, 0);
    tap = undefined;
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
    // Catch up on slower displays without feeding a long step into the springs.
    const duration = Math.min(motion.maxStep * 4, elapsed / 1000);
    const steps = Math.max(1, Math.ceil(duration / motion.maxStep));
    const dt = duration / steps;
    const { exit } = progress;
    const section = hero.getBoundingClientRect();
    const { split, burstAge } = opening.update(-section.top, window.innerHeight, elapsed / 1000, paused);
    for (let i = 0; i < steps; i++) {
      time += dt;
      float(dt, split, section);
    }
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
    try {
      stage.render(resolution >= 1 && active.some(({ group }) => group.layers.isEnabled(1)));
    } catch {
      return fallback();
    }
    if (!paused) frame = requestAnimationFrame(draw);
  }

  function point(event: PointerEvent) {
    if (toggle.getAttribute('aria-pressed') === 'true') return;
    if (event.type === 'pointerdown') {
      // Keep a brief tap until the next frame even if pointerup arrives first.
      tap = event;
      release();
      return;
    }
    if (event.pointerType !== 'mouse' || !(event.target instanceof Node) || !hero.contains(event.target)) return;
    mouse = event;
    movement.x += event.movementX;
    movement.y -= event.movementY;
  }

  function release() {
    mouse = undefined;
    movement.set(0, 0);
  }

  function pause() {
    release();
    tap = undefined;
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
      window.addEventListener('pointermove', point, options);
      window.addEventListener('blur', release, options);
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
