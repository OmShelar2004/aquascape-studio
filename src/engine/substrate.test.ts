import { getBackground } from '@/assets/backgrounds';
import { describe, expect, it } from 'vitest';
import { assetCatalogue } from '@/assets/catalogue';
import { designDocumentSchema, type Aquarium } from '@/types/design';
import { aquariumPresets, defaultAquarium, interior, resizeAquarium } from './aquarium/aquarium';
import {
  defaultPath,
  defaultSubstrate,
  groundAt,
  pathAt,
  substrateLitres,
} from './aquarium/substrate';
import { buildLayout, layouts } from './layouts/layouts';
import { createObject, extentsOf, heightAboveFloor } from './objects/objects';
import { addToStack, placeInStack, settle } from './objects/stacking';

const slope = { material: 'dark-aqua-soil', front: 3, back: 9 };
const withSoil = (a: Aquarium, path = false) =>
  resizeAquarium(a, { substrate: { ...slope, ...(path && { path: defaultPath(a) }) } });
const tank = withSoil(defaultAquarium);
const { min, max } = interior(tank);

describe('background', () => {
  it('stays when the tank changes, and is absent until one is chosen', () => {
    expect(resizeAquarium(defaultAquarium, { length: 90 })).not.toHaveProperty('background');
    const black = resizeAquarium(defaultAquarium, { background: 'black' });
    expect(resizeAquarium(black, aquariumPresets[4].aquarium).background).toBe('black');
    expect(resizeAquarium(black, { substrate: undefined }).background).toBe('black');
  });

  it('falls back to the first for designs without one or with one it does not know', () => {
    expect(getBackground().id).toBe('mist');
    expect(getBackground('from-the-future').id).toBe('mist');
  });
});

describe('substrate', () => {
  it('slopes evenly from the front glass to the back', () => {
    expect(groundAt(tank, 0, max[2])).toBeCloseTo(3);
    expect(groundAt(tank, 10, 0)).toBeCloseTo(6);
    expect(groundAt(tank, 0, min[2])).toBeCloseTo(9);
    expect(groundAt(defaultAquarium, 0, 0)).toBe(0);
  });

  it('works out the litres to buy', () => {
    const litres = ((max[0] - min[0]) * (max[2] - min[2]) * 6) / 1000;
    expect(substrateLitres(tank)).toMatchObject({ path: 0 });
    expect(substrateLitres(tank).main).toBeCloseTo(litres, 3);
    expect(substrateLitres(tank).underwater).toBeCloseTo(litres, 3);
    const split = substrateLitres(withSoil(defaultAquarium, true));
    expect(split.path).toBeGreaterThan(0.5);
    // Only the dip of the path is missing.
    expect(litres - split.main - split.path).toBeGreaterThan(0);
    expect(litres - split.main - split.path).toBeLessThan(litres * 0.05);
    expect(substrateLitres(resizeAquarium(tank, { water: 0 })).underwater).toBe(0);
  });

  it('keeps depths and paths possible, and survives a change of tank', () => {
    const path = { material: 'natural-sand', front: 500, back: -500, width: 900 };
    const a = resizeAquarium(tank, { substrate: { ...slope, front: -4, back: 400, path } });
    const inside = interior(a);
    expect(a.substrate!.front).toBe(0);
    expect(a.substrate!.back).toBeLessThan(inside.max[1]);
    for (const z of [inside.min[2], 0, inside.max[2]]) {
      const [left, right] = pathAt(a, z) ?? [0, 0];
      expect(left).toBeGreaterThanOrEqual(inside.min[0]);
      expect(right).toBeLessThanOrEqual(inside.max[0]);
    }
    expect(resizeAquarium(tank, aquariumPresets[4].aquarium).substrate).toEqual(slope);
    expect(resizeAquarium(tank, { substrate: undefined })).toEqual(defaultAquarium);
    for (const { aquarium } of aquariumPresets) {
      const full = { ...defaultSubstrate(aquarium), path: defaultPath(aquarium) };
      expect(resizeAquarium(aquarium, { substrate: full }).substrate).toEqual(full);
    }
  });

  it('is kept when a design is saved, and is optional in older ones', () => {
    const design = { version: 1, name: 'Soil', objects: [] };
    for (const aquarium of [withSoil(defaultAquarium, true), defaultAquarium])
      expect(designDocumentSchema.parse({ ...design, aquarium }).aquarium).toEqual(aquarium);
  });
});

describe('pieces on substrate', () => {
  it('beds every asset into the slope, neither floating nor buried', () => {
    for (const { id } of assetCatalogue) {
      const object = createObject(id, [], tank, { across: 0, forward: 0 })!;
      const [placed] = addToStack(object, [], tank, true);
      const { min: low, max: high } = extentsOf(placed);
      const [, , z] = placed.position;
      const bottom = heightAboveFloor(placed);
      expect(bottom, id).toBeGreaterThan(groundAt(tank, 0, z + high[2]) - 0.01);
      expect(bottom, id).toBeLessThan(groundAt(tank, 0, z + low[2]) + 0.01);
      expect(placed.raised).toBe(false);
    }
  });

  it('follows the slope when moved, and the ground when its depth changes', () => {
    const object = createObject('lava-rock-small', [], tank, { across: 0, forward: 8 })!;
    const start = addToStack(object, [], tank, true);
    const [x, y] = start[0].position;
    const moved = placeInStack(start, object.id, { position: [x, y, -8] }, tank, true)!;
    expect(moved[0].position[1] - y).toBeCloseTo((16 / (max[2] - min[2])) * 6, 0);
    expect(heightAboveFloor(settle(moved, defaultAquarium)[0])).toBeCloseTo(0, 3);
    const locked = [{ ...start[0], locked: true }];
    expect(settle(locked, resizeAquarium(tank, { substrate: { ...slope, front: 8 } }))).toBe(
      locked,
    );
  });

  it('builds every layout on it, inside the glass', () => {
    for (const { aquarium } of aquariumPresets)
      for (const layout of layouts) {
        const soil = resizeAquarium(aquarium, {
          substrate: { ...defaultSubstrate(aquarium), path: defaultPath(aquarium) },
        });
        const note = `${layout.name} ${aquarium.length}`;
        const built = buildLayout(layout, {}, soil);
        expect(built.length, note).toBeGreaterThan(0);
        for (const o of settle(built, soil)) {
          expect(o.raised, note).toBe(false);
          expect(o.position[1] + extentsOf(o).max[1], note).toBeLessThan(
            interior(soil).max[1] + 0.06,
          );
        }
      }
  });
});
