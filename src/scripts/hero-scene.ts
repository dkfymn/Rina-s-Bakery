import { DirectionalLight, Group, HemisphereLight, Vector2 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createFlight, createFlightField, type FlightView } from './ingredient-flight';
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

  const flightField = createFlightField();
  const flights = ingredients.map(({ name }, index) => createFlight(part(name, orbit), index, flightField));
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
  const food = hero.querySelector<HTMLElement>('.food')!;
  const tagline = hero.querySelector<HTMLElement>('.tagline')!;
  const divider = hero.parentElement?.querySelector(':scope > .section-divider') ?? hero.querySelector('.wave')!;
  let timeline: gsap.core.Timeline | undefined;
  let events: AbortController | undefined;

  function resize() {
    const frame = food.getBoundingClientRect();
    const screen = canvas.getBoundingClientRect();
    const text = tagline.getBoundingClientRect();
    const unit = frame.height / 2;
    const center = frame.top + unit;
    frameCenter = center - screen.top;
    screenHeight = screen.height;
    const compact = screen.width <= motion.mobile.width;
    canvas.style.setProperty('--text-top', `${text.top - screen.top}px`);
    canvas.style.setProperty('--text-half', `${text.width / 2 + 4}px`);
    // The shared divider sits outside the sticky screen. Its page position
    // varies with scroll, so reserve its height in the canvas coordinate space.
    const bottom = screen.bottom - divider.getBoundingClientRect().height;
    stage.resize(resolution, frame.height, frame.top - screen.top);
    view = {
      width: camera.aspect, distance: camera.position.z, unit, compact,
      top: frameCenter / unit,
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
    for (const flight of flights) {
      if (mouse && movement.lengthSq()) flight.sweep(pointer, movement);
      if (event) flight.repel(pointer, dt, !!tap);
      for (const other of flights) {
        if (flight !== other) flight.avoid(other.position, flight.radius + other.radius);
      }
      flight.settle(dt);
    }
    for (const flight of flights) flight.move(time + motion.orbit.startTime, view, split, shift);
    movement.set(0, 0);
    tap = undefined;
  }

  function draw(now: number) {
    const elapsed = last ? now - last : 16;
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
    let split = 0;
    let burstAge = Infinity;
    const viewportHeight = window.innerHeight;
    for (let i = 0; i < steps; i++) {
      time += dt;
      ({ split, burstAge } = opening.update(-section.top, viewportHeight, dt));
      float(dt, split, section);
    }
    // Fit the open silhouette from the outset so the crust keeps its size.
    const size = Math.min(1.16, camera.aspect * .64);
    pastry.scale.setScalar(size * (1 - exit * .35));
    pastry.position.y = exit * .5 + .025 * Math.sin(time * 1.2);
    pastry.rotation.set(.12 * Math.sin(time * .62), .09 * Math.cos(time * .8), -.28 + split * .09);
    // The halves share the whole crust's vertices. Draw the cut edges and
    // filling only once the pastry starts to open.
    whole.visible = split < .001;
    left.visible = right.visible = !whole.visible;
    const separation = .485 * split;
    left.position.x = -separation;
    right.position.x = separation;
    left.rotation.y = -.72 * split;
    right.rotation.y = .72 * split;
    crumbs(burstAge);
    try {
      stage.render(resolution >= 1 && flights.some(({ group }) => group.layers.isEnabled(1)));
    } catch {
      return fallback();
    }
    frame = requestAnimationFrame(draw);
  }

  function point(event: PointerEvent) {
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
      const observer = new ResizeObserver(resize);
      observer.observe(tagline);
      events.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
      window.addEventListener('resize', resize, options);
      hero.addEventListener('pointerdown', point, options);
      window.addEventListener('pointermove', point, options);
      window.addEventListener('blur', release, options);
      hero.addEventListener('pointerleave', release, options);
      window.addEventListener('pointerup', release, options);
      window.addEventListener('pointercancel', release, options);
      resize();
      timeline = gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .25 },
        defaults: { ease: 'none' },
      });
      timeline.to(hero.querySelector('h1'), { scale: .84, yPercent: -23, duration: .8 }, 0)
        .to(tagline, { opacity: 0, duration: .26 }, .31)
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
