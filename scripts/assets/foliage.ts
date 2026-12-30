import * as THREE from 'three';
import type { Vec3 } from '../../src/types/design.ts';
import { COVER, paintAtlas, type Cell } from './leaf-texture.ts';
import { noise3, seededRandom } from './noise.ts';
import type { Surface } from './surface.ts';

/** Half-width of a leaf along its length, from 0 at the stalk to 1 at the tip. */
const outlines = {
  oval: (t: number) => Math.sin(Math.PI * t ** 0.85) ** 0.75,
  lance: (t: number) => Math.sin(Math.PI * t ** 0.68) ** 1.1,
  round: (t: number) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  /** A round blade on a short stalk. */
  spoon: (t: number) => (t < 0.18 ? 0.1 : Math.sqrt(Math.max(0, 1 - ((t - 0.59) / 0.41) ** 2))),
  /** Broad near the stalk, drawn out to a point. */
  drop: (t: number) => Math.min(1, (t * 6.5) ** 0.7) * (1 - t ** 1.7) ** 0.95,
  strap: (t: number) => Math.min(1, 0.6 + t * 3) * (1 - t ** 5) ** 0.6,
  needle: (t: number) => 1 - 0.85 * t ** 1.5,
  /** The whole rectangle, for shapes cut out by the texture. */
  card: () => 1,
};
export type Outline = keyof typeof outlines;

export type Leaf = {
  from: Vec3;
  /** Which way it points, seen along `axis`, and how far it is raised towards `axis`, in radians. */
  out: THREE.Vector3;
  rise: number;
  /** The stem it grows from. Upright unless given. */
  axis?: THREE.Vector3;
  length: number;
  width: number;
  outline: Outline;
  /** Which picture in the plant's texture it wears. */
  cell: number;
  /** Bending from stalk to tip, in radians: down, sideways, and round its own length. */
  droop?: number;
  sway?: number;
  twist?: number;
  /** How much of the bending is left to the tip: 1 bends most of the leaf, 3 only the end. */
  late?: number;
  /** Folded up along the midrib, and cupped, as shares of the width. */
  fold?: number;
  cup?: number;
  /** Height and number of ripples along the edges. */
  ripple?: number;
  ripples?: number;
  rows: number;
  cols: number;
  /** Brightness, on top of the shading worked out for the whole plant. */
  shade?: number;
};

const UP = new THREE.Vector3(0, 1, 0);
/** Rows sit closer together near the stalk and tip, where outlines curve most. */
const step = (u: number) => 0.4 * u + 0.3 * (1 - Math.cos(Math.PI * u));

export const outwards = (turn: number) => new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));

/** Collects leaves and stems into one mesh, in centimetres with y up. */
export function createFoliage(seed: number, cells: Cell[], cellSize: [number, number]) {
  const random = seededRandom(seed);
  const between = (low: number, high: number) => low + random() * (high - low);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const uv = (cell: number, side: number, t: number) =>
    uvs.push((cell + 0.5 + side * 0.5 * COVER) / cells.length, Math.max(0.004, Math.min(0.996, t)));
  /** No two leaves are quite the same green. */
  const tint = (shade: number) => {
    const light = shade * between(0.8, 1.12);
    const warm = between(-0.09, 0.09);
    return [light * (1 + warm), light, light * (1 - warm)];
  };

  const leaf = (o: Leaf) => {
    const { droop = 0, sway = 0, twist = 0, fold = 0, cup = 0, ripple = 0, ripples = 4 } = o;
    const axis = o.axis ?? UP;
    const ahead = o.out
      .clone()
      .multiplyScalar(Math.cos(o.rise))
      .addScaledVector(axis, Math.sin(o.rise));
    const side = new THREE.Vector3().crossVectors(o.out, axis).normalize();
    const face = new THREE.Vector3().crossVectors(side, ahead).normalize();
    const at = new THREE.Vector3(...o.from);
    const p = new THREE.Vector3();
    const start = positions.length / 3;
    const phase = random() * 6;
    const colour = tint(o.shade ?? 1);
    for (let row = 0; row <= o.rows; row++) {
      const t = step(row / o.rows);
      const dt = step((row + 1) / o.rows) - t;
      const half = Math.max(0.02, outlines[o.outline](t)) * o.width * 0.5;
      for (let i = 0; i <= o.cols; i++) {
        const across = (i / o.cols) * 2 - 1;
        const edge = Math.abs(across);
        const wave = Math.sin(t * ripples * 6.28 + phase + (across < 0 ? 1.7 : 0));
        const lift =
          half * (fold * edge - cup * (1 - across * across)) +
          ripple * o.width * 0.5 * edge * edge * wave * Math.min(1, t * 5);
        p.copy(at)
          .addScaledVector(side, across * half)
          .addScaledVector(face, lift);
        positions.push(p.x, p.y, p.z);
        uv(o.cell, across, t);
        colors.push(...colour);
      }
      at.addScaledVector(ahead, o.length * dt);
      // Leaves bend most towards the tip, where they are thinnest.
      const share = (o.late ? (o.late + 1) * t ** o.late : 0.5 + t) * dt;
      const pitch = -droop * share;
      ahead.applyAxisAngle(side, pitch);
      face.applyAxisAngle(side, pitch);
      ahead.applyAxisAngle(face, sway * share);
      side.applyAxisAngle(face, sway * share);
      side.applyAxisAngle(ahead, twist * share);
      face.applyAxisAngle(ahead, twist * share);
    }
    const n = o.cols + 1;
    for (let row = 0; row < o.rows; row++)
      for (let i = 0; i < o.cols; i++) {
        const k = start + row * n + i;
        indices.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
      }
  };

  /** A round leaf standing on a stalk near its middle, notched at the back, as water lilies have. */
  const pad = (o: {
    centre: Vec3;
    turn: number;
    tilt: number;
    radius: number;
    cell: number;
    cup: number;
    ripple: number;
  }) => {
    const [rings, sectors] = [5, 34];
    const start = positions.length / 3;
    const colour = tint(1);
    const phase = random() * 6;
    const lean = new THREE.Quaternion()
      .setFromAxisAngle(UP, -o.turn)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -o.tilt));
    const p = new THREE.Vector3();
    for (let r = 0; r <= rings; r++)
      for (let k = 0; k <= sectors; k++) {
        const q = r / rings;
        // Starts and ends at the notch.
        const a = -Math.PI + 0.2 + (k / sectors) * (2 * Math.PI - 0.4);
        const back = Math.max(0, -Math.cos(a)) ** 6;
        const reach =
          q * (0.86 + 0.14 * Math.cos(a) + 0.12 * back + 0.03 * Math.sin(a * 7 + phase));
        const [x, z] = [Math.cos(a) * reach, Math.sin(a) * reach * 0.9];
        const wave = Math.sin(a * 5 + phase) * 0.6 + Math.sin(a * 11 + phase * 2) * 0.4;
        const y = o.cup * q * q + o.ripple * wave * q ** 3 - 0.16 * Math.max(0, x) ** 2;
        p.set(x, y, z).multiplyScalar(o.radius).applyQuaternion(lean);
        positions.push(p.x + o.centre[0], p.y + o.centre[1], p.z + o.centre[2]);
        uv(o.cell, z, x * 0.5 + 0.42);
        colors.push(...colour);
      }
    for (let r = 0; r < rings; r++)
      for (let k = 0; k < sectors; k++) {
        const i = start + r * (sectors + 1) + k;
        indices.push(i, i + 1, i + sectors + 1, i + 1, i + sectors + 2, i + sectors + 1);
      }
  };

  /** A round stem through some points, narrowing towards the end. */
  const stem = (points: THREE.Vector3[], radius: number, cell: number, sides = 5, taper = 0.45) => {
    const start = positions.length / 3;
    const colour = tint(1);
    points.forEach((point, i) => {
      const along = points[Math.min(points.length - 1, i + 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize();
      const right = new THREE.Vector3(0.31, 0, 0.95).cross(along).normalize();
      const up = along.clone().cross(right);
      const t = i / Math.max(1, points.length - 1);
      const r = radius * (1 - taper * t);
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * 2 * Math.PI;
        positions.push(
          ...point
            .clone()
            .addScaledVector(right, Math.cos(a) * r)
            .addScaledVector(up, Math.sin(a) * r)
            .toArray(),
        );
        uv(cell, (j / sides) * 2 - 1, t);
        colors.push(...colour);
      }
    });
    const n = sides + 1;
    for (let i = 0; i < points.length - 1; i++)
      for (let j = 0; j < sides; j++) {
        const k = start + i * n + j;
        indices.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
  };

  /** A path that wanders, and turns up towards the light by `climb`. */
  const wander = (
    from: Vec3,
    heading: THREE.Vector3,
    length: number,
    bend: number,
    climb: number,
  ) => {
    const steps = 10;
    const at = new THREE.Vector3(...from);
    const ahead = heading.clone().normalize();
    const drift = new THREE.Vector3(between(-1, 1), 0, between(-1, 1)).multiplyScalar(bend);
    const points = [at.clone()];
    for (let i = 0; i < steps; i++) {
      // The drift slowly changes direction, so stems curve and don't zigzag.
      drift.applyAxisAngle(UP, between(-0.2, 1.1));
      ahead
        .addScaledVector(drift, 1 / steps)
        .addScaledVector(UP, climb / steps)
        .normalize();
      at.addScaledVector(ahead, length / steps);
      points.push(at.clone());
    }
    return points;
  };

  /** Evenly scattered places in a patch with an uneven edge. `inner` is 1 in the middle, 0 at the edge. */
  const scatter = (reachX: number, reachZ: number, spacing: number) => {
    const places: { x: number; z: number; inner: number }[] = [];
    for (let i = -reachX; i <= reachX; i += spacing)
      for (let k = -reachZ; k <= reachZ; k += spacing) {
        const x = i + between(-0.6, 0.6) * spacing;
        const z = k + between(-0.6, 0.6) * spacing;
        const a = Math.atan2(z / reachZ, x / reachX);
        const edge = 0.84 + 0.26 * noise3(Math.cos(a) * 2, Math.sin(a) * 2, 0, seed);
        const out = Math.hypot(x / reachX, z / reachZ) / edge;
        if (out < 1) places.push({ x, z, inner: 1 - out });
      }
    return places;
  };

  /** Darkens what lies deep inside the plant, by how much leaf there is between it and the light. */
  const shadeInside = (depth: number) => {
    const box = new THREE.Box3().setFromArray(positions);
    const size = box.getSize(new THREE.Vector3());
    const cell = Math.max(0.35, Math.max(size.x, size.y, size.z) / 26);
    const [nx, ny, nz] = size.toArray().map((v) => Math.ceil(v / cell) + 1);
    const filled = new Float32Array(nx * ny * nz);
    const slot = (x: number, y: number, z: number) => {
      const [i, j, k] = [x - box.min.x, y - box.min.y, z - box.min.z].map((v) =>
        Math.floor(v / cell),
      );
      return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (j * nz + k) * nx + i;
    };
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < indices.length; i += 3) {
      a.fromArray(positions, indices[i] * 3);
      b.fromArray(positions, indices[i + 1] * 3);
      c.fromArray(positions, indices[i + 2] * 3);
      const middle = a.clone().add(b).add(c).divideScalar(3);
      const area = b.sub(a).cross(c.sub(a)).length() / 2;
      filled[slot(middle.x, middle.y, middle.z)] += area / (cell * cell);
    }
    const rays = [
      [0, 1, 0],
      ...[0, 1, 2, 3, 4].map((i) => [Math.cos(i * 1.257), 0.8, Math.sin(i * 1.257)]),
    ];
    for (let i = 0; i < positions.length; i += 3) {
      let light = 0;
      for (const [x, y, z] of rays) {
        let sum = 0;
        for (let step = 1.2; step < 9; step++) {
          const at = slot(
            positions[i] + x * step * cell,
            positions[i + 1] + y * step * cell,
            positions[i + 2] + z * step * cell,
          );
          if (at >= 0) sum += filled[at];
        }
        light += Math.exp(-depth * sum) / rays.length;
      }
      for (let k = 0; k < 3; k++) colors[i + k] *= 0.3 + 0.7 * light;
    }
  };

  const finish = ({ roughness = 0.55, depth = 0.22 } = {}): Surface => {
    shadeInside(depth);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(geometry.attributes.normal.array),
      uvs: new Float32Array(uvs),
      colors: new Float32Array(colors.map((v) => Math.min(1, v))),
      indices: new Uint32Array(indices),
      ...paintAtlas(cells, cellSize, seed),
      roughness,
      doubleSided: true,
    };
  };
  return { random, between, leaf, pad, stem, wander, scatter, finish };
}
