import { Group, MathUtils, Vector2 } from 'three';
import { ingredients, motion, noise } from './ingredient-motion';

// Coordinates on the pastry plane, measured in half-heights of the food frame.
export type FlightView = {
  width: number;
  top: number;
  bottom: number;
  copyTop: number;
  copyWidth: number;
  distance: number;
  unit: number;
  compact: boolean;
};

export function createFlight(group: Group, index: number, count: number) {
  const ingredient = ingredients[index % ingredients.length];
  const copy = Math.floor(index / ingredients.length);
  const baseRadius = ingredient.radius * (1 - .04 * copy);
  const [centerX, centerY, depth] = ingredient.placements[copy];
  const { orbit: path, idle, cursor, depth: range, wander } = motion;
  const start = 2 * Math.PI * index / count;
  const phase = index * 2.4;
  const direction = index % 2 ? -1 : 1;
  const speed = direction * (path.speed + .055 * Math.sin(phase));
  const inertia = ingredient.inertia * (1 + cursor.inertiaSpread * Math.sin(phase));
  const spin = direction * (path.spin + .22 * Math.cos(phase)) / inertia;
  const bend = cursor.returnCurve * direction / inertia;
  const kickRate = cursor.kickRate / Math.sqrt(inertia);
  const vary = ([min, max]: readonly number[], seed: number) =>
    MathUtils.lerp(min, max, .5 + .5 * Math.sin(phase + seed));
  const frequency = vary(idle.speed, 1);
  const driftRate = vary(wander.frequency, 5);
  const seed = index * 4;
  const swayX = vary(idle.x, 2);
  const swayY = vary(idle.y, 3);
  const tilt = MathUtils.degToRad(vary(idle.degrees, 4));
  const position = new Vector2();
  const velocity = new Vector2();
  const offset = new Vector2();
  const delta = new Vector2();
  const orbit = new Vector2();
  const target = new Vector2();
  const separation = new Vector2();
  const shift = new Vector2();
  let previousView: FlightView | undefined;
  let previousTime = 0;
  // Only a mouse sweep may displace the ingredient beyond the visible orbit.
  const drift = new Vector2();
  const wake = new Vector2();
  const impulse = new Vector2();
  let radius = 0;
  let spinOffset = 0;
  let spinVelocity = 0;
  let far = false;

  function avoid(point: Vector2, distance: number) {
    delta.subVectors(position, point);
    const length = delta.length();
    if (length > 0 && length < distance) {
      separation.addScaledVector(delta, (distance - length) / length);
    }
  }

  function follow(x: number, y: number, time: number, view: FlightView) {
    const dt = time - previousTime;
    if (previousView?.width !== view.width || previousView.unit !== view.unit || dt < 0) {
      orbit.set(x, y);
    } else {
      // Steer around neighbours and back onto the path. Neither correction
      // can add distance to the step the orbit would have taken on its own.
      delta.set(x, y).sub(target);
      const distance = delta.length();
      delta.addScaledVector(separation, path.separation * dt);
      delta.x += (target.x - orbit.x) * path.tracking * dt;
      delta.y += (target.y - orbit.y) * path.tracking * dt;
      orbit.add(delta.setLength(distance));
    }
    separation.set(0, 0);
    target.set(x, y);
    previousTime = time;
    previousView = view;
  }

  function move(time: number, view: FlightView, split: number, parallax?: Vector2) {
    const t = time * path.rate;
    const wave = time * frequency + phase;
    const amplitude = view.compact ? motion.mobile.amplitude : 1;
    const dx = swayX * (.72 * Math.sin(wave) + .28 * Math.sin(wave * 1.67));
    const dy = swayY * (.7 * Math.cos(wave * .83) + .3 * Math.sin(wave * 1.31));
    // Preserve the broad orbit while varying its heading and span independently.
    const clock = time * driftRate + index * .37;
    const turn = noise(clock, seed);
    const swell = noise(clock * .73, seed + 1);
    const rise = noise(clock * .89, seed + 2);
    const tumble = noise(clock * 1.16, seed + 3);
    const angle = start + t * speed + .2 * Math.sin(t * .61 + phase) + wander.heading * turn;
    const reveal = MathUtils.smoothstep(split, 0, .7);
    const layer = MathUtils.clamp(.9 + .36 * Math.sin(angle) + .32 * (depth - .9), range.min, range.max);
    const proximity = (layer - range.min) / (range.max - range.min);
    const gain = MathUtils.lerp(motion.parallax.farGain, motion.parallax.nearGain, proximity);
    if (parallax) {
      // Near pieces lead the scroll. Distant and heavier ones follow more slowly.
      const lag = (5 + 10 * proximity) / inertia;
      shift.lerp(parallax, previousView ? 1 - Math.exp(-lag * (time - previousTime)) : 1);
    }
    const z = MathUtils.lerp(
      Math.sin(angle) * (1.18 + .22 * Math.sin(t * .41 + phase)) + (depth - .9) * .25,
      -1.85 + .88 * (layer - .9), reveal,
    );
    if (far !== (layer < range.far)) {
      far = layer < range.far;
      group.traverse(node => node.layers.set(far ? 1 : 0));
    }

    // Cancel perspective for both the projected position and size. Rotation stays 3D.
    const perspective = 1 - z / view.distance;
    radius = baseRadius * Math.min(1, view.width * .56);
    group.scale.setScalar(radius * perspective / ingredient.modelRadius);
    const edge = view.width - radius * (1 + view.width / view.distance);
    const x = edge * Math.cos(angle) * (.8 + .1 * reveal + swell * wander.width) + offset.x
      + (centerX - 50) * .02 * view.width + (dx * amplitude + shift.x * gain) / view.unit;
    const orbitX = MathUtils.clamp(x, -edge, edge);

    // The sides extend to the wave. Cross the centre above the copy and actions.
    const side = MathUtils.smoothstep(Math.abs(orbitX) - radius, view.copyWidth, view.copyWidth + .8);
    const low = MathUtils.lerp(view.copyTop, view.bottom, side);
    const lift = Math.max(0, Math.sin(t * .34 + phase)) ** 4;
    const height = .42 * Math.sin(t * .63 + phase) + .15 * Math.cos(t * 1.13 + start)
      + .54 * lift + wander.height * rise;
    const y = height * (1 + .28 * reveal) * (view.compact ? motion.mobile.orbitHeight : 1)
      - side * (.48 + .22 * reveal) + offset.y
      + (50 - centerY) * .02 + (dy * amplitude + shift.y * gain) / view.unit;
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
    // The faster decay trails the initial push less. Their difference bends
    // the return sideways without changing its destination or causing a snap.
    position.x -= (drift.y - wake.y) * bend;
    position.y += (drift.x - wake.x) * bend;
    group.position.set(position.x * perspective, position.y * perspective, z);
    group.rotation.set(
      t * spin + phase + wander.tumble * tumble,
      t * (.59 + .19 * Math.sin(phase)) / inertia + start + .36 * rise,
      t * spin * .73 + phase + direction * split + tilt * amplitude * Math.sin(wave) + .28 * turn + spinOffset,
    );
  }

  function repel(point: Vector2, dt: number, tap = false) {
    if (!previousView || !radius) return;
    const reach = radius + cursor.padding / previousView.unit;
    delta.subVectors(position, point);
    const distance = delta.length();
    if (distance >= reach) return;
    if (distance === 0) delta.set(Math.cos(phase), Math.sin(phase));
    else delta.divideScalar(distance);
    const force = (1 - distance / reach) * cursor.strength / previousView.unit;
    const push = force * (tap ? cursor.tap : dt) / inertia;
    velocity.addScaledVector(delta, push);
    spinVelocity += (delta.x - .5 * delta.y) * push * cursor.spinGain;
  }

  function sweep(pointer: Vector2, movement: Vector2) {
    // Use the nearest point along the stroke so a fast swipe cannot skip a piece.
    if (!previousView || !movement.lengthSq()) return;
    delta.subVectors(pointer, position);
    const along = MathUtils.clamp(delta.dot(movement) / movement.lengthSq(), 0, 1);
    const distance = delta.addScaledVector(movement, -along).length();
    const reach = radius + cursor.padding / previousView.unit;
    const influence = Math.max(0, 1 - distance / reach);
    if (!influence) return;
    // Signed distance to the stroke separates pieces on opposite sides of it.
    const side = delta.cross(movement) / (reach * movement.length());
    const angle = side * cursor.deflection;
    const push = cursor.sweep * influence / inertia;
    const forward = Math.cos(angle) * push;
    const lateral = Math.sin(angle) * push;
    impulse.x += movement.x * forward - movement.y * lateral;
    impulse.y += movement.y * forward + movement.x * lateral;
    impulse.clampLength(0, cursor.maxImpulse / inertia);
    spinVelocity += (movement.x - .5 * movement.y - 1.6 * side * movement.length()) * push * cursor.spinGain;
  }

  function settle(dt: number) {
    velocity.addScaledVector(offset, -cursor.stiffness * dt).multiplyScalar(Math.exp(-cursor.damping * dt));
    spinVelocity = MathUtils.clamp(spinVelocity, -cursor.maxSpinSpeed, cursor.maxSpinSpeed);
    spinVelocity -= (cursor.spinStiffness * spinOffset + cursor.spinDamping * spinVelocity) * dt;
    spinOffset += spinVelocity * dt;
    offset.addScaledVector(velocity, dt);
    // A short kick feeds a slower return. Integrate both decays exactly so the
    // ingredient rejoins its moving orbit without bouncing past it at low FPS.
    const { returnRate } = cursor;
    const kick = Math.exp(-kickRate * dt);
    const release = Math.exp(-returnRate * dt);
    drift.multiplyScalar(release).addScaledVector(impulse, (release - kick) / (kickRate - returnRate));
    const fast = release * release;
    wake.multiplyScalar(fast).addScaledVector(impulse, (fast - kick) / (kickRate - 2 * returnRate));
    impulse.multiplyScalar(kick);
  }

  return { group, position, get radius() { return radius; }, move, avoid, repel, sweep, settle };
}
