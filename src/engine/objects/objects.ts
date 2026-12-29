import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import { getAsset } from '@/assets/catalogue';
import { getOutline } from '@/assets/models';
import { interior, type Box } from '@/engine/aquarium/aquarium';
import { fitInside, measureExtents } from '@/engine/aquarium/bounds';

export type Placement = Partial<Pick<SceneObject, 'position' | 'rotation' | 'scale'>>;

/** A place on the tank floor, in centimetres from its centre. */
export type FloorPoint = { across: number; forward: number };

export const sizeLimits = { min: 0.25, max: 4 } as const;
const RESTING_TOLERANCE = 0.05;

export const extentsOf = (o: Pick<SceneObject, 'assetId' | 'dimensions' | 'rotation' | 'scale'>) =>
  measureExtents(getOutline(o.assetId, o.dimensions), o.rotation, o.scale);

/** Gap between the lowest point of an object and the inside floor. */
export const heightAboveFloor = (o: SceneObject) => o.position[1] + extentsOf(o).min[1];

export const fitsAquarium = (o: SceneObject, aquarium: Aquarium) =>
  fitInside(o.position, extentsOf(o), aquarium).fits;

/** Wraps to (-180, 180] so inspector values stay readable. */
export const normaliseDegrees = (value: number) => {
  const wrapped = ((((value + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
};

/**
 * The single way an object's placement changes. Keeps it inside the glass, and keeps an object
 * that was standing on the floor standing there when it is turned or resized.
 */
export function place(object: SceneObject, change: Placement, aquarium: Aquarium): SceneObject {
  const next: SceneObject = { ...object, ...change };
  if (change.rotation) next.rotation = change.rotation.map(normaliseDegrees) as Vec3;
  if (change.scale) {
    next.scale = change.scale.map((s) =>
      Math.max(sizeLimits.min, Math.min(sizeLimits.max, s)),
    ) as Vec3;
  }
  const extents = extentsOf(next);
  let position = next.position;
  if (!change.position && Math.abs(heightAboveFloor(object)) < RESTING_TOLERANCE) {
    position = [position[0], -extents.min[1], position[2]];
  }
  return { ...next, position: fitInside(position, extents, aquarium).position };
}

export function restOnFloor(object: SceneObject, aquarium: Aquarium): SceneObject {
  const [x, , z] = object.position;
  return place(object, { position: [x, -extentsOf(object).min[1], z] }, aquarium);
}

/** Finds clear floor nearest a place, the middle if not given, for a shape of this reach, or null if the floor is full. */
export function clearFloor(
  own: Box,
  others: SceneObject[],
  aquarium: Aquarium,
  near: [number, number] = [0, 0],
): [number, number] | null {
  const space = interior(aquarium);
  const occupied = others.map((o) => ({ o, e: extentsOf(o) }));
  const isClear = (x: number, z: number) =>
    occupied.every(
      ({ o, e }) =>
        x + own.max[0] <= o.position[0] + e.min[0] ||
        x + own.min[0] >= o.position[0] + e.max[0] ||
        z + own.max[2] <= o.position[2] + e.min[2] ||
        z + own.min[2] >= o.position[2] + e.max[2],
    );
  const candidates: [number, number][] = [];
  const step = 2;
  for (let x = space.min[0] - own.min[0]; x <= space.max[0] - own.max[0]; x += step)
    for (let z = space.min[2] - own.min[2]; z <= space.max[2] - own.max[2]; z += step)
      candidates.push([x, z]);
  candidates.push([0, 0]);
  const distance = ([x, z]: [number, number]) => Math.hypot(x - near[0], z - near[1]);
  candidates.sort((a, b) => distance(a) - distance(b));
  return candidates.find(([x, z]) => isClear(x, z)) ?? null;
}

function clearFloorPosition(
  object: SceneObject,
  others: SceneObject[],
  aquarium: Aquarium,
  near?: [number, number],
): Vec3 {
  const own = extentsOf(object);
  const [x, z] = clearFloor(own, others, aquarium, near) ?? near ?? [0, 0];
  return [x, -own.min[1], z];
}

export function createObject(
  assetId: string,
  others: SceneObject[],
  aquarium: Aquarium,
  /** Where on the floor to stand it. Left out, it goes on clear floor near the middle. */
  at?: FloorPoint,
): SceneObject | null {
  const asset = getAsset(assetId);
  if (!asset) return null;
  const draft: SceneObject = {
    id: crypto.randomUUID(),
    assetId,
    name: uniqueName(asset.name, others),
    category: asset.category,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [...asset.defaultScale],
    dimensions: [...asset.dimensions],
    visible: true,
    locked: false,
  };
  const position: Vec3 = at
    ? [at.across, -extentsOf(draft).min[1], at.forward]
    : clearFloorPosition(draft, others, aquarium);
  return place(draft, { position }, aquarium);
}

export function duplicateObject(
  source: SceneObject,
  others: SceneObject[],
  aquarium: Aquarium,
): SceneObject {
  const copy: SceneObject = {
    ...source,
    id: crypto.randomUUID(),
    name: uniqueName(source.name.replace(/ \d+$/, ''), others),
    locked: false,
    visible: true,
  };
  delete copy.groupId;
  // `ground` holds for a copy too; a stone it was fixed to may not be where the copy is.
  if (copy.attachedTo !== 'ground') delete copy.attachedTo;
  const beside: [number, number] = [source.position[0], source.position[2]];
  const [x, , z] = clearFloorPosition(copy, others, aquarium, beside);
  return place(copy, { position: [x, source.position[1], z] }, aquarium);
}

export function uniqueName(base: string, others: { name: string }[]) {
  const taken = new Set(others.map((o) => o.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}
