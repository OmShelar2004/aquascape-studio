import type { Aquarium, Vec3 } from '@/types/design';
import { interior, type Box } from './aquarium';

/** Row-major rotation matrix matching Three.js Euler order XYZ. Angles in degrees. */
function rotationMatrix([rx, ry, rz]: Vec3) {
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
