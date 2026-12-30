import type { Vec3 } from '../../src/types/design.ts';
import { clamp01, fbm, noise3, seededRandom, smoothstep, worley } from './noise.ts';
import type { Surface } from './surface.ts';

type Rgb = [number, number, number];

export type RockStyle = {
  /** Main colours, blended in patches. */
  base: Rgb;
  second: Rgb;
  /** Dirt in hollows and wear on edges. */
  dark: Rgb;
  light: Rgb;
  /** 0 is a rounded boulder, 1 is all broken faces. */
  angular: number;
  /** Large hollows: how many, and how deep relative to the radius. */
  pits: number;
  pitDepth: number;
  /** Sharp ridges and horizontal bedding. */
  ridges: number;
  layers: number;
  /** Small gas holes, as in lava. Size is the spacing between them. */
  holes?: { spacing: number; depth: number };
  /** A net of fine creases, as in elephant skin. */
  creases?: { spacing: number; depth: number };
  /** White mineral veins, 0 to 1. */
  veins: number;
  roughness: number;
};

/** Bends the whole rock into a less regular outline. Each is 0 for none, up to about 1. */
export type RockForm = {
  /** Narrows towards the top, or towards the bottom if negative. */
  taper?: number;
  /** Tips the top to one side. */
  lean?: number;
  /** Splits the top into two peaks. */
  twin?: number;
  /** Opens a gap underneath, leaving a foot at each end. */
  arch?: number;
};

const GRID = 44;
const CELL = 512;
const GUTTER = 16;
const COLUMNS = 3;
const ROWS = 2;

/** Cube faces as right, up and outward directions. Six charts cover the rock without pinching. */
const faces: [Vec3, Vec3, Vec3][] = [
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  [
    [0, 0, 1],
    [0, 1, 0],
    [-1, 0, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [-1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ],
];

/**
 * Builds a rock from one surface function sampled twice: coarsely for the mesh, and at every
 * texture pixel for the colour and normal maps. The fine detail therefore lines up with the shape.
 */
export function buildRock(
  style: RockStyle,
  seed: number,
  dimensions: Vec3,
  { taper = 0, lean = 0, twin = 0, arch = 0 }: RockForm = {},
): Surface {
  const half = dimensions.map((d) => d / 2) as Vec3;
  const formed = (p: Vec3): Vec3 => {
    let [x, y, z] = [p[0] / half[0], p[1] / half[1], p[2] / half[2]];
    const narrow = 1 - 0.5 * taper * Math.max(-1, Math.min(1, y));
    [x, z] = [x * narrow, z * narrow];
    if (y > 0) y *= 1 - twin * Math.exp(-(((x - 0.12) / 0.3) ** 2));
    const open = arch * Math.exp(-(((x + 0.06) / 0.45) ** 4)) * (1 - smoothstep(-0.5, 0.1, y));
    y += open * (0.3 - y);
    return [(x + lean * y) * half[0], y * half[1], z * half[2]];
  };
  const random = seededRandom(seed);
  const mean = (dimensions[0] + dimensions[1] + dimensions[2]) / 3;
  const stretch = dimensions.map((d) => d / mean) as Vec3;
  const direction = (yMin: number): Vec3 => {
    const v = [random() * 2 - 1, yMin + random() * (1 - yMin), random() * 2 - 1];
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cuts = Array.from({ length: 20 }, () => ({
    n: direction(-1),
    at: 0.8 + random() * 0.2 - style.angular * 0.18 * random(),
  }));
  // A broad cut underneath gives the rock a base to stand on.
  cuts.push({ n: [0, -1, 0], at: 0.66 });
  const pits = Array.from({ length: style.pits }, () => ({
    n: direction(-0.6),
    size: 0.08 + random() ** 2.2 * 0.24,
    squash: 0.6 + random() * 0.9,
  }));

  /** Distance from the centre in a direction, the depth of the hollow there, and vein strength. */
  const sample = (dx: number, dy: number, dz: number, fine: boolean) => {
    let r = 1.02;
    // Softened intersection of flat cuts gives broken faces with worn edges.
    const sharp = 14 + style.angular * 40;
    let blend = Math.exp(-sharp * r);
    for (const { n, at } of cuts) {
      const along = dx * n[0] + dy * n[1] + dz * n[2];
      if (along > 0.2) blend += Math.exp(-sharp * Math.min(3, at / along));
    }
    r = -Math.log(blend) / sharp;

    const qx = dx * stretch[0];
    const qy = dy * stretch[1];
    const qz = dz * stretch[2];
    const wx = 0.35 * noise3(qx * 1.7, qy * 1.7, qz * 1.7, seed + 3);
    const wy = 0.35 * noise3(qx * 1.7, qy * 1.7, qz * 1.7, seed + 5);
    r += 0.3 * fbm(qx * 1.5 + wx, qy * 1.5 + wy, qz * 1.5, seed, 3);

    if (style.ridges > 0) {
      const a = 1 - Math.abs(noise3(qx * 2.6 + wx * 2, qy * 4.6 + wy * 2, qz * 2.6, seed + 7));
      const b = 1 - Math.abs(noise3(qx * 5.8 + wy, qy * 9.4, qz * 5.8 + wx, seed + 11));
      r += style.ridges * (a * a * a - 0.4 + 0.42 * (b * b * a - 0.3));
    }
    if (style.layers > 0) {
      const bed = qy * 8.5 + 1.3 * noise3(qx * 1.6, qy * 1.6, qz * 1.6, seed + 13);
      const step = bed - Math.floor(bed);
      r += style.layers * (smoothstep(0, 0.75, step) - smoothstep(0.82, 1, step) - 0.5);
    }

    let hollow = 0;
    for (const pit of pits) {
      const along = dx * pit.n[0] + dy * pit.n[1] + dz * pit.n[2];
      if (along < 0.8) continue;
      const wobble = 1 + 0.45 * noise3(qx * 5, qy * 5, qz * 5, seed + 17);
      const lift = (dy - pit.n[1]) * pit.squash;
      const flat = Math.sqrt(Math.max(0, 2 - 2 * along - (dy - pit.n[1]) ** 2) + lift * lift);
      const t = 1 - flat / (pit.size * wobble);
      if (t > 0) hollow = Math.max(hollow, smoothstep(0, 0.62, t) * (0.35 + pit.size * 2.6));
    }
    r -= hollow * style.pitDepth;

    let vein = 0;
    if (fine) {
      r += 0.028 * fbm(qx * 9, qy * 9, qz * 9, seed + 31, 4);
      r += 0.009 * fbm(qx * 38, qy * 38, qz * 38, seed + 37, 3);
      if (style.holes) {
        const f = 1 / style.holes.spacing;
        const big = worley(qx * f, qy * f, qz * f, seed + 41)[0];
        const small = worley(qx * f * 2.3, qy * f * 2.3, qz * f * 2.3, seed + 43)[0];
        const hole = Math.max(
          1 - smoothstep(0.2, 0.46, big),
          0.6 * (1 - smoothstep(0.16, 0.42, small)),
        );
        r -= hole * style.holes.depth;
        hollow = Math.max(hollow, hole * 0.9);
      }
      if (style.creases) {
        const f = 1 / style.creases.spacing;
        const wrap = 0.5 * noise3(qx * 4, qy * 4, qz * 4, seed + 47);
        const [a, b] = worley(qx * f + wrap, qy * f * 1.9 + wrap, qz * f, seed + 53);
        const [c, d] = worley(qx * f * 2.6, qy * f * 4 + wrap, qz * f * 2.6, seed + 59);
        const crease = Math.max(
          1 - smoothstep(0, 0.2, b - a),
          0.45 * (1 - smoothstep(0, 0.22, d - c)),
        );
        r -= crease * style.creases.depth;
        hollow = Math.max(hollow, crease * 0.75);
      }
      if (style.veins > 0) {
        const v = Math.abs(noise3(qx * 2.1 + wx * 3, qy * 3.4 + wy * 3, qz * 2.1, seed + 61));
        const w = Math.abs(noise3(qx * 5.5, qy * 4, qz * 5.5 + wx * 4, seed + 67));
        const presence = smoothstep(0, 0.3, noise3(qx * 1.3, qy * 1.3, qz * 1.3, seed + 71) + 0.15);
        vein =
          style.veins *
          presence *
          Math.max(1 - smoothstep(0.008, 0.045, v), 0.6 * (1 - smoothstep(0.006, 0.03, w)));
        r += vein * 0.008;
      }
    }
    return { r, hollow, vein, q: [qx, qy, qz] as Vec3 };
  };

  const directionAt = (face: number, s: number, t: number): Vec3 => {
    const [right, up, out] = faces[face];
    // tan() evens out the spacing between the middle and corners of each face.
    const a = Math.tan((s * Math.PI) / 4);
    const b = Math.tan((t * Math.PI) / 4);
    const v = [0, 1, 2].map((i) => out[i] + right[i] * a + up[i] * b);
    const l = Math.hypot(...v);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const pointAt = (face: number, s: number, t: number, fine: boolean) => {
    const d = directionAt(face, s, t);
    const found = sample(d[0], d[1], d[2], fine);
    const k = (found.r * mean) / 2;
    return {
      ...found,
      p: formed([d[0] * k * stretch[0], d[1] * k * stretch[1], d[2] * k * stretch[2]]),
    };
  };

  // Mesh
  const side = GRID + 1;
  const count = 6 * side * side;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices: number[] = [];
  const width = COLUMNS * CELL;
  const height = ROWS * CELL;
  const inner = CELL - 2 * GUTTER;
  const e = 1 / GRID;
  for (let face = 0; face < 6; face++) {
    const start = face * side * side;
    for (let j = 0; j <= GRID; j++)
      for (let i = 0; i <= GRID; i++) {
        const v = start + j * side + i;
        const s = (i / GRID) * 2 - 1;
        const t = (j / GRID) * 2 - 1;
        positions.set(pointAt(face, s, t, false).p, v * 3);
        const n = cross(
          minus(pointAt(face, s + e, t, false).p, pointAt(face, s - e, t, false).p),
          minus(pointAt(face, s, t + e, false).p, pointAt(face, s, t - e, false).p),
        );
        normals.set(n, v * 3);
        uvs[v * 2] = ((face % COLUMNS) * CELL + GUTTER + (i / GRID) * inner) / width;
        uvs[v * 2 + 1] = (Math.floor(face / COLUMNS) * CELL + GUTTER + (j / GRID) * inner) / height;
        if (i < GRID && j < GRID) indices.push(v, v + 1, v + side + 1, v, v + side + 1, v + side);
      }
  }

  // Textures
  const albedo = new Uint8Array(width * height * 3);
  const normalMap = new Uint8Array(width * height * 3);
  const flat = new Float32Array(CELL * CELL * 3);
  const full = new Float32Array(CELL * CELL * 3);
  const radius = new Float32Array(CELL * CELL);
  for (let face = 0; face < 6; face++) {
    const found: ReturnType<typeof pointAt>[] = [];
    for (let j = 0; j < CELL; j++)
      for (let i = 0; i < CELL; i++) {
        const s = ((i + 0.5 - GUTTER) / inner) * 2 - 1;
        const t = ((j + 0.5 - GUTTER) / inner) * 2 - 1;
        const at = j * CELL + i;
        const rich = pointAt(face, s, t, true);
        flat.set(pointAt(face, s, t, false).p, at * 3);
        full.set(rich.p, at * 3);
        radius[at] = rich.r;
        found.push(rich);
      }
    const soft = blur(radius, CELL, 9);
    for (let j = 0; j < CELL; j++)
      for (let i = 0; i < CELL; i++) {
        const at = j * CELL + i;
        const left = j * CELL + Math.max(0, i - 1);
        const right = j * CELL + Math.min(CELL - 1, i + 1);
        const below = Math.max(0, j - 1) * CELL + i;
        const above = Math.min(CELL - 1, j + 1) * CELL + i;
        const du = minus(read(flat, right), read(flat, left));
        const dv = minus(read(flat, above), read(flat, below));
        const n = cross(du, dv);
        const rough = cross(
          minus(read(full, right), read(full, left)),
          minus(read(full, above), read(full, below)),
        );
        const tangent = unit(minus(du, times(n, dot(du, n))));
        const bitangent = cross(n, tangent);
        const pixel =
          ((Math.floor(face / COLUMNS) * CELL + j) * width + (face % COLUMNS) * CELL + i) * 3;
        // glTF normal maps point +Y up the image, while its V axis runs down it.
        normalMap[pixel] = encode(dot(rough, tangent));
        normalMap[pixel + 1] = encode(-dot(rough, bitangent));
        normalMap[pixel + 2] = encode(Math.max(0.05, dot(rough, n)));

        const { q, hollow, vein } = found[at];
        const relief = (radius[at] - soft[at]) * 30;
        const patch = clamp01(0.5 + 1.3 * fbm(q[0] * 2.2, q[1] * 3, q[2] * 2.2, seed + 83, 4));
        const grain = fbm(q[0] * 26, q[1] * 26, q[2] * 26, seed + 89, 3);
        const dirt = clamp01(hollow * 0.85 + Math.max(0, -relief) * 0.9);
        const wear = clamp01(relief * 0.65) * (1 - dirt);
        for (let c = 0; c < 3; c++) {
          let colour = style.base[c] + (style.second[c] - style.base[c]) * patch;
          colour += (style.dark[c] - colour) * dirt;
          colour += (style.light[c] - colour) * wear * 0.7;
          colour += (236 - colour) * vein;
          albedo[pixel + c] = Math.max(0, Math.min(255, colour * (1 + grain * 0.32)));
        }
      }
  }
  return {
    positions,
    normals,
    uvs,
    indices: new Uint32Array(indices),
    albedo: { width, height, data: albedo },
    normalMap: { width, height, data: normalMap },
    roughness: style.roughness,
  };
}

const encode = (v: number) => Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255)));
const read = (a: Float32Array, i: number): Vec3 => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec3): Vec3 => times(v, 1 / (Math.hypot(...v) || 1));
const cross = (a: Vec3, b: Vec3): Vec3 =>
  unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);

function blur(source: Float32Array, size: number, reach: number) {
  const pass = (from: Float32Array, step: number, line: number) => {
    const to = new Float32Array(from.length);
    for (let a = 0; a < size; a++) {
      const at = (i: number) => from[a * line + Math.max(0, Math.min(size - 1, i)) * step];
      let sum = 0;
      for (let i = -reach; i <= reach; i++) sum += at(i);
      for (let i = 0; i < size; i++) {
        to[a * line + i * step] = sum / (2 * reach + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    return to;
  };
  return pass(pass(source, 1, size), size, 1);
}
