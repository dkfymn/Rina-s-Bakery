import { Color, Group, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';

export function createCrumbs(pastry: Group) {
  const flakes = Array.from({ length: 42 }, (_, i) => ({
    delay: .05 + Math.random() * .12,
    y: (Math.random() - .5) * .8,
    speed: (i % 2 ? 1 : -1) * (.16 + Math.random() * 1.82),
    rise: .1 + Math.random() * 1.85,
    size: .019 + Math.random() ** 2 * .042,
    spin: (Math.random() - .5) * 26,
  }));
  const mesh = new InstancedMesh(
    new IcosahedronGeometry(1, 0),
    new MeshStandardMaterial({ roughness: .84, flatShading: true }),
    flakes.length,
  );
  const flake = new Object3D();
  const colors = [0xffbb51, 0xd2741c, 0xffcf76, 0xab4c0e];
  flakes.forEach((_, i) => mesh.setColorAt(i, new Color(colors[i % colors.length])));
  mesh.frustumCulled = false;
  pastry.add(mesh);

  return (age: number) => {
    mesh.visible = age < .97;
    if (!mesh.visible) return;
    flakes.forEach(({ delay, y, speed, rise, size, spin }, i) => {
      const t = age - delay;
      const radius = t < 0 ? 0 : size * Math.min(1, t * 20, Math.max(0, (.8 - t) * 4));
      flake.position.set(speed * t, y + rise * t - 2.9 * t * t, .36 + t * (.3 + i % 4 * .2));
      flake.rotation.set(t * spin, i + t * 6, t * spin * .7);
      flake.scale.set(radius, radius * .55, radius * .28);
      flake.updateMatrix();
      mesh.setMatrixAt(i, flake.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
