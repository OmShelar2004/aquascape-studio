import { describe, expect, it } from 'vitest';
import type { DesignDocument, SceneObject, Vec3 } from '@/types/design';
import { defaultAquarium as bare, resizeAquarium } from './aquarium/aquarium';
import { groundAt } from './aquarium/substrate';
import { attachedAt, GROUND, isEpiphyte, rootOf } from './objects/attaching';
import { duplicateObjects } from './objects/groups';
import { createObject, heightAboveFloor } from './objects/objects';
import { addToStack, placeInStack, putOn, restsOn, ridersOf, settle } from './objects/stacking';

const tank = resizeAquarium(bare, {
  substrate: { material: 'natural-sand', front: 2, back: 8 },
});
const make = (assetId: string, across = 0): SceneObject => ({
  ...createObject(assetId, [], tank, { across, forward: 0 })!,
  id: assetId,
});
const stone = settle([make('dragon-stone-tall')], tank)[0];
const spot: Vec3 = [stone.position[0], stone.position[1] + 2, stone.position[2] + 5];
const plant = attachedAt({ ...make('anubias'), scale: [0.5, 0.5, 0.5] }, stone.id, spot, tank);
const start = [stone, plant];
const rootAt = (objects: SceneObject[]) => rootOf(objects.find((o) => o.id === 'anubias')!);
const change = (objects: SceneObject[], id: string, by: Parameters<typeof placeInStack>[2]) =>
  placeInStack(objects, id, by, tank, true)!;
const near = (a: Vec3, b: Vec3) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 4));

describe('fixing plants to stone and wood', () => {
  it('stays on the spot, however often the design is settled', () => {
    expect(isEpiphyte('anubias')).toBe(true);
    expect(isEpiphyte('dragon-stone')).toBe(false);
    near(rootAt(start), [spot[0], spot[1] - 0.3, spot[2]]);
    expect(settle(start, tank)).toBe(start);
    expect(restsOn('anubias', start)?.id).toBe(stone.id);
    expect(ridersOf([stone.id], start, tank)).toEqual(['anubias']);
  });

  it('follows its stone when that is moved, turned or resized', () => {
    const root = rootAt(start);
    const arm = root.map((v, i) => v - stone.position[i]);
    const [x, y, z] = stone.position;
    const moved = change(start, stone.id, { position: [x + 9, y, z + 4] });
    near(rootAt(moved).map((v, i) => v - moved[0].position[i]) as Vec3, arm as Vec3);
    const turned = change(start, stone.id, { rotation: [0, 90, 0] });
    near(rootAt(turned).map((v, i) => v - turned[0].position[i]) as Vec3, [
      arm[2],
      arm[1],
      -arm[0],
    ]);
    expect(turned[1].rotation[1]).toBeCloseTo(90, 4);
    const smaller = change(start, stone.id, { scale: [0.8, 0.8, 0.8] });
    const centre = smaller[1].position.map((v, i) => v - smaller[0].position[i]);
    near(centre as Vec3, plant.position.map((v, i) => (v - stone.position[i]) * 0.8) as Vec3);
    expect(smaller[1].scale).toEqual(plant.scale);
  });

  it('rises with its stone when the ground does, and drops when the stone goes', () => {
    const deeper = resizeAquarium(tank, { substrate: { ...tank.substrate!, front: 6, back: 12 } });
    const raised = settle(start, deeper);
    expect(raised[0].position[1] - stone.position[1]).toBeCloseTo(4, 3);
    expect(raised[1].position[1] - plant.position[1]).toBeCloseTo(4, 3);
    const [alone] = settle([plant], bare);
    expect(alone.attachedTo).toBeUndefined();
    expect(heightAboveFloor(alone)).toBeCloseTo(0, 3);
    expect(putOn(start, 'anubias', null, tank)!.every((o) => !o.attachedTo)).toBe(true);
  });

  it('roots in the ground among other pieces without climbing on to them', () => {
    const beside: Vec3 = [stone.position[0] + 8, 0, 0];
    const rooted = addToStack(
      attachedAt(make('anubias'), GROUND, beside, tank),
      [stone],
      tank,
      true,
    );
    expect(rooted[0]).toBe(stone);
    expect(Math.abs(heightAboveFloor(rooted[1]) - groundAt(tank, 0, 0))).toBeLessThan(1);
    expect(settle(rooted, tank)).toBe(rooted);
  });

  it('holds nothing up, and is copied on to the copy of its stone', () => {
    const [, , rock] = addToStack(make('lava-rock-small', plant.position[0]), start, tank, true);
    expect(restsOn(rock.id, [...start, rock], tank)?.id).not.toBe('anubias');
    const design: DesignDocument = {
      version: 1,
      name: '',
      aquarium: tank,
      objects: start,
      groups: [],
    };
    const { document, copies } = duplicateObjects(design, [stone.id, 'anubias']);
    expect(document.objects[3].attachedTo).toBe(copies[0]);
    const single = duplicateObjects(design, ['anubias']).document.objects[2];
    expect(single.attachedTo).toBeUndefined();
  });
});
