/**
 * npm run assets             make every generated GLB, then measure and photograph all models
 * npm run assets -- <id> …   the same for some assets only
 * npm run assets -- --measure  only measure and photograph, leaving the GLB files alone
 *
 * See docs/ASSETS.md for adding a scanned or licensed model.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { assetCatalogue } from '../../src/assets/catalogue.ts';
import type { AssetCategory } from '../../src/types/design.ts';
import { measureGlb, writeGlb } from './glb.ts';
import { recipes } from './recipes.ts';
import { writeShapes } from './shapes.ts';
import { fitTo } from './surface.ts';
import { renderThumbnails } from './thumbnails.ts';

const root = resolve(import.meta.dirname, '../..');
const modelsFile = resolve(root, 'src/assets/models.json');
const measureOnly = process.argv.includes('--measure');
const wanted = process.argv.slice(2).filter((arg) => arg !== '--measure');
const unknown = wanted.filter((id) => !assetCatalogue.some((a) => a.id === id));
if (unknown.length) throw new Error(`Not in the catalogue: ${unknown.join(', ')}`);

type ModelInfo = { version: string; kilobytes: number; triangles: number; outline: number[] };
const models: Record<string, ModelInfo> = existsSync(modelsFile)
  ? JSON.parse(await readFile(modelsFile, 'utf8'))
  : {};

const selected = assetCatalogue.filter((a) => wanted.length === 0 || wanted.includes(a.id));
for (const asset of selected) {
  const file = resolve(root, `public${asset.modelPath}`);
  let note = measureOnly ? 'measured only' : 'supplied file';
  if (asset.source.method === 'generated' && !measureOnly) {
    const recipe = recipes[asset.id];
    if (!recipe) throw new Error(`${asset.id} is marked as generated but has no recipe`);
    const surface = recipe(asset.dimensions);
    const stretch = fitTo(surface, asset.dimensions);
    note = `stretch ${stretch.map((s) => (s / Math.cbrt(stretch[0] * stretch[1] * stretch[2])).toFixed(2)).join(' ')}`;
    await mkdir(dirname(file), { recursive: true });
    const budgets: Partial<Record<AssetCategory, [number, number]>> = {
      hardscape: [6000, 1000],
      plants: [26000, 6000],
    };
    const budget = budgets[asset.category] ?? [14000, 3000];
    await writeGlb(file, asset.id, surface, asset.source, budget);
  }
  if (!existsSync(file)) throw new Error(`${asset.id}: no model at public${asset.modelPath}`);
  const { points, levels, outline } = await measureGlb(file);
  for (let axis = 0; axis < 3; axis++) {
    const along = points.filter((_, i) => i % 3 === axis);
    const low = along.reduce((a, b) => Math.min(a, b));
    const high = along.reduce((a, b) => Math.max(a, b));
    if (Math.abs(high - low - asset.dimensions[axis]) > 0.1 || Math.abs(high + low) > 0.1)
      throw new Error(
        `${asset.id}: ${'xyz'[axis]} runs from ${low.toFixed(2)} to ${high.toFixed(2)} cm, but the catalogue lists ${asset.dimensions[axis]} cm centred on 0`,
      );
  }
  const bytes = await readFile(file);
  models[asset.id] = {
    version: createHash('sha256').update(bytes).digest('hex').slice(0, 8),
    kilobytes: Math.round(bytes.length / 1024),
    triangles: levels.LOD0 ?? Object.values(levels)[0],
    outline,
  };
  console.log(
    asset.id.padEnd(28),
    `${models[asset.id].kilobytes} KB`.padStart(7),
    JSON.stringify(levels),
    `${outline.length / 3} pts`,
    note,
  );
}
const ordered = Object.fromEntries(
  assetCatalogue.filter((a) => models[a.id]).map((a) => [a.id, models[a.id]]),
);
await writeFile(modelsFile, `${JSON.stringify(ordered)}\n`);
await writeShapes(root);
await renderThumbnails(root, selected);
