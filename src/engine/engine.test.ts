import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { assetCatalogue } from '@/assets/catalogue';
import { getShapeGeometry, getShapePoints } from '@/assets/shapes';
import type { SceneObject, Vec3 } from '@/types/design';
import {
  aquariumPresets,
  defaultAquarium,
  grossLitres,
  interior,
  maxWater,
  resizeAquarium,
  waterLitres,
} from './aquarium/aquarium';
import { measureExtents } from './aquarium/bounds';
import {
  createObject,
  duplicateObject,
  extentsOf,
  heightAboveFloor,
  place,
} from './objects/objects';

const placeable = assetCatalogue.filter((a) => a.placeable);

function expectInside(o: SceneObject, aquarium = defaultAquarium) {
  const space = interior(aquarium);
  const e = extentsOf(o);
  for (let axis = 0; axis < 3; axis++) {
    expect(o.position[axis] + e.min[axis]).toBeGreaterThanOrEqual(space.min[axis] - 1e-3);
    expect(o.position[axis] + e.max[axis]).toBeLessThanOrEqual(space.max[axis] + 1e-3);
  }
}

describe('aquarium', () => {
  it('calculates gross and water volume', () => {
    const a = { length: 60, width: 30, height: 36, glass: 0.5, water: 30 };
    expect(grossLitres(a)).toBeCloseTo(64.8);
    expect(waterLitres(a)).toBeCloseTo((59 * 29 * 30) / 1000);
  });

  it('rejects impossible sizes', () => {
    const a = resizeAquarium(defaultAquarium, { length: -5, width: 0, height: NaN, glass: 99 });
    expect(a.length).toBe(15);
    expect(a.width).toBe(10);
    expect(a.height).toBe(defaultAquarium.height);
    expect(a.glass).toBe(2.5);
  });

  it('keeps the gap below the rim when height changes, and never overfills', () => {
    const taller = resizeAquarium(defaultAquarium, { height: 50 });
    expect(maxWater(taller) - taller.water).toBeCloseTo(3);
    expect(resizeAquarium(defaultAquarium, { water: 500 }).water).toBe(maxWater(defaultAquarium));
  });
});

describe('asset shapes', () => {
  it.each(placeable)('$name measures exactly its listed size', ({ id, dimensions }) => {
    const e = measureExtents(getShapePoints(id, dimensions), [0, 0, 0], [1, 1, 1]);
    dimensions.forEach((size, axis) => {
      expect(e.max[axis] - e.min[axis]).toBeCloseTo(size, 3);
      expect(e.max[axis]).toBeCloseTo(size / 2, 3);
    });
  });

  it('gives each asset its own geometry and shares it between copies', () => {
    const shapes = placeable.map((a) => getShapeGeometry(a.id, a.dimensions));
    expect(new Set(shapes).size).toBe(placeable.length);
    expect(getShapeGeometry(placeable[0].id, placeable[0].dimensions)).toBe(shapes[0]);
  });
});

describe('bounds', () => {
  it('measures rotated shapes the same way Three.js draws them', () => {
    const { id, dimensions } = placeable[0];
    const rotation: Vec3 = [33, -71, 128];
    const scale: Vec3 = [1.4, 1.4, 1.4];
    const mesh = new THREE.Mesh(getShapeGeometry(id, dimensions));
    mesh.rotation.set(...(rotation.map(THREE.MathUtils.degToRad) as Vec3));
    mesh.scale.set(...scale);
    const box = new THREE.Box3().setFromObject(mesh, true);
    const e = measureExtents(getShapePoints(id, dimensions), rotation, scale);
    expect(e.min).toEqual(box.min.toArray().map((v) => expect.closeTo(v, 3)));
    expect(e.max).toEqual(box.max.toArray().map((v) => expect.closeTo(v, 3)));
  });

  it('places every asset on the floor inside every preset it can fit', () => {
    for (const { aquarium } of aquariumPresets.slice(1))
      for (const asset of placeable) {
        const o = createObject(asset.id, [], aquarium)!;
        expect(heightAboveFloor(o)).toBeCloseTo(0, 3);
        expect(o.assetId).toBe(asset.id);
        const fits = asset.dimensions.every(
          (d, i) => d <= interior(aquarium).max[i] - interior(aquarium).min[i],
        );
        if (fits) expectInside(o, aquarium);
      }
  });

  it('holds objects inside when moved, turned and resized', () => {
    let o = createObject('dragon-stone', [], defaultAquarium)!;
    o = place(o, { position: [999, 999, -999] }, defaultAquarium);
    expectInside(o);
    o = place(o, { rotation: [40, 200, -15] }, defaultAquarium);
    expectInside(o);
    expect(o.rotation[1]).toBe(-160);
    o = place(o, { scale: [1.2, 1.2, 1.2] }, defaultAquarium);
    expectInside(o);
  });

  it('keeps a standing object on the floor when turned, but leaves a raised one raised', () => {
    const standing = createObject('seiryu-stone', [], defaultAquarium)!;
    const turned = place(standing, { rotation: [0, 0, 55] }, defaultAquarium);
    expect(heightAboveFloor(turned)).toBeCloseTo(0, 3);
    const raised = place(standing, { position: [0, 18, 0] }, defaultAquarium);
    expect(
      heightAboveFloor(place(raised, { rotation: [0, 30, 0] }, defaultAquarium)),
    ).toBeGreaterThan(5);
  });

  it('puts new objects and copies on clear floor', () => {
    const a = createObject('ohko-stone', [], defaultAquarium)!;
    const b = createObject('ohko-stone', [a], defaultAquarium)!;
    const c = duplicateObject(b, [a, b], defaultAquarium);
    const gap = (p: SceneObject, q: SceneObject) =>
      Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]);
    expect(Math.min(gap(a, b), gap(b, c), gap(a, c))).toBeGreaterThan(8);
    expect([a.name, b.name, c.name]).toEqual(['Ohko Stone', 'Ohko Stone 2', 'Ohko Stone 3']);
  });
});
