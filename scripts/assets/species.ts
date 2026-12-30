import type { LeafLook } from './leaf-texture.ts';
import {
  buildCarpet,
  buildGrass,
  buildLily,
  buildMoss,
  buildRosette,
  buildStems,
  type Carpet,
  type Grass,
  type Lily,
  type Moss,
  type Rosette,
  type Stems,
} from './plant.ts';
import type { Surface } from './surface.ts';

/** A leaf at one age: the look all leaves of the plant share, in its own colours. */
const aged =
  (shared: Omit<LeafLook, 'base' | 'tip' | 'rib'>) =>
  (base: string, tip: string, rib: string, rest: Partial<LeafLook> = {}): LeafLook => ({
    ...shared,
    base,
    tip,
    rib,
    ...rest,
  });

const thick = aged({ veins: 'feather', count: 9, strength: 0.42, relief: 0.5, mottle: 0.5 });
const anubias: Rosette = {
  leaves: 26,
  length: [2.6, 4.4],
  width: 0.56,
  stalk: [3.2, 3.4],
  rise: [1.05, 0.2],
  arch: 0.7,
  droop: 0.7,
  outline: 'oval',
  young: thick('#4f8034', '#6d9c42', '#93b765'),
  grown: thick('#33502a', '#456433', '#748c56'),
  old: thick('#25461f', '#385a26', '#66824a', { wear: 0.55, mottle: 0.9 }),
  stalkColour: ['#4a6a30', '#5f8440'],
  creep: 4,
  cup: 0.16,
  roughness: 0.4,
};

const leathery = aged({ veins: 'feather', count: 11, strength: 0.42, relief: 0.8, mottle: 0.8 });
const javaFern: Rosette = {
  leaves: 40,
  length: [6, 11.5],
  width: 0.19,
  stalk: [0.8, 1.8],
  rise: [1.5, 1.05],
  arch: 0.4,
  droop: 1,
  outline: 'lance',
  young: leathery('#5b8a38', '#7fa84b', '#a3bf6d'),
  grown: leathery('#3c5a2e', '#517039', '#7d9459'),
  old: leathery('#34542a', '#4c6a30', '#6f8450', { wear: 0.8, flecks: '#3a2a18' }),
  stalkColour: ['#2c2b1a', '#4c5a2c'],
  creep: 2,
  ripple: 0.14,
  ripples: 4,
  twist: 1,
};

const glossy = aged({ veins: 'feather', count: 8, strength: 0.2, relief: 0.45, mottle: 0.6 });
const buce: Rosette = {
  leaves: 64,
  length: [1.6, 3],
  width: 0.42,
  stalk: [1.2, 1.7],
  rise: [1.15, 0.2],
  arch: 0.6,
  droop: 0.7,
  outline: 'lance',
  young: glossy('#567a46', '#729254', '#96b07a'),
  grown: glossy('#2e4836', '#40593f', '#6c8464', { edge: '#3f5a40' }),
  old: glossy('#2b4032', '#3c503c', '#66786a', { wear: 0.4 }),
  stalkColour: ['#5a3a30', '#8a5a48'],
  creep: 6,
  ripple: 0.16,
  ripples: 3,
  rows: 9,
  roughness: 0.32,
};

const quilted = aged({ veins: 'feather', count: 13, strength: 0.4, relief: 1, mottle: 0.8 });
const crypt: Rosette = {
  leaves: 34,
  length: [4.5, 8],
  width: 0.27,
  stalk: [2, 4.2],
  rise: [1.35, 0.4],
  arch: 0.75,
  droop: 1.1,
  outline: 'drop',
  young: quilted('#6b9440', '#8bb054', '#b4c77a'),
  grown: quilted('#45702f', '#5f8a3b', '#93ab60'),
  old: quilted('#3f622b', '#5b7a35', '#8a9a58', { wear: 0.7 }),
  stalkColour: ['#7a5238', '#8c7a48'],
  ripple: 0.17,
  ripples: 5,
  rows: 18,
  sway: 0.7,
};

const sword = aged({ veins: 'parallel', count: 3, strength: 0.4, relief: 0.8, mottle: 0.5 });
const amazonSword: Rosette = {
  leaves: 34,
  length: [8, 14],
  width: 0.25,
  stalk: [3, 7],
  rise: [1.5, 0.8],
  arch: 0.55,
  droop: 1.2,
  outline: 'lance',
  young: sword('#74a546', '#97c05a', '#bdd488'),
  grown: sword('#4b7236', '#648c42', '#97b068'),
  old: sword('#47702f', '#64883a', '#94a860', { wear: 0.65 }),
  stalkColour: ['#6f8c44', '#7f9f4e'],
  ripple: 0.07,
  rows: 18,
  twist: 0.9,
};

const lilyLeaf = aged({ veins: 'palm', count: 8, strength: 0.5, relief: 0.8, mottle: 0.8 });
const lotus: Lily = {
  leaves: 15,
  radius: [2.2, 4.6],
  stalk: [13, 11],
  young: lilyLeaf('#8c4c38', '#a4664a', '#c09a7e', { flecks: '#5c1a20' }),
  grown: lilyLeaf('#6a302e', '#824438', '#a87c6a', { flecks: '#3f1018' }),
  old: lilyLeaf('#6a302a', '#80483a', '#a87a60', { flecks: '#38121a', wear: 0.6 }),
  stalkColour: ['#7a4a38', '#96604a'],
};

const small = aged({ veins: 'feather', count: 4, strength: 0.25, relief: 0.4, mottle: 0.4 });
const monteCarlo: Carpet = {
  reach: [5.3, 5.7],
  height: 1.75,
  spacing: 0.62,
  leaf: 0.66,
  low: small('#4c7d2c', '#5f9236', '#86ad58'),
  high: small('#6fa83a', '#8fc24c', '#b0d478'),
  stemColour: ['#5c7a3a', '#86a84e'],
};
const babyTears: Carpet = {
  ...monteCarlo,
  reach: [4.6, 4.6],
  height: 1.3,
  spacing: 0.44,
  leaf: 0.42,
  low: small('#417430', '#55893a', '#7fa65c'),
  high: small('#64a040', '#86bd55', '#a8cf80'),
};

const blade = aged({ veins: 'parallel', count: 2, strength: 0.25, relief: 0.4, mottle: 0.5 });
const hairgrass: Grass = {
  reach: [2.4, 2.4],
  spacing: 0.55,
  blades: 9,
  length: [2.6, 6],
  width: 0.085,
  outline: 'needle',
  splay: 0.5,
  droop: 0.6,
  sway: 0.7,
  twist: 1,
  rows: 7,
  cols: 1,
  fresh: blade('#5f9436', '#96c257', '#a8cc70'),
  grown: blade('#46752c', '#74a240', '#86ad55'),
  old: blade('#6a7a34', '#a09a52', '#b0a868'),
};
const ribbon = aged({ veins: 'parallel', count: 4, strength: 0.4, relief: 0.5, mottle: 0.5 });
const vallis: Grass = {
  reach: [2.8, 2.6],
  spacing: 0.95,
  blades: 5,
  length: [16, 37],
  width: 0.78,
  outline: 'strap',
  splay: 0.1,
  droop: 0.85,
  late: 2.2,
  sway: 0.28,
  twist: 1.6,
  rows: 28,
  cols: 2,
  ripple: 0.12,
  fresh: ribbon('#577f38', '#7ea250', '#98b56e'),
  grown: ribbon('#41632e', '#617f3e', '#7c9656'),
  old: ribbon('#4a6030', '#77803f', '#8c9058', { wear: 0.6 }),
  roughness: 0.5,
};

const soft = aged({ veins: 'feather', count: 6, strength: 0.7, relief: 0.9, mottle: 0.6 });
const staurogyne: Stems = {
  stems: 30,
  reach: 4,
  height: [2.8, 6],
  gap: 0.68,
  ring: 2,
  leaf: [1.4, 2.2],
  width: 0.4,
  outline: 'lance',
  rise: 0.35,
  droop: 0.9,
  low: soft('#3f6c2c', '#4f7e34', '#7c9c56'),
  mid: soft('#50842f', '#69993c', '#94b466'),
  high: soft('#6c9640', '#86a94f', '#a9c07a'),
  stemColour: ['#56703a', '#7a964c'],
  thickness: 0.12,
  lean: 0.45,
  ripple: 0.07,
};
const reineckii = aged({ veins: 'feather', count: 7, strength: 0.45, relief: 0.9, mottle: 0.6 });
const alternanthera: Stems = {
  stems: 26,
  reach: 3.7,
  height: [3.5, 7.6],
  gap: 0.95,
  ring: 2,
  leaf: [2, 3.2],
  width: 0.34,
  outline: 'lance',
  rise: 0.3,
  droop: 0.9,
  ripple: 0.12,
  low: reineckii('#4c2a2c', '#5e3431', '#8a5a54'),
  mid: reineckii('#5e2c32', '#73393d', '#9c686a'),
  high: reineckii('#7c3640', '#96495a', '#b98088'),
  stemColour: ['#6a3a38', '#94484e'],
  thickness: 0.14,
  lean: 0.32,
};
const rotala: Stems = {
  stems: 24,
  reach: 3,
  height: [14, 24.5],
  gap: 0.82,
  ring: 3,
  leaf: [1.1, 1.75],
  width: 0.27,
  outline: 'lance',
  rise: 0.15,
  droop: 0.7,
  low: soft('#4c742e', '#5e8636', '#86a45a'),
  mid: soft('#5f8c34', '#7aa443', '#9cbc6a'),
  high: soft('#86ac44', '#a9c65e', '#c4d88a'),
  stemColour: ['#7c6a3e', '#94a052'],
  thickness: 0.085,
  lean: 0.16,
  bend: 1,
  rows: 4,
  cols: 2,
};
const ludwigia: Stems = {
  stems: 16,
  reach: 2.6,
  height: [13, 21.5],
  gap: 1.2,
  ring: 2,
  leaf: [2, 3.1],
  width: 0.46,
  outline: 'oval',
  rise: 0.2,
  droop: 0.9,
  low: soft('#5c6c30', '#6e7a36', '#969a5c'),
  mid: soft('#775632', '#8a5f3e', '#ab8a68'),
  high: soft('#8a4232', '#a35a44', '#c49080'),
  stemColour: ['#7a5236', '#a8523c'],
  thickness: 0.13,
  lean: 0.12,
  ripple: 0.06,
};
const bacopa: Stems = {
  stems: 15,
  reach: 2.5,
  height: [12, 21],
  gap: 1,
  ring: 2,
  leaf: [1.6, 2.2],
  width: 0.62,
  outline: 'oval',
  rise: 0.45,
  droop: 0.45,
  low: soft('#456f2f', '#578038', '#84a05a'),
  mid: soft('#568a36', '#709f42', '#98b86a'),
  high: soft('#6f9742', '#8aaa52', '#acc07c'),
  stemColour: ['#6c7c42', '#90a656'],
  thickness: 0.17,
  lean: 0.14,
  bend: 0.7,
  cup: 0.2,
};
const moss: Moss = {
  reach: [5, 4.2],
  height: 2.2,
  spacing: 0.33,
  frond: 1.5,
  colours: [
    ['#1f3a16', '#6f9a3c'],
    ['#24421a', '#83aa48'],
    ['#1c3515', '#5a8434'],
  ],
};

/** How each generated plant is made. Seeds are fixed, so a plant always comes out the same. */
export const plants: Record<string, () => Surface> = {
  anubias: () => buildRosette(3, { ...anubias, length: [3.2, 5.2], stalk: [4.6, 3.2], creep: 3 }),
  'anubias-nana': () =>
    buildRosette(401, { ...anubias, leaves: 34, length: [1.8, 3], stalk: [1.7, 1.9], creep: 4 }),
  'anubias-tall': () =>
    buildRosette(409, {
      ...anubias,
      leaves: 24,
      length: [5, 7.4],
      width: 0.45,
      stalk: [7, 6],
      rise: [1.1, 0.3],
      creep: 5,
    }),
  'java-fern': () => buildRosette(419, javaFern),
  'java-fern-narrow': () =>
    buildRosette(421, { ...javaFern, leaves: 60, width: 0.075, length: [8, 16], droop: 1.2 }),
  bucephalandra: () => buildRosette(431, buce),
  'bucephalandra-red': () =>
    buildRosette(433, {
      ...buce,
      leaves: 58,
      length: [2.2, 3.8],
      young: glossy('#7a3a30', '#96523c', '#b88468'),
      grown: glossy('#4a3030', '#3f4a3a', '#8a6a5a', { edge: '#6e3a38' }),
      stalkColour: ['#6a2c2a', '#9a4640'],
    }),
  'java-moss': () => buildMoss(439, moss),
  'java-moss-cushion': () =>
    buildMoss(443, { ...moss, reach: [3.6, 4], height: 5, spacing: 0.25, frond: 1.7 }),
  'monte-carlo': () => buildCarpet(449, monteCarlo),
  'monte-carlo-wide': () =>
    buildCarpet(457, { ...monteCarlo, reach: [9.8, 6.8], spacing: 0.86, leaf: 0.78 }),
  'dwarf-baby-tears': () => buildCarpet(461, babyTears),
  'dwarf-baby-tears-wide': () =>
    buildCarpet(463, { ...babyTears, reach: [8.2, 5.2], spacing: 0.62, leaf: 0.5 }),
  'dwarf-hairgrass': () => buildGrass(467, hairgrass),
  'dwarf-hairgrass-wide': () =>
    buildGrass(479, { ...hairgrass, reach: [6.3, 5.4], spacing: 0.72, blades: 8 }),
  'staurogyne-repens': () => buildStems(487, staurogyne),
  'staurogyne-repens-low': () =>
    buildStems(491, { ...staurogyne, stems: 40, reach: 5.6, height: [2, 3.8], lean: 0.8 }),
  cryptocoryne: () => buildRosette(499, crypt),
  'cryptocoryne-bronze': () =>
    buildRosette(503, {
      ...crypt,
      length: [5, 9.5],
      width: 0.23,
      ripple: 0.24,
      young: quilted('#7c5a34', '#9a7442', '#c09c6a'),
      grown: quilted('#5a3f28', '#76552f', '#a4825a'),
      old: quilted('#4c3a24', '#665030', '#8e7650', { wear: 0.7 }),
      stalkColour: ['#6e3f2e', '#8a5a40'],
    }),
  alternanthera: () => buildStems(509, alternanthera),
  'alternanthera-tall': () =>
    buildStems(521, { ...alternanthera, stems: 18, height: [11, 20], gap: 1.15 }),
  'amazon-sword': () => buildRosette(523, amazonSword),
  'amazon-sword-young': () =>
    buildRosette(541, { ...amazonSword, leaves: 18, length: [5, 8], stalk: [1.6, 3], width: 0.27 }),
  vallisneria: () => buildGrass(547, vallis),
  'vallisneria-short': () =>
    buildGrass(557, { ...vallis, reach: [2.6, 2.4], length: [11, 24], width: 0.64, rows: 22 }),
  rotala: () => buildStems(563, rotala),
  'rotala-red': () =>
    buildStems(569, {
      ...rotala,
      height: [15, 26],
      low: soft('#5c7236', '#74803e', '#98a060'),
      mid: soft('#80663e', '#946a4c', '#b39274'),
      high: soft('#965054', '#b06c6a', '#cda09a'),
      stemColour: ['#7a5a3c', '#b05a50'],
    }),
  ludwigia: () => buildStems(571, ludwigia),
  'ludwigia-short': () => buildStems(577, { ...ludwigia, height: [7, 13] }),
  bacopa: () => buildStems(587, bacopa),
  'bacopa-short': () => buildStems(593, { ...bacopa, height: [6, 12] }),
  'tiger-lotus': () => buildLily(599, lotus),
  'tiger-lotus-green': () =>
    buildLily(601, {
      ...lotus,
      young: lilyLeaf('#7a9c44', '#94b456', '#b8cc88', { flecks: '#7a3a30' }),
      grown: lilyLeaf('#527c34', '#6c9440', '#9ab46c', { flecks: '#6a3028' }),
      old: lilyLeaf('#526e32', '#6a803c', '#94a064', { flecks: '#5a3024', wear: 0.6 }),
      stalkColour: ['#7a7a44', '#8a9450'],
    }),
};
