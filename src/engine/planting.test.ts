import { describe, expect, it } from 'vitest';
import { assetCatalogue, assetFamilies } from '@/assets/catalogue';
import type { SceneObject, Vec3 } from '@/types/design';
import { defaultAquarium, resizeAquarium } from './aquarium/aquarium';
import { attachedAt, GROUND, inGround, isEpiphyte, isRooted, rootOf } from './objects/attaching';
import { createObject, heightAboveFloor } from './objects/objects';
import { addToStack, placeInStack, putOn, restsOn, settle } from './objects/stacking';

const tank = resizeAquarium(defaultAquarium, {
  length: 90,
  width: 50,
  height: 45,
  substrate: { material: 'natural-sand', front: 4, back: 4 },
});
const make = (assetId: string, across = 0): SceneObject => ({
  ...createObject(assetId, [], tank, { across, forward: 0 })!,
  id: assetId,
});
const move = (objects: SceneObject[], id: string, by: Vec3) => {
  const { position } = objects.find((o) => o.id === id)!;
  return placeInStack(
    objects,
    id,
    { position: position.map((v, i) => v + by[i]) as Vec3 },
    tank,
    true,
  )!;
};
const stone = settle([make('dragon-stone')], tank)[0];
const rooted = assetCatalogue.filter((a) => isRooted(a.id));

describe('rooted plants', () => {
  it('says of every plant how it grows, and of nothing else', () => {
    for (const { id, category, growth } of assetFamilies) {
      expect(growth !== undefined, id).toBe(category === 'plants');
      expect(isRooted(id) || isEpiphyte(id), id).toBe(category === 'plants');
    }
    expect(rooted.length).toBeGreaterThan(20);
  });

  it('stands in the substrate where a stone is, and neither lifts the other', () => {
    for (const { id } of rooted) {
      const objects = addToStack(inGround(make(id, 3)), [stone], tank, true);
      expect(objects[0]).toBe(stone);
      expect(heightAboveFloor(objects[1]), id).toBeCloseTo(4, 3);
      expect(restsOn(id, objects, tank)).toBeNull();
      const [moved, plant] = move(objects, stone.id, [6, 0, 0]);
      expect(moved.position[1]).toBeCloseTo(stone.position[1], 3);
      expect(plant).toBe(objects[1]);
    }
  });

  it('stays in the ground when dragged over a stone, and keeps the depth it is planted at', () => {
    const start = addToStack(inGround(make('rotala', 25)), [stone], tank, true);
    const over = move(start, 'rotala', [-25, 0, 0]);
    expect(over[1].attachedTo).toBe(GROUND);
    expect(heightAboveFloor(over[1])).toBeCloseTo(4, 3);
    const deeper = move(over, 'rotala', [0, -1, 0]);
    expect(heightAboveFloor(deeper[1])).toBeCloseTo(3, 3);
    expect(heightAboveFloor(move(deeper, 'rotala', [20, 0, 0])[1])).toBeCloseTo(3, 3);
    expect(putOn(start, 'rotala', stone.id, tank)).toBeNull();
    expect(heightAboveFloor(putOn(deeper, 'rotala', null, tank)![1])).toBeCloseTo(4, 3);
  });
});

describe('plants on hardscape', () => {
  it('fixes every epiphyte to the spot pointed at', () => {
    const spot: Vec3 = [stone.position[0], stone.position[1] + 3, stone.position[2] + 3];
    for (const { id } of assetCatalogue.filter((a) => isEpiphyte(a.id))) {
      const objects = settle([stone, attachedAt(make(id), stone.id, spot, tank)], tank);
      const root = rootOf(objects[1]);
      [spot[0], spot[1] - 0.3, spot[2]].forEach((v, i) => expect(root[i], id).toBeCloseTo(v, 3));
    }
  });
});
