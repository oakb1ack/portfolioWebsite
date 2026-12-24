// A server rack, for the lab machines watched at IBM. Built like the weapons.
import { Mesh } from './mesh';

const mesh = new Mesh();
const units = 4;

mesh.box([0, 0, -.2], [2.9, 5.1, 2.3], 'dark', 'deep');
// The frame: four posts, a cap and a foot.
for (const x of [-3, 3]) for (const z of [-2.5, 2.3]) mesh.box([x, 0, z], [.28, 5.4, .28], 'edge');
for (const y of [-5.5, 5.5]) mesh.box([0, y, -.1], [3.3, .3, 2.75], 'edge', 'steel');
// Few, bold units, so they still read as text: a bright lip, a row of drives and two status lights.
for (let i = 0; i < units; i++) {
  const y = 3.9 - i * 2.6;
  mesh.box([0, y + 1.1, 2.3], [2.7, .16, .35], 'face');
  for (let bay = 0; bay < 3; bay++) mesh.box([-2.05 + bay * .95, y - .15, 2.3], [.3, .72, .2], 'azure');
  mesh.box([1.75, y + .3, 2.35], [.62, .3, .2], 'flame');
  mesh.box([1.75, y - .6, 2.35], [.62, .22, .2], i === 1 ? 'face' : 'deep');
}

export const server = mesh.finish({
  id: 'server',
  name: 'Server rack',
  epithet: 'The Watched Machine',
  lean: 0,
  pitch: .3,
  tips: [[-3, 5.5, 2.3], [3, 5.5, 2.3], [1.3, 0, 2.6]],
  flames: [[1.75, 1.6, 2.7]],
  strike: { kind: 'push', by: [0, 0, 5] },
});
