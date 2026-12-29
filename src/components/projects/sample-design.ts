import { aquariumPresets } from '@/engine/aquarium/aquarium';
import { place } from '@/engine/objects/objects';
import { settle } from '@/engine/objects/stacking';
import { getAsset } from '@/assets/catalogue';
import type { DesignDocument, SceneObject, Vec3 } from '@/types/design';

const aquarium = aquariumPresets[3].aquarium;

const item = (
  id: string,
  assetId: string,
  at: [across: number, forward: number],
  turn: Vec3,
  size: number,
): SceneObject => {
  const asset = getAsset(assetId)!;
  const base: SceneObject = {
    id,
    assetId,
    name: asset.name,
    category: asset.category,
    position: [at[0], asset.dimensions[1] / 2, at[1]],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    dimensions: asset.dimensions,
    visible: true,
    locked: false,
  };
  return place(place(base, { scale: [size, size, size] }, aquarium), { rotation: turn }, aquarium);
};

/** The tank on the landing page: a real design made with the same engine as the editor. */
export const sampleDesign: DesignDocument = {
  version: 1,
  name: 'Sample',
  aquarium,
  groups: [],
  objects: settle([
    item('main', 'dragon-stone-tall', [-14, -4], [0, 25, 6], 0.95),
    item('second', 'dragon-stone', [2, -2], [0, 150, -6], 0.75),
    item('third', 'dragon-stone-small', [-23, 8], [0, 70, 0], 0.9),
    item('counter', 'dragon-stone', [20, -4], [0, 80, -8], 0.7),
    item('small', 'dragon-stone-small', [11, 8], [0, 200, 0], 0.65),
    item('wood', 'spider-wood', [1, -2], [0, 40, 0], 0.75),
    item('plant-1', 'anubias', [-9, 9], [0, 0, 0], 0.5),
    item('plant-2', 'anubias', [22, 9], [0, 90, 0], 0.55),
    item('plant-3', 'anubias', [2, 10], [0, 200, 0], 0.45),
  ]),
};
