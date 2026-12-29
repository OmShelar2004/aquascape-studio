import type { Vec3 } from '@/types/design';
import packed from './shapes.json';

/** Corners are -0.5 to 0.5 of the listed size; each three `triangles` point at three corners. */
export type Shape = { points: Float32Array; triangles: Uint16Array };

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** Written by `scripts/assets/shapes.ts` from the GLB files. Do not edit by hand. */
const source: Record<string, { points: string; triangles: string } | undefined> = packed;
const shapes = new Map<string, Shape>();

const corners: Vec3[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [
  (i & 1) - 0.5,
  ((i >> 1) & 1) - 0.5,
  ((i >> 2) & 1) - 0.5,
]);
/** Stands in for models this version of the app doesn't know. */
const solidBox: Shape = {
  points: new Float32Array(corners.flat()),
  triangles: new Uint16Array([0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6]),
};

/** A simplified solid version of a model, known before the model itself has downloaded. */
export function getShape(assetId: string): Shape {
  const cached = shapes.get(assetId);
  if (cached) return cached;
  const entry = source[assetId];
  const shape = entry
    ? {
        points: Float32Array.from(bytes(entry.points), (v) => v / 255 - 0.5),
        triangles: new Uint16Array(bytes(entry.triangles).buffer),
      }
    : solidBox;
  shapes.set(assetId, shape);
  return shape;
}
