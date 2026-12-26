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

export function createFlight(group: Group, index: number, count: number, scale: number, modelRadius: number) {
  const start = 2 * Math.PI * index / count;
  const phase = index * 2.4;
  const direction = index % 2 ? -1 : 1;
  const speed = direction * (.24 + .055 * Math.sin(phase));
  const spin = direction * (.72 + .22 * Math.cos(phase));
  const position = new Vector2();
  const velocity = new Vector2();
  const offset = new Vector2();
  const delta = new Vector2();
  // Only a mouse sweep may displace the ingredient beyond the visible orbit.
  const drift = new Vector2();
  const impulse = new Vector2();
  let radius = 0;

  function move(time: number, view: FlightView, split: number) {
    const t = time * .7;
    const angle = start + t * speed + .37 * Math.sin(t * .61 + phase);
    const swell = .1 * Math.sin(t * .47 + phase) + .06 * Math.cos(t * .73 - phase);
    const reveal = MathUtils.smoothstep(split, 0, .7);
    const depth = MathUtils.lerp(
      Math.sin(angle) * (1.18 + .22 * Math.sin(t * .41 + phase)),
      -1.65 + .35 * Math.sin(angle), reveal,
    );

    // Cancel perspective for both the projected position and size. Rotation stays 3D.
    const perspective = 1 - depth / view.distance;
    const size = scale * Math.min(1, view.width * .56);
    group.scale.setScalar(size * perspective);
    radius = size * modelRadius;
    const edge = view.width - radius * (1 + view.width / view.distance);
    const x = edge * Math.cos(angle) * (.8 + .1 * reveal + swell * .6) + offset.x;
    position.x = MathUtils.clamp(x, -edge, edge) + drift.x;

    // The sides extend to the wave. Cross the centre above the copy and actions.
    const side = MathUtils.smoothstep(Math.abs(position.x) - radius, view.copyWidth, view.copyWidth + .35);
    const low = MathUtils.lerp(view.copyTop, view.bottom, side);
    const lift = Math.max(0, Math.sin(t * .34 + phase)) ** 4;
    const height = .55 * Math.sin(t * .63 + phase) + .2 * Math.cos(t * 1.13 + start) + .58 * lift;
    const y = height * (1 + .28 * reveal) - side * (.48 + .22 * reveal) + offset.y;
    const margin = radius * (1 + Math.max(-low, view.top) / view.distance);
    position.y = MathUtils.clamp(y, low + margin, view.top - margin) + drift.y;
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
    const influence = Math.max(0, 1 - distance / (.42 + radius));
    impulse.addScaledVector(movement, 36 * influence);
    impulse.clampLength(0, 12);
  }

  function settle(dt: number) {
    velocity.addScaledVector(offset, -24 * dt).multiplyScalar(Math.exp(-5 * dt));
    offset.addScaledVector(velocity, dt);
    drift.addScaledVector(impulse, dt);
    impulse.addScaledVector(drift, -17 * dt).multiplyScalar(Math.exp(-5 * dt));
  }

  return { position, get radius() { return radius; }, move, repel, sweep, settle };
}
