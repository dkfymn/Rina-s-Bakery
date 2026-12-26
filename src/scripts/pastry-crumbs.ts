import { Color, Group, InstancedMesh, MeshStandardMaterial, Object3D, OctahedronGeometry } from 'three';

export function createCrumbs(pastry: Group) {
  // A few broad crust flakes catch the light among the finer crumbs.
  const flakes = Array.from({ length: 64 }, (_, i) => {
    const large = i % 3 === 0;
    return {
      delay: .08 + Math.random() * .2,
      life: .76 + Math.random() * .34,
      y: (Math.random() - .5) * .72,
      speed: (i % 2 ? 1 : -1) * (.12 + Math.random() * (large ? .85 : 1.65)),
      rise: .45 + Math.random() * 1.55,
      size: large ? .055 + Math.random() * .04 : .023 + Math.random() * .027,
      spin: (Math.random() - .5) * 19,
    };
  });
  const mesh = new InstancedMesh(
    new OctahedronGeometry(1),
    new MeshStandardMaterial({ roughness: .8, flatShading: true }),
    flakes.length,
  );
  const flake = new Object3D();
  const colors = [0xe58b24, 0x9e400c, 0xffc45b, 0xc1570d];
  flakes.forEach((_, i) => mesh.setColorAt(i, new Color(colors[i % colors.length])));
  mesh.frustumCulled = false;
  pastry.add(mesh);

  const end = Math.max(...flakes.map(f => f.delay + f.life));
  return (age: number) => {
    mesh.visible = age < end;
    if (!mesh.visible) return;
    flakes.forEach(({ delay, life, y, speed, rise, size, spin }, i) => {
      const t = Math.max(0, age - delay);
      const radius = size * Math.max(0, Math.min(1, t * 16, (life - t) * 4));
      flake.position.set(speed * t, y + rise * t - 2.25 * t * t, .44 + t * (.35 + i % 4 * .16));
      flake.rotation.set(t * spin, i + t * 5, t * spin * .65);
      flake.scale.set(radius, radius * .65, radius * .3);
      flake.updateMatrix();
      mesh.setMatrixAt(i, flake.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
