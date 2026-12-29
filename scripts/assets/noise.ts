/** Small deterministic noise, so a given asset has the same shape on every device. */
export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x: number, y: number, z: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Value noise in [-1, 1]. */
export function noise3(x: number, y: number, z: number, seed: number) {
  const [xi, yi, zi] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [smooth(x - xi), smooth(y - yi), smooth(z - zi)];
  const at = (i: number, j: number, k: number) => hash(xi + i, yi + j, zi + k, seed);
  const layer = (k: number) =>
    mix(mix(at(0, 0, k), at(1, 0, k), u), mix(at(0, 1, k), at(1, 1, k), u), v);
  return mix(layer(0), layer(1), w) * 2 - 1;
}

export function fbm(x: number, y: number, z: number, seed: number, octaves = 4) {
  let sum = 0;
  let amplitude = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise3(x, y, z, seed + i * 101);
    [x, y, z, amplitude] = [x * 2.03, y * 2.03, z * 2.03, amplitude * 0.5];
  }
  return sum;
}

/** Distance to the nearest and second-nearest scattered point. Makes holes, cells and creases. */
export function worley(x: number, y: number, z: number, seed: number): [number, number] {
  const [xi, yi, zi] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let near = 9;
  let next = 9;
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const [a, b, c] = [xi + i, yi + j, zi + k];
        const dx = a + hash(a, b, c, seed) - x;
        const dy = b + hash(a, b, c, seed + 1013) - y;
        const dz = c + hash(a, b, c, seed + 2027) - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < near) [near, next] = [d, near];
        else if (d < next) next = d;
      }
  return [Math.sqrt(near), Math.sqrt(next)];
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smoothstep = (a: number, b: number, v: number) => smooth(clamp01((v - a) / (b - a)));
