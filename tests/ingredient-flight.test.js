import { expect, test } from 'bun:test';
import { Group } from 'three';
import { createFlight } from '../src/scripts/ingredient-flight';

for (const aspect of [1, 3]) {
  test(`automatic flight stays in view and circles both sides (aspect ${aspect})`, () => {
    for (let index = 0; index < 15; index++) {
      const group = new Group();
      const flight = createFlight(group, index, 15, 1.5);
      const size = Math.min(1.22, aspect * .65);
      let front = false;
      let back = false;
      let clearance = Infinity;

      flight.move(0, aspect, 0, size, 5);
      const startAngle = group.rotation.y;
      for (let step = 1; step <= 3000; step++) {
        flight.move(step / 30, aspect, 0, size, 5);
        const { x, y, z } = group.position;
        const radius = .27 * group.scale.x;
        const halfHeight = 1 - (z + radius) / 5;
        clearance = Math.min(clearance, aspect * halfHeight - Math.abs(x) - radius,
          halfHeight + y - radius, 1.6 * halfHeight - y - radius);
        if (Math.abs(x) < size * .4 && Math.abs(y) < size * .35) {
          if (z > .8) front = true;
          if (z < -.8) back = true;
        }
      }
      expect(clearance).toBeGreaterThan(0);
      expect(front).toBe(true);
      expect(back).toBe(true);
      expect(Math.abs(group.rotation.y - startAngle)).toBeGreaterThan(2 * Math.PI);
    }
  });

  test(`foreground ingredients clear the exposed filling (aspect ${aspect})`, () => {
    const size = Math.min(1.1, aspect * .47);
    const centre = (1 - size / 1.22) * .27;
    for (let index = 0; index < 15; index++) {
      const group = new Group();
      const flight = createFlight(group, index, 15, 1.5);
      let clearance = Infinity;
      for (let step = 0; step < 3000; step++) {
        flight.move(step / 30, aspect, 1, size, 5);
        const { x, y, z } = group.position;
        if (z < 0) continue;
        // Bound the nearest projected edge against the two cut faces, including their tilt.
        const radius = .27 * group.scale.x;
        const depth = 1 - (z - radius) / 5;
        const gapX = (Math.abs(x) - radius) / depth - .96 * size;
        const gapY = Math.abs(y / depth - centre) - radius / depth - .57 * size;
        clearance = Math.min(clearance, Math.max(gapX, gapY));
      }
      expect(clearance).toBeGreaterThan(0);
      expect(clearance).toBeFinite();
    }
  });
}

test('only mouse momentum can throw a piece offscreen, then the spring returns it', () => {
  const group = new Group();
  const flight = createFlight(group, 0, 15, 1);
  const advance = () => {
    flight.settle(1 / 60);
    flight.move(0, 2, 0, 1.22, 5);
  };
  flight.velocity.x = 9;
  for (let i = 0; i < 60; i++) {
    advance();
    expect(group.position.x).toBeLessThan(2);
  }
  flight.push(.6, 0);
  for (let i = 0; i < 16; i++) advance();
  expect(group.position.x).toBeGreaterThan(2);
  for (let i = 0; i < 180; i++) advance();
  expect(group.position.x).toBeLessThan(2);
});
