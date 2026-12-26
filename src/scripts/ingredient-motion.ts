import { MathUtils, Vector2 } from 'three';

// Distances for idle and input are CSS pixels, angles are degrees, time is seconds.
export const motion = {
  maxStep: .033,
  mobile: { width: 700, amplitude: .55, orbitHeight: .82, hideEvery: 3 },
  idle: { x: [6, 16], y: [12, 28], degrees: [4, 12], speed: [.5, 1] },
  orbit: { rate: .7, speed: .24, spin: .72, separation: 4, tracking: 2 },
  wander: { frequency: [.19, .32], heading: .48, width: .13, height: .48, tumble: .56 },
  depth: { min: .5, max: 1.3, far: .69, backgroundResolution: .65 },
  parallax: { x: 27, y: 21, scroll: .21, mouseEase: 7, scrollEase: 6, farGain: .4, nearGain: 1.55 },
  cursor: {
    padding: 40, strength: 2500, sweep: 90, maxImpulse: 20, kickRate: 10, returnRate: 1.32,
    deflection: 1.45, returnCurve: .78, inertiaSpread: .12,
    stiffness: 24, damping: 9, tap: .1,
    spinStiffness: 60, spinDamping: 8, spinGain: .48, maxSpinSpeed: 5,
  },
};

// Interpolate between seeded values, with zero slope at each join. Sampling
// by elapsed time keeps the same path at different display refresh rates.
function sample(key: number) {
  const value = Math.sin(key * 12.9898 + 78.233) * 43758.5453;
  return 2 * (value - Math.floor(value)) - 1;
}

export function noise(time: number, seed: number) {
  const cell = Math.floor(time);
  const key = cell + seed * 997;
  return MathUtils.lerp(sample(key), sample(key + 1), MathUtils.smootherstep(time - cell, 0, 1));
}

// Each placement is [orbit centre X %, orbit centre Y %, depth]. The first
// radius is measured in hero.glb, the second is the desired on-screen radius.
export const ingredients = [
  { name: 'wortel', inertia: .96, modelRadius: .15, radius: .245, placements: [[50, 51, .84], [48, 49, 1.2], [52, 50, .58]] },
  { name: 'telur', inertia: 1.1, modelRadius: .263, radius: .135, placements: [[49, 50, 1.15], [51, 52, .7], [50, 48, .95]] },
  { name: 'daun-bawang', inertia: .85, modelRadius: .164, radius: .30, placements: [[50, 49, .66], [48, 51, 1], [52, 50, 1.3]] },
  { name: 'kentang', inertia: 1.24, modelRadius: .161, radius: .18, placements: [[51, 51, 1.06], [50, 48, .5], [49, 50, .82]] },
  { name: 'seledri', inertia: .9, modelRadius: .226, radius: .36, placements: [[50, 49, 1.25], [52, 51, .88], [48, 50, .64]] },
] as const;

export function createParallax() {
  const mouse = new Vector2();
  const value = new Vector2();
  const cursor = new Vector2();
  let scroll = 0;
  function update(dt: number, sectionScroll: number, compact: boolean) {
    const p = motion.parallax;
    const amount = compact ? motion.mobile.amplitude : 1;
    const follow = 1 - Math.exp(-p.mouseEase * dt);
    scroll = MathUtils.lerp(scroll, sectionScroll * p.scroll, 1 - Math.exp(-p.scrollEase * dt));
    cursor.x = MathUtils.lerp(cursor.x, mouse.x * p.x, follow);
    cursor.y = MathUtils.lerp(cursor.y, mouse.y * p.y, follow);
    return value.set(cursor.x, cursor.y + scroll).multiplyScalar(amount);
  }
  return { mouse, update };
}
