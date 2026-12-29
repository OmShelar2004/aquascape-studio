import { assetCatalogue, assetFamilies, type AssetDefinition } from '@/assets/catalogue';
import { interior } from '@/engine/aquarium/aquarium';
import { groundAt } from '@/engine/aquarium/substrate';
import {
  createObject,
  extentsOf,
  fitsAquarium,
  place,
  restOnFloor,
  sizeLimits,
} from '@/engine/objects/objects';
import { findRoom, settle } from '@/engine/objects/stacking';
import type { Aquarium, SceneObject } from '@/types/design';

type Piece = {
  /** Which shape of the chosen stone or wood to use. */
  use: 'tall stone' | 'stone' | 'small stone' | 'wood' | 'second wood';
  /** Place on the floor: -1 to 1 from left to right glass, and from back to front glass. */
  at: [across: number, forward: number];
  /** Height wanted, as a share of the water depth. */
  height: number;
  /** Most floor it may cover in any direction, as a share of the tank length. */
  spread: number;
  turn: number;
  lean?: number;
  /** For wood that lies across the stones instead of standing beside them. */
  onTop?: boolean;
};

export type Layout = {
  id: string;
  name: string;
  description: string;
  /** Families that suit this layout, used unless others are chosen. */
  stone: string;
  wood?: string;
  pieces: Piece[];
};

export type LayoutOptions = {
  stone?: string;
  wood?: string;
  /** Swaps left and right. */
  mirror?: boolean;
};

const piece = (
  use: Piece['use'],
  at: Piece['at'],
  height: number,
  spread: number,
  turn: number,
  rest: Pick<Piece, 'lean' | 'onTop'> = {},
): Piece => ({ use, at, height, spread, turn, ...rest });

/** Pieces are listed by importance: in a small tank the last ones are left out if there's no room. */
export const layouts: Layout[] = [
  {
    id: 'iwagumi',
    name: 'Iwagumi',
    description: 'Five stones leaning with the same current. The largest stands off centre.',
    stone: 'seiryu-stone',
    pieces: [
      piece('tall stone', [-0.24, -0.15], 0.66, 0.36, 25, { lean: 10 }),
      piece('stone', [0.34, -0.25], 0.42, 0.28, 150, { lean: 8 }),
      piece('stone', [-0.68, 0.1], 0.32, 0.22, 70, { lean: 8 }),
      piece('small stone', [0.08, 0.45], 0.2, 0.16, 200, { lean: 5 }),
      piece('small stone', [0.66, 0.4], 0.14, 0.13, 110),
    ],
  },
  {
    id: 'island',
    name: 'Island',
    description: 'One mound of stone and wood in the middle, with open floor all round.',
    stone: 'dragon-stone',
    wood: 'spider-wood',
    pieces: [
      piece('tall stone', [-0.06, -0.2], 0.48, 0.26, 25, { lean: 5 }),
      piece('stone', [0.26, 0.05], 0.36, 0.22, 150, { lean: -6 }),
      piece('stone', [-0.36, 0.1], 0.3, 0.2, 70, { lean: 6 }),
      piece('small stone', [0.02, 0.5], 0.16, 0.14, 200),
      piece('small stone', [0.36, 0.5], 0.12, 0.11, 110),
      piece('wood', [0, -0.1], 0.6, 0.6, 30, { onTop: true }),
    ],
  },
  {
    id: 'triangle',
    name: 'Triangle',
    description: 'High at one side, falling away to open floor at the other.',
    stone: 'dragon-stone',
    wood: 'red-moor-wood',
    pieces: [
      piece('tall stone', [-0.74, -0.35], 0.72, 0.28, 25, { lean: 4 }),
      piece('stone', [-0.34, -0.25], 0.48, 0.26, 150, { lean: 4 }),
      piece('stone', [0.08, -0.25], 0.32, 0.22, 70),
      piece('small stone', [0.4, -0.1], 0.2, 0.17, 200),
      piece('small stone', [-0.5, 0.5], 0.2, 0.15, 40),
      piece('small stone', [0.66, 0.1], 0.11, 0.11, 110),
      piece('wood', [-0.45, -0.15], 0.6, 0.55, 20, { onTop: true }),
    ],
  },
  {
    id: 'valley',
    name: 'Valley',
    description: 'Two unequal banks with a path between them, for depth.',
    stone: 'elephant-skin-stone',
    wood: 'branch-wood',
    pieces: [
      piece('tall stone', [-0.78, -0.35], 0.66, 0.27, 25, { lean: 5 }),
      piece('tall stone', [0.8, -0.4], 0.5, 0.22, 100, { lean: -5 }),
      piece('stone', [-0.5, 0.15], 0.36, 0.22, 150),
      piece('stone', [0.58, 0.15], 0.28, 0.18, 70),
      piece('small stone', [-0.32, 0.6], 0.15, 0.13, 200),
      piece('small stone', [0.42, 0.6], 0.12, 0.11, 110),
      piece('wood', [-0.62, -0.15], 0.6, 0.42, 30, { onTop: true }),
    ],
  },
  {
    id: 'driftwood',
    name: 'Driftwood',
    description: 'A large piece of wood leads, with stones holding its feet.',
    stone: 'lava-rock',
    wood: 'red-moor-wood',
    pieces: [
      piece('second wood', [-0.2, -0.1], 0.75, 0.66, 15),
      piece('stone', [-0.62, 0.25], 0.26, 0.18, 150),
      piece('stone', [0.42, 0.05], 0.22, 0.16, 70),
      piece('small stone', [0.12, 0.55], 0.14, 0.12, 200),
      piece('small stone', [0.68, 0.4], 0.1, 0.1, 110),
    ],
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Upright wood as trees, smaller towards the back so the tank looks deeper.',
    stone: 'ohko-stone',
    wood: 'bonsai-driftwood',
    pieces: [
      piece('wood', [-0.5, 0.1], 0.78, 0.34, 20),
      piece('second wood', [0.5, -0.1], 0.6, 0.29, 200),
      piece('wood', [0.04, -0.65], 0.4, 0.2, 110),
      piece('small stone', [-0.16, 0.55], 0.16, 0.14, 40),
      piece('small stone', [0.3, 0.6], 0.12, 0.11, 150),
      piece('small stone', [-0.84, 0.65], 0.1, 0.1, 80),
    ],
  },
];

export const getLayout = (id: string) => layouts.find((l) => l.id === id);
export const stoneFamilies = assetFamilies.filter((f) => f.category === 'hardscape');
export const woodFamilies = assetFamilies.filter((f) => f.category === 'driftwood');

const slenderness = ({ dimensions: [l, h, d] }: AssetDefinition) => h / Math.max(l, d);
const bulk = ({ dimensions: [l, h, d] }: AssetDefinition) => l * h * d;

/** Not every family has a tall shape, so shapes are chosen by their proportions. */
function chooseShape(use: Piece['use'], stone: string, wood: string): AssetDefinition {
  const isWood = use === 'wood' || use === 'second wood';
  const shapes = assetCatalogue.filter((a) => a.family === (isWood ? wood : stone));
  if (use === 'tall stone')
    return shapes.reduce((a, b) => (slenderness(b) > slenderness(a) ? b : a));
  if (use === 'small stone') return shapes.reduce((a, b) => (bulk(b) < bulk(a) ? b : a));
  return (use === 'second wood' && shapes[1]) || shapes[0];
}

/**
 * Builds a layout to the proportions of a tank, from real models that all stand inside the glass.
 * `others` are objects already in the tank for it to keep clear of.
 */
export function buildLayout(
  layout: Layout,
  options: LayoutOptions,
  aquarium: Aquarium,
  others: SceneObject[] = [],
): SceneObject[] {
  const stone = options.stone ?? layout.stone;
  const wood = options.wood ?? layout.wood ?? woodFamilies[0].id;
  const side = options.mirror ? -1 : 1;
  const space = interior(aquarium);
  // An empty tank has no water to measure against, so use the glass.
  const surface = aquarium.water > space.max[1] / 2 ? aquarium.water : space.max[1];
  const depth = Math.max(1, surface - groundAt(aquarium, 0, 0));
  const placed: SceneObject[] = [];

  for (const { use, at, height, spread, turn, lean = 0, onTop = false } of layout.pieces) {
    const asset = chooseShape(use, stone, wood);
    const [l, h, d] = asset.dimensions;
    let size = Math.min((height * depth) / h, (spread * aquarium.length) / Math.max(l, d));
    size = Math.max(sizeLimits.min, Math.min(sizeLimits.max, size));
    const where = { across: side * at[0] * space.max[0], forward: at[1] * space.max[2] };
    const raw = createObject(asset.id, [...others, ...placed], aquarium, where);
    if (!raw) continue;
    const sized = (s: number) => {
      const shaped: SceneObject = {
        ...raw,
        scale: [s, s, s],
        rotation: [0, side * turn, side * lean],
        raised: false,
      };
      const standing = restOnFloor(place(shaped, { position: raw.position }, aquarium), aquarium);
      return settle(onTop ? [...others, ...placed, standing] : [standing], aquarium).at(-1)!;
    };
    let object = sized(size);
    const fits = () =>
      fitsAquarium(object, aquarium) &&
      object.position[1] + extentsOf(object).max[1] <= space.max[1];
    while (!fits() && size > sizeLimits.min) {
      size = Math.max(sizeLimits.min, size * 0.92);
      object = sized(size);
    }
    if (!fits()) continue;
    if (onTop) {
      placed.push(object);
      continue;
    }
    const beside = findRoom(object, [...others, ...placed], aquarium, aquarium.length * 0.3);
    if (!beside) continue;
    // The ground may be higher where there was room.
    [object] = settle([beside], aquarium);
    if (fits()) placed.push(object);
  }
  return placed;
}
