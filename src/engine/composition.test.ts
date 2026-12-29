import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { SceneObject, Vec3 } from '@/types/design';
import { aquariumPresets, defaultAquarium, interior, resizeAquarium } from './aquarium/aquarium';
import { measureExtents, turnAboutVertical } from './aquarium/bounds';
import { buildLayout, layouts, stoneFamilies, woodFamilies } from './layouts/layouts';
import { createObject, heightAboveFloor } from './objects/objects';
import { boundsOf, refit, transformTogether } from './objects/together';

const apart = (a: SceneObject, b: SceneObject) =>
  Math.hypot(...a.position.map((v, i) => v - b.position[i]));

function expectWithin(objects: SceneObject[], aquarium = defaultAquarium) {
  const [box, space] = [boundsOf(objects), interior(aquarium)];
  for (let axis = 0; axis < 3; axis++) {
    expect(box.min[axis]).toBeGreaterThanOrEqual(space.min[axis] - 1e-3);
    expect(box.max[axis]).toBeLessThanOrEqual(space.max[axis] + 1e-3);
  }
}

const pair = () => {
  const a = createObject('lava-rock', [], defaultAquarium, { across: -8, forward: 0 })!;
  const b = createObject('lava-rock-small', [a], defaultAquarium, { across: 6, forward: 3 })!;
  return [a, b];
};

describe('moving together', () => {
  it('turns shapes about the vertical the same way Three.js does', () => {
    const turns: Vec3[] = [
      [0, 170, 0],
      [33, -71, 128],
      [0, 90, 20],
      [-90, 10, 5],
    ];
    const point: Vec3 = [3, -5, 7];
    for (const rotation of turns)
      for (const by of [0, 20, 90, -135]) {
        const euler = new THREE.Euler(...(rotation.map(THREE.MathUtils.degToRad) as Vec3));
        const expected = new THREE.Vector3(...point)
          .applyEuler(euler)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(by))
          .toArray();
        const { min } = measureExtents(point, turnAboutVertical(rotation, by), [1, 1, 1]);
        min.forEach((v, axis) => expect(v).toBeCloseTo(expected[axis], 4));
      }
  });

  it('reads as only turned after an object that was only turned', () => {
    const [tip, turn, lean] = turnAboutVertical([0, 60, 0], 100);
    expect([tip, lean].map(Math.abs)).toEqual([expect.closeTo(0), expect.closeTo(0)]);
    expect(turn).toBeCloseTo(160);
  });

  it('keeps the arrangement when moved, turned and resized', () => {
    const [a, b] = pair();
    const moved = transformTogether([a, b], { move: [999, 0, -999] }, defaultAquarium)!;
    expectWithin(moved);
    expect(apart(moved[0], moved[1])).toBeCloseTo(apart(a, b));
    const turned = transformTogether([a, b], { turn: 40 }, defaultAquarium)!;
    expect(apart(turned[0], turned[1])).toBeCloseTo(apart(a, b));
    const smaller = transformTogether([a, b], { resize: 0.5 }, defaultAquarium)!;
    expect(apart(smaller[0], smaller[1])).toBeCloseTo(apart(a, b) / 2);
    for (const o of [...turned, ...smaller]) expect(heightAboveFloor(o)).toBeCloseTo(0, 3);
  });

  it('grows only as far as the glass, and refuses a turn that can’t fit', () => {
    const wide = [-24, 24].map((across) =>
      createObject('lava-rock-small', [], defaultAquarium, { across, forward: 0 })!,
    );
    expect(transformTogether(wide, { turn: 90 }, defaultAquarium)).toBeNull();
    expectWithin(transformTogether(wide, { resize: 3 }, defaultAquarium)!);
  });

  it('keeps groups arranged when the tank shrinks, if they still fit', () => {
    const [a, b] = pair().map((o) => ({ ...o, groupId: 'g' }));
    const aquarium = resizeAquarium(defaultAquarium, { length: 35 });
    const far = transformTogether([a, b], { move: [99, 0, 0] }, defaultAquarium)!;
    const fitted = refit(far, aquarium);
    expectWithin(fitted, aquarium);
    expect(apart(fitted[0], fitted[1])).toBeCloseTo(apart(a, b));
  });
});

describe('layouts', () => {
  const tanks = [
    ...aquariumPresets.map((p) => p.aquarium),
    resizeAquarium(defaultAquarium, { length: 300, width: 120, height: 100 }),
    resizeAquarium(defaultAquarium, { length: 15, width: 10, height: 12 }),
  ];

  it('builds every layout inside every tank, in every material, standing on something', () => {
    for (const layout of layouts)
      for (const aquarium of tanks)
        for (const { id: stone } of stoneFamilies)
          for (const mirror of [false, true]) {
            const objects = buildLayout(layout, { stone, mirror }, aquarium);
            expect(objects.length, `${layout.id} ${aquarium.length}`).toBeGreaterThan(1);
            expectWithin(objects, aquarium);
            for (const o of objects)
              if (o.category === 'hardscape') expect(heightAboveFloor(o)).toBeCloseTo(0, 3);
          }
    for (const layout of layouts)
      for (const { id: wood } of woodFamilies)
        expectWithin(buildLayout(layout, { wood }, defaultAquarium));
  });

  it('uses every piece in ordinary tanks', () => {
    for (const layout of layouts)
      for (const { aquarium } of aquariumPresets.slice(2))
        expect(
          buildLayout(layout, {}, aquarium).length,
          `${layout.id} in ${aquarium.length} cm`,
        ).toBe(layout.pieces.length);
  });

  it('puts the main stone on the other side when mirrored', () => {
    const [left] = buildLayout(layouts[0], {}, defaultAquarium);
    const [right] = buildLayout(layouts[0], { mirror: true }, defaultAquarium);
    expect(left.position[0]).toBeLessThan(0);
    expect(right.position[0]).toBeGreaterThan(0);
  });
});
