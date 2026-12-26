import { aquariumPresets } from '@/engine/aquarium/aquarium';
import { place } from '@/engine/objects/objects';
import { getAsset } from '@/assets/catalogue';
import type { DesignDocument, SceneObject, Vec3 } from '@/types/design';

const aquarium = aquariumPresets[3].aquarium;

const item = (
  id: string,
  assetId: string,
  at: [across: number, forward: number, offFloor?: number],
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
  const standing = place(
    place(base, { scale: [size, size, size] }, aquarium),
    { rotation: turn },
    aquarium,
  );
  const [x, y, z] = standing.position;
  return place(standing, { position: [x, y + (at[2] ?? 0), z] }, aquarium);
};

/** The tank on the landing page: a real design made with the same engine as the editor. */
export const sampleDesign: DesignDocument = {
  version: 1,
  name: 'Sample',
  aquarium,
  objects: [
    item('main', 'dragon-stone', [-11, -3], [0, 25, 12], 1.35),
    item('second', 'dragon-stone', [-1.5, 3], [10, 150, -8], 0.75),
    item('third', 'ohko-stone', [-21, 7], [0, 70, 0], 0.7),
    item('counter', 'dragon-stone', [18, -2], [0, 80, -10], 0.85),
    item('small', 'ohko-stone', [12, 7], [0, 200, 0], 0.5),
    item('wood', 'spider-wood', [-6, -2, 9], [0, 40, 0], 1.05),
    item('plant-1', 'anubias', [-4, 9], [0, 0, 0], 0.55),
    item('plant-2', 'anubias', [22, 6], [0, 90, 0], 0.6),
    item('plant-3', 'anubias', [-14, 8], [0, 200, 0], 0.5),
  ],
};
