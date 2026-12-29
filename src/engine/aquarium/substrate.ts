import type { Aquarium, Substrate } from '@/types/design';
import { interior } from './aquarium';

/** How far a path lies below the substrate beside it, and how wide its banks are. */
const PATH_DROP = 1;
const BANK = 1.5;
/** A path narrows to this share of its front width at the back, which makes a tank look deeper. */
const BACK_SHARE = 0.5;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** A substrate to start from: sloped up to the back, as most planted tanks are. */
export const defaultSubstrate = (a: Aquarium): Substrate => ({
  material: 'dark-aqua-soil',
  front: Math.round(Math.max(2, a.height * 0.08)),
  back: Math.round(Math.max(3, a.height * 0.2)),
});

export const defaultPath = (a: Aquarium): NonNullable<Substrate['path']> => ({
  material: 'natural-sand',
  front: Math.round(a.length * 0.1),
  back: -Math.round(a.length * 0.05),
  width: Math.round(a.length * 0.25),
});

/** Where the sides of the path are at a distance forward of the middle, before the glass cuts it. */
function pathSides(a: Aquarium, forward: number): [left: number, right: number] | null {
  const path = a.substrate?.path;
  if (!path) return null;
  const z = interior(a).max[2];
  const t = Math.max(0, Math.min(1, (z - forward) / (2 * z)));
  const middle = path.front + (path.back - path.front) * smooth(t);
  const half = (path.width / 2) * (1 - (1 - BACK_SHARE) * t);
  return [middle - half, middle + half];
}

/** The part of the path inside the glass at a distance forward of the middle, or null if none is. */
export function pathAt(a: Aquarium, forward: number): [left: number, right: number] | null {
  const sides = pathSides(a, forward);
  if (!sides) return null;
  const { min, max } = interior(a);
  const [left, right] = [Math.max(min[0], sides[0]), Math.min(max[0], sides[1])];
  return left < right ? [left, right] : null;
}

/**
 * Height of the ground above the inside floor, in centimetres. Placing, drawing and measuring
 * all use this, so what is shown is what pieces stand on.
 */
export function groundAt(a: Aquarium, across: number, forward: number): number {
  const { substrate } = a;
  if (!substrate) return 0;
  const z = interior(a).max[2];
  const t = Math.max(0, Math.min(1, (z - forward) / (2 * z)));
  const height = substrate.front + (substrate.back - substrate.front) * t;
  const sides = pathSides(a, forward);
  if (!sides) return height;
  const inside = Math.min(across - sides[0], sides[1] - across);
  return height - Math.min(PATH_DROP, height) * smooth(inside / BANK);
}

export type SubstrateVolumes = {
  /** Litres to buy of each material. */
  main: number;
  path: number;
  /** Litres of the two that lie below the water level. */
  underwater: number;
};

const SLICES = 80;

export function substrateLitres(a: Aquarium): SubstrateVolumes {
  const total: SubstrateVolumes = { main: 0, path: 0, underwater: 0 };
  if (!a.substrate) return total;
  const { min, max } = interior(a);
  const deep = (max[2] - min[2]) / SLICES;
  const add = (kind: 'main' | 'path', from: number, to: number, forward: number) => {
    const wide = (to - from) / SLICES;
    for (let i = 0; i < SLICES; i++) {
      const height = groundAt(a, from + (i + 0.5) * wide, forward);
      const litres = (wide * deep) / 1000;
      total[kind] += height * litres;
      total.underwater += Math.min(height, a.water) * litres;
    }
  };
  for (let i = 0; i < SLICES; i++) {
    const forward = min[2] + (i + 0.5) * deep;
    const path = pathAt(a, forward);
    if (!path) {
      add('main', min[0], max[0], forward);
      continue;
    }
    add('main', min[0], path[0], forward);
    add('path', path[0], path[1], forward);
    add('main', path[1], max[0], forward);
  }
  return total;
}
