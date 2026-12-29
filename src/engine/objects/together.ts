import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import { interior, type Box } from '@/engine/aquarium/aquarium';
import { turnAboutVertical } from '@/engine/aquarium/bounds';
import { clearFloor, extentsOf, normaliseDegrees, place, sizeLimits } from './objects';

/** A change made to several objects as if they were one solid piece. */
export type Transform = {
  /** Centimetres. */
  move?: Vec3;
  /** Degrees about the vertical through the middle of the objects. */
  turn?: number;
  /** Multiplies the size, keeping the lowest point where it is. */
  resize?: number;
};

const TOLERANCE = 1e-6;

/** The space several objects take up between them, in tank coordinates. */
export function boundsOf(objects: SceneObject[]): Box {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const o of objects) {
    const e = extentsOf(o);
    for (let axis = 0; axis < 3; axis++) {
      min[axis] = Math.min(min[axis], o.position[axis] + e.min[axis]);
      max[axis] = Math.max(max[axis], o.position[axis] + e.max[axis]);
    }
  }
  return { min, max };
}

export const centreOf = ({ min, max }: Box) => min.map((v, i) => (v + max[i]) / 2) as Vec3;

const shift = (objects: SceneObject[], by: Vec3) =>
  objects.map((o) => ({ ...o, position: o.position.map((v, i) => v + by[i]) as Vec3 }));

const isWithin = (box: Box, space: Box) =>
  box.min.every((v, axis) => box.max[axis] - v <= space.max[axis] - space.min[axis] + TOLERANCE);

/** The nearest move to the one asked for that leaves the box inside the glass. */
function permittedMove(box: Box, wanted: Vec3, space: Box): Vec3 {
  return wanted.map((value, axis) => {
    const low = space.min[axis] - box.min[axis];
    const high = space.max[axis] - box.max[axis];
    // Holds something too big for the tank, which is already centred. Leave it there.
    if (low > high + TOLERANCE) return 0;
    return Math.max(low, Math.min(high, value));
  }) as Vec3;
}

/**
 * Moves, turns or resizes objects without changing how they sit relative to each other.
 * Returns null if the arrangement can't fit in the tank that way round.
 */
export function transformTogether(
  objects: SceneObject[],
  { move = [0, 0, 0], turn = 0, resize = 1 }: Transform,
  aquarium: Aquarium,
): SceneObject[] | null {
  if (objects.length === 0) return objects;
  const space = interior(aquarium);
  const before = boundsOf(objects);
  const [cx, , cz] = centreOf(before);
  const floor = before.min[1];
  let next = objects;

  if (resize !== 1) {
    const room = Math.min(
      ...before.min.map((v, i) => (space.max[i] - space.min[i]) / (before.max[i] - v)),
    );
    const largest = Math.min(room, ...objects.map((o) => sizeLimits.max / Math.max(...o.scale)));
    const smallest = Math.max(...objects.map((o) => sizeLimits.min / Math.min(...o.scale)));
    if (smallest > largest) return null;
    const by = Math.max(smallest, Math.min(largest, resize));
    next = next.map((o) => ({
      ...o,
      scale: o.scale.map((s) => s * by) as Vec3,
      position: [
        cx + (o.position[0] - cx) * by,
        floor + (o.position[1] - floor) * by,
        cz + (o.position[2] - cz) * by,
      ],
    }));
  }
  if (turn !== 0) {
    const angle = (turn * Math.PI) / 180;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    next = next.map((o) => {
      const [x, z] = [o.position[0] - cx, o.position[2] - cz];
      return {
        ...o,
        position: [cx + c * x + s * z, o.position[1], cz - s * x + c * z],
        rotation: turnAboutVertical(o.rotation, turn).map(normaliseDegrees) as Vec3,
      };
    });
    if (!isWithin(boundsOf(next), space)) return null;
  }
  return shift(next, permittedMove(boundsOf(next), move, space));
}

/** Brings everything inside a tank that has changed size. Groups keep their arrangement if they fit. */
export function refit(objects: SceneObject[], aquarium: Aquarium): SceneObject[] {
  const space = interior(aquarium);
  const groups = new Map<string, SceneObject[]>();
  for (const o of objects)
    if (o.groupId) groups.set(o.groupId, [...(groups.get(o.groupId) ?? []), o]);
  const moved = new Map<string, SceneObject>();
  for (const members of groups.values()) {
    const box = boundsOf(members);
    if (!isWithin(box, space)) continue;
    for (const o of shift(members, permittedMove(box, [0, 0, 0], space))) moved.set(o.id, o);
  }
  return objects.map((o) => moved.get(o.id) ?? place(o, {}, aquarium));
}

/** Where to put a copy of an arrangement: on clear floor, or just beside the original. */
export function moveForCopy(objects: SceneObject[], others: SceneObject[], aquarium: Aquarium) {
  const box = boundsOf(objects);
  const [cx, , cz] = centreOf(box);
  const reach: Box = {
    min: [box.min[0] - cx, 0, box.min[2] - cz],
    max: [box.max[0] - cx, 0, box.max[2] - cz],
  };
  const clear = clearFloor(reach, others, aquarium, [cx, cz]);
  if (clear) return [clear[0] - cx, 0, clear[1] - cz] as Vec3;
  const space = interior(aquarium);
  const nudges = [3, -3].flatMap((x) => [3, -3].map((z) => permittedMove(box, [x, 0, z], space)));
  return nudges.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) + TOLERANCE ? b : a));
}
