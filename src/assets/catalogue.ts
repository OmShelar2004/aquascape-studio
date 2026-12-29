import type { AssetCategory, Vec3 } from '@/types/design';

export type AssetSource = {
  /** How the model came to be. Shown to users, so a generated model is never passed off as a scan. */
  method: 'generated' | 'scan' | 'modelled';
  author: string;
  licence: string;
  /** Where a third-party model came from. */
  url?: string;
};

export type Growth = {
  rate: 'slow' | 'medium' | 'fast';
  light: 'low' | 'medium' | 'high';
  planting: string;
  /** Grows fixed to stone or wood, not planted in the ground. */
  epiphyte: boolean;
};

export type AssetFamily = {
  id: string;
  name: string;
  category: AssetCategory;
  material: string;
  growth?: Growth;
};

export type AssetDefinition = {
  id: string;
  family: string;
  name: string;
  /** Tells apart the shapes of one family. */
  shape: string;
  category: AssetCategory;
  /** Length (x), height (y), depth (z) in centimetres at scale 1. The GLB must measure the same. */
  dimensions: Vec3;
  defaultScale: Vec3;
  /** Every model's origin is the middle of its bounding box. */
  pivot: 'centre';
  material: string;
  modelPath: string;
  thumbnail: string;
  source: AssetSource;
  growth?: Growth;
};

const generated: AssetSource = {
  method: 'generated',
  author: 'Aquascape Studio',
  licence: 'MIT',
};

export const assetFamilies: AssetFamily[] = [
  {
    id: 'dragon-stone',
    name: 'Dragon Stone',
    category: 'hardscape',
    material: 'Clay-rich rock, deeply pitted',
  },
  {
    id: 'seiryu-stone',
    name: 'Seiryu Stone',
    category: 'hardscape',
    material: 'Blue-grey limestone with white veins',
  },
  {
    id: 'ohko-stone',
    name: 'Ohko Stone',
    category: 'hardscape',
    material: 'Clay-rich rock, low and layered',
  },
  {
    id: 'lava-rock',
    name: 'Lava Rock',
    category: 'hardscape',
    material: 'Red-brown volcanic rock, full of small holes',
  },
  {
    id: 'black-lava-stone',
    name: 'Black Lava Stone',
    category: 'hardscape',
    material: 'Dark volcanic rock, rough and angular',
  },
  {
    id: 'elephant-skin-stone',
    name: 'Elephant Skin Stone',
    category: 'hardscape',
    material: 'Grey rock with a wrinkled surface',
  },
  {
    id: 'spider-wood',
    name: 'Spider Wood',
    category: 'driftwood',
    material: 'Root wood with many thin branches',
  },
  {
    id: 'malaysian-driftwood',
    name: 'Malaysian Driftwood',
    category: 'driftwood',
    material: 'Dense, dark wood in heavy pieces',
  },
  {
    id: 'branch-wood',
    name: 'Branch Wood',
    category: 'driftwood',
    material: 'Pale wood with long, open branches',
  },
  {
    id: 'red-moor-wood',
    name: 'Red Moor Wood',
    category: 'driftwood',
    material: 'Reddish root wood with sweeping arms',
  },
  {
    id: 'bonsai-driftwood',
    name: 'Bonsai Driftwood',
    category: 'driftwood',
    material: 'Shaped like a small tree, for a moss canopy',
  },
  {
    id: 'anubias',
    name: 'Anubias',
    category: 'plants',
    material: 'Live plant with thick, dark leaves',
    growth: {
      rate: 'slow',
      light: 'low',
      planting: 'Tie or glue it to stone or wood. Its rhizome rots if buried.',
      epiphyte: true,
    },
  },
];

const folders: Record<AssetCategory, string> = {
  hardscape: 'hardscape',
  driftwood: 'driftwood',
  plants: 'plants',
  substrates: 'substrates',
};

/** `suffix` is empty for the first shape so designs saved before there were several still open. */
function shape(familyId: string, suffix: string, label: string, dimensions: Vec3): AssetDefinition {
  const family = assetFamilies.find((f) => f.id === familyId)!;
  const id = suffix ? `${familyId}-${suffix}` : familyId;
  return {
    id,
    family: familyId,
    name: family.name,
    shape: label,
    category: family.category,
    dimensions,
    defaultScale: [1, 1, 1],
    pivot: 'centre',
    material: family.material,
    modelPath: `/assets/${folders[family.category]}/${id}.glb`,
    thumbnail: `/assets/thumbnails/${id}.webp`,
    source: generated,
    growth: family.growth,
  };
}

export const assetCatalogue: AssetDefinition[] = [
  shape('dragon-stone', '', 'Boulder', [16, 13, 18]),
  shape('dragon-stone', 'tall', 'Tall', [14, 22, 12]),
  shape('dragon-stone', 'small', 'Small', [9, 7, 8]),
  shape('seiryu-stone', '', 'Ridge', [18, 14, 12]),
  shape('seiryu-stone', 'peak', 'Peak', [19, 27, 14]),
  shape('seiryu-stone', 'small', 'Small', [10, 6, 8]),
  shape('ohko-stone', '', 'Low', [15, 9, 12]),
  shape('ohko-stone', 'slab', 'Slab', [24, 8, 14]),
  shape('ohko-stone', 'small', 'Small', [8, 5, 7]),
  shape('lava-rock', '', 'Boulder', [15, 12, 13]),
  shape('lava-rock', 'tall', 'Tall', [12, 18, 11]),
  shape('lava-rock', 'small', 'Small', [7, 6, 7]),
  shape('black-lava-stone', '', 'Boulder', [16, 13, 12]),
  shape('black-lava-stone', 'peak', 'Peak', [14, 21, 12]),
  shape('black-lava-stone', 'small', 'Small', [8, 6, 7]),
  shape('elephant-skin-stone', '', 'Boulder', [20, 13, 15]),
  shape('elephant-skin-stone', 'tall', 'Tall', [15, 21, 12]),
  shape('elephant-skin-stone', 'small', 'Small', [9, 7, 8]),
  shape('spider-wood', '', 'Bush', [28, 17, 20]),
  shape('spider-wood', 'wide', 'Wide', [44, 18, 25]),
  shape('malaysian-driftwood', '', 'Log', [28, 13, 14]),
  shape('malaysian-driftwood', 'stump', 'Stump', [21, 22, 17]),
  shape('branch-wood', '', 'Fork', [34, 25, 20]),
  shape('branch-wood', 'long', 'Long', [48, 18, 22]),
  shape('red-moor-wood', '', 'Root', [32, 19, 25]),
  shape('red-moor-wood', 'arch', 'Arch', [40, 27, 20]),
  shape('bonsai-driftwood', '', 'Tree', [22, 26, 17]),
  shape('bonsai-driftwood', 'leaning', 'Leaning', [27, 23, 19]),
  shape('anubias', '', 'Rosette', [12, 10, 12]),
];

const byId = new Map(assetCatalogue.map((asset) => [asset.id, asset]));
export const getAsset = (id: string) => byId.get(id);
