import { expect, test } from 'bun:test';
import { Group, Vector2 } from 'three';
import { createFlight } from '../src/scripts/ingredient-flight';

function frame(width) {
  return { width, distance: 5, top: 1.7, bottom: -1.8, copyTop: -.9, copyWidth: 1.25 };
}

for (const width of [1, 3]) {
  const view = frame(width);
  test(`flight keeps a fixed projected size and stays in the hero (width ${width})`, () => {
    let lowest = Infinity;
    for (let index = 0; index < 15; index++) {
      const group = new Group();
      const flight = createFlight(group, index, 15, 1.85, .15);
      flight.move(0, view, 0);
      const startAngle = group.rotation.y;
      const size = group.scale.x / (1 - group.position.z / view.distance);
      let front = false;
      let back = false;
      let clearance = Infinity;
      let sizeError = 0;
      for (let step = 1; step <= 3000; step++) {
        const split = Math.min(1, Math.max(0, (step - 1800) / 15));
        flight.move(step / 30, view, split);
        const { x, y, z } = group.position;
        const radius = .15 * group.scale.x;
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
    for (let index = 0; index < 15; index++) {
      const group = new Group();
      const flight = createFlight(group, index, 15, 1.85, .15);
      let nearest = -Infinity;
      for (let step = 0; step < 1800; step++) {
        if (step % 120 === 0) flight.sweep(flight.position, new Vector2(.4, .1));
        flight.settle(1 / 30);
        flight.move(step / 30, view, 1);
        nearest = Math.max(nearest, group.position.z + .15 * group.scale.x);
      }
      expect(nearest).toBeLessThan(-.9);
    }
  });
}

test('a light mouse sweep responds in one frame and a larger sweep springs back', () => {
  const flight = createFlight(new Group(), 0, 15, 1, .16);
  const view = frame(2);
  const advance = () => {
    flight.settle(1 / 60);
    flight.move(0, view, 0);
  };
  advance();
  const start = flight.position.x;
  flight.sweep(flight.position, new Vector2(.05, 0));
  advance();
  expect(flight.position.x - start).toBeGreaterThan(.025);
  flight.sweep(new Vector2(start + 1, flight.position.y), new Vector2(2, 0));
  for (let i = 0; i < 16; i++) advance();
  expect(flight.position.x).toBeGreaterThan(2);
  for (let i = 0; i < 180; i++) advance();
  expect(flight.position.x).toBeCloseTo(start, 2);
  flight.repel(new Vector2(start - .1, 0), 2, .1);
  for (let i = 0; i < 60; i++) {
    advance();
    expect(flight.position.x).toBeLessThan(2);
  }
});
