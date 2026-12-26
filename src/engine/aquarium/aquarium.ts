import type { Aquarium, Vec3 } from '@/types/design';

export const aquariumLimits = {
  length: { min: 15, max: 300 },
  width: { min: 10, max: 120 },
  height: { min: 12, max: 100 },
  glass: { min: 0.3, max: 2.5 },
} as const;

export type AquariumPreset = { id: string; name: string; aquarium: Aquarium };

const preset = (
  id: string,
  name: string,
  length: number,
  width: number,
  height: number,
  glass: number,
): AquariumPreset => ({
  id,
  name,
  aquarium: { length, width, height, glass, water: height - glass - 3 },
});

export const aquariumPresets: AquariumPreset[] = [
  preset('nano', 'Nano', 20, 20, 20, 0.4),
  preset('30', '30 cm', 30, 20, 25, 0.5),
  preset('45', '45 cm', 45, 27, 30, 0.5),
  preset('60', '60 cm', 60, 30, 36, 0.6),
  preset('90', '90 cm', 90, 45, 45, 1),
  preset('120', '120 cm', 120, 45, 50, 1.2),
];

export const defaultAquarium: Aquarium = aquariumPresets[3].aquarium;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Deepest water the tank can hold: outside height less the floor panel. */
export const maxWater = (a: Pick<Aquarium, 'height' | 'glass'>) => a.height - a.glass;

/**
 * Merges a change into an aquarium and returns one that can physically exist.
 * If the height changes and no water level is given, the gap below the rim is kept.
 */
export function resizeAquarium(current: Aquarium, patch: Partial<Aquarium>): Aquarium {
  const pick = (key: keyof typeof aquariumLimits) => {
    const value = patch[key];
    const usable = value !== undefined && Number.isFinite(value) ? value : current[key];
    return clamp(usable, aquariumLimits[key].min, aquariumLimits[key].max);
  };
  const next = {
    length: pick('length'),
    width: pick('width'),
    height: pick('height'),
    glass: pick('glass'),
  };
  const headroom = maxWater(current) - current.water;
  const water =
    patch.water !== undefined && Number.isFinite(patch.water)
      ? patch.water
      : maxWater(next) - headroom;
  return { ...next, water: Number(clamp(water, 0, maxWater(next)).toFixed(2)) };
}

export type Box = { min: Vec3; max: Vec3 };

/** The space inside the glass, in centimetres, with y = 0 on the inside floor. */
export function interior(a: Aquarium): Box {
  const x = a.length / 2 - a.glass;
  const z = a.width / 2 - a.glass;
  return { min: [-x, 0, -z], max: [x, maxWater(a), z] };
}

/** Volume of the outside dimensions, the figure tanks are usually sold by. */
export const grossLitres = (a: Aquarium) => (a.length * a.width * a.height) / 1000;

/** Water in the empty tank at the current level, before hardscape and substrate displace any. */
export const waterLitres = (a: Aquarium) =>
  ((a.length - 2 * a.glass) * (a.width - 2 * a.glass) * a.water) / 1000;
