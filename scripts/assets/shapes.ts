/**
 * Makes the simplified solid shapes that stop objects sinking into each other.
 * `npm run assets` does this too. Run alone with: node scripts/assets/shapes.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { assetCatalogue } from '../../src/assets/catalogue.ts';
import { readGlb } from './glb.ts';

/** Furthest the simplified surface may stray, as a share of the model's size. */
const ERROR = 0.02;

async function shapeOf(path: string, dimensions: number[], triangles: number, error: number) {
  const document = await readGlb(path);
  const corners = new Map<string, number>();
  const points: number[] = [];
  const indices: number[] = [];
  const v = new THREE.Vector3();
  for (const node of document.getRoot().listNodes()) {
    if (/^LOD[1-9]/.test(node.getName())) continue;
    const matrix = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const position = primitive.getAttribute('POSITION')!;
      const index = primitive.getIndices();
      for (let i = 0; i < (index?.getCount() ?? position.getCount()); i++) {
        v.fromArray(position.getElement(index ? index.getScalar(i) : i, []));
        v.applyMatrix4(matrix).multiplyScalar(100);
        // Join corners that were only split for texturing, or the surface can't be simplified.
        const key = v
          .toArray()
          .map((n) => n.toFixed(2))
          .join();
        if (!corners.has(key)) {
          corners.set(key, points.length / 3);
          points.push(v.x, v.y, v.z);
        }
        indices.push(corners.get(key)!);
      }
    }
  }
  const [simple] = MeshoptSimplifier.simplify(
    new Uint32Array(indices),
    new Float32Array(points),
    3,
    Math.min(indices.length, triangles * 3),
    error,
  );
  const used = [...new Set(simple)];
  const renumbered = new Map(used.map((old, i) => [old, i]));
  const corner = used.flatMap((i) =>
    dimensions.map((d, axis) =>
      Math.max(0, Math.min(255, Math.round((points[i * 3 + axis] / d + 0.5) * 255))),
    ),
  );
  const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
  return {
    points: base64(Uint8Array.from(corner)),
    triangles: base64(new Uint8Array(Uint16Array.from(simple, (i) => renumbered.get(i)!).buffer)),
  };
}

export async function writeShapes(root: string) {
  await MeshoptSimplifier.ready;
  const shapes: Record<string, Awaited<ReturnType<typeof shapeOf>>> = {};
  for (const asset of assetCatalogue) {
    // Nothing rests on a rooted plant, so a rough shape will do. Other plants touch what they grow
    // on with thin leaves, which vanish from a coarse one.
    const isRooted = asset.growth?.epiphyte === false;
    const budgets = { hardscape: 400, plants: 1800 } as Partial<Record<string, number>>;
    const budget = isRooted ? 200 : (budgets[asset.category] ?? 900);
    shapes[asset.id] = await shapeOf(
      resolve(root, `public${asset.modelPath}`),
      asset.dimensions,
      budget,
      isRooted ? 0.12 : asset.category === 'plants' ? ERROR / 2 : ERROR,
    );
  }
  const file = resolve(root, 'src/assets/shapes.json');
  await writeFile(file, `${JSON.stringify(shapes)}\n`);
  return { file, shapes, kilobytes: Math.round((await readFile(file)).length / 1024) };
}

if (import.meta.main) {
  const { shapes, kilobytes } = await writeShapes(resolve(import.meta.dirname, '../..'));
  for (const [id, s] of Object.entries(shapes))
    console.log(id.padEnd(28), Math.round((s.triangles.length * 0.75) / 6), 'triangles');
  console.log(`${kilobytes} KB in all`);
}
