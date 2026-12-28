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

// Projected bounds of hero.glb across the split, including the small idle tilt.
// Keep the full width clear even before the two halves reach their final pose.
const crust = { left: -1.26, right: 1.15, top: .69, bottom: -.77, front: .42, back: -.8 };
const slideEnd = .76;
const gap = .055;
const driftRange = .02;

type Slot = {
  index: number;
  position: Vector2;
  side: number;
  x: number;
  y: number;
  radius: number;
  normal: Vector2;
  limit: number;
};

function radiusFor(index: number, view: FlightView) {
  return ingredients[index].radius * motion.ingredientScale * Math.min(1, view.width * .56);
}

// Reserve space once per opening, largest pieces first. The normals point
// away from the pastry so that even a fast inward sweep slides along it.
function placeSlots(slots: Slot[], view: FlightView, size: number) {
  const sway = driftRange * size;
  for (const slot of slots) {
    const side = slot.side;
    const r = radiusFor(slot.index, view);
    slot.radius = r;
    const edge = view.width - r * (1 + view.width / view.distance) - sway;
    const margin = r * (1 + Math.max(-view.bottom, view.top) / view.distance) + sway;
    const ceiling = view.top - margin;
    const floor = view.bottom + margin;
    const goalX = Math.min(edge * .85, 1.35 * size + r);
    const goalY = MathUtils.clamp(slot.position.y, -.9 * size, .9 * size);
    let best = Infinity;
    // Try the nearest side first. Only use the opposite side if this one
    // cannot accommodate the piece without crowding a larger neighbour.
    for (const sign of [side, -side]) {
      const outer = (sign < 0 ? -crust.left : crust.right) * size + r + gap;
      const upper = crust.top * size + r + gap;
      const lower = crust.bottom * size - r - gap;
      // Sloped shoulders measured on the same model. These allow a diagonal
      // escape when a tablet leaves too little room above and on the sides.
      const shoulder = (sign < 0 ? 1.41 : 1.22) * size + Math.SQRT2 * (r + gap);
      const base = (sign < 0 ? 1.46 : 1.74) * size + Math.SQRT2 * (r + gap);

      // The grid is bounded independently of pixel density.
      for (let col = 0; col <= 20; col++) {
        const x = edge * (1 - .8 * col / 20);
        for (let row = 0; row <= 36; row++) {
          const y = MathUtils.lerp(ceiling, floor, row / 36);
          if (x < view.copyWidth + r + sway && y < view.copyTop + margin) continue;
          const flank = x >= outer + sway;
          const above = y >= upper + sway;
          const below = y <= lower - sway;
          const corner = !flank && !above && !below;
          const diagonal = y > 0 ? shoulder : base;
          if (corner && x + Math.abs(y) < diagonal + 2 * sway) continue;
          let cost = (x - goalX) ** 2 + (y - goalY) ** 2;
          if (sign !== side) cost += 10;
          if (!flank) cost += corner ? 4 : .18;
          if (cost >= best) continue;
          for (const other of slots) {
            if (other === slot) break;
            const overlap = r + other.radius + 3 * sway - Math.hypot(sign * x - other.x, y - other.y);
            if (overlap > 0) cost += 5000 * overlap ** 2;
          }
          if (cost >= best) continue;
          best = cost;
          slot.x = sign * x;
          slot.y = y;
          if (flank) {
            slot.normal.set(sign, 0);
            slot.limit = outer;
          } else if (corner) {
            slot.normal.set(sign, Math.sign(y)).normalize();
            slot.limit = diagonal / Math.SQRT2;
          } else {
            slot.normal.set(0, above ? 1 : -1);
            slot.limit = above ? upper : -lower;
          }
        }
      }
      if (best < 10) break;
    }
  }
}

export function createFlightField() {
  const slots: Slot[] = [];
  let layout: FlightView | undefined;
  let lastTime = -Infinity;
  let slide = 0;

  function register(index: number, position: Vector2) {
    const slot = { index, position, side: 0, x: 0, y: 0, radius: 0, normal: new Vector2(), limit: 0 };
    slots.push(slot);
    slots.sort((a, b) => ingredients[b.index].radius - ingredients[a.index].radius);
    return slot;
  }

  function update(view: FlightView, split: number, time: number) {
    // Open in sync with the crust. Ease back more slowly if the idle orbit
    // has drifted to the other side during a long pause on the filling.
    const t = Math.min(1, split / slideEnd);
    const target = t + t * t * (1 - t); // zero velocity on arrival
    if (target >= slide) slide = target;
    else slide = MathUtils.lerp(target, slide, Math.exp(-5 * Math.max(0, time - lastTime)));
    lastTime = time;
    if (split === 0 && slide < .001) {
      layout = undefined;
      slide = 0;
    }
    if (!slide || layout === view) return slide;
    if (layout && layout.width === view.width && layout.top === view.top && layout.bottom === view.bottom
      && layout.copyTop === view.copyTop && layout.copyWidth === view.copyWidth && layout.distance === view.distance) {
      layout = view;
      return slide;
    }
    if (!layout) {
      for (const slot of slots) {
        slot.side = Math.sign(slot.position.x) || (slot.index % 2 ? 1 : -1);
      }
    }
    placeSlots(slots, view, Math.min(1.16, view.width * .64));
    layout = view;
    return slide;
  }
  // A stationary cursor can keep applying pressure. Share the free gap
  // between neighbours, without limiting an actual swipe out of the hero.
  function hover(slot: Slot, push: Vector2, sway: number) {
    let fraction = 1;
    for (const other of slots) {
      const dx = other.x - slot.x;
      const dy = other.y - slot.y;
      const approach = dx * push.x + dy * push.y;
      if (approach <= 0) continue;
      const length = Math.hypot(dx, dy);
      const space = Math.max(0, length - slot.radius - other.radius - 3 * sway);
      fraction = Math.min(fraction, .5 * space * length / approach);
    }
    return fraction;
  }

  return { register, update, hover };
}

export function createFlight(group: Group, index: number, field = createFlightField()) {
  const ingredient = ingredients[index];
  const [centerX, centerY, depth] = ingredient.placement;
  const { orbit: path, idle, cursor, depth: range, wander } = motion;
  const start = 2 * Math.PI * index / ingredients.length;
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
  const slot = field.register(index, position);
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
  let front = false;
  let covering = false;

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
    const slide = field.update(view, split, time);
    const layer = MathUtils.clamp(.9 + .36 * Math.sin(angle) + .32 * (depth - .9), range.min, range.max);
    const proximity = (layer - range.min) / (range.max - range.min);
    const gain = MathUtils.lerp(motion.parallax.farGain, motion.parallax.nearGain, proximity);
    if (parallax) {
      // Near pieces lead the scroll. Distant and heavier ones follow more slowly.
      const lag = (5 + 10 * proximity) / inertia;
      shift.lerp(parallax, previousView ? 1 - Math.exp(-lag * (time - previousTime)) : 1);
    }
    const orbitZ = Math.sin(angle) * (1.18 + .22 * Math.sin(t * .41 + phase)) + (depth - .9) * .25;
    if (far !== (layer < range.far)) {
      far = layer < range.far;
      group.traverse(node => node.layers.set(far ? 1 : 0));
    }

    radius = radiusFor(index, view);
    const edge = view.width - radius * (1 + view.width / view.distance);
    const x = edge * Math.cos(angle) * (.8 + swell * wander.width) + offset.x
      + (centerX - 50) * .02 * view.width + (dx * amplitude + shift.x * gain) / view.unit;
    const orbitX = MathUtils.clamp(x, -edge, edge);

    // The sides extend to the wave. Cross the centre above the copy and actions.
    const side = MathUtils.smoothstep(Math.abs(orbitX) - radius, view.copyWidth, view.copyWidth + .8);
    const low = MathUtils.lerp(view.copyTop, view.bottom, side);
    const lift = Math.max(0, Math.sin(t * .34 + phase)) ** 4;
    const height = .42 * Math.sin(t * .63 + phase) + .15 * Math.cos(t * 1.13 + start)
      + .54 * lift + wander.height * rise;
    const y = height * (view.compact ? motion.mobile.orbitHeight : 1)
      - side * .48 + offset.y
      + (50 - centerY) * .02 + (dy * amplitude + shift.y * gain) / view.unit;
    const margin = radius * (1 + Math.max(-view.bottom, view.top) / view.distance);
    const previousX = orbit.x;
    const previousY = orbit.y;
    // The visible pieces now have separate destinations. Steering their
    // hidden idle orbits from those positions would accelerate the slide.
    if (slide > 0) separation.set(0, 0);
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
    // Keep the idle orbit running underneath the split for a continuous return.
    const pushX = drift.x - (drift.y - wake.y) * bend;
    const pushY = drift.y + (drift.x - wake.x) * bend;
    position.set(orbit.x + pushX, orbit.y + pushY);
    const size = Math.min(1.16, view.width * .64);
    if (slide > 0) {
      const sway = driftRange * size;
      const pressure = field.hover(slot, offset, sway);
      const laneX = MathUtils.clamp(slot.x + sway * Math.sin(time * .91 + phase) + offset.x * pressure, -edge, edge);
      const laneY = MathUtils.clamp(slot.y + sway * Math.cos(time * .76 + phase) + offset.y * pressure,
        view.bottom + margin, view.top - margin);
      // Cancel just the inward component of a push. A sweep can still
      // carry the piece tangentially along this face or out of the frame.
      delta.set(laneX + pushX, laneY + pushY);
      delta.addScaledVector(slot.normal, Math.max(0, slot.limit - slot.normal.dot(delta)));
      position.lerp(delta, slide);
    }

    // Leave the projected silhouette before crossing its depth. Reverse the
    // depth change first on closing. Perspective compensation keeps size fixed.
    const laneZ = -1.85 + .88 * (layer - .9);
    const depthBlend = MathUtils.smoothstep(split, slideEnd, 1);
    let z = MathUtils.lerp(orbitZ, laneZ, depthBlend);
    const inside = slide > 0 && slide < 1 && position.x > crust.left * size - radius - gap
      && position.x < crust.right * size + radius + gap
      && position.y > crust.bottom * size - radius - gap
      && position.y < crust.top * size + radius + gap;
    if (inside) {
      // Lock the face while the projected ingredient overlaps the crust,
      // including if a cursor sweep moves it there during a reversal.
      if (!covering) front = z > 0;
      const frontZ = (crust.front * size + radius) / (1 + radius / view.distance);
      const backZ = (crust.back * size - radius) / (1 - radius / view.distance);
      z = front ? Math.max(z, frontZ) : Math.min(z, backZ);
    }
    covering = inside;
    const perspective = 1 - z / view.distance;
    group.scale.setScalar(radius * perspective);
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
