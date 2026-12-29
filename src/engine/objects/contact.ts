import { getShape } from '@/assets/shapes';
import { rotationMatrix } from '@/engine/aquarium/bounds';
import type { SceneObject } from '@/types/design';

/** Width in centimetres of the columns that shapes are compared in. */
const CELL = 0.5;

/**
 * A shape as upright columns on a grid around its centre. Each column holds the lowest and
 * highest point of the surface there, so there is room under an arch and between branches.
 */
type Columns = {
  /** Grid place of the first column, and how many there are each way. */
  x: number;
  z: number;
  across: number;
  deep: number;
  low: Float32Array;
  high: Float32Array;
};

const cache = new Map<string, Columns>();
const CACHE_LIMIT = 400;

function columnsOf(o: SceneObject): Columns {
  const key = [o.assetId, o.dimensions, o.rotation, o.scale].join('|');
  const cached = cache.get(key);
  if (cached) return cached;
  const { points, triangles } = getShape(o.assetId);
  const m = rotationMatrix(o.rotation);
  const size = o.dimensions.map((d, i) => d * o.scale[i]);
  const turned = new Float32Array(points.length);
  let [minX, maxX, minZ, maxZ] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) {
    const [px, py, pz] = [points[i] * size[0], points[i + 1] * size[1], points[i + 2] * size[2]];
    for (let axis = 0; axis < 3; axis++)
      turned[i + axis] = m[axis][0] * px + m[axis][1] * py + m[axis][2] * pz;
    minX = Math.min(minX, turned[i]);
    maxX = Math.max(maxX, turned[i]);
    minZ = Math.min(minZ, turned[i + 2]);
    maxZ = Math.max(maxZ, turned[i + 2]);
  }
  const x = Math.floor(minX / CELL);
  const z = Math.floor(minZ / CELL);
  const across = Math.floor(maxX / CELL) - x + 1;
  const deep = Math.floor(maxZ / CELL) - z + 1;
  const low = new Float32Array(across * deep).fill(Infinity);
  const high = new Float32Array(across * deep).fill(-Infinity);
  const mark = (px: number, py: number, pz: number) => {
    const at = (Math.floor(pz / CELL) - z) * across + Math.floor(px / CELL) - x;
    if (py < low[at]) low[at] = py;
    if (py > high[at]) high[at] = py;
  };
  for (let t = 0; t < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t] * 3, triangles[t + 1] * 3, triangles[t + 2] * 3];
    const [ax, ay, az] = [turned[a], turned[a + 1], turned[a + 2]];
    const [ux, uy, uz] = [turned[b] - ax, turned[b + 1] - ay, turned[b + 2] - az];
    const [vx, vy, vz] = [turned[c] - ax, turned[c + 1] - ay, turned[c + 2] - az];
    // Enough samples that no column under the triangle is missed, however thin the branch.
    const longest = Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(ux - vx, uz - vz));
    const steps = Math.max(1, Math.ceil((longest / CELL) * 1.5));
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= steps - i; j++) {
        const [s, r] = [i / steps, j / steps];
        mark(ax + s * ux + r * vx, ay + s * uy + r * vy, az + s * uz + r * vz);
      }
  }
  const columns = { x, z, across, deep, low, high };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, columns);
  return columns;
}

/**
 * How far the centre of `upper` must be above the centre of `lower` to rest on it without
 * sinking in. -Infinity if no part of one is over the other.
 */
export function restingGap(upper: SceneObject, lower: SceneObject): number {
  const [u, l] = [columnsOf(upper), columnsOf(lower)];
  const shiftX = Math.round((upper.position[0] - lower.position[0]) / CELL);
  const shiftZ = Math.round((upper.position[2] - lower.position[2]) / CELL);
  const fromX = Math.max(u.x + shiftX, l.x);
  const toX = Math.min(u.x + shiftX + u.across, l.x + l.across);
  const fromZ = Math.max(u.z + shiftZ, l.z);
  const toZ = Math.min(u.z + shiftZ + u.deep, l.z + l.deep);
  let gap = -Infinity;
  for (let z = fromZ; z < toZ; z++) {
    const upperRow = (z - shiftZ - u.z) * u.across - shiftX - u.x;
    const lowerRow = (z - l.z) * l.across - l.x;
    for (let x = fromX; x < toX; x++) {
      const needed = l.high[lowerRow + x] - u.low[upperRow + x];
      if (needed > gap) gap = needed;
    }
  }
  return gap;
}

/** How close to its lowest point a part of the shape must be to count as its foot. */
const FOOT = 1.5;

/**
 * Average of `heightAt` over the foot of an object. On a slope this presses a piece in on the
 * high side and leaves no gap on the low side, as bedding it in by hand does.
 */
export function averageUnder(
  o: SceneObject,
  heightAt: (across: number, forward: number) => number,
): number {
  const c = columnsOf(o);
  let lowest = Infinity;
  for (const low of c.low) if (low < lowest) lowest = low;
  let [sum, count] = [0, 0];
  for (let z = 0; z < c.deep; z++)
    for (let x = 0; x < c.across; x++) {
      if (c.low[z * c.across + x] > lowest + FOOT) continue;
      sum += heightAt(
        o.position[0] + (c.x + x + 0.5) * CELL,
        o.position[2] + (c.z + z + 0.5) * CELL,
      );
      count++;
    }
  return sum / count;
}

/** Whether any part of one object is above or below any part of the other. */
export const sharesFloor = (a: SceneObject, b: SceneObject) => restingGap(a, b) > -Infinity;

/** Deepest any column of one object reaches into the other, in centimetres. 0 when apart. */
export function sinkDepth(a: SceneObject, b: SceneObject): number {
  const height = a.position[1] - b.position[1];
  return Math.max(0, Math.min(restingGap(a, b) - height, restingGap(b, a) + height));
}
