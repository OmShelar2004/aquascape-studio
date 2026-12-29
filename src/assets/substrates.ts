export type SubstrateMaterial = {
  id: string;
  name: string;
  /** Typical grain across, in centimetres. */
  grain: number;
  /** Grain colours, mixed evenly. The first is also used for flat drawings. */
  colours: [string, string, string];
};

/** Never change an `id`: saved designs refer to it. Surfaces are drawn by the app, not photographed. */
export const substrateMaterials: SubstrateMaterial[] = [
  {
    id: 'dark-aqua-soil',
    name: 'Dark aqua soil',
    grain: 0.28,
    colours: ['#3b3029', '#2f2621', '#4a3d33'],
  },
  {
    id: 'brown-aqua-soil',
    name: 'Brown aqua soil',
    grain: 0.28,
    colours: ['#6a4c35', '#573d2a', '#7c5b41'],
  },
  {
    id: 'natural-sand',
    name: 'Natural sand',
    grain: 0.08,
    colours: ['#cbb48b', '#b99f75', '#dccaa6'],
  },
  {
    id: 'white-sand',
    name: 'White sand',
    grain: 0.07,
    colours: ['#e6e0d3', '#d6cebe', '#f2eee5'],
  },
  {
    id: 'black-sand',
    name: 'Black sand',
    grain: 0.09,
    colours: ['#2f3031', '#232425', '#434547'],
  },
  {
    id: 'river-gravel',
    name: 'River gravel',
    grain: 0.4,
    colours: ['#9a8a74', '#7d7468', '#b7a88f'],
  },
];

const byId = new Map(substrateMaterials.map((m) => [m.id, m]));
/** Falls back to the first material for ids this version of the app doesn't know. */
export const getSubstrateMaterial = (id: string) => byId.get(id) ?? substrateMaterials[0];
