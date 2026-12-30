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
  {
    id: 'java-fern',
    name: 'Java Fern',
    category: 'plants',
    material: 'Live plant with long, leathery leaves',
    growth: {
      rate: 'slow',
      light: 'low',
      planting: 'Tie or glue it to stone or wood. Its rhizome rots if buried.',
      epiphyte: true,
    },
  },
  {
    id: 'bucephalandra',
    name: 'Bucephalandra',
    category: 'plants',
    material: 'Small live plant with wavy, glossy leaves',
    growth: {
      rate: 'slow',
      light: 'low',
      planting: 'Tie or glue it to stone or wood. Its rhizome rots if buried.',
      epiphyte: true,
    },
  },
  {
    id: 'java-moss',
    name: 'Java Moss',
    category: 'plants',
    material: 'Live moss for covering stone and wood',
    growth: {
      rate: 'medium',
      light: 'low',
      planting: 'Tie or glue a thin layer to stone or wood, and trim it often.',
      epiphyte: true,
    },
  },
  {
    id: 'monte-carlo',
    name: 'Monte Carlo',
    category: 'plants',
    material: 'Live carpet plant with small round leaves',
    growth: {
      rate: 'medium',
      light: 'medium',
      planting: 'Plant small clumps in the foreground, a few centimetres apart.',
      epiphyte: false,
    },
  },
  {
    id: 'dwarf-baby-tears',
    name: 'Dwarf Baby Tears',
    category: 'plants',
    material: 'Live carpet plant with the tiniest leaves',
    growth: {
      rate: 'slow',
      light: 'high',
      planting: 'Plant small clumps in fine soil. Needs added CO2 to spread well.',
      epiphyte: false,
    },
  },
  {
    id: 'dwarf-hairgrass',
    name: 'Dwarf Hairgrass',
    category: 'plants',
    material: 'Live carpet plant like a short lawn',
    growth: {
      rate: 'medium',
      light: 'medium',
      planting: 'Split into small tufts and plant them a few centimetres apart.',
      epiphyte: false,
    },
  },
  {
    id: 'staurogyne-repens',
    name: 'Staurogyne Repens',
    category: 'plants',
    material: 'Low, bushy live plant for the foreground',
    growth: {
      rate: 'medium',
      light: 'medium',
      planting: 'Plant each stem in the substrate, and trim the tops to keep it low.',
      epiphyte: false,
    },
  },
  {
    id: 'cryptocoryne',
    name: 'Cryptocoryne',
    category: 'plants',
    material: 'Live midground plant with narrow, wavy leaves',
    growth: {
      rate: 'slow',
      light: 'low',
      planting: 'Bury the roots but not the crown. Old leaves may melt after a move.',
      epiphyte: false,
    },
  },
  {
    id: 'alternanthera',
    name: 'Alternanthera',
    category: 'plants',
    material: 'Deep red live plant for the midground',
    growth: {
      rate: 'slow',
      light: 'high',
      planting: 'Plant each stem in the substrate. Strong light keeps it red.',
      epiphyte: false,
    },
  },
  {
    id: 'amazon-sword',
    name: 'Amazon Sword',
    category: 'plants',
    material: 'Large live plant with broad, pointed leaves',
    growth: {
      rate: 'medium',
      light: 'medium',
      planting: 'Give it deep, rich substrate and room. Keep the crown uncovered.',
      epiphyte: false,
    },
  },
  {
    id: 'vallisneria',
    name: 'Vallisneria',
    category: 'plants',
    material: 'Tall live background plant like ribbons',
    growth: {
      rate: 'fast',
      light: 'medium',
      planting: 'Plant along the back with the crown uncovered. It spreads by runners.',
      epiphyte: false,
    },
  },
  {
    id: 'rotala',
    name: 'Rotala',
    category: 'plants',
    material: 'Fine-leaved live stem plant for the background',
    growth: {
      rate: 'fast',
      light: 'medium',
      planting: 'Plant stems in small groups, and trim them to make the bush denser.',
      epiphyte: false,
    },
  },
  {
    id: 'ludwigia',
    name: 'Ludwigia',
    category: 'plants',
    material: 'Live stem plant for the background, red at the top',
    growth: {
      rate: 'fast',
      light: 'medium',
      planting: 'Plant stems one by one with space for light between them.',
      epiphyte: false,
    },
  },
  {
    id: 'bacopa',
    name: 'Bacopa',
    category: 'plants',
    material: 'Upright live stem plant with thick, oval leaves',
    growth: {
      rate: 'medium',
      light: 'medium',
      planting: 'Plant stems in groups behind the midground.',
      epiphyte: false,
    },
  },
  {
    id: 'tiger-lotus',
    name: 'Tiger Lotus',
    category: 'plants',
    material: 'Live plant with broad, lily-like leaves',
    growth: {
      rate: 'fast',
      light: 'medium',
      planting: 'Set the bulb half into the substrate. Cut leaves that reach the surface.',
      epiphyte: false,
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
  shape('dragon-stone', 'overhang', 'Overhang', [19, 15, 14]),
  shape('dragon-stone', 'slab', 'Slab', [23, 9, 15]),
  shape('seiryu-stone', '', 'Ridge', [18, 14, 12]),
  shape('seiryu-stone', 'peak', 'Peak', [19, 27, 14]),
  shape('seiryu-stone', 'small', 'Small', [10, 6, 8]),
  shape('seiryu-stone', 'leaning', 'Leaning', [20, 18, 12]),
  shape('seiryu-stone', 'flat', 'Flat', [22, 8, 15]),
  shape('ohko-stone', '', 'Low', [15, 9, 12]),
  shape('ohko-stone', 'slab', 'Slab', [24, 8, 14]),
  shape('ohko-stone', 'small', 'Small', [8, 5, 7]),
  shape('ohko-stone', 'standing', 'Standing', [11, 16, 9]),
  shape('ohko-stone', 'saddle', 'Saddle', [20, 12, 12]),
  shape('lava-rock', '', 'Boulder', [15, 12, 13]),
  shape('lava-rock', 'tall', 'Tall', [12, 18, 11]),
  shape('lava-rock', 'small', 'Small', [7, 6, 7]),
  shape('lava-rock', 'arch', 'Arch', [22, 13, 11]),
  shape('lava-rock', 'flat', 'Flat', [17, 7, 14]),
  shape('black-lava-stone', '', 'Boulder', [16, 13, 12]),
  shape('black-lava-stone', 'peak', 'Peak', [14, 21, 12]),
  shape('black-lava-stone', 'small', 'Small', [8, 6, 7]),
  shape('black-lava-stone', 'leaning', 'Leaning', [19, 17, 12]),
  shape('black-lava-stone', 'slab', 'Slab', [21, 7, 14]),
  shape('elephant-skin-stone', '', 'Boulder', [20, 13, 15]),
  shape('elephant-skin-stone', 'tall', 'Tall', [15, 21, 12]),
  shape('elephant-skin-stone', 'small', 'Small', [9, 7, 8]),
  shape('elephant-skin-stone', 'twin', 'Twin peak', [21, 16, 12]),
  shape('elephant-skin-stone', 'flat', 'Flat', [22, 8, 16]),
  shape('spider-wood', '', 'Bush', [28, 17, 20]),
  shape('spider-wood', 'wide', 'Wide', [44, 18, 25]),
  shape('spider-wood', 'tall', 'Tall', [29, 28, 24]),
  shape('spider-wood', 'root', 'Root', [32, 19, 26]),
  shape('malaysian-driftwood', '', 'Log', [28, 13, 14]),
  shape('malaysian-driftwood', 'stump', 'Stump', [21, 22, 17]),
  shape('malaysian-driftwood', 'forked', 'Forked', [35, 16, 21]),
  shape('malaysian-driftwood', 'low', 'Low', [24, 12, 14]),
  shape('branch-wood', '', 'Fork', [34, 25, 20]),
  shape('branch-wood', 'long', 'Long', [48, 18, 22]),
  shape('branch-wood', 'upright', 'Upright', [28, 32, 17]),
  shape('branch-wood', 'small', 'Small', [20, 12, 10]),
  shape('red-moor-wood', '', 'Root', [32, 19, 25]),
  shape('red-moor-wood', 'arch', 'Arch', [40, 27, 20]),
  shape('red-moor-wood', 'tall', 'Tall', [24, 32, 18]),
  shape('red-moor-wood', 'reaching', 'Reaching', [36, 27, 22]),
  shape('bonsai-driftwood', '', 'Tree', [22, 26, 17]),
  shape('bonsai-driftwood', 'leaning', 'Leaning', [27, 23, 19]),
  shape('bonsai-driftwood', 'small', 'Small', [12, 15, 11]),
  shape('bonsai-driftwood', 'twin', 'Twin trunk', [27, 25, 12]),
  shape('anubias', '', 'Rosette', [12, 10, 12]),
  shape('anubias', 'nana', 'Nana', [11, 4, 8]),
  shape('anubias', 'tall', 'Tall', [20, 12, 19]),
  shape('java-fern', '', 'Clump', [16, 12, 20]),
  shape('java-fern', 'narrow', 'Narrow leaf', [27, 15, 25]),
  shape('bucephalandra', '', 'Green', [11, 4, 9]),
  shape('bucephalandra', 'red', 'Red', [14, 5, 10]),
  shape('java-moss', '', 'Pad', [11, 3, 9]),
  shape('java-moss', 'cushion', 'Cushion', [8, 6, 9]),
  shape('monte-carlo', '', 'Patch', [10, 2, 11]),
  shape('monte-carlo', 'wide', 'Wide patch', [19, 2, 13]),
  shape('dwarf-baby-tears', '', 'Patch', [9, 1.5, 9]),
  shape('dwarf-baby-tears', 'wide', 'Wide patch', [16, 1.5, 10]),
  shape('dwarf-hairgrass', '', 'Tuft', [8, 5, 9]),
  shape('dwarf-hairgrass', 'wide', 'Patch', [15, 6, 14]),
  shape('staurogyne-repens', '', 'Bush', [12, 7, 12]),
  shape('staurogyne-repens', 'low', 'Low', [15, 4, 16]),
  shape('cryptocoryne', '', 'Green', [18, 9, 19]),
  shape('cryptocoryne', 'bronze', 'Bronze', [19, 10, 22]),
  shape('alternanthera', '', 'Bush', [13, 9, 13]),
  shape('alternanthera', 'tall', 'Tall', [14, 19, 14]),
  shape('amazon-sword', '', 'Grown', [29, 17, 30]),
  shape('amazon-sword', 'young', 'Young', [13, 10, 15]),
  shape('vallisneria', '', 'Tall', [16, 30, 17]),
  shape('vallisneria', 'short', 'Short', [14, 19, 12]),
  shape('rotala', '', 'Green', [13, 22, 13]),
  shape('rotala', 'red', 'Red', [13, 24, 13]),
  shape('ludwigia', '', 'Tall', [14, 22, 14]),
  shape('ludwigia', 'short', 'Short', [14, 12, 12]),
  shape('bacopa', '', 'Tall', [10, 19, 10]),
  shape('bacopa', 'short', 'Short', [10, 12, 10]),
  shape('tiger-lotus', '', 'Red', [23, 17, 22]),
  shape('tiger-lotus', 'green', 'Green', [21, 16, 25]),
];

const byId = new Map(assetCatalogue.map((asset) => [asset.id, asset]));
export const getAsset = (id: string) => byId.get(id);
