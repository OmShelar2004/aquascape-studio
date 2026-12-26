import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { assetCatalogue } from '@/assets/catalogue';
import { getOutline, modelUrl } from '@/assets/models';
import { measureGlb } from '../../scripts/assets/glb';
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

describe('models', () => {
  it('has a licensed, measured model and a thumbnail for every asset', () => {
    for (const asset of assetCatalogue) {
      expect(existsSync(`public${asset.modelPath}`), asset.modelPath).toBe(true);
      expect(existsSync(`public${asset.thumbnail}`), asset.thumbnail).toBe(true);
      expect(asset.source.licence).not.toBe('');
      expect(modelUrl(asset)).toMatch(/\?v=[0-9a-f]{8}$/);
    }
    expect(new Set(assetCatalogue.map((a) => a.id)).size).toBe(assetCatalogue.length);
  });

  it('knows where the real mesh reaches at any angle, to within half a millimetre', async () => {
    const turns: Vec3[] = [
      [0, 0, 0],
      [33, -71, 128],
      [-140, 12, 57],
      [90, 45, 5],
    ];
    for (const asset of assetCatalogue) {
      const { points } = await measureGlb(`public${asset.modelPath}`);
      for (const turn of turns) {
        const real = measureExtents(points, turn, [1, 1, 1]);
        const known = measureExtents(getOutline(asset.id, asset.dimensions), turn, [1, 1, 1]);
        for (let axis = 0; axis < 3; axis++) {
          expect(Math.abs(real.min[axis] - known.min[axis]), asset.id).toBeLessThan(0.05);
          expect(Math.abs(real.max[axis] - known.max[axis]), asset.id).toBeLessThan(0.05);
        }
      }
    }
  });
});

describe('bounds', () => {
  it('turns points the same way Three.js does', () => {
    const point: Vec3 = [3, -5, 7];
    const turn: Vec3 = [33, -71, 128];
    const expected = new THREE.Vector3(...point).applyEuler(
      new THREE.Euler(...(turn.map(THREE.MathUtils.degToRad) as Vec3)),
    );
    const { min } = measureExtents(point, turn, [1, 1, 1]);
    min.forEach((v, axis) => expect(v).toBeCloseTo(expected.toArray()[axis], 6));
  });

  it('places every asset on the floor inside every preset it can fit', () => {
    for (const { aquarium } of aquariumPresets.slice(1))
      for (const asset of assetCatalogue) {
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

  it('stands a dropped object where it was let go, and inside the glass', () => {
    const near = createObject('lava-rock', [], defaultAquarium, { across: 12, forward: -4 })!;
    expect([near.position[0], near.position[2]]).toEqual([12, -4]);
    expect(heightAboveFloor(near)).toBeCloseTo(0, 3);
    expectInside(createObject('lava-rock', [], defaultAquarium, { across: 900, forward: -900 })!);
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
