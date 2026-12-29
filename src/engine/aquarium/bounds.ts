import type { Aquarium, Vec3 } from '@/types/design';
import { interior, type Box } from './aquarium';

/** Row-major rotation matrix matching Three.js Euler order XYZ. Angles in degrees. */
export function rotationMatrix([rx, ry, rz]: Vec3) {
  const rad = Math.PI / 180;
  const [a, b] = [Math.cos(rx * rad), Math.sin(rx * rad)];
  const [c, d] = [Math.cos(ry * rad), Math.sin(ry * rad)];
  const [e, f] = [Math.cos(rz * rad), Math.sin(rz * rad)];
  return [
    [c * e, -c * f, d],
    [a * f + b * e * d, a * e - b * f * d, -b * c],
    [b * f - a * e * d, b * e + a * f * d, a * c],
  ];
}

/**
 * Exact reach of a shape from its centre once scaled and rotated.
 * `points` is a flat xyz list in centimetres, so irregular rocks rest where their surface is
 * rather than where a loose bounding box would put them.
 */
export function measureExtents(points: ArrayLike<number>, rotation: Vec3, scale: Vec3): Box {
  const m = rotationMatrix(rotation);
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i] * scale[0];
    const y = points[i + 1] * scale[1];
    const z = points[i + 2] * scale[2];
    for (let axis = 0; axis < 3; axis++) {
      const v = m[axis][0] * x + m[axis][1] * y + m[axis][2] * z;
      if (v < min[axis]) min[axis] = v;
      if (v > max[axis]) max[axis] = v;
    }
  }
  return { min, max };
}

/** Rotation of a shape after the whole scene is turned about the vertical. Angles in degrees. */
export function turnAboutVertical(rotation: Vec3, degrees: number): Vec3 {
  const rad = Math.PI / 180;
  const m = rotationMatrix(rotation);
  const [c, s] = [Math.cos(degrees * rad), Math.sin(degrees * rad)];
  const top = m[0].map((v, i) => c * v + s * m[2][i]);
  const middle = m[1];
  const bottom = m[2].map((v, i) => c * v - s * m[0][i]);
  return anglesOf([top, middle, bottom]);
}

/** The angles that make up a rotation matrix, in degrees. */
export function anglesOf([top, middle, bottom]: number[][]): Vec3 {
  const rad = Math.PI / 180;
  const y = Math.asin(Math.max(-1, Math.min(1, top[2])));
  const upright = Math.abs(top[2]) > 0.9999999;
  const x = upright ? Math.atan2(bottom[1], middle[1]) : Math.atan2(-middle[2], bottom[2]);
  const z = upright ? 0 : Math.atan2(-top[1], top[0]);
  const wrap = (v: number) => v - 360 * Math.round(v / 360);
  const first: Vec3 = [x / rad, y / rad, z / rad];
  // Two sets of angles describe every rotation. Give the one with less tipping, so a stone that
  // was only turned still reads as only turned.
  const second: Vec3 = [wrap(first[0] + 180), wrap(180 - first[1]), wrap(first[2] + 180)];
  const tipping = (v: Vec3) => Math.abs(v[0]) + Math.abs(v[2]);
  return tipping(second) < tipping(first) - 1e-6 ? second : first;
}

/** Outline of a shape seen from the front, as [across, up] corners in centimetres. */
export function frontOutline(
  points: ArrayLike<number>,
  rotation: Vec3,
  scale: Vec3,
): [number, number][] {
  const m = rotationMatrix(rotation);
  const flat: [number, number][] = [];
  for (let i = 0; i < points.length; i += 3) {
    const p = [points[i] * scale[0], points[i + 1] * scale[1], points[i + 2] * scale[2]];
    const along = (axis: number) => m[axis][0] * p[0] + m[axis][1] * p[1] + m[axis][2] * p[2];
    flat.push([along(0), along(1)]);
  }
  flat.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const hull: [number, number][] = [];
    for (const p of list) {
      while (hull.length > 1) {
        const [a, b] = hull.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        hull.pop();
      }
      hull.push(p);
    }
    return hull.slice(0, -1);
  };
  return [...half(flat), ...half([...flat].reverse())];
}

export type FitResult = { position: Vec3; fits: boolean };

/** Moves a position the shortest distance that puts the whole shape inside the glass. */
export function fitInside(position: Vec3, extents: Box, aquarium: Aquarium): FitResult {
  const space = interior(aquarium);
  let fits = true;
  const placed = position.map((value, axis) => {
    const low = space.min[axis] - extents.min[axis];
    const high = space.max[axis] - extents.max[axis];
    if (low > high + 1e-6) {
      fits = false;
      // Too big for this axis: stand it on the floor, or centre it between the panels.
      return axis === 1 ? low : (low + high) / 2;
    }
    return Math.max(low, Math.min(high, value));
  }) as Vec3;
  return { position: placed, fits };
}
