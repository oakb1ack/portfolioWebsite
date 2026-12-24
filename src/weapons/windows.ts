// Three linked browser windows, for HackUTA's three web apps. Built like the weapons.
import { Mesh } from './mesh';
import type { Vec3 } from './mesh';

const mesh = new Mesh();

function browser(content: () => void) {
  mesh.box([0, 0, 0], [3.1, 2.1, .16], 'dark', 'edge');
  for (const y of [-2.1, 2.1]) mesh.box([0, y, 0], [3.25, .14, .26], 'edge');
  for (const x of [-3.1, 3.1]) mesh.box([x, 0, 0], [.15, 2.1, .26], 'edge');
  mesh.box([0, 1.6, .1], [2.95, .36, .16], 'azure');
  content();
}
const bar = (x: number, y: number, width: number, height: number, bright = false) =>
  mesh.box([x, y, .2], [width, height, .1], bright ? 'flame' : 'teal');

const centres: Vec3[] = [[-2.7, 2.7, -2.2], [2.7, .2, 0], [-2.1, -2.9, 2.2]];
const pages = [
  // The event website, the registration form and the dashboard's chart.
  () => { bar(0, .35, 2.3, .5, true); bar(-1.2, -.9, 1.1, .55); bar(1.2, -.9, 1.1, .55); },
  () => { bar(-.3, .65, 2, .26); bar(-.3, -.2, 2, .26); bar(-1.2, -1.2, 1.1, .36, true); },
  () => { for (const [i, h] of [.5, .95, .7, 1.25].entries()) bar(-1.9 + i * 1.25, -1.65 + h, .4, h, i === 3); },
];
centres.forEach(([x, y, z], i) => mesh.within(([px, py, pz]) => [px + x, py + y, pz + z], () => browser(pages[i])));

export const windows = mesh.finish({
  id: 'windows',
  name: 'Web apps',
  epithet: 'The Three Windows',
  lean: 0,
  pitch: .16,
  tips: centres,
  strike: { kind: 'push', by: [0, 0, 6] },
});
