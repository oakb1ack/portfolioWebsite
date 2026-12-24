// A binary tree, for the data structures taught at ACM. Built like the weapons.
import { Mesh } from './mesh';
import type { Vec3 } from './mesh';

const mesh = new Mesh();
const leaves: Vec3[] = [];

/** Each level turns a little, so the tree has depth from every side. */
function grow(at: Vec3, spread: number, level: number) {
  const radius = 1.15 - level * .17;
  mesh.ellipsoid(at, [radius, radius, radius], level === 0 ? 'flame' : level === 1 ? 'edge' : 'azure', 6);
  if (level === 2) { leaves.push(at); return; }
  for (const side of [-1, 1]) {
    const next: Vec3 = [at[0] + side * spread, at[1] - 3.7, at[2] + side * (level ? -1.5 : 1.2)];
    mesh.tube([[at, .3, 'steel'], [next, .3, 'steel']], 1, 6);
    grow(next, spread / 2, level + 1);
  }
}
const root: Vec3 = [0, 3.7, 0];
grow(root, 3.5, 0);

export const tree = mesh.finish({
  id: 'tree',
  name: 'Binary tree',
  epithet: 'The Branching Path',
  lean: 0,
  tips: leaves,
  flames: [root],
  strike: { kind: 'swing', angle: .7 },
});
