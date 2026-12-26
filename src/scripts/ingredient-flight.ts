import { Group, MathUtils, Vector2, Vector3 } from 'three';

const turn = 2 * Math.PI;

export function createFlight(group: Group, index: number, count: number, size: number) {
  const start = turn * index / count;
  const phase = index * 2.4;
  const direction = index % 2 ? -1 : 1;
  const speed = direction * (.24 + .055 * Math.sin(phase));
  const spin = direction * (.72 + .22 * Math.cos(phase));
  const velocity = new Vector3();
  const offset = new Vector3();
  const delta = new Vector3();
  // Only a mouse sweep may displace the ingredient beyond the visible orbit.
  const drift = new Vector2();
  const impulse = new Vector2();

  function move(time: number, width: number, split: number, pastrySize: number, cameraDistance: number) {
    const t = time * .7;
    const angle = start + t * speed + .37 * Math.sin(t * .61 + phase);
    const swell = .1 * Math.sin(t * .47 + phase) + .06 * Math.cos(t * .73 - phase);
    const reveal = MathUtils.smoothstep(split, 0, .75);
    const depth = Math.sin(angle) * (1.18 + .22 * Math.sin(t * .41 + phase)) * (1 - .28 * reveal) + offset.z;
    const lift = Math.max(0, Math.sin(t * .34 + phase)) ** 4;
    const height = .42 * Math.sin(t * .63 + phase) + .13 * Math.cos(t * 1.13 + start) + .56 * lift;
    const sweep = 1 - Math.max(0, 1 - pastrySize) * Math.sin(angle) ** 2;
    group.scale.setScalar(size * Math.min(1, width * .53) * (1 - .29 * reveal));

    // Allow for the rotating model's full extent at its current depth, including the near side.
    const radius = .28 * group.scale.x;
    const visible = 1 - (depth + radius) / cameraDistance;
    const edge = Math.max(0, width * visible - radius);
    const span = Math.max(edge * (.78 + swell), pastrySize * 1.15);
    const orbit = MathUtils.lerp(span, edge * (.94 + swell * .35), reveal);
    const x = MathUtils.clamp(orbit * Math.cos(angle) + offset.x, -edge, edge) + drift.x;
    const low = radius - visible * (1 - .26 * reveal);
    const high = 1.6 * visible - radius;
    let y = MathUtils.clamp(height * sweep + offset.y, low, high) + drift.y;

    if (reveal > 0) {
      // Project the filling into this ingredient's depth plane. Pass over the
      // cut faces on the way forward and under them on the return trip.
      const far = 1 - (depth - radius) / cameraDistance;
      const halfWidth = pastrySize * far + radius;
      const halfHeight = .62 * pastrySize * far + radius;
      const centre = (1 - pastrySize / 1.22) * .27 * far;
      const clearance = 1 - MathUtils.smoothstep(Math.abs(x), halfWidth, halfWidth + .32 * pastrySize);
      const above = Math.min(high, Math.max(y, centre + halfHeight + .1 * lift));
      const below = Math.max(low, Math.min(y, centre - halfHeight));
      const route = MathUtils.lerp(below, above, MathUtils.smoothstep(Math.sin(angle), -.48, -.08));
      y = MathUtils.lerp(y, route, reveal * clearance);
    }
    group.position.set(x, y, depth);
    group.rotation.set(
      t * spin + phase,
      t * (.59 + .19 * Math.sin(phase)) + start,
      t * spin * .73 + phase + direction * split,
    );
  }

  function repel(point: Vector3, distance: number, dt: number) {
    delta.subVectors(group.position, point);
    const gap = distance - delta.length();
    if (gap > 0) velocity.addScaledVector(delta.normalize(), dt * gap * 65);
  }

  function push(dx: number, dy: number) {
    impulse.x += dx * 15;
    impulse.y += dy * 15;
    impulse.clampLength(0, 9);
  }

  function settle(dt: number) {
    velocity.addScaledVector(offset, -24 * dt).multiplyScalar(Math.exp(-5 * dt));
    offset.addScaledVector(velocity, dt);
    impulse.addScaledVector(drift, -16 * dt).multiplyScalar(Math.exp(-5 * dt));
    drift.addScaledVector(impulse, dt);
  }

  return { group, move, velocity, repel, push, settle };
}
