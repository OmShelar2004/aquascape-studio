import { z } from 'zod';

/** Every length in a design document is in centimetres; rotations are in degrees. */
const finite = z.number().finite();
const vec3 = z.tuple([finite, finite, finite]);
const positiveVec3 = z.tuple([finite.positive(), finite.positive(), finite.positive()]);

export const assetCategories = ['hardscape', 'driftwood', 'plants', 'substrates'] as const;

export const aquariumSchema = z.object({
  /** Outside measurements, as sold. */
  length: finite.positive(),
  width: finite.positive(),
  height: finite.positive(),
  glass: finite.positive(),
  /** Water depth measured from the inside floor. */
  water: finite.nonnegative(),
});

export const sceneObjectSchema = z.object({
  id: z.string().min(1),
  assetId: z.string().min(1),
  name: z.string(),
  category: z.enum(assetCategories),
  /** Centre of the unrotated object. Origin is the middle of the inside floor. */
  position: vec3,
  rotation: vec3,
  scale: positiveVec3,
  dimensions: positiveVec3,
  visible: z.boolean(),
  locked: z.boolean(),
});

export const designDocumentSchema = z.object({
  version: z.literal(1),
  name: z.string(),
  aquarium: aquariumSchema,
  objects: z.array(sceneObjectSchema),
});

export type Vec3 = [number, number, number];
export type AssetCategory = (typeof assetCategories)[number];
export type Aquarium = z.infer<typeof aquariumSchema>;
export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type DesignDocument = z.infer<typeof designDocumentSchema>;
