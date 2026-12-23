import type { Vec3 } from './model';

/** Unit quaternion, stored as x, y, z, w. */
export type Quaternion = [number, number, number, number];

export function multiply(a: Quaternion, b: Quaternion): Quaternion {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}

export function normalize<T extends number[]>(v: T): T {
  const length = Math.hypot(...v) || 1;
  return v.map(value => value / length) as T;
}

/** Rotation about the direction of a vector, by its length in radians. */
export function fromVector([x, y, z]: Vec3): Quaternion {
  const angle = Math.hypot(x, y, z);
  if (angle < 1e-7) return [0, 0, 0, 1];
  const s = Math.sin(angle / 2) / angle;
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
}

/** Applies a world-space turn to an orientation. */
export const turn = (q: Quaternion, vector: Vec3) => normalize(multiply(fromVector(vector), q));

export function approach(from: Quaternion, to: Quaternion, amount: number): Quaternion {
  const sign = from.reduce((sum, value, i) => sum + value * to[i], 0) < 0 ? -1 : 1;
  return normalize(from.map((value, i) => value + (to[i] * sign - value) * amount) as Quaternion);
}

export function rotate([a, b, c, w]: Quaternion, [x, y, z]: Vec3): Vec3 {
  const tx = 2 * (b * z - c * y);
  const ty = 2 * (c * x - a * z);
  const tz = 2 * (a * y - b * x);
  return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx];
}

export const cross = (a: Vec3, b: Vec3): Vec3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const scaled = (v: Vec3, by: number): Vec3 => [v[0] * by, v[1] * by, v[2] * by];
