import type { Vec3 } from '../../src/types/design.ts';
import { buildRock, type RockForm, type RockStyle } from './rock.ts';
import { plants } from './species.ts';
import type { Surface } from './surface.ts';
import { buildWood, createGrower, type Grower, type WoodStyle } from './wood.ts';

type Recipe = (dimensions: Vec3) => Surface;

const dragon: RockStyle = {
  base: [158, 124, 80],
  second: [122, 98, 66],
  dark: [58, 42, 28],
  light: [205, 178, 130],
  angular: 0.55,
  pits: 70,
  pitDepth: 0.3,
  ridges: 0.1,
  layers: 0.02,
  veins: 0,
  roughness: 0.95,
};
const ohko: RockStyle = {
  ...dragon,
  base: [168, 130, 86],
  second: [140, 104, 68],
  pits: 34,
  pitDepth: 0.2,
  layers: 0.055,
  ridges: 0.07,
};
const seiryu: RockStyle = {
  base: [98, 108, 116],
  second: [72, 82, 92],
  dark: [36, 42, 48],
  light: [158, 166, 170],
  angular: 0.9,
  pits: 14,
  pitDepth: 0.16,
  ridges: 0.15,
  layers: 0.03,
  veins: 0.7,
  roughness: 0.82,
};
const lava: RockStyle = {
  base: [112, 62, 48],
  second: [84, 50, 42],
  dark: [36, 22, 19],
  light: [160, 100, 78],
  angular: 0.35,
  pits: 26,
  pitDepth: 0.13,
  ridges: 0.05,
  layers: 0,
  holes: { spacing: 0.115, depth: 0.04 },
  veins: 0,
  roughness: 1,
};
const blackLava: RockStyle = {
  ...lava,
  base: [62, 62, 64],
  second: [44, 44, 47],
  dark: [16, 16, 18],
  light: [112, 111, 110],
  angular: 0.85,
  pits: 18,
  ridges: 0.13,
  holes: { spacing: 0.15, depth: 0.032 },
};
const elephant: RockStyle = {
  base: [138, 136, 130],
  second: [112, 112, 110],
  dark: [60, 58, 54],
  light: [186, 183, 174],
  angular: 0.3,
  pits: 5,
  pitDepth: 0.1,
  ridges: 0.09,
  layers: 0,
  creases: { spacing: 0.17, depth: 0.026 },
  veins: 0,
  roughness: 0.9,
};

const rock =
  (style: RockStyle, seed: number, form?: RockForm): Recipe =>
  (dimensions) =>
    buildRock(style, seed, dimensions, form);

const spider: WoodStyle = {
  dark: [62, 38, 24],
  mid: [128, 84, 54],
  pale: [176, 128, 88],
  grain: 1.6,
};
const malaysian: WoodStyle = {
  dark: [30, 20, 15],
  mid: [70, 47, 34],
  pale: [106, 76, 56],
  grain: 2.2,
};
const pale: WoodStyle = {
  dark: [96, 76, 54],
  mid: [160, 134, 100],
  pale: [202, 180, 146],
  grain: 1.5,
};
const redMoor: WoodStyle = {
  dark: [70, 32, 20],
  mid: [138, 74, 46],
  pale: [180, 112, 74],
  grain: 1.7,
};
const bonsai: WoodStyle = {
  dark: [58, 42, 30],
  mid: [116, 88, 62],
  pale: [160, 130, 96],
  grain: 2,
};

const wood =
  (style: WoodStyle, seed: number, shape: (g: Grower) => void): Recipe =>
  () => {
    const grower = createGrower(seed);
    shape(grower);
    return buildWood(grower.limbs, style, seed);
  };

/** Arms spread around a central knot. */
const burst = (
  g: Grower,
  arms: number,
  reach: number,
  radius: number,
  stretch: number,
  branches: number[],
  climb: number,
) => {
  for (let i = 0; i < arms; i++) {
    const angle = (i / arms) * Math.PI * 2 + g.random() * 0.6;
    g.grow({
      from: [(g.random() - 0.5) * radius, 0, (g.random() - 0.5) * radius],
      heading: [Math.cos(angle) * stretch, climb * g.random(), Math.sin(angle)],
      length: reach * (0.7 + g.random() * 0.45) * (1 + (stretch - 1) * Math.abs(Math.cos(angle))),
      radius: radius * (0.75 + g.random() * 0.35),
      bend: 0.75,
      taper: 0.16,
      flute: 0.1,
      branches,
      spread: 1.5,
    });
  }
};

/** Roots standing up from one foot and opening outwards. */
const sprout = (g: Grower, arms: number, reach: number, radius: number, branches: number[]) => {
  for (let i = 0; i < arms; i++) {
    const angle = (i / arms) * Math.PI * 2 + g.random() * 0.6;
    const out = 0.12 + g.random() * 0.3;
    g.grow({
      from: [Math.cos(angle) * radius, 0, Math.sin(angle) * radius],
      heading: [Math.cos(angle) * out, 1, Math.sin(angle) * out],
      length: reach * (0.65 + g.random() * 0.45),
      radius: radius * (0.7 + g.random() * 0.4),
      bend: 0.6,
      rise: 0.25,
      taper: 0.16,
      flute: 0.12,
      branches,
      spread: 0.9,
    });
  }
};

const tree = (g: Grower, lean: number) => {
  const trunk = g.grow({
    from: [0, 0, 0],
    heading: [lean, 1, 0.1],
    length: 13,
    radius: 2.1,
    bend: 0.75,
    rise: 0.8,
    taper: 0.55,
    flute: 0.2,
  });
  const top = trunk[trunk.length - 1];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + g.random() * 0.5;
    g.grow({
      from: i % 2 ? top : trunk[4],
      heading: [Math.cos(a) + lean * 0.4, 0.55, Math.sin(a)],
      length: 8.5,
      radius: 0.85,
      bend: 0.7,
      rise: 0.35,
      taper: 0.25,
      branches: [3, 2],
      spread: 1.4,
    });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    g.grow({
      from: [0, 0.9, 0],
      heading: [Math.cos(a), -0.12, Math.sin(a)],
      length: 6,
      radius: 1.15,
      bend: 0.45,
      rise: -0.3,
      taper: 0.2,
    });
  }
};

/** How each generated model is made. An asset without a recipe uses the GLB file supplied for it. */
export const recipes: Record<string, Recipe> = {
  'dragon-stone': rock(dragon, 11),
  'dragon-stone-tall': rock(dragon, 23),
  'dragon-stone-small': rock({ ...dragon, pits: 34 }, 37),
  'dragon-stone-overhang': rock(dragon, 211, { taper: -0.55, lean: 0.3 }),
  'dragon-stone-slab': rock(dragon, 223, { taper: 0.25 }),
  'seiryu-stone': rock(seiryu, 29),
  'seiryu-stone-peak': rock(seiryu, 43),
  'seiryu-stone-small': rock(seiryu, 59),
  'seiryu-stone-leaning': rock(seiryu, 227, { taper: 0.6, lean: 0.55 }),
  'seiryu-stone-flat': rock(seiryu, 229, { taper: 0.2 }),
  'ohko-stone': rock(ohko, 47),
  'ohko-stone-slab': rock(ohko, 61),
  'ohko-stone-small': rock(ohko, 73),
  'ohko-stone-standing': rock(ohko, 233, { taper: 0.45, lean: 0.12 }),
  'ohko-stone-saddle': rock(ohko, 239, { twin: 0.55 }),
  'lava-rock': rock(lava, 83),
  'lava-rock-tall': rock(lava, 97),
  'lava-rock-small': rock({ ...lava, holes: { spacing: 0.17, depth: 0.05 } }, 101),
  'lava-rock-arch': rock(lava, 241, { arch: 1 }),
  'lava-rock-flat': rock(lava, 251, { taper: 0.2 }),
  'black-lava-stone': rock(blackLava, 113),
  'black-lava-stone-peak': rock(blackLava, 127),
  'black-lava-stone-small': rock({ ...blackLava, holes: { spacing: 0.2, depth: 0.04 } }, 139),
  'black-lava-stone-leaning': rock(blackLava, 257, { taper: 0.55, lean: 0.5 }),
  'black-lava-stone-slab': rock(blackLava, 263, { taper: 0.2 }),
  'elephant-skin-stone': rock(elephant, 149),
  'elephant-skin-stone-tall': rock(elephant, 157),
  'elephant-skin-stone-small': rock({ ...elephant, creases: { spacing: 0.24, depth: 0.03 } }, 167),
  'elephant-skin-stone-twin': rock(elephant, 269, { twin: 0.6, taper: 0.2 }),
  'elephant-skin-stone-flat': rock(elephant, 271, { taper: 0.2 }),
  'spider-wood': wood(spider, 5, (g) => burst(g, 8, 11, 1.05, 1.15, [3, 2], 0.9)),
  'spider-wood-wide': wood(spider, 19, (g) => burst(g, 9, 12, 1.15, 1.55, [3, 2], 0.7)),
  'spider-wood-tall': wood(spider, 307, (g) => sprout(g, 6, 23, 1.3, [3, 2])),
  'spider-wood-root': wood(spider, 311, (g) => {
    for (const [heading, length] of [
      [[1, 0.25, 0.15], 26],
      [[0.8, 0.7, -0.5], 17],
      [[-0.7, 0.3, 0.5], 11],
    ] as [Vec3, number][])
      g.grow({
        from: [-8, 0, 0],
        heading,
        length,
        radius: 1.5,
        bend: 0.7,
        taper: 0.16,
        flute: 0.1,
        branches: [4, 2],
        spread: 1.5,
      });
  }),
  'malaysian-driftwood': wood(malaysian, 31, (g) => {
    g.grow({
      from: [-14, 1, 0],
      heading: [1, 0.12, 0.1],
      length: 28,
      radius: 3.6,
      bend: 0.4,
      taper: 0.5,
      flute: 0.2,
      branches: [4],
      spread: 1.7,
    });
    g.grow({
      from: [-10, 1, 1],
      heading: [0.7, 0.8, 0.2],
      length: 12,
      radius: 2.2,
      bend: 0.5,
      taper: 0.4,
      flute: 0.2,
    });
  }),
  'malaysian-driftwood-stump': wood(malaysian, 41, (g) => {
    g.grow({
      from: [0, 0, 0],
      heading: [0.15, 1, 0],
      length: 19,
      radius: 4.4,
      bend: 0.4,
      taper: 0.42,
      flute: 0.24,
      branches: [3],
      spread: 1.3,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.grow({
        from: [0, 2, 0],
        heading: [Math.cos(a), -0.15, Math.sin(a)],
        length: 9,
        radius: 2.2,
        bend: 0.4,
        rise: -0.25,
        taper: 0.25,
        flute: 0.12,
      });
    }
  }),
  'malaysian-driftwood-forked': wood(malaysian, 313, (g) => {
    g.grow({
      from: [-15, 0.5, 0],
      heading: [1, 0.15, 0],
      length: 17,
      radius: 3.4,
      bend: 0.3,
      taper: 0.75,
      flute: 0.22,
    });
    for (const heading of [
      [1, 0.75, 0.45],
      [1, 0.15, -0.6],
    ] as Vec3[])
      g.grow({
        from: [0, 2, 0],
        heading,
        length: 18,
        radius: 2.6,
        bend: 0.45,
        taper: 0.3,
        flute: 0.2,
        branches: [2],
        spread: 1.2,
      });
  }),
  'malaysian-driftwood-low': wood(malaysian, 317, (g) => {
    for (const [z, turn] of [
      [-2.5, 0.12],
      [2, -0.2],
    ])
      g.grow({
        from: [-12, 0, z],
        heading: [1, 0.06, turn],
        length: 24,
        radius: 2.7,
        bend: 0.45,
        rise: 0,
        taper: 0.4,
        flute: 0.24,
        branches: [1],
        spread: 0.5,
      });
  }),
  'branch-wood': wood(pale, 53, (g) => {
    g.grow({
      from: [-17, 0, 0],
      heading: [1, 0.35, 0.1],
      length: 34,
      radius: 1.5,
      bend: 0.5,
      taper: 0.25,
      flute: 0.08,
      branches: [5, 2],
      spread: 1.5,
    });
    g.grow({
      from: [-12, 1.5, 0],
      heading: [0.5, 1, -0.3],
      length: 20,
      radius: 1.1,
      bend: 0.5,
      taper: 0.22,
      branches: [3, 1],
      spread: 1.4,
    });
  }),
  'branch-wood-long': wood(pale, 67, (g) => {
    g.grow({
      from: [-24, 0, 0],
      heading: [1, 0.18, 0.05],
      length: 48,
      radius: 1.6,
      bend: 0.38,
      taper: 0.2,
      flute: 0.08,
      branches: [7, 2],
      spread: 1.35,
    });
  }),
  'branch-wood-upright': wood(pale, 331, (g) => {
    for (const heading of [
      [0.15, 1, 0.1],
      [-0.5, 1, -0.3],
      [0.7, 0.9, -0.1],
    ] as Vec3[])
      g.grow({
        from: [0, 0, 0],
        heading,
        length: 27,
        radius: 1.4,
        bend: 0.45,
        rise: 0.35,
        taper: 0.2,
        flute: 0.08,
        branches: [4, 2],
        spread: 1.3,
      });
  }),
  'branch-wood-small': wood(pale, 337, (g) => {
    g.grow({
      from: [-10, 0, 0],
      heading: [1, 0.3, 0.1],
      length: 20,
      radius: 0.95,
      bend: 0.55,
      taper: 0.25,
      branches: [4, 2],
      spread: 1.5,
    });
  }),
  'red-moor-wood': wood(redMoor, 71, (g) => burst(g, 7, 13, 1.7, 1.3, [2, 2], 0.6)),
  'red-moor-wood-arch': wood(redMoor, 79, (g) => {
    const span: Vec3[] = [
      [-18, 0, 1],
      [-14, 9, -1],
      [-7, 17, -2],
      [2, 20, 0],
      [10, 15, 2],
      [15, 8, 1],
      [18, 0, -1],
    ];
    g.limbs.push({ points: span, from: 2.4, to: 1.3, flute: 0.14 });
    for (const [joint, heading] of [
      [1, [-0.4, 0.5, 1]],
      [2, [-0.3, 1, -0.6]],
      [3, [0.6, 0.8, 0.8]],
      [4, [0.9, 0.5, -0.8]],
      [5, [0.7, 0.2, 1]],
    ] as [number, Vec3][])
      g.grow({
        from: span[joint],
        heading,
        length: 11,
        radius: 1,
        bend: 0.7,
        taper: 0.2,
        branches: [2, 1],
      });
  }),
  'red-moor-wood-tall': wood(redMoor, 347, (g) => sprout(g, 5, 27, 2, [3, 1])),
  'red-moor-wood-reaching': wood(redMoor, 349, (g) => {
    for (const [heading, length] of [
      [[1, 0.5, 0.1], 32],
      [[0.9, 0.15, 0.6], 22],
      [[0.6, 1, -0.4], 18],
      [[-0.9, 0.1, -0.3], 12],
    ] as [Vec3, number][])
      g.grow({
        from: [-12, 0, 0],
        heading,
        length,
        radius: 2.1,
        bend: 0.6,
        taper: 0.18,
        flute: 0.12,
        branches: [3, 1],
        spread: 1.4,
      });
  }),
  'bonsai-driftwood': wood(bonsai, 89, (g) => tree(g, 0.15)),
  'bonsai-driftwood-leaning': wood(bonsai, 103, (g) => tree(g, 0.75)),
  'bonsai-driftwood-small': wood(bonsai, 353, (g) => tree(g, -0.3)),
  'bonsai-driftwood-twin': wood(bonsai, 359, (g) => {
    tree(g, 0.6);
    tree(g, -0.7);
  }),
  ...plants,
};
