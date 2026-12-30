import type { Vec3 } from '../../src/types/design.ts';

/** A finished model part, in centimetres, ready to be written to a GLB. */
export type Surface = {
  positions: Float32Array<ArrayBuffer>;
  normals: Float32Array<ArrayBuffer>;
  uvs?: Float32Array<ArrayBuffer>;
  /** Linear RGB multipliers. */
  colors?: Float32Array<ArrayBuffer>;
  indices: Uint32Array<ArrayBuffer>;
  /** RGB pixels, or RGBA if there are 4 channels. */
  albedo?: { width: number; height: number; data: Uint8Array; channels?: 3 | 4 };
  /** Pixels that are less than half opaque aren't drawn. */
  cutout?: boolean;
  normalMap?: { width: number; height: number; data: Uint8Array };
  roughness: number;
  doubleSided?: boolean;
  /** Tiled textures repeat; atlases must not. */
  tiled?: boolean;
};

/** Moves the bounding box to the origin and stretches it to the listed size. */
export function fitTo(surface: Surface, dimensions: Vec3): Vec3 {
  const { positions, normals } = surface;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  const scale = dimensions.map((d, a) => d / (max[a] - min[a])) as Vec3;
  for (let i = 0; i < positions.length; i += 3) {
    let length = 0;
    for (let a = 0; a < 3; a++) {
      positions[i + a] = (positions[i + a] - (min[a] + max[a]) / 2) * scale[a];
      normals[i + a] /= scale[a];
      length += normals[i + a] ** 2;
    }
    for (let a = 0; a < 3; a++) normals[i + a] /= Math.sqrt(length) || 1;
  }
  return scale;
}
