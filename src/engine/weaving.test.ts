import { describe, expect, it } from 'vitest';
import type { SceneObject, Vec3 } from '@/types/design';
import { defaultAquarium, resizeAquarium } from './aquarium/aquarium';
import { attachedAt, inGround, isWoven } from './objects/attaching';
import { createObject, heightAboveFloor } from './objects/objects';
import { placeInStack, restsOn, setWoven, settle, unlock } from './objects/stacking';

const tank = resizeAquarium(defaultAquarium, {
  length: 90,
  height: 50,
  substrate: { material: 'natural-sand', front: 4, back: 4 },
});
const make = (assetId: string, across = 0): SceneObject => ({
  ...createObject(assetId, [], tank, { across, forward: 0 })!,
  id: assetId,
});
const start = settle([make('dragon-stone'), inGround(make('branch-wood', 4))], tank);
const [stone, wood] = start;
const get = (objects: SceneObject[], id: string) => objects.find((o) => o.id === id)!;
const move = (objects: SceneObject[], id: string, by: Vec3) =>
  placeInStack(
    objects,
    id,
    { position: get(objects, id).position.map((v, i) => v + by[i]) as Vec3 },
    tank,
    true,
  )!;

describe('weaving wood between stones', () => {
  it('stands in the sand through a stone, and neither lifts the other', () => {
    expect(heightAboveFloor(wood)).toBeCloseTo(4, 3);
    expect(heightAboveFloor(stone)).toBeCloseTo(4, 3);
    expect(settle(start, tank)).toBe(start);
    const after = move(start, stone.id, [6, 0, 0]);
    expect(get(after, stone.id).position[1]).toBeCloseTo(stone.position[1], 3);
    expect(get(after, wood.id)).toEqual(wood);
    expect(heightAboveFloor(get(move(start, wood.id, [-6, 0, 0]), wood.id))).toBeCloseTo(4, 3);
  });

  it('can be pushed into the sand or lifted, and keeps that when moved', () => {
    const pushed = move(start, wood.id, [0, -2, 0]);
    expect(heightAboveFloor(get(pushed, wood.id))).toBeCloseTo(2, 3);
    expect(isWoven(get(pushed, wood.id))).toBe(true);
    expect(heightAboveFloor(get(move(pushed, wood.id, [5, 0, 0]), wood.id))).toBeCloseTo(2, 3);
    expect(heightAboveFloor(get(move(start, wood.id, [0, 3, 0]), wood.id))).toBeCloseTo(7, 3);
    expect(heightAboveFloor(get(move(start, wood.id, [0, -30, 0]), wood.id))).toBeCloseTo(0, 3);
  });

  it('lies on the stones when weaving is turned off, and goes back when it is turned on', () => {
    const off = setWoven(start, [wood.id], false, tank)!;
    expect(restsOn(wood.id, off, tank)?.id).toBe(stone.id);
    const on = setWoven(off, [wood.id], true, tank)!;
    expect(get(on, wood.id).position[1]).toBeCloseTo(wood.position[1], 3);
  });

  it('stays put when wood that was locked through a stone is unlocked', () => {
    const position: Vec3 = [wood.position[0], wood.position[1] + 1, wood.position[2]];
    const old: SceneObject = { ...make('branch-wood', 4), position, raised: false, locked: true };
    const free = settle(unlock([stone, old], [old.id], tank), tank);
    expect(free[1].locked).toBe(false);
    position.forEach((v, i) => expect(free[1].position[i]).toBeCloseTo(v, 4));
    // A stone is not woven, and wood lying clear of others needs no help.
    const clear = { ...settle([make('branch-wood')], tank)[0], locked: true };
    expect(isWoven(unlock([clear], [clear.id], tank)[0])).toBe(false);
  });

  it('carries the plants fixed to it, up and across', () => {
    const at: Vec3 = [wood.position[0], wood.position[1], wood.position[2]];
    const plant = attachedAt(make('anubias'), wood.id, at, tank);
    const all = [...start, plant];
    expect(settle(all, tank)).toBe(all);
    const after = move(all, wood.id, [3, 2, 1]);
    [3, 2, 1].forEach((v, i) =>
      expect(get(after, plant.id).position[i] - plant.position[i]).toBeCloseTo(v, 3),
    );
    const deeper = resizeAquarium(tank, { substrate: { ...tank.substrate!, front: 7, back: 7 } });
    expect(get(settle(all, deeper), plant.id).position[1] - plant.position[1]).toBeCloseTo(3, 3);
  });
});
