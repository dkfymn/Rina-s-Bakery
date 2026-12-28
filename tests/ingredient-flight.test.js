import { expect, test } from 'bun:test';
import { Group, Vector2 } from 'three';
import { createFlight, createFlightField } from '../src/scripts/ingredient-flight';
import { createParallax, ingredients, motion } from '../src/scripts/ingredient-motion';
import { createSplit } from '../src/scripts/pastry-split';

function frame(width) {
  return { width, unit: 190, compact: width === 1, distance: 5, top: 1.7, bottom: -1.8, copyTop: -.9, copyWidth: 1.25 };
}

for (const width of [1, 3]) {
  const view = frame(width);
  test(`flight keeps a fixed projected size and stays in the hero (width ${width})`, () => {
    let lowest = Infinity;
    for (let index = 0; index < ingredients.length; index++) {
      const group = new Group();
      const flight = createFlight(group, index);
      flight.move(0, view, 0);
      const startAngle = group.rotation.y;
      const size = group.scale.x / (1 - group.position.z / view.distance);
      expect(size).toBeCloseTo(ingredients[index].radius * motion.ingredientScale * Math.min(1, width * .56));
      expect(flight.radius).toBeCloseTo(size);
      let front = false;
      let back = false;
      let clearance = Infinity;
      let sizeError = 0;
      for (let step = 1; step <= 3000; step++) {
        const split = Math.min(1, Math.max(0, (step - 1800) / 15));
        flight.move(step / 30, view, split);
        const { x, y, z } = group.position;
        const radius = group.scale.x;
        const near = 1 - (z + radius) / view.distance;
        sizeError = Math.max(sizeError, Math.abs(group.scale.x / (1 - z / view.distance) - size));
        const low = Math.abs(flight.position.x) - flight.radius < view.copyWidth ? view.copyTop : view.bottom;
        clearance = Math.min(clearance, width * near - Math.abs(x) - radius,
          y - low * near - radius, view.top * near - y - radius);
        lowest = Math.min(lowest, flight.position.y - flight.radius);
        if (split === 0 && Math.abs(flight.position.x) < width * .2) {
          if (z > .8) front = true;
          if (z < -.8) back = true;
        }
      }
      expect(sizeError).toBeLessThan(1e-6);
      expect(clearance).toBeGreaterThanOrEqual(-1e-6);
      expect(front && back).toBe(true);
      expect(Math.abs(group.rotation.y - startAngle)).toBeGreaterThan(2 * Math.PI);
    }
    if (width === 3) expect(lowest).toBeLessThan(-1.5);
  });

  test(`all ingredients stay behind both open halves, even when pushed (width ${width})`, () => {
    for (let index = 0; index < ingredients.length; index++) {
      const group = new Group();
      const flight = createFlight(group, index);
      let nearest = -Infinity;
      for (let step = 0; step < 1800; step++) {
        if (step % 120 === 0) flight.sweep(flight.position, new Vector2(.4, .1));
        flight.settle(1 / 30);
        flight.move(step / 30, view, 1);
        nearest = Math.max(nearest, group.position.z + group.scale.x);
      }
      expect(nearest).toBeLessThan(-.9);
    }
  });
}

test('a light mouse sweep responds in one frame and a larger sweep springs back', () => {
  const flight = createFlight(new Group(), 0);
  const view = frame(2);
  const advance = () => {
    flight.settle(1 / 60);
    flight.move(0, view, 0);
  };
  advance();
  const start = flight.position.x;
  flight.sweep(flight.position, new Vector2(.05, 0));
  advance();
  expect(flight.position.x - start).toBeGreaterThan(.06);
  flight.sweep(new Vector2(start + 1, flight.position.y), new Vector2(2, 0));
  for (let i = 0; i < 16; i++) advance();
  expect(flight.position.x).toBeGreaterThan(2);
  for (let i = 0; i < 300; i++) advance();
  expect(flight.position.x).toBeCloseTo(start, 2);
  flight.repel(new Vector2(start - .1, 0), 1 / 60, true);
  for (let i = 0; i < 60; i++) {
    advance();
    expect(flight.position.x).toBeLessThan(2);
  }
});

test('a sweep fans pieces out on either side and moves lighter ingredients further', () => {
  const view = frame(3);
  function response(index, y) {
    const flight = createFlight(new Group(), index);
    flight.move(0, view, 0);
    const start = flight.position.clone();
    flight.sweep(start.clone().add(new Vector2(.1, y)), new Vector2(.2, 0));
    flight.settle(1 / 60);
    flight.move(0, view, 0);
    return flight.position.clone().sub(start);
  }
  const above = response(0, -.18);
  const below = response(0, .18);
  expect(above.x).toBeGreaterThan(0);
  expect(below.x).toBeGreaterThan(0);
  expect(above.y).toBeGreaterThan(0);
  expect(below.y).toBeLessThan(0);
  const index = name => ingredients.findIndex(item => item.name === name);
  expect(response(index('seledri-utuh'), 0).x).toBeGreaterThan(response(index('kentang-utuh'), 0).x);
});

test('a centred sweep curves back consistently across refresh rates', () => {
  const view = frame(3);
  function sample(fps) {
    const flight = createFlight(new Group(), 0);
    flight.move(0, view, 0);
    const start = flight.position.clone();
    flight.sweep(start, new Vector2(.05, 0));
    // Freeze the orbit to isolate the sideways bend from ordinary flight.
    for (let i = 0; i < fps; i++) flight.settle(1 / fps);
    flight.move(0, view, 0);
    const offset = flight.position.clone().sub(start);
    for (let i = 0; i < 3 * fps; i++) flight.settle(1 / fps);
    flight.move(0, view, 0);
    expect(flight.position.distanceTo(start)).toBeLessThan(.004);
    return offset;
  }
  const offset = sample(30);
  expect(offset.x).toBeGreaterThan(0);
  expect(Math.abs(offset.y)).toBeGreaterThan(.01);
  expect(sample(120).distanceTo(offset)).toBeLessThan(1e-8);
});

async function readHero() {
  const bytes = await Bun.file(new URL('../src/assets/models/hero.glb', import.meta.url)).arrayBuffer();
  const length = new DataView(bytes).getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length)));
}

test('hero contains the whole pastry, both halves and all ten ingredient models', async () => {
  const gltf = await readHero();
  const nodes = gltf.nodes.filter(node => node.mesh != null);
  const names = ingredients.map(item => item.name);
  expect(names.length).toBe(10);
  const pastry = ['pastel-whole', 'pastel-left', 'pastel-right'];
  expect(nodes.map(node => node.name).sort()).toEqual([...names, ...pastry].sort());
});

test('both pastry halves share the closed crust geometry and shading at the swap', async () => {
  const gltf = await readHero();
  const [whole, left, right] = ['pastel-whole', 'pastel-left', 'pastel-right']
    .map(name => gltf.nodes.find(node => node.name === name));
  const crust = gltf.meshes[whole.mesh].primitives[0];
  for (const half of [left, right]) {
    expect(half.translation).toEqual(whole.translation);
    expect(half.rotation).toEqual(whole.rotation);
    expect(half.scale).toEqual(whole.scale);
    const shell = gltf.meshes[half.mesh].primitives.find(p => p.material === crust.material);
    expect(shell.attributes).toEqual(crust.attributes);
    expect(shell.indices).not.toBe(crust.indices);
  }
});

test('whole ingredients follow the size order and cut pieces are smaller and lighter', () => {
  let previous = Infinity;
  for (const name of ['seledri', 'daun-bawang', 'wortel', 'kentang', 'telur']) {
    const whole = ingredients.find(item => item.name === name + '-utuh');
    const cut = ingredients.find(item => item.name === name + '-potongan');
    expect(whole.radius).toBeLessThan(previous);
    expect(cut.radius).toBeLessThan(whole.radius);
    expect(cut.inertia).toBeLessThan(whole.inertia);
    previous = whole.radius;
  }
});

test('a gentle sweep returns to the moving orbit gradually without overshooting', () => {
  const view = frame(3);
  for (const fps of [30, 60, 120]) {
    const baseline = createFlight(new Group(), 4);
    const pushed = createFlight(new Group(), 4);
    pushed.move(0, view, 0);
    pushed.sweep(pushed.position, new Vector2(.05, 0));
    let previous = Infinity;
    for (let step = 1; step <= 5 * fps; step++) {
      baseline.move(step / fps, view, 0);
      pushed.settle(1 / fps);
      pushed.move(step / fps, view, 0);
      const gap = pushed.position.x - baseline.position.x;
      if (step === 2 * fps) expect(gap).toBeGreaterThan(.03);
      if (step === 4 * fps) expect(gap).toBeLessThan(.004);
      if (step > fps / 4) {
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThan(previous);
      }
      previous = gap;
    }
    expect(previous).toBeLessThan(.001);
  }
});

test('contacts steer without adding speed in orbit or during the split', () => {
  for (const width of [1, 3]) {
    const view = frame(width);
    const makeFlights = () => {
      const field = createFlightField();
      return ingredients.map((_, i) => createFlight(new Group(), i, field));
    };
    const from = new Vector2();
    const baseline = new Vector2();
    let largestTurn = 0;
    let extraDistance = 0;
    // Start each comparison with identical positions. The destination of an
    // opening now depends on which side each piece occupied at that instant.
    for (const opening of [false, true]) {
      const free = makeFlights();
      const crowd = makeFlights();
      for (let step = 0; step < 1800; step++) {
        const time = step / 30;
        const split = opening ? Math.min(1, Math.max(0, (time - 30) * 2)) : 0;
        if (!opening || split > 0) {
          for (const flight of crowd) {
            for (const other of crowd) {
              if (flight !== other) flight.avoid(other.position, flight.radius + other.radius);
            }
          }
        }
        for (let i = 0; i < crowd.length; i++) {
          from.copy(crowd[i].position);
          baseline.copy(free[i].position);
          crowd[i].move(time, view, split);
          free[i].move(time, view, split);
          const travel = from.distanceTo(crowd[i].position);
          const expected = baseline.distanceTo(free[i].position);
          extraDistance = Math.max(extraDistance, travel - expected);
          largestTurn = Math.max(largestTurn, crowd[i].position.distanceTo(free[i].position));
        }
      }
    }
    expect(largestTurn).toBeGreaterThan(.1);
    expect(extraDistance).toBeLessThan(1e-8);
  }
});

test('mouse and section scroll parallax are time-based and reduced on small screens', () => {
  function sample(fps, compact) {
    const parallax = createParallax();
    parallax.mouse.set(.8, -.4);
    let shift;
    for (let i = 0; i < fps / 2; i++) shift = parallax.update(1 / fps, 260, compact);
    return shift;
  }
  const desktop = sample(60, false);
  expect(desktop.x).toBeGreaterThan(0);
  expect(desktop.y).toBeGreaterThan(0);
  expect(sample(120, false).distanceTo(desktop)).toBeLessThan(1e-8);
  expect(sample(60, true).distanceTo(desktop.multiplyScalar(motion.mobile.amplitude))).toBeLessThan(1e-8);
});

test('near ingredients shift more than distant ones without changing their sizes', () => {
  const view = frame(3);
  const sample = (index, shift) => {
    const group = new Group();
    const f = createFlight(group, index);
    f.move(0, view, 0, new Vector2(shift, 0));
    return { x: f.position.x, size: group.scale.x, blurred: group.layers.isEnabled(1) };
  };
  const near = sample(4, 0);
  const far = sample(7, 0);
  expect(near.blurred).toBe(false);
  expect(far.blurred).toBe(true);
  expect(sample(4, 15).x - near.x).toBeGreaterThan(sample(7, 15).x - far.x);
  expect(sample(4, 15).size).toEqual(near.size);
  expect(sample(7, 15).size).toEqual(far.size);
});

test('cursor reach adds 40 CSS pixels, spin follows the stroke, and a centred tap stays finite', () => {
  const view = frame(3);
  const sample = (direction, gap) => {
    const group = new Group();
    const f = createFlight(group, 0);
    f.move(0, view, 0);
    const initialRotation = group.rotation.z;
    const point = f.position.clone();
    if (direction === 0) {
      f.repel(point, 1 / 60, true);
    } else {
      point.y += f.radius + gap / view.unit;
      f.sweep(point, new Vector2(direction * .1, 0));
    }
    f.settle(1 / 60);
    f.move(0, view, 0);
    expect(f.position.length()).toBeFinite();
    return group.rotation.z - initialRotation;
  };
  expect(sample(1, 41)).toBe(0);
  expect(sample(1, 39)).toBeGreaterThan(0);
  expect(sample(-1, 39)).toBeLessThan(0);
  expect(sample(0, 0)).toBeGreaterThan(0);
});

test('remeasuring the same viewport preserves a deflected orbit on resume', () => {
  const view = frame(3);
  const f = createFlight(new Group(), 1);
  f.move(0, view, 0);
  for (let i = 1; i <= 60; i++) {
    f.avoid(f.position.clone().add(new Vector2(.1, 0)), .5);
    f.move(i / 60, view, 0);
  }
  const before = f.position.clone();
  f.move(1, { ...view }, 0);
  expect(f.position.distanceTo(before)).toBeLessThan(1e-8);
});

for (const [width, top] of [[2.56, 1.6], [2.85, 1.61], [1.02, 2.58], [1.15, 2.38]]) {
  test(`all ten pieces clear the pastry before changing depth (view ${width})`, () => {
    const view = { ...frame(width), compact: width < 1.5, top, copyTop: -1.06, copyWidth: .82 };
    const field = createFlightField();
    const flights = ingredients.map((_, i) => createFlight(new Group(), i, field));
    const size = Math.min(1.16, width * .64);
    const opening = createSplit();
    let time = motion.orbit.startTime;
    const overCrust = ({ position: { x, y }, radius }) =>
      x > -1.2 * size - radius && x < 1.1 * size + radius &&
      y > -.7 * size - radius && y < .64 * size + radius;
    let frontSeen = false;
    let missed = 0;
    let crossings = 0;
    let overlap = 0;
    const dt = 1 / 60;
    function advance(scroll, count, sweep = false) {
      for (let frame = 0; frame < count; frame++) {
        const { split } = opening.update(scroll, 900, dt);
        time += dt;
        for (const f of flights) {
          for (const other of flights) {
            if (f !== other) f.avoid(other.position, f.radius + other.radius);
          }
          if (sweep && frame === 9) f.sweep(f.position, new Vector2(-Math.sign(f.position.x) * .22, 0));
          f.settle(dt);
        }
        for (const f of flights) {
          const wasFront = f.group.position.z > 0;
          const wasCentral = overCrust(f);
          f.move(time, view, split);
          const z = f.group.position.z;
          const central = overCrust(f);
          if (!split && central && z > 0) frontSeen = true;
          if (split && central && wasCentral && wasFront !== (z > 0)) crossings++;
          if (split === 1 && (central || z + f.group.scale.x > -.8 * size)) missed++;
          if (split === 1 && !sweep) {
            for (const other of flights) {
              if (other === f) break;
              overlap = Math.max(overlap, f.radius + other.radius - f.position.distanceTo(other.position));
            }
          }
        }
      }
    }
    advance(0, 120);
    advance(100, 65);
    advance(0, 12);
    advance(100, 40);
    advance(0, 180);
    advance(100, 60, true);
    expect(frontSeen).toBe(true);
    expect(crossings).toBe(0);
    expect(missed).toBe(0);
    expect(overlap).toBeLessThan(.001);
  });
}
