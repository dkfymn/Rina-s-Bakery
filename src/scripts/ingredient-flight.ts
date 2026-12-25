import { Group, Vector3 } from 'three';

const turn = 2 * Math.PI;

export function createFlight(group: Group, index: number, count: number, size: number) {
  // Stagger the starting positions and vary each path without jitter between frames.
  const start = turn * index / count;
  const phase = index * 2.4;
  const direction = index % 2 ? -1 : 1;
  const speed = direction * (.24 + .055 * Math.sin(phase));
  const spin = direction * (.72 + .22 * Math.cos(phase));
  const velocity = new Vector3();
  const offset = new Vector3();
  const delta = new Vector3();

  function move(time: number, width: number, split: number, pastrySize: number) {
    const angle = start + time * speed + .37 * Math.sin(time * .61 + phase);
    const swell = .29 * Math.sin(time * .47 + phase) + .19 * Math.cos(time * .73 - phase);
    // An expanding ellipse crosses the viewport edge and then curves back through the centre.
    const span = Math.max(width * (.83 + swell + .12 * split), pastrySize * (1.15 + .36 * split));
    const depth = Math.sin(angle) * (1.18 + .22 * Math.sin(time * .41 + phase));
    const lift = Math.max(0, Math.sin(time * .34 + phase)) ** 4;
    const height = .42 * Math.sin(time * .63 + phase) + .13 * Math.cos(time * 1.13 + start) + .56 * lift;
    // Narrow the vertical sweep near the centre when the pastry scales down on mobile.
    const sweep = 1 - Math.max(0, 1 - pastrySize) * Math.sin(angle) ** 2;
    group.position.set(span * Math.cos(angle), height * sweep, depth).add(offset);
    group.rotation.set(
      time * spin + phase,
      time * (.59 + .19 * Math.sin(phase)) + start,
      time * spin * .73 + phase + direction * split,
    );
    group.scale.setScalar(size * Math.min(1, width * .53));
  }

  function repel(point: Vector3, distance: number, dt: number) {
    delta.subVectors(group.position, point);
    const gap = distance - delta.length();
    if (gap > 0) velocity.addScaledVector(delta.normalize(), dt * gap * 65);
  }

  function settle(dt: number) {
    velocity.addScaledVector(offset, -24 * dt).multiplyScalar(Math.exp(-5 * dt));
    offset.addScaledVector(velocity, dt);
  }

  return { group, move, velocity, repel, settle };
}
