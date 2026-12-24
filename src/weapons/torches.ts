// Ygnium, the Umbral Flames (Aspect of Melinoë): a pair of owl-headed torches.
import { Mesh, placed } from './mesh';
import type { MaterialName, Vec3 } from './mesh';

const mesh = new Mesh();

function buildTorch() {
  // Gem point, ferrule, wrapped grip and collar.
  mesh.lathe([
    [0, 0, 'glow'], [1.9, .66, 'steel'], [2.1, .72, 'deep'], [2.75, .46, 'iris'], [3.5, .38, 'deep'], [3.6, .4, 'iris'],
    [4.6, .36, 'deep'], [4.7, .4, 'iris'], [5.8, .46, 'steel'], [6, .7, 'deep'], [7.2, .72, 'steel'], [7.45, .5, 'bone'], [7.8, .5, 'bone'],
  ]);
  for (const side of [1, -1]) {
    // Crescent moon on the collar.
    mesh.tube(Array.from({ length: 9 }, (_, i): [Vec3, number, MaterialName] => {
      const angle = .7 + i / 8 * 4.4;
      return [[Math.cos(angle) * .48, 6.6 + Math.sin(angle) * .48, side * .72], .17 * Math.sin((i + .4) / 8.8 * Math.PI), 'edge'];
    }), 1, 6);

    // Half of the owl's head, from the beak out to the ear.
    const at = (x: number, y: number): [number, number] => [x * side, y];
    mesh.plate([at(0, 7.5), at(.5, 7.6), at(1.45, 8.45), at(1.95, 9.2), at(.95, 9.75), at(0, 9.35)], .55, 'teal', 'steel');
    for (const face of [1, -1]) {
      mesh.ellipsoid([side * .8, 8.75, face * .5], [.46, .46, .2], 'dark', 6);
      mesh.ellipsoid([side * .8, 8.75, face * .62], [.24, .24, .2], 'tip', 6);
    }
    // Crescent horn on the ear.
    mesh.tube([
      [[side * 2.05, 10.7, 0], 0, 'glow'], [[side * 1.55, 10.25, 0], .26, 'steel'], [[side * 1.4, 9.7, 0], .4, 'steel'],
      [[side * 1.75, 9.2, 0], .42, 'steel'], [[side * 2.3, 9.1, 0], .28, 'glow'], [[side * 2.85, 9.45, 0], 0, 'glow'],
    ], 1.1);
  }
  // Brow spike and the gem beneath it.
  mesh.tube([[[0, 7.9, 0], .3, 'deep'], [[0, 9, 0], .3, 'steel'], [[0, 9.9, 0], .24, 'glow'], [[0, 10.7, 0], 0, 'glow']], 2.6);
  mesh.ellipsoid([0, 8, 0], [.3, .3, .8], 'iris', 6);

  // The flame floats free of the head.
  mesh.lathe([
    [11.1, 0, 'azure'], [11.35, .85, 'azure'], [11.9, 1.45, 'flame'], [12.5, 1.62, 'flame'], [13.1, 1.42, 'flame'],
    [13.8, .92, 'glow'], [14.6, .36, 'glow'], [15.4, 0, 'glow'],
  ]);
  for (const face of [1, -1]) mesh.ellipsoid([0, 12.4, face * 1.1], [.8, .95, .62], 'edge', 6);
}

const left = placed(.2, -1.9, 0, .6);
const right = placed(-.2, 1.9, 0, -.6);
mesh.within(left, buildTorch);
mesh.within(right, buildTorch);

export const torches = mesh.finish({
  id: 'torches',
  name: 'Ygnium',
  epithet: 'The Umbral Flames',
  lean: 0,
  tips: [left([0, 14.4, 0]), right([0, 14.4, 0])],
  flames: [left([0, 14.4, 0]), right([0, 14.4, 0])],
  strike: { kind: 'push', by: [0, 1.5, 9] },
});
