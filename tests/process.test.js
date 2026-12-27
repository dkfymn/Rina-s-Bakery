import { expect, test } from 'bun:test';
import { processPose } from '../src/scripts/process-motion';

test('scroll selects each step in both directions and can skip to the menu', () => {
  const jumps = [0, .25, .5, .8, 1, .799, .499, .249, 1, 0];
  expect(jumps.map(p => processPose(p).step)).toEqual([0, 1, 2, 3, 3, 2, 1, 0, 3, 0]);
  expect(processPose(0).lift).toBeGreaterThan(0);
  expect(processPose(.16).lift).toBe(0);
  expect(processPose(.20).lift).toBeGreaterThan(0);
  expect(processPose(.25).lift).toBe(0);
});

test('glaze spreads before sprinkles fall, then the finished caption appears', () => {
  expect(processPose(.25).glaze).toBe(0);
  expect(processPose(.375).glaze).toBeCloseTo(.5);
  expect(processPose(.5)).toMatchObject({ glaze: 1, sprinkles: 0 });
  expect(processPose(.65).sprinkles).toBeCloseTo(.5);
  expect(processPose(.8)).toMatchObject({ sprinkles: 1, reveal: 0 });
  expect(processPose(1)).toMatchObject({ glaze: 1, sprinkles: 1, finish: 1, reveal: 1 });
});

test('the compressed donut preserves the UV reveal, morph and individual landing poses', async () => {
  const models = new URL('../src/assets/models/', import.meta.url);
  const bytes = await Bun.file(new URL('donat-process.glb', models)).arrayBuffer();
  const length = new DataView(bytes).getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length)));
  const root = gltf.nodes.find(node => node.name === 'donat-process');
  const parts = Object.fromEntries(root.children.map(i => [gltf.nodes[i].name, gltf.nodes[i]]));
  const glaze = gltf.meshes[parts['donut-glaze'].mesh];
  const index = glaze.extras.targetNames.indexOf('GlazeSpread');
  expect(glaze.primitives[0].targets[index].POSITION).toBeNumber();
  expect(glaze.primitives[0].attributes.TEXCOORD_0).toBeNumber();
  const sprinkles = parts['donut-sprinkles'].children.map(i => gltf.nodes[i]);
  expect(sprinkles).toHaveLength(126);
  expect(sprinkles.every(node => /^sprinkle-\d+$/.test(node.name) && node.translation?.length === 3)).toBe(true);
  const nodes = [parts['donut-base'], parts['donut-glaze'], ...sprinkles];
  const triangles = nodes.flatMap(node => gltf.meshes[node.mesh].primitives)
    .reduce((count, p) => count + gltf.accessors[p.indices].count / 3, 0);
  expect(triangles).toBeLessThanOrEqual(40000);
  expect(bytes.byteLength).toBeLessThanOrEqual(800000);
  expect(bytes.byteLength + Bun.file(new URL('hero.glb', models)).size).toBeLessThanOrEqual(1500000);
});
