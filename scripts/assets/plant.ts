import * as THREE from 'three';
import type { Vec3 } from '../../src/types/design.ts';
import { createFoliage, outwards, type Outline } from './foliage.ts';
import type { LeafLook } from './leaf-texture.ts';
import type { Surface } from './surface.ts';

type Range = [number, number];
/** Turn between one leaf and the next, which keeps leaves from hiding each other. */
const GOLDEN = 2.399;
const at = ([low, high]: Range, t: number) => low + (high - low) * t;
const stemLook = (base: string, tip: string): LeafLook => ({
  base,
  tip,
  rib: tip,
  veins: 'parallel',
  count: 3,
  strength: 0.25,
  relief: 0.2,
});

export type Rosette = {
  leaves: number;
  /** Ranges run from the youngest leaves in the middle to the oldest outside. */
  length: Range;
  /** Width as a share of the length. */
  width: number;
  stalk: Range;
  /** Angle of the leaf above the horizontal, in radians, and how much steeper its stalk starts. */
  rise: Range;
  arch: number;
  droop: number;
  outline: Outline;
  young: LeafLook;
  grown: LeafLook;
  old: LeafLook;
  stalkColour: [string, string];
  fold?: number;
  cup?: number;
  ripple?: number;
  ripples?: number;
  sway?: number;
  twist?: number;
  rows?: number;
  /** Length of a creeping rhizome that leaves grow along. */
  creep?: number;
  roughness?: number;
};

/** Leaves on stalks from one crown, or from along a creeping rhizome. */
export function buildRosette(seed: number, o: Rosette): Surface {
  const f = createFoliage(
    seed,
    [o.young, o.grown, o.old, stemLook(...o.stalkColour), stemLook('#4a4a2a', '#5e6236')],
    [192, 512],
  );
  const { creep = 0, sway = 0.5, twist = 0.7, rows = 16 } = o;
  const spine = creep
    ? f.wander([-creep / 2, 0.25, 0], new THREE.Vector3(1, 0, f.between(-0.3, 0.3)), creep, 2.6, 0)
    : [new THREE.Vector3(0, 0.1, 0)];
  if (creep) {
    f.stem(spine, 0.17, 4, 7, 0.35);
    // Roots reaching down from the rhizome.
    for (let i = 0; i < 14; i++) {
      const from = spine[Math.floor(f.random() * spine.length)];
      const down = outwards(f.between(0, 6.28)).setY(-0.5);
      const root = f.wander(from.toArray(), down, f.between(0.6, 1.6), 1.5, -0.8);
      root.forEach((p) => p.setY(Math.max(0.03, p.y)));
      f.stem(root, 0.035, 4, 3);
    }
  }
  for (let i = 0; i < o.leaves; i++) {
    const age = Math.min(1, Math.max(0, (i + 0.5) / o.leaves + f.between(-0.08, 0.08)));
    const turn = i * GOLDEN + f.between(-0.35, 0.35);
    const out = outwards(turn);
    const rise = at(o.rise, age) + f.between(-0.2, 0.2);
    const length = at(o.length, age) * f.between(0.78, 1.15);
    const reach = at(o.stalk, age) * f.between(0.75, 1.2);
    const root = spine[Math.floor(f.random() * spine.length)].clone();
    root.addScaledVector(out, creep ? 0.1 : 0.12 + 0.25 * age);
    // The stalk leaves the crown steeply and leans over to meet its leaf.
    const stalk = [root.clone()];
    for (let k = 1; k <= 5; k++) {
      const steep = Math.min(1.5, rise + o.arch * (1 - k / 6));
      stalk.push(
        stalk[k - 1]
          .clone()
          .addScaledVector(out, (Math.cos(steep) * reach) / 5)
          .setY(stalk[k - 1].y + (Math.sin(steep) * reach) / 5),
      );
    }
    f.stem(stalk, 0.05 + length * 0.009, 3, 5, 0.3);
    const isOld = age > 0.72 && f.random() < 0.4;
    f.leaf({
      from: stalk[5].toArray(),
      out,
      rise: rise + o.arch * 0.1,
      length,
      width: length * o.width * f.between(0.85, 1.12),
      outline: o.outline,
      cell: age < 0.25 ? 0 : isOld ? 2 : 1,
      droop: o.droop * f.between(0.5, 1.4) + (isOld ? 0.4 : 0),
      sway: f.between(-sway, sway),
      twist: f.between(-twist, twist),
      // New leaves are still half rolled up.
      fold: (o.fold ?? 0.25) + (1 - age) ** 3 * 0.7,
      cup: o.cup ?? 0.1,
      ripple: (o.ripple ?? 0.06) * f.between(0.6, 1.4),
      ripples: (o.ripples ?? 3) * f.between(0.8, 1.2),
      rows,
      cols: 4,
    });
  }
  return f.finish({ roughness: o.roughness });
}

export type Lily = {
  leaves: number;
  radius: Range;
  stalk: Range;
  young: LeafLook;
  grown: LeafLook;
  old: LeafLook;
  stalkColour: [string, string];
};

/** Broad notched leaves, each on its own long, curving stalk. */
export function buildLily(seed: number, o: Lily): Surface {
  const f = createFoliage(seed, [o.young, o.grown, o.old, stemLook(...o.stalkColour)], [384, 384]);
  for (let i = 0; i < o.leaves; i++) {
    const age = (i + 0.5) / o.leaves;
    const turn = i * GOLDEN + f.between(-0.3, 0.3);
    const out = outwards(turn);
    const heading = out
      .clone()
      .multiplyScalar(at([0.25, 1.15], age))
      .setY(1);
    const reach = at(o.stalk, age) * f.between(0.85, 1.12);
    const path = f.wander([out.x * 0.3, 0, out.z * 0.3], heading, reach, 0.9, 0.35);
    f.stem(path, 0.12, 3, 6, 0.35);
    const radius = at(o.radius, Math.min(1, 0.2 + age)) * f.between(0.85, 1.12);
    f.pad({
      centre: path[path.length - 1].toArray(),
      turn: turn + f.between(-0.4, 0.4),
      tilt: at([-0.25, 0.42], age) + f.between(-0.2, 0.2),
      radius,
      cell: age < 0.2 ? 0 : age > 0.8 && f.random() < 0.5 ? 2 : 1,
      cup: at([0.4, 0.05], age),
      ripple: f.between(0.05, 0.11),
    });
  }
  return f.finish({ roughness: 0.5, depth: 0.12 });
}

export type Stems = {
  stems: number;
  /** Half the width of the bunch at the ground. */
  reach: number;
  height: Range;
  /** Gap between rings of leaves, and leaves in each. */
  gap: number;
  ring: number;
  leaf: Range;
  width: number;
  outline: Outline;
  rise: number;
  droop?: number;
  ripple?: number;
  fold?: number;
  cup?: number;
  /** Leaves near the ground, half way up, and at the growing tip. */
  low: LeafLook;
  mid: LeafLook;
  high: LeafLook;
  stemColour: [string, string];
  thickness: number;
  /** How far stems lean outwards, and how much they wander. */
  lean?: number;
  bend?: number;
  rows?: number;
  cols?: number;
  roughness?: number;
};

/** A bunch of stems, growing up and bending outwards, with leaves in pairs or rings. */
export function buildStems(seed: number, o: Stems): Surface {
  const f = createFoliage(seed, [o.low, o.mid, o.high, stemLook(...o.stemColour)], [160, 384]);
  const { lean = 0.35, bend = 0.8, rows = 9, cols = 2 } = o;
  const shoot = (
    from: Vec3,
    heading: THREE.Vector3,
    length: number,
    start: number,
    size: number,
  ) => {
    const path = f.wander(from, heading, length, bend, 0.55);
    f.stem(path, o.thickness * (0.8 + 0.2 * size), 3, 5, 0.4);
    const curve = new THREE.CatmullRomCurve3(path);
    const first = f.between(0, 6.28);
    let along = o.gap * f.between(0.3, 1);
    for (let k = 0; along < length; k++) {
      const t = along / length;
      const crown = Math.max(0, (t - 0.8) / 0.2);
      const axis = curve.getTangentAt(t);
      const right = new THREE.Vector3(0.31, 0, 0.95).cross(axis).normalize();
      const front = axis.clone().cross(right);
      const point = curve.getPointAt(t).toArray();
      const wide = at(o.leaf, Math.min(1, 0.5 + t * 0.9)) * (1 - crown * 0.55) * size;
      for (let j = 0; j < o.ring; j++) {
        // Lower leaves are shaded, and some have dropped.
        if (t < 0.3 && start === 0 && f.random() < 0.35 - t) continue;
        const a = first + (j / o.ring) * 6.283 + (k * Math.PI) / o.ring + f.between(-0.25, 0.25);
        const height = start + t * (1 - start) + f.between(-0.14, 0.14);
        f.leaf({
          from: point,
          out: right.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a)),
          axis,
          rise: o.rise * f.between(0.4, 1.5) + crown * 0.75,
          length: wide * f.between(0.8, 1.15),
          width: wide * o.width * f.between(0.88, 1.12),
          outline: o.outline,
          cell: height < 0.34 ? 0 : height < 0.74 ? 1 : 2,
          droop: (o.droop ?? 0.7) * f.between(0.3, 1.6) * (1 - crown * 0.8),
          sway: f.between(-0.5, 0.5),
          twist: f.between(-0.6, 0.6),
          fold: (o.fold ?? 0.2) + crown * 0.35,
          cup: o.cup ?? 0.08,
          ripple: o.ripple ?? 0.05,
          ripples: 2.5,
          rows,
          cols,
        });
      }
      along += o.gap * f.between(0.8, 1.2) * (1 - 0.62 * Math.max(0, (t - 0.55) / 0.45));
    }
    return { curve, path };
  };
  for (let i = 0; i < o.stems; i++) {
    const out = Math.sqrt((i + 0.5) / o.stems);
    const a = i * GOLDEN + f.between(-0.5, 0.5);
    // Outer stems are shorter and lean out, so the bunch has a loose, rounded top.
    const height = at(o.height, 1 - out ** 1.6) * f.between(0.78, 1.1);
    const from: Vec3 = [Math.cos(a) * o.reach * out, 0, Math.sin(a) * o.reach * out];
    const heading = outwards(a + f.between(-0.5, 0.5))
      .multiplyScalar(lean * out + f.between(0, 0.15))
      .setY(1);
    const { curve } = shoot(from, heading, height, 0, 1);
    // Stems that have been trimmed branch part of the way up.
    if (f.random() < 0.4) {
      const t = f.between(0.4, 0.65);
      const side = outwards(f.between(0, 6.28)).multiplyScalar(0.8).setY(1);
      shoot(curve.getPointAt(t).toArray(), side, height * (0.92 - t), t, 0.85);
    }
  }
  return f.finish({ roughness: o.roughness, depth: 0.2 });
}

export type Carpet = {
  reach: [x: number, z: number];
  height: number;
  spacing: number;
  leaf: number;
  low: LeafLook;
  high: LeafLook;
  stemColour: [string, string];
};

/** A creeping mat: short shoots leaning every way, with pairs of tiny round leaves. */
export function buildCarpet(seed: number, o: Carpet): Surface {
  const f = createFoliage(seed, [o.low, o.high, stemLook(...o.stemColour)], [96, 128]);
  for (const { x, z, inner } of f.scatter(...o.reach, o.spacing)) {
    const height = o.height * Math.min(1, 0.4 + inner * 1.7) * f.between(0.55, 1.05);
    // Shoots at the edge run outwards along the ground.
    const run = outwards(Math.atan2(z, x) + f.between(-1.3, 1.3));
    const heading = run.multiplyScalar(f.between(0.3, 1.1) + (1 - inner) * 0.7).setY(1);
    const path = f.wander([x, 0, z], heading, height * 1.15, 1.2, 0.3);
    f.stem([path[0], path[5], path[10]], 0.035, 2, 3);
    const turn = f.between(0, 6.28);
    [4, 7, 10].forEach((step, level) => {
      for (const side of [0, Math.PI])
        f.leaf({
          from: path[step].toArray(),
          out: outwards(turn + side + level * 1.57 + f.between(-0.3, 0.3)),
          rise: f.between(-0.1, 0.55),
          length: o.leaf * f.between(0.75, 1.2),
          width: o.leaf * f.between(0.72, 0.9),
          outline: 'spoon',
          cell: level === 0 ? 0 : 1,
          droop: f.between(0, 0.7),
          twist: f.between(-0.5, 0.5),
          cup: 0.18,
          rows: 5,
          cols: 2,
        });
    });
  }
  return f.finish({ roughness: 0.5, depth: 0.16 });
}

export type Grass = {
  reach: [x: number, z: number];
  spacing: number;
  blades: number;
  length: Range;
  width: number;
  outline: 'needle' | 'strap';
  /** Furthest a blade leans from upright, in radians. */
  splay: number;
  droop: number;
  late?: number;
  sway: number;
  twist: number;
  rows: number;
  cols: 1 | 2;
  ripple?: number;
  fresh: LeafLook;
  grown: LeafLook;
  old: LeafLook;
  roughness?: number;
};

/** Narrow blades growing in tufts, arching over under their own weight. */
export function buildGrass(seed: number, o: Grass): Surface {
  const f = createFoliage(seed, [o.fresh, o.grown, o.old], o.cols === 2 ? [128, 768] : [32, 256]);
  for (const { x, z, inner } of f.scatter(...o.reach, o.spacing))
    for (let i = 0; i < o.blades; i++) {
      const age = f.random();
      f.leaf({
        from: [x + f.between(-0.3, 0.3), 0, z + f.between(-0.3, 0.3)],
        out: outwards(Math.atan2(z, x) + f.between(-1.9, 1.9)),
        rise: Math.PI / 2 - f.random() ** 1.4 * o.splay * (1.2 - 0.5 * inner),
        length: at(o.length, f.random() * (0.65 + 0.35 * inner)),
        width: o.width * f.between(0.7, 1.2),
        outline: o.outline,
        cell: age < 0.35 ? 0 : age < 0.9 ? 1 : 2,
        droop: o.droop * f.between(0.1, 1) ** 1.6 * 2,
        late: o.late,
        sway: f.between(-o.sway, o.sway),
        twist: f.between(-o.twist, o.twist),
        fold: 0.18,
        ripple: o.ripple,
        ripples: 5,
        rows: o.rows,
        cols: o.cols,
      });
    }
  return f.finish({ roughness: o.roughness, depth: 0.12 });
}

export type Moss = {
  reach: [x: number, z: number];
  height: number;
  spacing: number;
  frond: number;
  colours: [dark: string, light: string][];
};

/** A tangle of feathery fronds growing over each other. */
export function buildMoss(seed: number, o: Moss): Surface {
  const f = createFoliage(
    seed,
    o.colours.map((frond) => ({ frond })),
    [192, 384],
  );
  for (const { x, z, inner } of f.scatter(...o.reach, o.spacing)) {
    const top = o.height * Math.sqrt(Math.min(1, inner * 1.6)) * f.between(0.75, 1);
    const length = o.frond * f.between(0.65, 1.3);
    f.leaf({
      from: [x, top * f.between(0.1, 0.85), z],
      out: outwards(Math.atan2(z, x) + f.between(-1.9, 1.9)),
      rise: f.between(-0.2, 1.1) + inner * 0.35,
      length,
      width: length * 0.55,
      outline: 'card',
      cell: Math.floor(f.random() * o.colours.length),
      droop: f.between(0.2, 1.3),
      sway: f.between(-0.7, 0.7),
      twist: f.between(-1, 1),
      cup: 0.15,
      rows: 4,
      cols: 2,
    });
  }
  return f.finish({ roughness: 0.85, depth: 0.13 });
}
