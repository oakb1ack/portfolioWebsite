// Caladan's photonic crystal laser, built like the weapons: light trapped in a plate of
// triangular holes leaves straight up as a beam.
import { Mesh } from './mesh';
import type { MaterialName, Point, Vec3 } from './mesh';

const mesh = new Mesh();
const half = 4.8;
const cells = 4;
const inner = half - .45;
const pitch = inner * 2 / cells;

/** A square slab lying flat. */
function slab(size: number, bottom: number, top: number, face: MaterialName, side: MaterialName) {
  const corners: Point[] = [[-size, -size], [size, -size], [size, size], [-size, size]];
  const at = (y: number) => corners.map(([x, z]): Vec3 => [x, y, z]);
  const low = at(bottom);
  const high = at(top);
  mesh.quad(low[0], low[1], low[2], low[3], side);
  mesh.quad(high[0], high[1], high[2], high[3], face);
  for (let i = 0; i < 4; i++) mesh.quad(low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], side);
}

/** One cell of the crystal: a square with a triangular hole through it. */
function cell(x: number, z: number, bottom: number, top: number) {
  const h = pitch / 2;
  const square: Point[] = [[-h, -h], [h, -h], [h, h], [-h, h]];
  // Turned a further eighth, so that every triangle points away from the viewer.
  const hole = ([[0, -h * .95], [h * .82, h * .47], [-h * .82, h * .47]] as Point[])
    .map(([px, pz]): Point => [(px + pz) * Math.SQRT1_2, (pz - px) * Math.SQRT1_2]);
  const up = ([px, pz]: Point, y: number): Vec3 => [x + px, y, z + pz];
  for (const y of [bottom, top]) for (const [a, b, c] of [
    [square[0], square[1], hole[0]], [square[1], hole[1], hole[0]], [square[1], square[2], hole[1]],
    [square[2], square[3], hole[1]], [square[3], hole[2], hole[1]], [square[3], square[0], hole[2]], [square[0], hole[0], hole[2]],
  ]) mesh.tri(up(a, y), up(b, y), up(c, y), 'dark');
  for (let i = 0; i < 3; i++) mesh.quad(up(hole[i], bottom), up(hole[(i + 1) % 3], bottom), up(hole[(i + 1) % 3], top), up(hole[i], top), 'flame');
}

// Turned to stand on a corner, so two sides always show.
mesh.within(([x, y, z]) => [(x - z) * Math.SQRT1_2, y, (x + z) * Math.SQRT1_2], () => {
  // The crystal in its bright frame.
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++)
    cell(-inner + pitch * (i + .5), -inner + pitch * (j + .5), 1.2, 1.7);
  for (let i = 0; i < 4; i++) mesh.within(([x, y, z]) => [[x, y, z], [-z, y, x], [-x, y, -z], [z, y, -x]][i] as Vec3, () => {
    for (const y of [1.2, 1.75]) mesh.quad([-half, y, half], [half, y, half], [inner, y, inner], [-inner, y, inner], 'edge');
    mesh.quad([-half, 1.2, half], [half, 1.2, half], [half, 1.75, half], [-half, 1.75, half], 'steel');
  });
  // Below it, the glowing layer that feeds it and the stepped base.
  slab(half * .93, .35, .75, 'tip', 'flame');
  slab(half, -1.1, -.45, 'teal', 'steel');
  slab(half * .74, -1.9, -1.1, 'dark', 'teal');
  slab(half * .48, -2.7, -1.9, 'dark', 'steel');
  // Posts pin the layers together at the corners.
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mesh.within(([px, y, pz]) => [px + x * half, y, pz + z * half], () => mesh.lathe([
    [-2.2, 0, 'edge'], [-1.4, .42, 'steel'], [1.5, .42, 'edge'], [1.9, .62, 'edge'], [2.4, .38, 'glow'], [4, 0, 'glow'],
  ], 6));
});

// The spike below.
mesh.lathe([[-2.7, 1.6, 'steel'], [-3.6, .8, 'edge'], [-4, 1.25, 'edge'], [-4.5, .75, 'azure'], [-7.6, 0, 'azure']], 8);

// The beam. A strike sends it off, and a new one rises out of the crystal.
mesh.asLoose(() => mesh.lathe([
  [1.7, 0, 'flame'], [1.72, 1.25, 'flame'], [2.5, .85, 'glow'], [4, .7, 'tip'], [7.2, .7, 'tip'], [9.2, 0, 'tip'],
], 10));

export const laser = mesh.finish({
  id: 'laser',
  name: 'Caladan',
  epithet: 'The Crystal Laser',
  lean: 0,
  pitch: .78,
  centre: [0, .6],
  tips: [[0, 7, 0], [6.8, 3, 0], [-6.8, 3, 0], [0, 3, 6.8], [0, 3, -6.8]],
  flames: [[0, 2, 0]],
  strike: { kind: 'shoot', by: [0, 1, 0] },
});
