import * as THREE from 'three';
import type { Vec3 } from '@/types/design';
import { buildAnubias } from './plant';
import { buildRock } from './rock';
import { buildSpiderWood } from './wood';

/**
 * Generated stand-ins, one per catalogue asset. Each is built once, resized to exactly the
 * dimensions in the catalogue, centred on its origin, then shared by every copy in the scene.
 */
const builders: Record<string, () => THREE.BufferGeometry> = {
  'dragon-stone': () =>
    buildRock({
      seed: 11,
      base: '#8d6b45',
      dark: '#35271b',
      light: '#b99a6b',
      pits: 46,
      pitDepth: 0.34,
      ridges: 0.07,
      layers: 0.006,
    }),
  'seiryu-stone': () =>
    buildRock({
      seed: 29,
      base: '#66727a',
      dark: '#2e363c',
      light: '#b3bbbd',
      pits: 9,
      pitDepth: 0.16,
      ridges: 0.21,
      layers: 0.012,
    }),
  'ohko-stone': () =>
    buildRock({
      seed: 47,
      base: '#94704d',
      dark: '#43301f',
      light: '#c4a67a',
      pits: 28,
      pitDepth: 0.24,
      ridges: 0.08,
      layers: 0.03,
    }),
  'spider-wood': () => buildSpiderWood(5),
  anubias: () => buildAnubias(3),
};

const geometries = new Map<string, THREE.BufferGeometry>();
const pointLists = new Map<string, ArrayLike<number>>();
const keyFor = (assetId: string, dimensions: Vec3) => `${assetId}|${dimensions.join('x')}`;

/** Geometry in centimetres. Shared: callers must not modify or dispose it. */
export function getShapeGeometry(assetId: string, dimensions: Vec3): THREE.BufferGeometry {
  const key = keyFor(assetId, dimensions);
  const cached = geometries.get(key);
  if (cached) return cached;
  const geometry = builders[assetId]?.() ?? new THREE.BoxGeometry(1, 1, 1);
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  geometry.center();
  geometry.scale(dimensions[0] / size.x, dimensions[1] / size.y, dimensions[2] / size.z);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometries.set(key, geometry);
  return geometry;
}

/** Outline points used to measure where the shape really reaches. */
export function getShapePoints(assetId: string, dimensions: Vec3): ArrayLike<number> {
  const key = keyFor(assetId, dimensions);
  let points = pointLists.get(key);
  if (!points) {
    points = getShapeGeometry(assetId, dimensions).attributes.position.array;
    pointLists.set(key, points);
  }
  return points;
}
