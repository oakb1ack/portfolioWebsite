// Shared shapes and colours for building weapons out of triangles.
import { cross, normalize, scaled } from './rotation';

export type Vec3 = [number, number, number];
export type Point = [number, number];
export interface Material { color: Vec3; glow: number }
export interface Triangle { a: Vec3; b: Vec3; c: Vec3; material: number; loose: boolean }
export interface Weapon {
  id: string;
  name: string;
  epithet: string;
  triangles: Triangle[];
  /** Resting tilt in radians. Without one, the weapon lies along the stage's diagonal. */
  lean?: number;
  /** Resting tilt towards the viewer. Leave out to see it slightly from above. */
  pitch?: number;
  /** Where a strike throws sparks from; the ripple starts in their middle. */
  tips: Vec3[];
  /** Points that shed embers all the time. */
  flames?: Vec3[];
  strike:
    | { kind: 'push'; by: Vec3 }
    | { kind: 'swing'; angle: number }
    /** Sends the loose triangles flying this way. */
    | { kind: 'shoot'; by: Vec3 };
}

const palette = {
  edge: { color: [240, 246, 255], glow: .12 },
  teal: { color: [112, 136, 176], glow: 0 },
  deep: { color: [78, 96, 138], glow: 0 },
  glow: { color: [176, 214, 255], glow: .5 },
  tip: { color: [222, 236, 255], glow: .45 },
  bone: { color: [226, 232, 246], glow: .05 },
  leaf: { color: [234, 240, 255], glow: .18 },
  steel: { color: [150, 158, 184], glow: 0 },
  cap: { color: [160, 200, 255], glow: .4 },
  azure: { color: [96, 158, 255], glow: .25 },
  iris: { color: [150, 134, 255], glow: .35 },
  flame: { color: [120, 190, 255], glow: .75 },
  face: { color: [226, 234, 252], glow: .55 },
  dark: { color: [26, 34, 56], glow: 0 },
} satisfies Record<string, Material>;
export type MaterialName = keyof typeof palette;
const names = Object.keys(palette) as MaterialName[];
export const materials: Material[] = Object.values(palette);

type Transform = (point: Vec3) => Vec3;

export class Mesh {
  private triangles: Triangle[] = [];
  private transform: Transform = point => point;
  private loose = false;

  /** Runs `build` with every point moved by `transform`. */
  within(transform: Transform, build: () => void) {
    const outer = this.transform;
    this.transform = point => outer(transform(point));
    build();
    this.transform = outer;
  }

  /** Marks what `build` adds as separate from the weapon, like an arrow on a bow. */
  asLoose(build: () => void) {
    this.loose = true;
    build();
    this.loose = false;
  }

  tri(a: Vec3, b: Vec3, c: Vec3, name: MaterialName) {
    this.triangles.push({ a: this.transform(a), b: this.transform(b), c: this.transform(c), material: names.indexOf(name), loose: this.loose });
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, name: MaterialName) {
    this.tri(a, b, c, name);
    this.tri(a, c, d, name);
  }

  /** Turned shape around y. Each entry is y, radius and the material of the section after it. */
  lathe(profile: [number, number, MaterialName][], sides = 14) {
    const ring = (y: number, radius: number, k: number): Vec3 => {
      const angle = k / sides * 2 * Math.PI;
      return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    };
    for (let i = 0; i < profile.length - 1; i++) for (let k = 0; k < sides; k++) {
      const [y, radius, name] = profile[i];
      const [nextY, nextRadius] = profile[i + 1];
      this.quad(ring(y, radius, k), ring(nextY, nextRadius, k), ring(nextY, nextRadius, k + 1), ring(y, radius, k + 1), name);
    }
  }

  ellipsoid(centre: Vec3, radii: Vec3, name: MaterialName, detail = 8) {
    this.within(([x, y, z]) => [centre[0] + x * radii[0], centre[1] + y * radii[1], centre[2] + z * radii[2]], () => {
      const profile = Array.from({ length: detail + 1 }, (_, i): [number, number, MaterialName] =>
        [-Math.cos(i / detail * Math.PI), Math.sin(i / detail * Math.PI), name]);
      this.lathe(profile, detail * 2);
    });
  }

  /**
   * A round bar along a path that stays roughly in the x–y plane.
   * Each entry is a point, its radius and the material of the section after it.
   * `flatten` squashes it front to back, for blades and feathers.
   */
  tube(path: [Vec3, number, MaterialName][], flatten = 1, sides = 8) {
    const rings = path.map(([point, radius], i) => {
      const before = path[Math.max(0, i - 1)][0];
      const after = path[Math.min(path.length - 1, i + 1)][0];
      const along = normalize<Vec3>([after[0] - before[0], after[1] - before[1], after[2] - before[2]]);
      const across = normalize(cross(along, [0, 0, 1]));
      const out = scaled(cross(across, along), flatten);
      return Array.from({ length: sides }, (_, k): Vec3 => {
        const angle = k / sides * 2 * Math.PI;
        const u = Math.cos(angle) * radius;
        const v = Math.sin(angle) * radius;
        return [point[0] + across[0] * u + out[0] * v, point[1] + across[1] * u + out[1] * v, point[2] + across[2] * u + out[2] * v];
      });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides;
      this.quad(rings[i][k], rings[i + 1][k], rings[i + 1][next], rings[i][next], path[i][2]);
    }
  }

  /** A double-sided blade. Each station lists its outer edge, thick ridge and inner edge. */
  blade(stations: [Point, Point, Point][], depth: number, outside: MaterialName, inside: MaterialName) {
    for (let i = 0; i < stations.length - 1; i++) for (const z of [depth, -depth]) {
      const [outer, ridge, inner] = stations[i];
      const [nextOuter, nextRidge, nextInner] = stations[i + 1];
      this.quad([...outer, 0], [...nextOuter, 0], [...nextRidge, z], [...ridge, z], outside);
      this.quad([...ridge, z], [...nextRidge, z], [...nextInner, 0], [...inner, 0], inside);
    }
  }

  /** A flat convex plate with straight sides. */
  plate(outline: Point[], depth: number, face: MaterialName, side: MaterialName) {
    for (let i = 0; i < outline.length; i++) {
      const next = outline[(i + 1) % outline.length];
      if (i > 0 && i < outline.length - 1) for (const z of [depth, -depth]) this.tri([...outline[0], z], [...outline[i], z], [...next, z], face);
      this.quad([...outline[i], depth], [...next, depth], [...next, -depth], [...outline[i], -depth], side);
    }
  }

  /** An upright box, given its middle and half its size. `face` covers the front and back. */
  box([x, y, z]: Vec3, [w, h, d]: Vec3, face: MaterialName, side = face) {
    this.within(point => [point[0] + x, point[1] + y, point[2] + z], () =>
      this.plate([[-w, -h], [w, -h], [w, h], [-w, h]], d, face, side));
  }

  /** Finishes a weapon, moving its middle, or the given centre, to the origin so that it turns around it. */
  finish({ tips, flames, centre, ...details }: Omit<Weapon, 'triangles'> & { centre?: Point }): Weapon {
    const points = this.triangles.filter(triangle => !triangle.loose).flatMap(({ a, b, c }) => [a, b, c]);
    const middle = centre ?? [0, 1].map(axis => {
      const values = points.map(point => point[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const centred = ([x, y, z]: Vec3): Vec3 => [x - middle[0], y - middle[1], z];
    return {
      ...details,
      triangles: this.triangles.map(t => ({ ...t, a: centred(t.a), b: centred(t.b), c: centred(t.c) })),
      tips: tips.map(centred),
      flames: flames?.map(centred),
    };
  }
}

/** Turns points around z, then moves them. */
export const placed = (angle: number, x: number, y: number, z = 0): Transform => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return point => [x + point[0] * cos - point[1] * sin, y + point[0] * sin + point[1] * cos, z + point[2]];
};
