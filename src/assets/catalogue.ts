import type { AssetCategory, Vec3 } from '@/types/design';

export type AssetStatus =
  /** Generated stand-in shape at the listed size. Not a scan or an artist-made model. */
  | 'stand-in'
  /** Production GLB at `modelPath`. */
  | 'model';

export type AssetDefinition = {
  id: string;
  name: string;
  category: AssetCategory;
  /** Length (x), height (y), depth (z) in centimetres at scale 1. */
  dimensions: Vec3;
  defaultScale: Vec3;
  material: string;
  status: AssetStatus;
  /** False for materials that are spread as a layer, not placed as an object. */
  placeable: boolean;
  modelPath?: string;
};

export const assetCatalogue: AssetDefinition[] = [
  {
    id: 'dragon-stone',
    name: 'Dragon Stone',
    category: 'hardscape',
    dimensions: [16, 13, 18],
    defaultScale: [1, 1, 1],
    material: 'Clay-rich rock, deeply pitted',
    status: 'stand-in',
    placeable: true,
  },
  {
    id: 'seiryu-stone',
    name: 'Seiryu Stone',
    category: 'hardscape',
    dimensions: [18, 14, 12],
    defaultScale: [1, 1, 1],
    material: 'Blue-grey limestone, sharp ridges',
    status: 'stand-in',
    placeable: true,
  },
  {
    id: 'ohko-stone',
    name: 'Ohko Stone',
    category: 'hardscape',
    dimensions: [15, 9, 12],
    defaultScale: [1, 1, 1],
    material: 'Clay-rich rock, low and layered',
    status: 'stand-in',
    placeable: true,
  },
  {
    id: 'spider-wood',
    name: 'Spider Wood',
    category: 'driftwood',
    dimensions: [28, 17, 20],
    defaultScale: [1, 1, 1],
    material: 'Azalea root, thin branches',
    status: 'stand-in',
    placeable: true,
  },
  {
    id: 'anubias',
    name: 'Anubias',
    category: 'plants',
    dimensions: [12, 10, 12],
    defaultScale: [1, 1, 1],
    material: 'Live plant, attaches to hardscape',
    status: 'stand-in',
    placeable: true,
  },
  {
    id: 'aquasoil',
    name: 'Aquasoil',
    category: 'substrates',
    dimensions: [1, 1, 1],
    defaultScale: [1, 1, 1],
    material: 'Nutrient soil',
    status: 'stand-in',
    placeable: false,
  },
];

export const getAsset = (id: string) => assetCatalogue.find((asset) => asset.id === id);
