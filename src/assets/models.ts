import type { Vec3 } from '@/types/design';
import { getAsset, type AssetDefinition } from './catalogue';
import measured from './models.json';

type ModelInfo = { version: string; kilobytes: number; triangles: number; outline: number[] };
/** Written by `npm run assets` from the GLB files themselves. Do not edit by hand. */
const models: Record<string, ModelInfo | undefined> = measured;

/** The version changes whenever the file does, so browsers can cache models indefinitely. */
const versioned = (path: string, id: string) => `${path}?v=${models[id]?.version ?? 0}`;
export const modelUrl = (asset: AssetDefinition) => versioned(asset.modelPath, asset.id);
export const thumbnailUrl = (asset: AssetDefinition) => versioned(asset.thumbnail, asset.id);

const outlines = new Map<string, number[]>();

/**
 * Points on the outside of a model, in centimetres from its centre. Known before the model has
 * downloaded, so placement never has to wait for the network.
 */
export function getOutline(assetId: string, dimensions: Vec3): number[] {
  const key = `${assetId}|${dimensions.join('x')}`;
  const cached = outlines.get(key);
  if (cached) return cached;
  const asset = getAsset(assetId);
  const outline = models[assetId]?.outline;
  const points =
    asset && outline
      ? outline.map((v, i) => (v * dimensions[i % 3]) / asset.dimensions[i % 3])
      : // Unknown to this version of the app: treat it as a solid box.
        [-1, 1].flatMap((x) =>
          [-1, 1].flatMap((y) =>
            [-1, 1].flatMap((z) => [x, y, z].map((s, i) => (s * dimensions[i]) / 2)),
          ),
        );
  outlines.set(key, points);
  return points;
}
