import { expect, test } from 'bun:test';
import { Group } from 'three';
import { createFlight } from '../src/scripts/ingredient-flight';

for (const aspect of [1, 3]) {
  test(`ingredients turn fully, pass both sides of the pastry and fly back in (aspect ${aspect})`, () => {
    let returns = 0;
    for (let index = 0; index < 15; index++) {
      const group = new Group();
      const flight = createFlight(group, index, 15, 1);
      const size = Math.min(1.22, aspect * .65);
      let outside = false;
      let returned = false;
      let front = false;
      let back = false;

      flight.move(0, aspect, 0, size);
      const startAngle = group.rotation.y;
      for (let step = 1; step <= 1800; step++) {
        flight.move(step / 30, aspect, 0, size);
        const { x, y, z } = group.position;
        // The camera sits at z=5 and sees a half-height of 1 at the pastry plane.
        const halfWidth = aspect * (1 - z / 5);
        if (Math.abs(x) > halfWidth + .25) outside = true;
        if (Math.abs(x) < size * .4 && Math.abs(y) < size * .35) {
          if (outside) returned = true;
          if (z > .8) front = true;
          if (z < -.8) back = true;
        }
      }
      if (returned) returns++;
      expect(front).toBe(true);
      expect(back).toBe(true);
      expect(Math.abs(group.rotation.y - startAngle)).toBeGreaterThan(2 * Math.PI);
    }
    expect(returns).toBeGreaterThan(1);
  });
}
