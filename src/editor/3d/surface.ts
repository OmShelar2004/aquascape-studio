import type { RootState } from '@react-three/fiber';
import * as THREE from 'three';
import type { Vec3 } from '@/types/design';
import { mToCm, mVecToCm } from '@/utils/units';

const ray = new THREE.Raycaster();
const hit = new THREE.Vector3();
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Screen position as the renderer counts it: -1 to 1, from bottom left to top right. */
export function toPointer(canvas: HTMLCanvasElement, x: number, y: number) {
  const box = canvas.getBoundingClientRect();
  return new THREE.Vector2(
    ((x - box.left) / box.width) * 2 - 1,
    1 - ((y - box.top) / box.height) * 2,
  );
}

/** A place in the tank. A direction that can't be seen in the current view is null. */
export type SeenPoint = { across: number | null; forward: number | null };

const piecesIn = (scene: THREE.Scene, pieceIds: string[], ground: boolean) => {
  const pieces: THREE.Object3D[] = [];
  scene.traverse((node) => {
    if ((ground && node.userData.ground) || pieceIds.includes(node.userData.pieceId))
      pieces.push(node);
  });
  return pieces;
};

/** Pixels around the pointer searched for a surface, so thin branches are easy to hit. */
const REACH = [0, 6, 13];

/** The point on the nearest of these pieces under the pointer, or just beside it. */
export function surfaceUnder(
  pointer: THREE.Vector2,
  { camera, scene, size }: Pick<RootState, 'camera' | 'scene' | 'size'>,
  pieceIds: string[],
): { id: string; point: Vec3 } | null {
  const pieces = piecesIn(scene, pieceIds, false);
  if (pieces.length === 0) return null;
  const near = new THREE.Vector2();
  for (const reach of REACH)
    for (let i = 0; i < (reach ? 8 : 1); i++) {
      const angle = (i / 8) * 2 * Math.PI;
      near.set(
        pointer.x + (2 * reach * Math.cos(angle)) / size.width,
        pointer.y + (2 * reach * Math.sin(angle)) / size.height,
      );
      ray.setFromCamera(near, camera);
      const touched = ray.intersectObjects(pieces).find((t) => t.object instanceof THREE.Mesh);
      if (!touched) continue;
      let node: THREE.Object3D | null = touched.object;
      while (node && !node.userData.pieceId) node = node.parent;
      if (node) return { id: node.userData.pieceId, point: mVecToCm(touched.point.toArray()) };
    }
  return null;
}

/**
 * The place in the tank under a point on screen: on the nearest of these pieces or the substrate,
 * or else on the floor. In the front and side views only the sideways place can be known.
 */
export function placeUnder(
  pointer: THREE.Vector2,
  { camera, scene }: Pick<RootState, 'camera' | 'scene'>,
  pieceIds: string[],
): SeenPoint | null {
  ray.setFromCamera(pointer, camera);
  const { origin, direction } = ray.ray;
  if (camera instanceof THREE.OrthographicCamera && Math.abs(direction.y) < 0.01)
    return Math.abs(direction.z) > 0.5
      ? { across: mToCm(origin.x), forward: null }
      : { across: null, forward: mToCm(origin.z) };
  const touched = ray
    .intersectObjects(piecesIn(scene, pieceIds, true))
    .find((i) => i.object instanceof THREE.Mesh);
  if (touched) return { across: mToCm(touched.point.x), forward: mToCm(touched.point.z) };
  // Pointing above the horizon means as far back as the tank goes.
  direction.y = Math.min(direction.y, -0.04);
  direction.normalize();
  if (!ray.ray.intersectPlane(floor, hit)) return null;
  return { across: mToCm(hit.x), forward: mToCm(hit.z) };
}
