import * as THREE from 'three';
import type { Vec3 } from '../../src/types/design.ts';
import { clamp01, noise3, seededRandom } from './noise.ts';
import type { Surface } from './surface.ts';

type Rgb = [number, number, number];
export type WoodStyle = {
  dark: Rgb;
  mid: Rgb;
  pale: Rgb;
  /** Depth of the grain. */ grain: number;
};

export type Limb = {
  points: Vec3[];
  /** Radius at the start and end, in centimetres. */
  from: number;
  to: number;
  /** Depth of the grooves that spiral along the limb. */
  flute?: number;
};

const TILE = 512;
const MIN_RADIUS = 0.17;

/** Bark that repeats without a seam in both directions, with grain running along v. */
function barkTexture(style: WoodStyle, seed: number) {
  const height = new Float32Array(TILE * TILE);
  // Walking circles in noise space makes the pattern meet itself at every edge.
  const wrap = (u: number, v: number, fu: number, fv: number, s: number) => {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return noise3(
      Math.cos(a) * fu + 7,
      Math.sin(a) * fu + Math.cos(b) * fv,
      Math.sin(b) * fv + 3,
      s,
    );
  };
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const u = i / TILE;
      const v = j / TILE;
      const drift = 0.03 * wrap(u, v, 0.7, 1.2, seed + 1);
      const fibres =
        wrap(u + drift, v, 9, 0.9, seed + 2) * 0.5 + wrap(u + drift, v, 22, 1.6, seed + 3) * 0.3;
      const crack = 1 - Math.abs(wrap(u + drift * 2, v, 5, 1.1, seed + 4));
      height[j * TILE + i] =
        0.5 + fibres * 0.6 - Math.max(0, crack - 0.86) * 3.4 + wrap(u, v, 14, 14, seed + 5) * 0.12;
    }
  const albedo = new Uint8Array(TILE * TILE * 3);
  const normal = new Uint8Array(TILE * TILE * 3);
  const at = (i: number, j: number) => height[((j + TILE) % TILE) * TILE + ((i + TILE) % TILE)];
  const n = new THREE.Vector3();
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const p = (j * TILE + i) * 3;
      n.set(
        (at(i - 1, j) - at(i + 1, j)) * style.grain,
        -(at(i, j - 1) - at(i, j + 1)) * style.grain,
        1,
      ).normalize();
      n.toArray().forEach((c, k) => (normal[p + k] = Math.round((c * 0.5 + 0.5) * 255)));
      const h = clamp01(at(i, j));
      for (let c = 0; c < 3; c++)
        albedo[p + c] =
          h < 0.5
            ? style.dark[c] + (style.mid[c] - style.dark[c]) * h * 2
            : style.mid[c] + (style.pale[c] - style.mid[c]) * (h * 2 - 1);
    }
  const image = (data: Uint8Array) => ({ width: TILE, height: TILE, data });
  return { albedo: image(albedo), normalMap: image(normal) };
}

/** Joins tapering limbs into one mesh with evenly scaled bark. */
export function buildWood(limbs: Limb[], style: WoodStyle, seed: number): Surface {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const v = new THREE.Vector3();
  const side = new THREE.Vector3();

  limbs.forEach((limb, limbIndex) => {
    const curve = new THREE.CatmullRomCurve3(
      limb.points.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
    );
    const length = curve.getLength();
    const rings = Math.max(6, Math.round(length / Math.max(0.55, limb.from * 0.5)));
    const sides = limb.from > 1.6 ? 20 : limb.from > 0.7 ? 14 : 9;
    const frames = curve.computeFrenetFrames(rings, false);
    const repeat = Math.max(1, Math.round((limb.from * Math.PI * 2) / 5));
    const phase = seed + limbIndex * 17;
    const start = positions.length / 3;
    const ring: THREE.Vector3[][] = [];
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const centre = curve.getPointAt(t);
      // Round the tip off rather than ending in a flat disc.
      const cap = Math.sqrt(1 - clamp01((t - 0.94) / 0.06) ** 2);
      const base = (limb.from + (limb.to - limb.from) * t ** 0.75) * cap;
      const row: THREE.Vector3[] = [];
      for (let j = 0; j <= sides; j++) {
        const angle = ((j % sides) / sides) * Math.PI * 2;
        const lump =
          0.2 *
          noise3(Math.cos(angle) * 0.9 + phase, Math.sin(angle) * 0.9, t * length * 0.28, phase);
        const groove =
          (limb.flute ?? 0) * Math.sin(angle * 4 + t * length * 0.22 + phase) * (1 - t * 0.6);
        side
          .copy(frames.normals[i])
          .multiplyScalar(Math.cos(angle))
          .addScaledVector(frames.binormals[i], Math.sin(angle));
        row.push(
          v
            .copy(centre)
            .addScaledVector(side, base * (1 + lump + groove))
            .clone(),
        );
      }
      ring.push(row);
    }
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j <= sides; j++) {
        const p = ring[i][j];
        const around = ring[i][(j + 1) % sides].clone().sub(ring[i][(j - 1 + sides) % sides]);
        const along = ring[Math.min(rings, i + 1)][j].clone().sub(ring[Math.max(0, i - 1)][j]);
        const n = around.cross(along);
        if (n.lengthSq() < 1e-10) n.copy(frames.tangents[i]);
        n.normalize();
        if (n.dot(v.copy(p).sub(curve.getPointAt(i / rings))) < 0) n.negate();
        positions.push(p.x, p.y, p.z);
        normals.push(n.x, n.y, n.z);
        uvs.push((j / sides) * repeat, ((i / rings) * length) / 9);
        const shade =
          0.72 +
          0.28 * clamp01((i / rings) * 1.6) +
          0.1 * noise3(p.x * 0.2, p.y * 0.2, p.z * 0.2, seed);
        colors.push(shade, shade, shade);
      }
    const row = sides + 1;
    // computeFrenetFrames may give either handedness, so wind triangles to agree with the normals.
    const [a, b, c] = [ring[0][0], ring[0][1], ring[1][0]];
    const face = b.clone().sub(a).cross(c.clone().sub(a));
    const outward = a.clone().sub(curve.getPointAt(0));
    const flip = face.dot(outward) < 0;
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < sides; j++) {
        const k = start + i * row + j;
        const quad = [k, k + 1, k + row, k + 1, k + row + 1, k + row];
        indices.push(...(flip ? quad.reverse() : quad));
      }
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    colors: new Float32Array(colors),
    indices: new Uint32Array(indices),
    ...barkTexture(style, seed),
    roughness: 0.88,
    tiled: true,
  };
}

export type Grower = {
  limbs: Limb[];
  random: () => number;
  /** Grows a wandering limb and its side branches. Returns the points it passes through. */
  grow: (options: {
    from: Vec3;
    heading: Vec3;
    length: number;
    radius: number;
    /** How much it bends, and how strongly it climbs (+) or sags (-). */
    bend: number;
    rise?: number;
    taper?: number;
    flute?: number;
    /** Number of side branches at each level. */
    branches?: number[];
    spread?: number;
  }) => Vec3[];
};

export function createGrower(seed: number): Grower {
  const random = seededRandom(seed);
  const limbs: Limb[] = [];
  const grow: Grower['grow'] = (o) => {
    const steps = 6;
    const heading = new THREE.Vector3(...o.heading).normalize();
    const at = new THREE.Vector3(...o.from);
    const points: Vec3[] = [at.toArray()];
    const headings: THREE.Vector3[] = [heading.clone()];
    for (let i = 0; i < steps; i++) {
      heading.x += (random() - 0.5) * o.bend;
      heading.y += (random() - 0.5) * o.bend + (o.rise ?? 0) * 0.2;
      heading.z += (random() - 0.5) * o.bend;
      heading.normalize();
      at.addScaledVector(heading, o.length / steps);
      points.push(at.toArray());
      headings.push(heading.clone());
    }
    // Real twigs snap before they get hair-thin.
    const end = Math.min(o.radius, Math.max(MIN_RADIUS, o.radius * (o.taper ?? 0.25)));
    limbs.push({ points, from: o.radius, to: end, flute: o.flute });
    const [count = 0, ...rest] = o.branches ?? [];
    for (let i = 0; i < count; i++) {
      const joint = 1 + Math.floor(((i + random()) / count) * (steps - 1));
      const spread = o.spread ?? 1.5;
      const away = headings[joint]
        .clone()
        .add(
          new THREE.Vector3(random() - 0.5, (random() - 0.35) * 0.9, random() - 0.5).multiplyScalar(
            spread,
          ),
        );
      const here = o.radius + (end - o.radius) * (joint / steps) ** 0.75;
      grow({
        ...o,
        from: points[joint],
        heading: away.toArray(),
        length: o.length * (0.42 + random() * 0.25),
        radius: Math.max(MIN_RADIUS * 1.2, here * 0.68),
        flute: 0,
        branches: rest,
      });
    }
    return points;
  };
  return { limbs, random, grow };
}
