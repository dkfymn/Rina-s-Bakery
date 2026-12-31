import { expect, test } from 'bun:test';
import {
  easeOutBack, easeOutBounce, PROCESS_STEPS, processCameraZoom, processDonutRotation,
  processDonutScale, processPose, processStep, processStepProgress, processTitleReveal,
  titleCharProgress,
} from '../src/scripts/process-motion';

test('scroll selects each step in both directions and can skip to the menu', () => {
  const jumps = [0, .25, .5, .8, 1, .799, .499, .249, 1, 0];
  expect(jumps.map(p => processPose(p).step)).toEqual([0, 1, 2, 3, 3, 2, 1, 0, 3, 0]);
  expect(processPose(0).lift).toBeCloseTo(.47);
  expect(processPose(.2).lift).toBeCloseTo(0);
  expect(processPose(.12).lift).toBeGreaterThan(0);
  expect(processPose(.25).lift).toBe(0);
});

test('the donut bounces, impacts and wobbles only while landing', () => {
  expect(easeOutBounce(0)).toBe(0);
  expect(easeOutBounce(1)).toBe(1);
  expect(easeOutBounce(.4)).toBeLessThan(1);
  expect(processPose(.085).impact).toBeGreaterThan(.8);
  expect(processPose(.11).wobble).not.toBe(0);
  const impactScale = processDonutScale(processPose(.085));
  expect(impactScale.y).toBeLessThan(impactScale.x);
  expect(processPose(.2)).toMatchObject({ impact: 0, wobble: 0 });
  expect(processPose(.25)).toMatchObject({ impact: 0, wobble: 0 });
  expect(processPose(.83).settle).toBeGreaterThan(0);
});

test('chocolate drops land before the existing glaze shader spreads, then sprinkles fall', () => {
  expect(processPose(.19).drops).toBe(0);
  expect(processPose(.25)).toMatchObject({ drops: expect.any(Number), glaze: 0 });
  expect(processPose(.25).drops).toBeGreaterThan(0);
  expect(processPose(.29)).toMatchObject({ drops: 1, glaze: 0 });
  expect(processPose(.375).glaze).toBeGreaterThan(0);
  expect(processPose(.5)).toMatchObject({ glaze: 1, sprinkles: 0 });
  expect(processPose(.65).sprinkles).toBeCloseTo(.5);
  expect(processPose(.8)).toMatchObject({ sprinkles: 1, reveal: 0 });
  expect(processPose(1)).toMatchObject({ drops: 1, glaze: 1, sprinkles: 1, finish: 1, reveal: 1 });
  expect(processPose(.86).caption).toBeGreaterThan(processPose(.86).cta);
  expect(processPose(.9).caption).toBeGreaterThan(processPose(.9).cta);
  expect(processPose(1).overshoot).toBe(0);
  expect(processPose(.68)).toEqual(processPose(.68));
});

test('finish adds a full showcase turn, camera push-in and a settling overshoot', () => {
  const start = processPose(.8);
  const finish = processPose(1);
  const rotationStart = processDonutRotation(.8, start);
  const rotationEnd = processDonutRotation(1, finish);
  expect(start.finish).toBe(0);
  expect(finish.finish).toBe(1);
  expect(rotationEnd.y - rotationStart.y).toBeGreaterThan(Math.PI * 2);
  expect(rotationEnd.y % (Math.PI * 2)).toBeCloseTo(-.52 + .97, 5);
  expect(processCameraZoom(processPose(0))).toBe(1);
  expect(processCameraZoom(finish)).toBeGreaterThan(1);
  const peak = processDonutScale(processPose(.9));
  const settled = processDonutScale(finish);
  expect(peak.x).toBeGreaterThan(settled.x);
  expect(settled.x).toBeCloseTo(1.08, 5);
});

test('title characters reveal in order from scroll and reverse deterministically', () => {
  expect(processTitleReveal(850, 1000)).toBe(0);
  expect(processTitleReveal(350, 1000)).toBe(1);
  expect(processTitleReveal(0, 1000)).toBe(1);
  expect(processTitleReveal(700, 1000)).toBeLessThan(processTitleReveal(500, 1000));
  expect(processTitleReveal(500, 1000)).toBeLessThan(processTitleReveal(300, 1000));
  expect(titleCharProgress(0, 0, 20)).toBe(0);
  expect(titleCharProgress(0, 19, 20)).toBe(0);
  expect(titleCharProgress(1, 0, 20)).toBe(1);
  expect(titleCharProgress(1, 19, 20)).toBe(1);
  expect(titleCharProgress(.5, 0, 20)).toBeGreaterThan(titleCharProgress(.5, 19, 20));
  expect(titleCharProgress(.4, 5, 20)).toBe(titleCharProgress(.4, 5, 20));
  expect(easeOutBack(1)).toBe(1);
  expect(easeOutBack(.7)).toBeGreaterThan(1);
});

test('prev/next targets land on a pose that shows each step', () => {
  expect(PROCESS_STEPS).toBe(4);
  for (let step = 0; step < PROCESS_STEPS; step++) {
    expect(processStep(processStepProgress(step))).toBe(step);
  }
  expect(processStepProgress(0)).toBeLessThan(processStepProgress(1));
  expect(processStepProgress(1)).toBeLessThan(processStepProgress(2));
  expect(processStepProgress(2)).toBeLessThan(processStepProgress(3));
  expect(processStepProgress(PROCESS_STEPS - 1)).toBe(1);
  expect(processStepProgress(-1)).toBe(processStepProgress(0));
  expect(processStepProgress(PROCESS_STEPS)).toBe(processStepProgress(PROCESS_STEPS - 1));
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
