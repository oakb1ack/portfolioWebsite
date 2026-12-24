// A bacteriophage, the virus in the NSF RTG population models. Built like the weapons.
import { Mesh } from './mesh';
import type { MaterialName, Vec3 } from './mesh';

const mesh = new Mesh();

// The head: a long icosahedron with every other facet lit.
const ring = (y: number, turned: number) => Array.from({ length: 6 }, (_, i): Vec3 => {
  const angle = (i + turned) / 6 * 2 * Math.PI;
  return [Math.cos(angle) * 2.5, y, Math.sin(angle) * 2.5];
});
const upper = ring(5.4, 0);
const lower = ring(2.9, .5);
for (let i = 0; i < 6; i++) {
  const next = (i + 1) % 6;
  const alternate = (a: MaterialName, b: MaterialName) => i % 2 ? a : b;
  mesh.tri([0, 7.4, 0], upper[i], upper[next], alternate('edge', 'azure'));
  mesh.tri(upper[i], upper[next], lower[i], alternate('teal', 'glow'));
  mesh.tri(lower[i], lower[next], upper[next], alternate('azure', 'steel'));
  mesh.tri([0, 1.1, 0], lower[i], lower[next], alternate('steel', 'teal'));
}

// Collar, ringed tail and base plate.
mesh.lathe([[1.5, .5, 'edge'], [1.3, 1.15, 'edge'], [.95, 1.15, 'edge'], [.8, .5, 'dark']], 10);
for (let i = 0; i < 6; i++) {
  const y = .8 - i * .72;
  mesh.lathe([[y, .45, 'dark'], [y - .16, .82, 'steel'], [y - .54, .82, 'dark'], [y - .72, .45, 'dark']], 10);
}
mesh.lathe([[-3.5, .5, 'edge'], [-3.7, 1.45, 'edge'], [-4.1, 1.45, 'steel'], [-4.4, .4, 'flame'], [-5.9, 0, 'flame']], 6);

// Six jointed legs.
for (let i = 0; i < 6; i++) {
  const angle = (i + .5) / 6 * 2 * Math.PI;
  mesh.within(([x, y, z]) => [x * Math.cos(angle) - z * Math.sin(angle), y, x * Math.sin(angle) + z * Math.cos(angle)], () => mesh.tube([
    [[1.2, -3.9, 0], .26, 'steel'], [[3.9, -1.3, 0], .34, 'edge'], [[4.25, -1.6, 0], .3, 'azure'], [[5.3, -6.1, 0], .2, 'glow'], [[5.8, -6.3, 0], 0, 'glow'],
  ], 1, 6));
}

export const phage = mesh.finish({
  id: 'phage',
  name: 'Bacteriophage',
  epithet: 'The Bacteria Hunter',
  lean: 0,
  tips: [[0, -5.9, 0], [5.3, -6.1, 0], [-5.3, -6.1, 0]],
  flames: [[0, -5.6, 0]],
  strike: { kind: 'push', by: [0, -2.2, 0] },
});
