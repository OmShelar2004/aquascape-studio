import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getSubstrateMaterial } from '@/assets/substrates';
import { interior } from '@/engine/aquarium/aquarium';
import { groundAt, pathAt } from '@/engine/aquarium/substrate';
import type { Aquarium } from '@/types/design';
import { CM } from '@/utils/units';

/** Centimetres covered by one repeat of a texture. */
const TILE = 8;
const PIXELS = 512;
const ROWS = 48;
const COLUMNS = 24;
/** Kept just off the glass, so the two surfaces don't flicker through each other. */
const INSET = 0.1;

type Surface = { colour: THREE.CanvasTexture; bump: THREE.CanvasTexture };
const surfaces = new Map<string, Surface>();

/** Scattered grains that repeat without a seam. The same material always looks the same. */
function surfaceOf(materialId: string): Surface {
  const { id, grain, colours } = getSubstrateMaterial(materialId);
  const cached = surfaces.get(id);
  if (cached) return cached;
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const context = canvas.getContext('2d')!;
  context.fillStyle = colours[1];
  context.fillRect(0, 0, PIXELS, PIXELS);
  const size = (grain / TILE) * PIXELS;
  const count = Math.round((PIXELS / size) ** 2 * 2.2);
  for (let i = 0; i < count; i++) {
    const [x, y] = [random() * PIXELS, random() * PIXELS];
    const radius = (size / 2) * (0.7 + random() * 0.6);
    const squash = 0.75 + random() * 0.25;
    const angle = random() * Math.PI;
    const colour = colours[Math.floor(random() * 3)];
    // Grains over an edge are drawn again at the opposite one.
    for (const dx of x < size ? [0, PIXELS] : x > PIXELS - size ? [0, -PIXELS] : [0])
      for (const dy of y < size ? [0, PIXELS] : y > PIXELS - size ? [0, -PIXELS] : [0]) {
        const oval = (shift: number, share: number) => {
          context.beginPath();
          context.ellipse(
            x + dx + shift,
            y + dy + shift,
            radius * share,
            radius * squash * share,
            angle,
            0,
            Math.PI * 2,
          );
          context.fill();
        };
        context.fillStyle = 'rgb(0 0 0 / 0.3)';
        oval(radius * 0.25, 1);
        context.fillStyle = colour;
        oval(0, 1);
        context.fillStyle = 'rgb(255 255 255 / 0.08)';
        oval(-radius * 0.2, 0.55);
      }
  }
  const texture = () => {
    const result = new THREE.CanvasTexture(canvas);
    result.wrapS = result.wrapT = THREE.RepeatWrapping;
    result.anisotropy = 8;
    return result;
  };
  const surface = { colour: texture(), bump: texture() };
  surface.colour.colorSpace = THREE.SRGBColorSpace;
  surfaces.set(id, surface);
  return surface;
}

type Span = (forward: number) => [left: number, right: number];

/** The top of one strip of ground, and its cut faces against the glass. In centimetres. */
function stripGeometry(aquarium: Aquarium, span: Span, ends: { left: boolean; right: boolean }) {
  const z = interior(aquarium).max[2] - INSET;
  const points: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const top = (row: number, column: number): THREE.Vector3Tuple => {
    const forward = -z + (row / ROWS) * 2 * z;
    const [left, right] = span(forward);
    const across = left + (column / COLUMNS) * (right - left);
    return [across, groundAt(aquarium, across, forward), forward];
  };
  const add = (p: THREE.Vector3Tuple, u: number, v: number) => {
    points.push(...p);
    uvs.push(u / TILE, v / TILE);
  };
  for (let row = 0; row <= ROWS; row++)
    for (let column = 0; column <= COLUMNS; column++) {
      const p = top(row, column);
      add(p, p[0], -p[2]);
      if (row === ROWS || column === COLUMNS) continue;
      const at = row * (COLUMNS + 1) + column;
      const below = at + COLUMNS + 1;
      index.push(at, below, at + 1, at + 1, below, below + 1);
    }
  /** A wall from the floor up to a line of points running left to right as seen from outside. */
  const wall = (line: THREE.Vector3Tuple[], axis: 0 | 2) => {
    const start = points.length / 3;
    line.forEach((p, i) => {
      add([p[0], 0, p[2]], p[axis], 0);
      add(p, p[axis], p[1]);
      if (i === line.length - 1) return;
      const at = start + i * 2;
      index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    });
  };
  const rows = Array.from({ length: ROWS + 1 }, (_, i) => i);
  const columns = Array.from({ length: COLUMNS + 1 }, (_, i) => i);
  wall(
    columns.map((c) => top(ROWS, c)),
    0,
  );
  wall(
    columns.map((c) => top(0, COLUMNS - c)),
    0,
  );
  if (ends.left)
    wall(
      rows.map((r) => top(r, 0)),
      2,
    );
  if (ends.right)
    wall(
      rows.map((r) => top(ROWS - r, COLUMNS)),
      2,
    );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function buildStrips(aquarium: Aquarium) {
  const { substrate } = aquarium;
  if (!substrate) return [];
  const x = interior(aquarium).max[0] - INSET;
  const within = (v: number) => Math.max(-x, Math.min(x, v));
  if (!substrate.path)
    return [
      {
        material: substrate.material,
        geometry: stripGeometry(aquarium, () => [-x, x], { left: true, right: true }),
      },
    ];
  // Where the glass cuts the path off altogether, it closes up against the nearer side.
  const { front, back, material } = substrate.path;
  const side = front + back < 0 ? -x : x;
  const path: Span = (forward) => {
    const [left, right] = pathAt(aquarium, forward) ?? [side, side];
    return [within(left), within(right)];
  };
  const main = substrate.material;
  return [
    {
      material: main,
      geometry: stripGeometry(aquarium, (z) => [-x, path(z)[0]], { left: true, right: false }),
    },
    { material, geometry: stripGeometry(aquarium, path, { left: true, right: true }) },
    {
      material: main,
      geometry: stripGeometry(aquarium, (z) => [path(z)[1], x], { left: false, right: true }),
    },
  ];
}

/** Soil, sand or gravel on the tank floor. `userData.ground` lets a drag find its surface. */
export function SubstrateMesh({ aquarium }: { aquarium: Aquarium }) {
  const strips = useMemo(() => buildStrips(aquarium), [aquarium]);
  useEffect(() => () => strips.forEach((s) => s.geometry.dispose()), [strips]);
  return (
    <group scale={CM} userData={{ ground: true }}>
      {strips.map(({ material, geometry }, i) => {
        const { colour, bump } = surfaceOf(material);
        return (
          <mesh key={i} geometry={geometry} receiveShadow>
            <meshStandardMaterial map={colour} bumpMap={bump} bumpScale={1.5} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
}
