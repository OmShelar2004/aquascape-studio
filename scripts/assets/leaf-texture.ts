import * as THREE from 'three';
import { clamp01, fbm, noise3, seededRandom, smoothstep, worley } from './noise.ts';
import type { Surface } from './surface.ts';

/** How one leaf is painted. Colours are as seen on screen. */
export type LeafLook = {
  base: string;
  tip: string;
  rib: string;
  edge?: string;
  /** `feather` veins branch off the midrib, `parallel` ones run along the leaf, `palm` ones spread from the stalk. */
  veins: 'feather' | 'parallel' | 'palm' | 'none';
  /** Number of veins on each side. */
  count?: number;
  /** How clearly veins show, and how far the leaf swells between them. 0 to 1. */
  strength?: number;
  relief?: number;
  /** Uneven colour. */
  mottle?: number;
  /** Dark flecks, as on a tiger lotus. */
  flecks?: string;
  /** Browning that starts at the tip and edges of old leaves, 0 to 1. */
  wear?: number;
};

/** A leaf, or a feathery moss frond cut out of its rectangle. */
export type Cell = LeafLook | { frond: [dark: string, light: string] };

/** Share of a cell's width that the leaf covers. The rest keeps neighbours from bleeding in. */
export const COVER = 0.92;

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const line = (distance: number, width: number) => 1 - smoothstep(width * 0.35, width, distance);

/** Paints cells side by side: colour, and a normal map from the height of veins and swellings. */
export function paintAtlas(
  cells: Cell[],
  [w, h]: [width: number, height: number],
  seed: number,
): Pick<Surface, 'albedo' | 'normalMap' | 'cutout'> {
  const width = w * cells.length;
  const hasFronds = cells.some((c) => 'frond' in c);
  const channels = hasFronds ? 4 : 3;
  const albedo = new Uint8Array(width * h * channels);
  const height = new Float32Array(width * h);
  cells.forEach((cell, index) => {
    if ('frond' in cell) {
      paintFrond(cell.frond, seed + index * 31, index * w);
      return;
    }
    const { count = 7, strength = 0.5, relief = 0.4, mottle = 0.5, wear = 0 } = cell;
    const [base, tip, rib] = [cell.base, cell.tip, cell.rib].map(rgb);
    const edge = rgb(cell.edge ?? cell.base);
    const flecks = cell.flecks && rgb(cell.flecks);
    const s = seed + index * 101;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = Math.max(-1, Math.min(1, (((i + 0.5) / w) * 2 - 1) / COVER));
        const t = (j + 0.5) / h;
        const side = Math.abs(x);
        const sign = x < 0 ? 0 : 0.47;
        const wander = 0.05 * noise3(x * 2.5, t * 6, 0, s + 1);
        let vein = 0;
        let swell = 0;
        let mid = 0;
        if (cell.veins === 'feather') {
          mid = line(side, 0.075 * (1.15 - t * 0.7));
          const phase = (t - 0.16 * side ** 1.4 + wander * 0.35) * count + sign;
          const off = Math.abs(phase - Math.floor(phase) - 0.5);
          vein = line(off * (2.2 / Math.sqrt(count)), 0.075) * (1 - side * 0.75);
          swell = Math.cos(off * Math.PI) ** 0.7 * -1 + 1;
        } else if (cell.veins === 'parallel') {
          mid = line(side, 0.07);
          const phase = (side + wander * 0.4) * count;
          const off = Math.abs(phase - Math.floor(phase) - 0.5);
          vein = line(0.5 - off, 0.16) * 0.7;
          const rung = t * count * 5 + noise3(x * 3, t * 20, 2, s) * 0.6;
          vein = Math.max(vein, line(Math.abs(rung - Math.floor(rung) - 0.5), 0.09) * 0.25);
          swell = off;
        } else if (cell.veins === 'palm') {
          const y = t * 2 - 1;
          const angle = Math.atan2(x, y + 0.16) + wander;
          const out = Math.hypot(x, y + 0.16);
          const phase = ((angle + Math.PI) / (2 * Math.PI)) * count * 2;
          const off = Math.abs(phase - Math.floor(phase) - 0.5);
          vein = line(off * Math.max(0.15, out), 0.05) * (1 - 0.6 * out);
          swell = 0.5 - off;
        } else mid = 0;
        // The fine net between the main veins.
        const [near, next] = worley(x * 9, t * 26, 0, s + 7);
        const net = 1 - smoothstep(0.02, 0.16, next - near);
        const cloudy = fbm(x * 1.6, t * 4.5, 0, s + 11, 4);
        const grain = fbm(x * 14, t * 44, 0, s + 13, 2);
        const lines = clamp01(mid + vein * strength + net * strength * 0.16);
        const old =
          wear &&
          smoothstep(
            0.78,
            1.02,
            wear * 0.62 +
              0.34 * side ** 3 +
              0.3 * t ** 3 +
              0.42 * fbm(x * 2.4, t * 6, 4, s + 17, 4),
          );
        const spot =
          flecks &&
          smoothstep(0.08, 0.34, noise3(x * 5.5, t * 6.5, 1, s + 19) - 0.25 + cloudy * 0.3);
        const rim = smoothstep(0.8, 1, side) * 0.55;
        for (let c = 0; c < 3; c++) {
          let v = base[c] + (tip[c] - base[c]) * clamp01(t + cloudy * 0.5);
          v *= 1 + mottle * (cloudy * 0.55 + grain * 0.3) + swell * relief * 0.12;
          v += (edge[c] - v) * rim;
          if (flecks) v += (flecks[c] - v) * Number(spot) * 0.8;
          v += (rib[c] - v) * lines * 0.72;
          if (old) v += ([104, 74, 40][c] * (0.8 + grain) - v) * old * 0.9;
          albedo[(j * width + index * w + i) * channels + c] = Math.max(0, Math.min(255, v));
        }
        if (channels === 4) albedo[(j * width + index * w + i) * 4 + 3] = 255;
        height[j * width + index * w + i] =
          swell * relief * 1.6 - vein * strength * 0.8 - mid * 1.1 - net * 0.16 + grain * 0.22;
      }
  });

  /** A main axis with shorter branches, all covered in tiny overlapping leaves. */
  function paintFrond(colours: [string, string], s: number, left: number) {
    const random = seededRandom(s);
    const [dark, light] = colours.map(rgb);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        for (let c = 0; c < 3; c++)
          albedo[(j * width + left + i) * 4 + c] = (dark[c] + light[c]) / 2;
    const scale = (x: number, y: number, angle: number, long: number, bright: number) => {
      const [c, n] = [Math.cos(angle), Math.sin(angle)];
      const wide = long * 0.36;
      const r = Math.ceil(long);
      for (let j = Math.floor(y - r); j <= y + r; j++)
        for (let i = Math.floor(x - r); i <= x + r; i++) {
          if (i < 2 || j < 1 || i >= w - 2 || j >= h - 1) continue;
          const [a, b] = [((i - x) * c + (j - y) * n) / long, (-(i - x) * n + (j - y) * c) / wide];
          if (a < 0 || a > 1 || Math.abs(b) > Math.sin(Math.PI * a ** 0.7)) continue;
          const at = j * width + left + i;
          const k = clamp01(bright * (0.45 + 0.6 * a) + (Math.abs(b) < 0.14 ? 0.12 : 0));
          for (let c2 = 0; c2 < 3; c2++)
            albedo[at * 4 + c2] = dark[c2] + (light[c2] - dark[c2]) * k;
          albedo[at * 4 + 3] = 255;
          height[at] = 0.8 * a + bright * 0.5 - Math.abs(b) * 0.5;
        }
    };
    const branch = (
      x: number,
      y: number,
      angle: number,
      long: number,
      size: number,
      deep: number,
    ) => {
      const steps = Math.ceil(long / (size * 0.34));
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        angle += (random() - 0.5) * 0.09;
        x += Math.cos(angle) * size * 0.34;
        y += Math.sin(angle) * size * 0.34;
        const bright = 0.35 + 0.6 * t * random() + 0.2 * random();
        for (const side of [-1, 1])
          scale(x, y, angle + side * (0.55 + random() * 0.35), size * (1.15 - 0.5 * t), bright);
        if (deep && i % 5 === 2 && t < 0.88)
          for (const side of [-1, 1])
            if (random() < 0.9)
              branch(
                x,
                y,
                angle + side * (0.7 + random() * 0.3),
                long * 0.42 * (1.12 - t) * (0.7 + random() * 0.5),
                size * 0.86,
                deep - 1,
              );
      }
    };
    branch(left ? w / 2 : w / 2, 2, Math.PI / 2, h * 0.94, w * 0.075, 1);
  }

  const normal = new Uint8Array(width * h * 3);
  const n = new THREE.Vector3();
  for (let j = 0; j < h; j++)
    for (let i = 0; i < width; i++) {
      const first = Math.floor(i / w) * w;
      const at = (a: number, b: number) =>
        height[
          Math.max(0, Math.min(h - 1, b)) * width + Math.max(first, Math.min(first + w - 1, a))
        ];
      n.set(
        (at(i - 1, j) - at(i + 1, j)) * 1.5,
        (at(i, j + 1) - at(i, j - 1)) * 1.5,
        1,
      ).normalize();
      n.toArray().forEach(
        (v, c) => (normal[(j * width + i) * 3 + c] = Math.round((v * 0.5 + 0.5) * 255)),
      );
    }
  return {
    albedo: { width, height: h, data: albedo, channels },
    normalMap: { width, height: h, data: normal },
    cutout: hasFronds,
  };
}
