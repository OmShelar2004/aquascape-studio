import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { readGlb } from '../../scripts/assets/glb';
import { assetCatalogue, getAsset } from '@/assets/catalogue';
import { sampleDesign } from '@/components/projects/sample-design';
import type { SceneObject } from '@/types/design';
import { aquariumPresets, defaultAquarium, interior } from './aquarium/aquarium';
import { buildLayout, layouts, stoneFamilies, woodFamilies } from './layouts/layouts';
import { sinkDepth } from './objects/contact';
import { isRooted } from './objects/attaching';
import { createObject, extentsOf, heightAboveFloor } from './objects/objects';
import {
  addToStack,
  layersAt,
  moveLayer,
  placeInStack,
  putOn,
  restsOn,
  ridersOf,
  settle,
} from './objects/stacking';

const tank = aquariumPresets[4].aquarium;
const make = (assetId: string, across = 0, forward = 0): SceneObject => ({
  ...createObject(assetId, [], tank, { across, forward })!,
  id: assetId,
});
const stack = (...objects: SceneObject[]) => settle(objects);
const get = (objects: SceneObject[], id: string) => objects.find((o) => o.id === id)!;
const order = (objects: SceneObject[], id: string) => layersAt(id, objects).map((o) => o.id);

function expectApart(objects: SceneObject[], note = '') {
  objects.forEach((a, i) =>
    objects.slice(i + 1).forEach((b) => {
      expect(sinkDepth(a, b), `${note} ${a.assetId} / ${b.assetId}`).toBeLessThan(0.06);
    }),
  );
}

describe('stacking', () => {
  it('rests every asset but rooted plants on every kind of base without sinking in', () => {
    for (const base of ['dragon-stone', 'ohko-stone-slab', 'spider-wood', 'red-moor-wood-arch'])
      for (const { id } of assetCatalogue) {
        if (id === base || isRooted(id)) continue;
        const objects = stack(make(base), make(id, 2, 1));
        expectApart(objects);
        // Long wood can stand on the floor with its branches over a low stone, touching nothing.
        if (getAsset(id)!.category === 'driftwood' && !restsOn(id, objects)) continue;
        expect(heightAboveFloor(objects[1]), `${id} on ${base}`).toBeGreaterThan(0.5);
        expect(restsOn(id, objects)?.id).toBe(base);
      }
  });

  it('touches the full-detail models without a visible gap or overlap', async () => {
    const meshOf = async (o: SceneObject) => {
      const document = await readGlb(`public${getAsset(o.assetId)!.modelPath}`);
      const node = document
        .getRoot()
        .listNodes()
        .find((n) => n.getName() === 'LOD0')!;
      const primitive = node.getMesh()!.listPrimitives()[0];
      const position = primitive.getAttribute('POSITION')!;
      const matrix = new THREE.Matrix4().fromArray(node.getWorldMatrix());
      const points = Array.from({ length: position.getCount() }, (_, i) =>
        new THREE.Vector3().fromArray(position.getElement(i, [])).applyMatrix4(matrix),
      ).map((v) => v.multiplyScalar(100).add(new THREE.Vector3(...o.position)));
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      geometry.setIndex([...primitive.getIndices()!.getArray()!]);
      return {
        points,
        mesh: new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
      };
    };
    for (const [below, above] of [
      ['dragon-stone', 'lava-rock-small'],
      ['spider-wood', 'anubias'],
      ['ohko-stone-slab', 'seiryu-stone-small'],
    ]) {
      const objects = stack(make(below), make(above, 1, 1));
      const [lower, upper] = await Promise.all(objects.map(meshOf));
      // From each low point of the upper model, look down for the top of the lower one.
      let nearest = Infinity;
      const ray = new THREE.Raycaster();
      const bottom = Math.min(...upper.points.map((p) => p.y));
      for (const p of upper.points.filter((q) => q.y < bottom + 4)) {
        ray.set(new THREE.Vector3(p.x, 500, p.z), new THREE.Vector3(0, -1, 0));
        const [hit] = ray.intersectObject(lower.mesh);
        if (hit) nearest = Math.min(nearest, p.y - hit.point.y);
      }
      expect(nearest, `${above} on ${below}`).toBeGreaterThan(-0.8);
      expect(nearest, `${above} on ${below}`).toBeLessThan(0.8);
    }
  });

  it('climbs what it is moved on to, and comes down on the other side', () => {
    const start = stack(make('lava-rock-small', -25), make('dragon-stone', 0));
    const height = (x: number) => {
      const moved = placeInStack(
        start,
        'lava-rock-small',
        { position: [x, start[0].position[1], 0] },
        tank,
        true,
      )!;
      expectApart(moved);
      return heightAboveFloor(get(moved, 'lava-rock-small'));
    };
    expect(height(0)).toBeGreaterThan(5);
    expect(height(25)).toBeCloseTo(0, 3);
  });

  it('stands pieces side by side when stacking is off', () => {
    const start = stack(make('lava-rock-small', -25), make('dragon-stone', 0));
    const change = { position: [0, start[0].position[1], 0] as [number, number, number] };
    const moved = placeInStack(start, 'lava-rock-small', change, tank, false)!;
    expectApart(moved);
    for (const o of moved) expect(heightAboveFloor(o)).toBeCloseTo(0, 1);
    const added = addToStack({ ...make('ohko-stone'), id: 'new' }, moved, tank, false);
    expectApart(added);
    for (const o of added) expect(heightAboveFloor(o)).toBeCloseTo(0, 1);
  });

  it('carries what stands on a piece, and drops it when the piece is deleted', () => {
    const start = stack(make('ohko-stone-slab'), make('lava-rock-small'), make('anubias', 0, 0));
    expect(ridersOf(['ohko-stone-slab'], start)).toEqual(['lava-rock-small', 'anubias']);
    const [x, y, z] = start[0].position;
    const moved = placeInStack(start, 'ohko-stone-slab', { position: [x + 9, y, z] }, tank, true)!;
    moved.forEach((o, i) => {
      expect(o.position[0]).toBeCloseTo(start[i].position[0] + 9);
      expect(o.position[1]).toBeCloseTo(start[i].position[1]);
    });
    expect(heightAboveFloor(settle(start.slice(1))[0])).toBeCloseTo(0, 3);
  });

  it('swaps layers either way', () => {
    const start = stack(make('ohko-stone-slab'), make('lava-rock-small'), make('ohko-stone-small'));
    const id = 'ohko-stone-slab';
    expect(order(start, id)).toEqual(['ohko-stone-small', 'lava-rock-small', id]);
    const up = moveLayer(start, id, 1, tank)!;
    expect(order(up, id)).toEqual(['ohko-stone-small', id, 'lava-rock-small']);
    expectApart(up);
    expect(order(moveLayer(up, id, -1, tank)!, id)).toEqual(order(start, id));
    expect(moveLayer(start, id, -1, tank)).toBeNull();
  });

  it('puts a piece directly on the one chosen, or under everything on the floor', () => {
    const start = stack(make('dragon-stone', -20), make('ohko-stone', 20), make('anubias', 20));
    const moved = putOn(start, 'anubias', 'dragon-stone', tank)!;
    expect(restsOn('anubias', moved)?.id).toBe('dragon-stone');
    expect(get(moved, 'anubias').position[0]).toBeCloseTo(-20);
    const under = putOn(moved, 'anubias', null, tank)!;
    expect(heightAboveFloor(get(under, 'anubias'))).toBeCloseTo(0, 3);
    expect(restsOn('dragon-stone', under)?.id).toBe('anubias');
    expectApart(under);
  });

  it('keeps an arch above the stone moved about beneath it', () => {
    const start = stack(make('lava-rock-small'), make('red-moor-wood-arch'));
    expect(heightAboveFloor(start[1])).toBeLessThan(1);
    const [x, y, z] = start[0].position;
    const moved = placeInStack(start, 'lava-rock-small', { position: [x + 2, y, z] }, tank, true)!;
    expect(heightAboveFloor(get(moved, 'lava-rock-small'))).toBeCloseTo(0, 3);
  });

  it('holds a raised piece up, and refuses to push things out of the tank', () => {
    const start = stack(make('dragon-stone'));
    const raised = placeInStack(start, 'dragon-stone', { position: [0, 25, 0] }, tank, true)!;
    expect(raised[0].raised).toBe(true);
    expect(settle([{ ...raised[0], raised: false }])[0].position[1]).toBeCloseTo(
      start[0].position[1],
    );
    const small = aquariumPresets[1].aquarium;
    const pile = settle([make('dragon-stone-tall'), make('dragon-stone', 0)]).slice(0, 1);
    const beside = [...pile, { ...make('lava-rock'), position: [99, 6, 0] } as SceneObject];
    expect(putOn(beside, 'lava-rock', 'dragon-stone-tall', small)).toBeNull();
  });

  it('never moves a locked piece, nor pushes another into it', () => {
    const start = stack(make('ohko-stone-slab'), make('lava-rock-small'));
    const locked = start.map((o, i) => (i === 1 ? { ...o, locked: true } : o));
    expect(settle(locked.slice(1))[0]).toBe(locked[1]);
    expect(moveLayer(locked, 'ohko-stone-slab', 1, tank)).not.toBeNull();
    expect(
      placeInStack(locked, 'ohko-stone-slab', { scale: [1.5, 1.5, 1.5] }, tank, true),
    ).toBeNull();
  });

  it('separates merged pieces from older designs, and leaves held-up ones where they were', () => {
    const old = (o: SceneObject): SceneObject => ({ ...o, raised: undefined });
    const merged = settle([old(make('dragon-stone')), old(make('anubias', 3))]);
    expectApart(merged);
    const floating = { ...old(make('anubias', 30)), position: [30, 20, 0] } as SceneObject;
    expect(settle([floating])[0]).toMatchObject({ position: [30, 20, 0], raised: true });
    expect(settle(merged)).toBe(merged);
  });
});

describe('layouts', () => {
  it('has no merged pieces, and nothing out of the water’s glass', () => {
    expectApart(sampleDesign.objects, 'landing page');
    for (const o of sampleDesign.objects)
      if (o.id !== 'wood') expect(heightAboveFloor(o), o.id).toBeCloseTo(0, 3);
    for (const layout of layouts)
      for (const aquarium of [tank, defaultAquarium, aquariumPresets[0].aquarium]) {
        const options = [
          ...stoneFamilies.map(({ id }) => ({ stone: id })),
          ...woodFamilies.map(({ id }) => ({ wood: id })),
        ];
        for (const option of options) {
          const objects = buildLayout(layout, option, aquarium);
          expectApart(objects, layout.id);
          expect(settle(objects).map((o) => o.position[1])).toEqual(
            objects.map((o) => expect.closeTo(o.position[1], 1)),
          );
          for (const o of objects)
            expect(o.position[1] + extentsOf(o).max[1]).toBeLessThan(
              interior(aquarium).max[1] + 0.01,
            );
        }
      }
  });
});
