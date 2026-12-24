// Zorephet, the Moonstone Axe (Aspect of Thanatos): a scythe with an eye set in its head.
import { Mesh, placed } from './mesh';
import type { MaterialName, Vec3 } from './mesh';

const mesh = new Mesh();

// Curved haft: wrapped grip, bare middle, wrapped neck.
const haft: [number, number, number, MaterialName][] = [
  [-7.5, -5.6, .5, 'steel'], [-7.2, -5.2, .62, 'deep'], [-6.4, -4.6, .5, 'steel'], [-5.6, -4.2, .46, 'deep'],
  [-4.9, -3.95, .42, 'edge'], [-3.2, -3.3, .42, 'edge'], [-1.2, -2.65, .5, 'edge'], [.9, -2.1, .58, 'edge'],
  [2.6, -1.3, .66, 'edge'], [3, -1.05, .72, 'deep'], [3.7, -.55, .7, 'steel'], [4.3, 0, .72, 'deep'], [5, .6, .8, 'deep'], [5.6, 1.3, .7, 'deep'],
];
mesh.tube(haft.map(([x, y, radius, name]): [Vec3, number, MaterialName] => [[x, y, 0], radius, name]), .75);

// The long blade sweeps back from the head. Outer is the bright spine, inner the cutting edge.
mesh.blade([
  [[-4.2, 5.3], [-4.2, 5.28], [-4.2, 5.25]],
  [[-2.7, 5.65], [-2.7, 5.35], [-2.7, 4.95]],
  [[-.8, 5.62], [-.8, 5.05], [-.8, 4.25]],
  [[1.1, 5.2], [1, 4.4], [.7, 3.25]],
  [[2.9, 4.55], [2.6, 3.6], [2, 2.15]],
  [[4.6, 3.8], [4.2, 2.8], [3.2, 1.05]],
  [[5.6, 3.3], [5.2, 2.2], [4.3, .5]],
], .3, 'edge', 'teal');
// Notches along the seam of the blade.
for (const [x, y] of [[1.4, 4.12], [2.1, 3.82], [2.8, 3.45], [3.4, 3.12]])
  mesh.within(placed(-.45, x, y), () => mesh.plate([[-.3, 0], [0, -.17], [.3, 0], [0, .17]], .36, 'dark', 'dark'));

// Eye, framed on both faces of the head.
mesh.within(placed(-.55, 6, 2.2), () => {
  mesh.ellipsoid([0, 0, 0], [2.7, 1.95, .6], 'bone', 10);
  mesh.ellipsoid([0, 0, 0], [2.25, 1.5, .85], 'dark', 10);
  mesh.ellipsoid([.1, 0, 0], [1.55, 1.3, 1.15], 'iris', 10);
  mesh.ellipsoid([.1, 0, 0], [.5, .95, 1.4], 'dark', 8);
  for (const face of [1, -1]) mesh.ellipsoid([-.45, .5, face * 1.12], [.26, .26, .2], 'edge', 6);
  mesh.tube([[[2.2, .2, 0], .55, 'steel'], [[3.1, 0, 0], .4, 'edge'], [[4.2, -.3, 0], 0, 'edge']], .8);
});
// Scrolls below and behind the eye.
for (const [x, y, size, start] of [[8.5, .1, .85, 2.4], [6.9, -.7, .95, 3.4]]) {
  const scroll = Array.from({ length: 13 }, (_, i): [Vec3, number, MaterialName] => {
    const angle = start - i * .62;
    const radius = size * (1 - i / 15);
    return [[x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 0], .27 - i * .012, i % 6 < 3 ? 'steel' : 'bone'];
  });
  mesh.tube(scroll, 1.6, 6);
}

export const axe = mesh.finish({
  id: 'axe',
  name: 'Zorephet',
  epithet: 'The Moonstone Axe',
  lean: .78,
  tips: [[-4.2, 5.3, 0]],
  strike: { kind: 'swing', angle: 1.15 },
});
