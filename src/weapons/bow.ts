// Coronacht, the Heart-Seeker Bow (Aspect of Zagreus). The string runs along y and the arrow points to +x.
import { Mesh } from './mesh';
import type { Point, Vec3 } from './mesh';

const mesh = new Mesh();

for (const side of [1, -1]) {
  const at = (x: number, y: number): Point => [x, y * side];
  // Limb: narrow at the nock, widest beside the grip.
  mesh.blade([
    [at(-3.1, 7.7), at(-3.1, 7.65), at(-3.1, 7.6)],
    [at(-2.2, 7.25), at(-2.35, 7.05), at(-2.5, 6.85)],
    [at(-1.35, 6), at(-1.7, 5.85), at(-2.05, 5.7)],
    [at(-.15, 4.4), at(-.65, 4.1), at(-1.15, 3.8)],
    [at(1.5, 2.7), at(.85, 2.4), at(.1, 1.95)],
    [at(2.45, 1.6), at(1.75, 1.35), at(.8, .95)],
    [at(2.55, .75), at(1.9, .65), at(1, .55)],
  ], .5, 'iris', 'teal');
  mesh.blade([[at(2.55, .75), at(1.9, .65), at(1, .55)], [at(2.1, .55), at(1.75, .5), at(1.4, .5)]], .5, 'steel', 'steel');

  // Pale teeth where the two halves of the limb meet, and dark thorns behind.
  for (const [x, y] of [[.3, 3.5], [.95, 2.85], [1.5, 2.2], [1.85, 1.5]]) for (const z of [.2, -.2])
    mesh.tri([x - .55, (y + .2) * side, z], [x + .3, (y - .45) * side, z], [x - .1, (y + .25) * side, z * 3.4], 'edge');
  for (const [x, y, toX, toY] of [[.7, 3.5, 1.9, 4.3], [1.5, 2.7, 3.1, 3.3], [2.1, 2.1, 4.1, 2.5], [2.45, 1.5, 4.4, 1.55], [2.5, .95, 3.8, .8]])
    mesh.tube([[[x, y * side, 0], .24, 'deep'], [[(x + toX) / 2, (y + toY) / 2 * side, 0], .17, 'teal'], [[toX, toY * side, 0], 0, 'teal']], 1, 5);
}
// Link joining the limbs, offset so that the arrow passes beside it.
mesh.tube([[[1.6, .9, -.2], .16, 'steel'], [[1.3, .4, -.5], .16, 'bone'], [[1.3, -.4, -.5], .16, 'steel'], [[1.6, -.9, -.2], .16, 'steel']], 1, 6);
mesh.tube([[[-2.8, 7.4, 0], .08, 'azure'], [[-2.8, 0, 0], .08, 'azure'], [[-2.8, -7.4, 0], .08, 'azure']], 1, 5);

mesh.asLoose(() => {
  mesh.tube([[[-4.6, 0, 0], .18, 'glow'], [[2.9, 0, 0], .18, 'glow']], 1, 6);
  for (const x of [2.9, 3.7, 4.5])
    mesh.tube([[[x, 0, 0], .1, 'iris'], [[x + .4, 0, 0], .32, 'glow'], [[x + .8, 0, 0], .1, 'glow']], 1, 6);
  const head: Vec3[] = [[5.3, 0, 0], [6.7, 1.1, 0], [10, 0, 0], [6.7, -1.1, 0]];
  for (const z of [.36, -.36]) head.forEach((point, i) =>
    mesh.tri(point, head[(i + 1) % 4], [6.7, 0, z], i === 0 || i === 3 ? 'iris' : 'edge'));
});

export const bow = mesh.finish({
  id: 'bow',
  name: 'Coronacht',
  epithet: 'The Heart-Seeker Bow',
  lean: .4,
  tips: [[10, 0, 0]],
  strike: { kind: 'shoot', by: [1, 0, 0] },
});
