// Varatha, the Eternal Spear (Aspect of Zagreus). The shaft runs along y, with the blade at the top.
import { Mesh } from './mesh';
import type { Point, Vec3 } from './mesh';

const mesh = new Mesh();

for (const side of [1, -1]) {
  const at = ([x, y]: Point, z: number): Vec3 => [x * side, y, z];

  // Split blade. Each station lists its outer edge, ridge and inner edge.
  const depth = .34;
  const stations: [Point, Point, Point][] = [
    [[.24, 8.1], [.24, 8.1], [.24, 8.1]], [[.66, 6.7], [.46, 6.6], [.26, 6.5]],
    [[.95, 5.6], [.68, 5.5], [.36, 5.5]], [[1.2, 4.2], [.88, 4.2], [.42, 4.2]],
    [[1.36, 3], [1, 2.95], [.48, 2.95]], [[1.34, 2.3], [.94, 2.15], [.5, 2.62]],
    [[0, 1.72], [0, 2.02], [0, 2.42]],
  ];
  for (let i = 0; i < stations.length - 1; i++) {
    const [outer, ridge, inner] = stations[i];
    const [nextOuter, nextRidge, nextInner] = stations[i + 1];
    const base = i === stations.length - 2;
    for (const face of [1, -1]) {
      const z = (i ? depth : .04) * face;
      const nextZ = depth * face;
      mesh.quad(at(outer, 0), at(nextOuter, 0), at(nextRidge, nextZ), at(ridge, z), base ? 'deep' : 'edge');
      mesh.quad(at(ridge, z), at(nextRidge, nextZ), at(nextInner, nextZ * .7), at(inner, z * .7), i < 2 ? 'tip' : base ? 'glow' : 'teal');
      mesh.quad(at(inner, z * .7), at(nextInner, nextZ * .7), at(nextInner, 0), at(inner, 0), i < 2 ? 'tip' : base ? 'glow' : 'deep');
    }
  }

  // Open diamond collar.
  const outside: Point[] = [[.5, 2.05], [1.42, 1.48], [.36, .3], [.3, -.1]];
  const inside: Point[] = [[.3, 1.8], [.92, 1.45], [0, .62], [0, -.1]];
  const half = .24;
  for (let i = 0; i < 3; i++) {
    for (const z of [half, -half]) mesh.quad(at(outside[i], z), at(outside[i + 1], z), at(inside[i + 1], z), at(inside[i], z), 'deep');
    mesh.quad(at(outside[i], half), at(outside[i + 1], half), at(outside[i + 1], -half), at(outside[i], -half), 'teal');
    mesh.quad(at(inside[i], half), at(inside[i + 1], half), at(inside[i + 1], -half), at(inside[i], -half), 'deep');
  }

  // Laurel leaves: x, y, angle in degrees, half length.
  for (const [x, y, angle, length] of [
    [.78, .52, 66, .56], [1.35, .32, 24, .5], [2, .5, 36, .5], [2.62, .72, 50, .42],
    [3, 1.2, 80, .3], [.85, -.62, -55, .56], [1.4, -.22, -24, .5], [2.12, -.02, 2, .48],
  ]) {
    const cos = Math.cos(angle * Math.PI / 180);
    const sin = Math.sin(angle * Math.PI / 180);
    const point = (u: number, v: number, z: number) => at([x + u * cos - v * sin, y + u * sin + v * cos], z);
    const rim = [point(length, 0, 0), point(0, .19, 0), point(-length, 0, 0), point(0, -.19, 0)];
    for (const z of [.15, -.15]) for (let i = 0; i < 4; i++) mesh.tri(rim[i], rim[(i + 1) % 4], point(0, 0, z), 'leaf');
  }
}

// The gem held inside the collar.
const gem: Vec3[] = [[.3, 1.3, 0], [0, 1.62, 0], [-.3, 1.3, 0], [0, .98, 0]];
for (const z of [.3, -.3]) for (let i = 0; i < 4; i++) mesh.tri(gem[i], gem[(i + 1) % 4], [0, 1.3, z], 'glow');

// Turned parts, top to bottom.
mesh.lathe([
  [-.05, .32, 'bone'], [-.8, .24, 'bone'], [-1.55, .32, 'steel'], [-1.75, .46, 'steel'], [-2, .5, 'steel'],
  [-2.25, .42, 'steel'], [-2.4, .2, 'bone'], [-4, .17, 'bone'], [-4.4, .33, 'bone'], [-4.75, .4, 'steel'],
  [-4.95, .36, 'cap'], [-6, .16, 'bone'], [-6.25, .36, 'bone'], [-6.5, .38, 'steel'], [-7, .2, 'teal'],
  [-7.8, .32, 'teal'], [-8.6, .52, 'deep'], [-8.8, .6, 'cap'], [-9.05, .56, 'cap'], [-9.3, .34, 'cap'], [-9.4, 0, 'cap'],
]);

export const spear = mesh.finish({
  id: 'spear',
  name: 'Varatha',
  epithet: 'The Eternal Spear',
  tips: [[0, 8.1, 0]],
  strike: { kind: 'push', by: [0, 3.8, 0] },
});
