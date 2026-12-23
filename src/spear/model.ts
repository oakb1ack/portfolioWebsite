// Varatha, the Eternal Spear (Aspect of Zagreus), as a small triangle mesh.
// The shaft runs along y, with the blade at the top.
export type Vec3 = [number, number, number];
export interface Material { torch: Vec3; moon: Vec3; glow: number }
export interface Triangle { a: Vec3; b: Vec3; c: Vec3; material: number }

const palette = {
  edge: { torch: [238, 252, 244], moon: [240, 246, 255], glow: .12 },
  teal: { torch: [74, 166, 166], moon: [112, 136, 176], glow: 0 },
  deep: { torch: [48, 110, 122], moon: [78, 96, 138], glow: 0 },
  glow: { torch: [74, 240, 150], moon: [176, 214, 255], glow: .5 },
  tip: { torch: [226, 246, 110], moon: [222, 236, 255], glow: .45 },
  bone: { torch: [246, 234, 214], moon: [226, 232, 246], glow: .05 },
  leaf: { torch: [250, 246, 216], moon: [234, 240, 255], glow: .18 },
  steel: { torch: [166, 156, 174], moon: [150, 158, 184], glow: 0 },
  lime: { torch: [134, 240, 50], moon: [160, 200, 255], glow: .4 },
} satisfies Record<string, Material>;
type MaterialName = keyof typeof palette;
const names = Object.keys(palette) as MaterialName[];
export const materials: Material[] = Object.values(palette);

/** The point the spear turns around, subtracted from every vertex. */
const pivot = -.7;
export const spearLength = 17.5;
export const spearTip: Vec3 = [0, 8.1 - pivot, 0];

function buildSpear(): Triangle[] {
  const triangles: Triangle[] = [];
  const place = ([x, y, z]: Vec3): Vec3 => [x, y - pivot, z];
  const tri = (a: Vec3, b: Vec3, c: Vec3, name: MaterialName) =>
    triangles.push({ a: place(a), b: place(b), c: place(c), material: names.indexOf(name) });
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, name: MaterialName) => { tri(a, b, c, name); tri(a, c, d, name); };
  type Point = [number, number];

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
        quad(at(outer, 0), at(nextOuter, 0), at(nextRidge, nextZ), at(ridge, z), base ? 'deep' : 'edge');
        quad(at(ridge, z), at(nextRidge, nextZ), at(nextInner, nextZ * .7), at(inner, z * .7), i < 2 ? 'tip' : base ? 'glow' : 'teal');
        quad(at(inner, z * .7), at(nextInner, nextZ * .7), at(nextInner, 0), at(inner, 0), i < 2 ? 'tip' : base ? 'glow' : 'deep');
      }
    }

    // Open diamond collar.
    const outside: Point[] = [[.5, 2.05], [1.42, 1.48], [.36, .3], [.3, -.1]];
    const inside: Point[] = [[.3, 1.8], [.92, 1.45], [0, .62], [0, -.1]];
    const half = .24;
    for (let i = 0; i < 3; i++) {
      for (const z of [half, -half]) quad(at(outside[i], z), at(outside[i + 1], z), at(inside[i + 1], z), at(inside[i], z), 'deep');
      quad(at(outside[i], half), at(outside[i + 1], half), at(outside[i + 1], -half), at(outside[i], -half), 'teal');
      quad(at(inside[i], half), at(inside[i + 1], half), at(inside[i + 1], -half), at(inside[i], -half), 'deep');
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
      for (const z of [.15, -.15]) for (let i = 0; i < 4; i++) tri(rim[i], rim[(i + 1) % 4], point(0, 0, z), 'leaf');
    }
  }

  // The gem held inside the collar.
  const gem: Vec3[] = [[.3, 1.3, 0], [0, 1.62, 0], [-.3, 1.3, 0], [0, .98, 0]];
  for (const z of [.3, -.3]) for (let i = 0; i < 4; i++) tri(gem[i], gem[(i + 1) % 4], [0, 1.3, z], 'glow');

  // Turned parts, top to bottom: y, radius, material of the section below.
  const profile: [number, number, MaterialName][] = [
    [-.05, .32, 'bone'], [-.8, .24, 'bone'], [-1.55, .32, 'steel'], [-1.75, .46, 'steel'], [-2, .5, 'steel'],
    [-2.25, .42, 'steel'], [-2.4, .2, 'bone'], [-4, .17, 'bone'], [-4.4, .33, 'bone'], [-4.75, .4, 'steel'],
    [-4.95, .36, 'lime'], [-6, .16, 'bone'], [-6.25, .36, 'bone'], [-6.5, .38, 'steel'], [-7, .2, 'teal'],
    [-7.8, .32, 'teal'], [-8.6, .52, 'deep'], [-8.8, .6, 'lime'], [-9.05, .56, 'lime'], [-9.3, .34, 'lime'], [-9.4, 0, 'lime'],
  ];
  const sides = 14;
  const ring = (y: number, radius: number, k: number): Vec3 => {
    const angle = k / sides * 2 * Math.PI;
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
  };
  for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < sides; k++) {
    const [y, radius, name] = profile[i];
    const [nextY, nextRadius] = profile[i + 1];
    quad(ring(y, radius, k), ring(nextY, nextRadius, k), ring(nextY, nextRadius, k + 1), ring(y, radius, k + 1), name);
  }
  return triangles;
}

export const spear = buildSpear();
