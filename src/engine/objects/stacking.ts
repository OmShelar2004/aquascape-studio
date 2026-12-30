import { interior } from '@/engine/aquarium/aquarium';
import { groundAt } from '@/engine/aquarium/substrate';
import type { Aquarium, SceneObject, Vec3 } from '@/types/design';
import {
  canWeave,
  detached,
  followHosts,
  GROUND,
  inGround,
  isInGround,
  isRooted,
  isWoven,
} from './attaching';
import { averageUnder, restingGap, sharesFloor } from './contact';
import { extentsOf, place, type Placement } from './objects';

/**
 * Objects are solid. Their order in the design is the order they are stacked in: each one rests
 * on the ground, or on whatever comes before it and is underneath. Changing what lies on what is
 * therefore only a change of order, and nothing can end up inside anything else.
 */

const TOLERANCE = 0.05;

type Support = { height: number; on: SceneObject | null };

/** Where an object comes to rest if lowered on to these ones. The floor is bare without a tank. */
function supportFor(object: SceneObject, below: SceneObject[], aquarium?: Aquarium): Support {
  const ground = aquarium?.substrate
    ? averageUnder(object, (across, forward) => groundAt(aquarium, across, forward))
    : 0;
  let support: Support = { height: ground - extentsOf(object).min[1], on: null };
  for (const other of below) {
    if (other.attachedTo) continue;
    const height = other.position[1] + restingGap(object, other);
    if (height > support.height + 1e-6) support = { height, on: other };
  }
  return support;
}

const atHeight = (o: SceneObject, y: number): SceneObject =>
  Math.abs(o.position[1] - y) < 1e-6 ? o : { ...o, position: [o.position[0], y, o.position[2]] };

/** Lowers everything into place in stacking order. Locked objects stay exactly where they are. */
export function settle(objects: SceneObject[], aquarium?: Aquarium): SceneObject[] {
  const known = new Map(objects.map((o) => [o.id, o]));
  const isFixed = (o: SceneObject) =>
    o.attachedTo === GROUND ||
    (o.attachedTo !== undefined &&
      known.has(o.attachedTo) &&
      (known.get(o.attachedTo)!.attachedTo ?? GROUND) === GROUND);
  const settled: SceneObject[] = [];
  for (const original of objects) {
    if (isFixed(original)) {
      settled.push(original);
      continue;
    }
    // What it was fixed to has gone, so it drops.
    const o = original.attachedTo ? { ...detached(original), raised: false } : original;
    if (o.locked) {
      settled.push(o);
      continue;
    }
    const { height } = supportFor(o, settled, aquarium);
    // Objects saved before stacking existed count as raised if there is nothing under them.
    const raised = (o.raised ?? true) && o.position[1] > height + TOLERANCE;
    const next = atHeight(o, raised ? o.position[1] : height);
    settled.push(next.raised === raised ? next : { ...next, raised });
  }
  const grounded = settled.map((o) => {
    if (o.attachedTo !== GROUND || o.locked) return o;
    const onGlass = -extentsOf(o).min[1];
    return atHeight(o, Math.max(onGlass, supportFor(o, [], aquarium).height + (o.lift ?? 0)));
  });
  const now = new Map(grounded.map((o) => [o.id, o]));
  const all = grounded.map((o) => {
    if (!o.attachedTo || o.attachedTo === GROUND || o.locked) return o;
    const rise = now.get(o.attachedTo)!.position[1] - known.get(o.attachedTo)!.position[1];
    return atHeight(o, o.position[1] + rise);
  });
  return all.every((o, i) => o === objects[i]) ? objects : all;
}

/** Keeps an object at the height it is at: what stands in the ground by its lift, the rest by being held up. */
export const heldThere = (o: SceneObject, aquarium: Aquarium): SceneObject =>
  isInGround(o)
    ? { ...o, lift: o.position[1] - supportFor(o, [], aquarium).height }
    : { ...(o.attachedTo === GROUND ? detached(o) : o), raised: undefined };

/** Starts or stops wood weaving between other pieces. When stopped, it lies on top of them. */
export function setWoven(
  objects: SceneObject[],
  ids: string[],
  on: boolean,
  aquarium: Aquarium,
): SceneObject[] | null {
  const isChanged = (o: SceneObject) =>
    ids.includes(o.id) && canWeave(o) && !o.locked && isWoven(o) !== on;
  if (on)
    return settleIfPossible(
      objects,
      objects.map((o) => (isChanged(o) ? inGround(o) : o)),
      aquarium,
    );
  const rest = objects.filter((o) => !isChanged(o));
  const loose = objects.filter(isChanged).map((o) => ({ ...detached(o), raised: false }));
  return settleIfPossible(objects, [...rest, ...loose], aquarium);
}

/** Unlocks objects. Wood that reached through other pieces is woven, so that it stays put. */
export function unlock(objects: SceneObject[], ids: string[], aquarium: Aquarium): SceneObject[] {
  return objects.map((o, i) => {
    if (!ids.includes(o.id) || !o.locked) return o;
    const free = { ...o, locked: false };
    const { height } = supportFor(o, objects.slice(0, i), aquarium);
    const isThrough = canWeave(o) && !o.attachedTo && height > o.position[1] + TOLERANCE;
    return isThrough ? heldThere(inGround(free), aquarium) : free;
  });
}

/** What an object is resting on: another object, or null for the ground or for being held up. */
export function restsOn(
  id: string,
  objects: SceneObject[],
  aquarium?: Aquarium,
): SceneObject | null {
  const index = objects.findIndex((o) => o.id === id);
  if (index < 0 || objects[index].raised) return null;
  const { attachedTo } = objects[index];
  if (attachedTo) return objects.find((o) => o.id === attachedTo) ?? null;
  return supportFor(objects[index], objects.slice(0, index), aquarium).on;
}

/** Everything standing on these objects, directly or on top of each other. */
export function ridersOf(ids: string[], objects: SceneObject[], aquarium?: Aquarium): string[] {
  const carried = new Set(ids);
  objects.forEach((o, i) => {
    if (carried.has(o.id) || o.locked || o.raised || o.attachedTo) return;
    const { on } = supportFor(o, objects.slice(0, i), aquarium);
    if (on && carried.has(on.id)) carried.add(o.id);
  });
  for (const o of objects)
    if (o.attachedTo && !o.locked && carried.has(o.attachedTo)) carried.add(o.id);
  return [...carried].filter((id) => !ids.includes(id));
}

/** The object and all that share its patch of floor, from the top layer to the bottom one. */
export function layersAt(id: string, objects: SceneObject[]): SceneObject[] {
  const object = objects.find((o) => o.id === id);
  if (!object) return [];
  if (object.attachedTo) return [object];
  return objects.filter((o) => o.id === id || (!o.attachedTo && sharesFloor(o, object))).reverse();
}

/** Things that can't be put right by settling: sticking out of the tank, or into a locked object. */
function problems(objects: SceneObject[], aquarium: Aquarium): Set<string> {
  const rim = interior(aquarium).max[1] + TOLERANCE;
  const found = new Set<string>();
  objects.forEach((o, i) => {
    if (o.position[1] + extentsOf(o).max[1] > rim) found.add(o.id);
    if (
      o.locked &&
      !o.attachedTo &&
      supportFor(o, objects.slice(0, i), aquarium).height > o.position[1] + TOLERANCE
    )
      found.add(o.id);
  });
  return found;
}

/** Settles a change, or returns null if it would cause a problem that wasn't there before. */
export function settleIfPossible(
  before: SceneObject[],
  after: SceneObject[],
  aquarium: Aquarium,
): SceneObject[] | null {
  const settled = followHosts(before, settle(after, aquarium), aquarium);
  const old = problems(before, aquarium);
  return [...problems(settled, aquarium)].some((id) => !old.has(id)) ? null : settled;
}

/**
 * Puts moved objects on top of whatever they were moved over. Things that were already above
 * them, such as an arch over a stone, stay above.
 */
export function bringToTop(
  before: SceneObject[],
  after: SceneObject[],
  moved: string[],
): SceneObject[] {
  const isMoved = (o: SceneObject) => moved.includes(o.id);
  const rest = after.filter((o) => !isMoved(o));
  const firstMoved = before.findIndex(isMoved);
  const movers = before.filter(isMoved);
  const over = new Set(
    before
      .filter((o, i) => i > firstMoved && !isMoved(o) && movers.some((m) => sharesFloor(o, m)))
      .map((o) => o.id),
  );
  // Nothing new underneath, so leave the order alone and the list on screen won't jump about.
  const isInOrder = after.every(
    (o, i) =>
      isMoved(o) ||
      over.has(o.id) ||
      !after.slice(0, i).some((below) => isMoved(below) && sharesFloor(o, below)),
  );
  if (isInOrder) return after;
  const at = rest.findIndex((o) => over.has(o.id));
  const cut = at < 0 ? rest.length : at;
  return [...rest.slice(0, cut), ...after.filter(isMoved), ...rest.slice(cut)];
}

/** Whether an object can stand on the floor here without touching any of the others. */
const isFree = (o: SceneObject, others: SceneObject[], aquarium: Aquarium) => {
  const height = supportFor(o, [], aquarium).height;
  return others.every((other) => {
    if (other.attachedTo) return true;
    const gap = restingGap(o, other);
    return gap === -Infinity || other.position[1] + gap <= height + TOLERANCE;
  });
};

/** The nearest place to stand an object beside the others, or null if there is none. */
export function findRoom(
  wanted: SceneObject,
  others: SceneObject[],
  aquarium: Aquarium,
  reach = Math.hypot(aquarium.length, aquarium.width),
): SceneObject | null {
  const [x, y, z] = wanted.position;
  const step = Math.max(0.5, aquarium.length / 100);
  for (let distance = 0; distance <= reach; distance += step) {
    const directions = distance === 0 ? 1 : 24;
    for (let i = 0; i < directions; i++) {
      const angle = (i / directions) * 2 * Math.PI;
      const position: Vec3 = [x + distance * Math.cos(angle), y, z + distance * Math.sin(angle)];
      const candidate = place(wanted, { position }, aquarium);
      // Pushed back by the glass, so this place has been tried already.
      const pushed = Math.hypot(candidate.position[0] - x, candidate.position[2] - z);
      if (distance > 0 && pushed < distance - step) continue;
      if (isFree(candidate, others, aquarium)) return candidate;
    }
  }
  return null;
}

/** Whether moved pieces have come to share floor with pieces they were clear of before. */
export function meetsOthers(before: SceneObject[], after: SceneObject[], moved: string[]) {
  const old = new Map(before.map((o) => [o.id, o]));
  const others = after.filter((o) => !moved.includes(o.id));
  return after.some(
    (o) =>
      moved.includes(o.id) &&
      !o.attachedTo &&
      others.some(
        (other) =>
          !other.attachedTo && sharesFloor(o, other) && !sharesFloor(old.get(o.id)!, other),
      ),
  );
}

/** Adds an object on top of what is there, or beside it. */
export function addToStack(
  object: SceneObject,
  objects: SceneObject[],
  aquarium: Aquarium,
  stacking: boolean,
): SceneObject[] {
  if (object.attachedTo) return settle([...objects, object], aquarium);
  const placed = stacking ? object : (findRoom(object, objects, aquarium) ?? object);
  const added = settleIfPossible(objects, [...objects, placed], aquarium);
  if (added) return added;
  // No headroom on top of the others, so stand it beside them if there is anywhere.
  return settle([...objects, findRoom(object, objects, aquarium) ?? placed], aquarium);
}

/**
 * Moves, turns or resizes one object. Whatever stands on it is carried along when it moves.
 * Returns null if the result can't exist.
 */
export function placeInStack(
  objects: SceneObject[],
  id: string,
  change: Placement,
  aquarium: Aquarium,
  stacking: boolean,
): SceneObject[] | null {
  const object = objects.find((o) => o.id === id);
  if (!object || object.locked) return null;
  let next = place(object, change, aquarium);
  const isVertical = Math.abs(next.position[1] - object.position[1]) > 1e-4;
  if (isVertical && change.position && isInGround(object)) next = heldThere(next, aquarium);
  if (object.attachedTo && (isInGround(object) || object.attachedTo !== GROUND || !isVertical))
    return settleIfPossible(
      objects,
      objects.map((o) => (o.id === id ? next : o)),
      aquarium,
    );
  if (change.position && isVertical) next = { ...detached(next), raised: true };
  const isAcross = [0, 2].some((i) => Math.abs(next.position[i] - object.position[i]) > 1e-6);
  if (!change.position || !isAcross)
    return settleIfPossible(
      objects,
      objects.map((o) => (o.id === id ? next : o)),
      aquarium,
    );

  const riders = ridersOf([id], objects, aquarium);
  if (!stacking && !next.raised) {
    // What it already touches may stay touching; anything else is an obstacle.
    const obstacles = objects.filter(
      (o) => o.id !== id && !riders.includes(o.id) && !sharesFloor(o, object),
    );
    const room = findRoom(next, obstacles, aquarium);
    if (!room) return null;
    next = room;
  }
  const by = next.position.map((v, i) => v - object.position[i]);
  const moved = objects.map((o) => {
    if (o.id === id) return next;
    if (!riders.includes(o.id)) return o;
    const [x, y, z] = o.position;
    return place(o, { position: [x + by[0], y, z + by[2]] }, aquarium);
  });
  return settleIfPossible(objects, bringToTop(objects, moved, [id, ...riders]), aquarium);
}

/**
 * Puts an object directly on another, or directly on the floor when `onId` is null. Anything
 * else in the way ends up on top of it.
 */
export function putOn(
  objects: SceneObject[],
  id: string,
  onId: string | null,
  aquarium: Aquarium,
): SceneObject[] | null {
  const object = objects.find((o) => o.id === id);
  const base = objects.find((o) => o.id === onId);
  if (!object || object.locked || (onId !== null && !base) || id === onId) return null;
  const rest = objects.filter((o) => o.id !== id);
  if (isRooted(object.assetId))
    return base ? null : settleIfPossible(objects, [...rest, inGround(object)], aquarium);
  let next: SceneObject = { ...detached(object), raised: false };
  if (!base) return settleIfPossible(objects, [next, ...rest], aquarium);
  if (!sharesFloor(object, base)) {
    const position: Vec3 = [base.position[0], object.position[1], base.position[2]];
    next = place(next, { position }, aquarium);
  }
  const at = rest.indexOf(base) + 1;
  return settleIfPossible(objects, [...rest.slice(0, at), next, ...rest.slice(at)], aquarium);
}

/** Swaps an object with the next one above (1) or below (-1) it. Null if there isn't one. */
export function moveLayer(
  objects: SceneObject[],
  id: string,
  by: 1 | -1,
  aquarium: Aquarium,
): SceneObject[] | null {
  const layers = layersAt(id, objects);
  const from = layers.findIndex((o) => o.id === id);
  const neighbour = layers[from - by];
  if (from < 0 || !neighbour || layers[from].locked) return null;
  const rest = objects.filter((o) => o.id !== id);
  const at = rest.indexOf(neighbour) + (by === 1 ? 1 : 0);
  const next = { ...layers[from], raised: false };
  return settleIfPossible(objects, [...rest.slice(0, at), next, ...rest.slice(at)], aquarium);
}
