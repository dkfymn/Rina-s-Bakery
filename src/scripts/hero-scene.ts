import { DirectionalLight, Group, HemisphereLight, MathUtils, Vector2 } from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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
  const orbit = new Group();
  scene.add(orbit);

  function ingredient(name: string, x: number, y: number, size: number, tilt = 0) {
    return { group: part(name, orbit), x, y, size, tilt, position: new Vector2(), velocity: new Vector2() };
  }
  const ingredients = [
    ingredient('wortel', -.55, .12, 1.42),
    ingredient('telur', -.65, -.44, 1.68),
    ingredient('daun-bawang', .4, .29, 1.65, .7),
    ingredient('kentang', .62, -.03, 1.65),
    ingredient('seledri', .49, -.5, 1.45),
  ];

  const pointer = new Vector2(10, 10);
  const target = new Vector2();
  const delta = new Vector2();
  const progress = { split: 0, exit: 0 };
  let time = 0;
  let last = 0;
  let frame = 0;
  let slow = 0;
  let resolution = 1.5;
  const toggle = hero.querySelector('button')!;
  let timeline: gsap.core.Timeline | undefined;
  let events: AbortController | undefined;

  function resize() {
    stage.resize(resolution);
    ingredients.forEach(item => {
      item.position.set(camera.right * item.x, item.y);
      item.velocity.set(0, 0);
    });
  }

  function float(dt: number, size: number) {
    const width = camera.right;
    const split = progress.split;
    for (const [i, item] of ingredients.entries()) {
      const { group, position, velocity, x, y, tilt } = item;
      const phase = time * .7 + i * 2.4;
      const scale = item.size * Math.min(1, width * .46);
      group.scale.setScalar(scale);
      const radius = .225 * scale;
      const side = Math.sign(x);
      target.set(width * x + side * split * .18 + .06 * Math.cos(phase), y + .08 * Math.sin(phase));
      // Damped springs pull each ingredient back to its orbit after a tap or near collision.
      velocity.addScaledVector(target.sub(position), dt * 28);
      function repel(point: Vector2, distance: number) {
        delta.subVectors(position, point);
        const gap = distance - delta.length();
        if (gap > 0) velocity.addScaledVector(delta.normalize(), dt * gap * 70);
      }
      repel(pointer, radius + .4);
      for (const other of ingredients) {
        if (other !== item) repel(other.position, radius + .19 * other.group.scale.x);
      }
      velocity.multiplyScalar(Math.exp(-6 * dt));
      position.addScaledVector(velocity, dt);
      const edge = width - radius;
      const inner = Math.min(edge, size * (.97 + split * .3) + radius);
      if (side * position.x < inner && Math.abs(position.y) < size * .85) {
        velocity.x = side * Math.abs(velocity.x) * .55;
        position.x = side * inner;
      }
      position.x = MathUtils.clamp(position.x, -edge, edge);
      position.y = MathUtils.clamp(position.y, radius - .9, .95 - radius);
      group.position.set(position.x, position.y, .35);
      group.rotation.set(tilt + .2 * Math.cos(phase), .4 * Math.sin(phase), -.48 + .35 * Math.sin(phase) + split * (i % 2 ? .7 : -.7));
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
    const { split, exit } = progress;
    const size = Math.min(1.22 - .12 * split, camera.right * (.65 - .18 * split));
    pastry.scale.setScalar(size);
    pastry.position.y = .025 * Math.sin(time * 1.2) + (1 - size / 1.22) * .27;
    pastry.rotation.set(.12 * Math.sin(time * .62), .09 * Math.cos(time * .8), -.33 + split * .23);
    whole.visible = split < .001;
    left.visible = right.visible = !whole.visible;
    left.position.x = -.48 * split;
    right.position.x = .48 * split;
    left.rotation.y = -.72 * split;
    right.rotation.y = .72 * split;
    float(dt, size);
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
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    pointer.x *= camera.right;
    if (event.type === 'pointerdown') {
      for (const item of ingredients) {
        item.velocity.addScaledVector(delta.subVectors(item.position, pointer).normalize(), 1.1);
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
      window.addEventListener('pointerup', () => pointer.set(10, 10), options);
      window.addEventListener('pointercancel', () => pointer.set(10, 10), options);
      resize();
      timeline = gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .25 },
        onUpdate: refresh,
        defaults: { ease: 'none' },
      });
      timeline.to(progress, { split: 1, duration: .24, ease: 'power1.inOut' }, 0)
        .to(hero.querySelector('h1'), { scale: .84, yPercent: -23, duration: .8 }, 0)
        .to(hero.querySelector('p'), { opacity: 0, duration: .26 }, .31)
        .to(progress, { exit: 1, duration: .57 }, .43)
        .to(canvas.parentElement, { opacity: 0, duration: .32 }, .56);
      draw(performance.now());
    },
    pause,
    dispose() {
      pause();
      stage.dispose();
    },
  };
}
