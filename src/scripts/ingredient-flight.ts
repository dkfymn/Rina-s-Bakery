import { Group, MathUtils, Vector2 } from 'three';

// Coordinates on the pastry plane, measured in half-heights of the food frame.
export type FlightView = {
  width: number;
  top: number;
  bottom: number;
  copyTop: number;
  copyWidth: number;
  distance: number;
};

// Radii in hero.glb and on the pastry plane respectively, in orbit order.
export const ingredients = [
  { name: 'wortel', modelRadius: .15, radius: .245 },
  { name: 'telur', modelRadius: .263, radius: .135 },
  { name: 'daun-bawang', modelRadius: .164, radius: .30 },
  { name: 'kentang', modelRadius: .161, radius: .18 },
  { name: 'seledri', modelRadius: .226, radius: .36 },
];

export function createFlight(group: Group, index: number, count: number) {
  const ingredient = ingredients[index % ingredients.length];
  const copy = Math.floor(index / ingredients.length);
  const baseRadius = ingredient.radius * (1 - .04 * copy);
  const start = 2 * Math.PI * index / count;
  const phase = index * 2.4;
  const direction = index % 2 ? -1 : 1;
  const speed = direction * (.24 + .055 * Math.sin(phase));
  const spin = direction * (.72 + .22 * Math.cos(phase));
  const position = new Vector2();
  const velocity = new Vector2();
  const offset = new Vector2();
  const delta = new Vector2();
  const orbit = new Vector2();
  const target = new Vector2();
  const separation = new Vector2();
  let previousView: FlightView | undefined;
  let previousTime = 0;
  // Only a mouse sweep may displace the ingredient beyond the visible orbit.
  const drift = new Vector2();
  const impulse = new Vector2();
  let radius = 0;

  function avoid(point: Vector2, distance: number) {
    delta.subVectors(position, point);
    const length = delta.length();
    if (length > 0 && length < distance) {
      separation.addScaledVector(delta, (distance - length) / length);
    }
  }

  function follow(x: number, y: number, time: number, view: FlightView) {
    const dt = time - previousTime;
    if (previousView !== view || dt < 0) {
      orbit.set(x, y);
    } else {
      // Steer around neighbours and back onto the path. Neither correction
      // can add distance to the step the orbit would have taken on its own.
      delta.set(x, y).sub(target);
      const distance = delta.length();
      delta.addScaledVector(separation, 4 * dt);
      delta.x += (target.x - orbit.x) * 2 * dt;
      delta.y += (target.y - orbit.y) * 2 * dt;
      orbit.add(delta.setLength(distance));
    }
    separation.set(0, 0);
    target.set(x, y);
    previousTime = time;
    previousView = view;
  }

  function move(time: number, view: FlightView, split: number) {
    const t = time * .7;
    const angle = start + t * speed + .37 * Math.sin(t * .61 + phase);
    const swell = .1 * Math.sin(t * .47 + phase) + .06 * Math.cos(t * .73 - phase);
    const reveal = MathUtils.smoothstep(split, 0, .7);
    const depth = MathUtils.lerp(
      Math.sin(angle) * (1.18 + .22 * Math.sin(t * .41 + phase)),
      -1.82 + .35 * Math.sin(angle), reveal,
    );

    // Cancel perspective for both the projected position and size. Rotation stays 3D.
    const perspective = 1 - depth / view.distance;
    radius = baseRadius * Math.min(1, view.width * .56);
    group.scale.setScalar(radius * perspective / ingredient.modelRadius);
    const edge = view.width - radius * (1 + view.width / view.distance);
    const x = edge * Math.cos(angle) * (.8 + .1 * reveal + swell * .6) + offset.x;
    const orbitX = MathUtils.clamp(x, -edge, edge);

    // The sides extend to the wave. Cross the centre above the copy and actions.
    const side = MathUtils.smoothstep(Math.abs(orbitX) - radius, view.copyWidth, view.copyWidth + .8);
    const low = MathUtils.lerp(view.copyTop, view.bottom, side);
    const lift = Math.max(0, Math.sin(t * .34 + phase)) ** 4;
    const height = .55 * Math.sin(t * .63 + phase) + .2 * Math.cos(t * 1.13 + start) + .58 * lift;
    const y = height * (1 + .28 * reveal) - side * (.48 + .22 * reveal) + offset.y;
    const margin = radius * (1 + Math.max(-view.bottom, view.top) / view.distance);
    const previousX = orbit.x;
    const previousY = orbit.y;
    follow(orbitX, MathUtils.clamp(y, low + margin, view.top - margin), time, view);
    orbit.x = MathUtils.clamp(orbit.x, -edge, edge);
    orbit.y = MathUtils.clamp(orbit.y, view.bottom + margin, view.top - margin);
    // Slide along the edge we reached instead of snapping up from beside the text.
    const copyEdge = view.copyWidth + radius;
    const copyTop = view.copyTop + margin;
    if (Math.abs(orbit.x) < copyEdge && orbit.y < copyTop) {
      if (previousY < copyTop) {
        const step = Math.hypot(orbit.x - previousX, orbit.y - previousY);
        orbit.x = previousX;
        orbit.y = previousY + step;
      } else {
        orbit.y = copyTop;
      }
    }
    position.addVectors(orbit, drift);
    group.position.set(position.x * perspective, position.y * perspective, depth);
    group.rotation.set(
      t * spin + phase,
      t * (.59 + .19 * Math.sin(phase)) + start,
      t * spin * .73 + phase + direction * split,
    );
  }

  function repel(point: Vector2, distance: number, dt: number) {
    delta.subVectors(position, point);
    const length = delta.length();
    if (length > 0 && length < distance) {
      velocity.addScaledVector(delta, dt * (distance - length) * 85 / length);
    }
  }

  function sweep(pointer: Vector2, movement: Vector2) {
    // Use the nearest point along the stroke so a fast swipe cannot skip a piece.
    delta.subVectors(pointer, position);
    const along = MathUtils.clamp(delta.dot(movement) / movement.lengthSq(), 0, 1);
    const distance = delta.addScaledVector(movement, -along).length();
    const influence = 1 - MathUtils.smoothstep(distance, radius * .55, radius + .5);
    impulse.addScaledVector(movement, 90 * influence);
    impulse.clampLength(0, 20);
  }

  function settle(dt: number) {
    velocity.addScaledVector(offset, -24 * dt).multiplyScalar(Math.exp(-9 * dt));
    offset.addScaledVector(velocity, dt);
    // A short kick feeds a slower return. Integrate both decays exactly so the
    // ingredient rejoins its moving orbit without bouncing past it at low FPS.
    const kickRate = 10;
    const returnRate = 1.32;
    const kick = Math.exp(-kickRate * dt);
    const release = Math.exp(-returnRate * dt);
    drift.multiplyScalar(release).addScaledVector(impulse, (release - kick) / (kickRate - returnRate));
    impulse.multiplyScalar(kick);
  }

  return { position, get radius() { return radius; }, move, avoid, repel, sweep, settle };
}
