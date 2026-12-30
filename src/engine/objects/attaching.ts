import { getAsset } from '@/assets/catalogue';
import { anglesOf, rotationMatrix } from '@/engine/aquarium/bounds';
import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import { place } from './objects';

/**
 * Plants aren't solid. Some can be fixed to an exact spot on stone or wood; the others only root
 * in the ground. Their leaves may pass through what is around them. Wood can be woven: it stands
 * in the ground and its branches pass between stones. None of these hold anything up.
 */

/** `attachedTo` for a plant rooted in the ground instead of fixed to a piece. */
export const GROUND = 'ground';
/** How far roots go into the surface, in centimetres, so that no gap shows. */
const ROOT_DEPTH = 0.3;

/** Plants that grow fixed to stone or wood. */
export const isEpiphyte = (assetId: string) => getAsset(assetId)?.growth?.epiphyte ?? false;

/** Plants that only grow in the ground. */
export const isRooted = (assetId: string) => getAsset(assetId)?.growth?.epiphyte === false;

export const canWeave = (o: Pick<SceneObject, 'category'>) => o.category === 'driftwood';
export const isWoven = (o: SceneObject) => canWeave(o) && o.attachedTo === GROUND;
/** Pieces that stand in the ground among the others when added, and never climb on to them. */
export const goesInGround = (o: Pick<SceneObject, 'assetId' | 'category'>) =>
  canWeave(o) || isRooted(o.assetId);
export const isInGround = (o: SceneObject) => goesInGround(o) && o.attachedTo === GROUND;
export const inGround = (o: SceneObject): SceneObject => ({
  ...detached(o),
  attachedTo: GROUND,
  raised: false,
});

export function detached(o: SceneObject): SceneObject {
  if (!o.attachedTo) return o;
  const next = { ...o };
  delete next.attachedTo;
  delete next.lift;
  return next;
}

/** From the centre of a plant to the middle of its base, whichever way it is turned. */
function toRoot(o: SceneObject): Vec3 {
  const down = (-o.dimensions[1] / 2) * o.scale[1];
  return rotationMatrix(o.rotation).map((row) => row[1] * down) as Vec3;
}

/** Where the base of a plant is in the tank. */
export const rootOf = (o: SceneObject) => {
  const offset = toRoot(o);
  return o.position.map((v, i) => v + offset[i]) as Vec3;
};

/** The plant with its base at a point on a piece, or on the ground. */
export function attachedAt(
  plant: SceneObject,
  to: string,
  point: Vec3,
  aquarium: Aquarium,
): SceneObject {
  const offset = toRoot(plant);
  const position = point.map((v, i) => v - offset[i] - (i === 1 ? ROOT_DEPTH : 0)) as Vec3;
  return { ...place(plant, { position }, aquarium), attachedTo: to, raised: false };
}

/** Keeps the base of a fixed plant where it was after its shape or size has changed. */
export function rerooted(before: SceneObject, after: SceneObject, aquarium: Aquarium): SceneObject {
  const [root, offset] = [rootOf(before), toRoot(after)];
  return place(after, { position: root.map((v, i) => v - offset[i]) as Vec3 }, aquarium);
}

const isMoved = (a: SceneObject, b: SceneObject) =>
  (['position', 'rotation', 'scale'] as const).some((key) =>
    a[key].some((v, i) => Math.abs(v - b[key][i]) > 1e-6),
  );

/** Keeps plants on the same spot of their stone or wood after it has moved, turned or changed size. */
export function followHosts(
  before: SceneObject[],
  after: SceneObject[],
  aquarium: Aquarium,
): SceneObject[] {
  if (!after.some((o) => o.attachedTo)) return after;
  const old = new Map(before.map((o) => [o.id, o]));
  const now = new Map(after.map((o) => [o.id, o]));
  return after.map((o) => {
    if (!o.attachedTo || o.locked) return o;
    const plant = old.get(o.id);
    const [from, to] = [old.get(o.attachedTo), now.get(o.attachedTo)];
    if (plant?.attachedTo !== o.attachedTo || !from || !to || !isMoved(from, to)) return o;
    const [a, b] = [rotationMatrix(from.rotation), rotationMatrix(to.rotation)];
    // The turn that takes the old angle of the host to the new one.
    const turn = b.map((row) => a.map((other) => row.reduce((sum, v, i) => sum + v * other[i], 0)));
    const size = to.scale[0] / from.scale[0];
    const arm = plant.position.map((v, i) => (v - from.position[i]) * size);
    const position = turn.map(
      (row, i) => to.position[i] + row.reduce((sum, v, j) => sum + v * arm[j], 0),
    ) as Vec3;
    const own = rotationMatrix(plant.rotation);
    const rotation = anglesOf(
      turn.map((row) => [0, 1, 2].map((c) => row.reduce((sum, v, j) => sum + v * own[j][c], 0))),
    );
    return place(o, { position, rotation }, aquarium);
  });
}
