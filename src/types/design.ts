import { z } from 'zod';

/** Every length in a design document is in centimetres; rotations are in degrees. */
const finite = z.number().finite();
const vec3 = z.tuple([finite, finite, finite]);
const positiveVec3 = z.tuple([finite.positive(), finite.positive(), finite.positive()]);

export const assetCategories = ['hardscape', 'driftwood', 'plants', 'substrates'] as const;

export const substrateSchema = z.object({
  material: z.string().min(1),
  /** Depth against the front and back glass. It slopes evenly between them. */
  front: finite.nonnegative(),
  back: finite.nonnegative(),
  /** A strip of another material running from the front glass to the back. */
  path: z
    .object({
      material: z.string().min(1),
      /** Where its middle meets the front and back glass, measured from the tank centre. */
      front: finite,
      back: finite,
      /** Width at the front. It narrows towards the back. */
      width: finite.positive(),
    })
    .optional(),
});

export const aquariumSchema = z.object({
  /** Outside measurements, as sold. */
  length: finite.positive(),
  width: finite.positive(),
  height: finite.positive(),
  glass: finite.positive(),
  /** Water depth measured from the inside floor. */
  water: finite.nonnegative(),
  /** Missing when the floor is bare glass. */
  substrate: substrateSchema.optional(),
  /** Colour of the film on the back glass. Missing in designs made before there was a choice. */
  background: z.string().min(1).optional(),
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
  /** Held above whatever is under it, rather than resting on it. */
  raised: z.boolean().optional(),
  /**
   * For plants: the id of the piece it is fixed to, or `ground` if rooted there. For wood,
   * `ground` means it stands in the substrate and weaves between other pieces.
   */
  attachedTo: z.string().min(1).optional(),
  /** Centimetres that a rooted plant or woven wood is held above the ground, or pushed in if negative. */
  lift: finite.optional(),
  /** The group this object moves with. Groups don't nest. */
  groupId: z.string().min(1).optional(),
});

export const objectGroupSchema = z.object({ id: z.string().min(1), name: z.string() });

export const designDocumentSchema = z.object({
  version: z.literal(1),
  name: z.string(),
  aquarium: aquariumSchema,
  /** In stacking order: each object rests on the ones before it that are underneath. */
  objects: z.array(sceneObjectSchema),
  /** Missing from designs saved before groups existed. */
  groups: z.array(objectGroupSchema).default([]),
});

export type Vec3 = [number, number, number];
export type AssetCategory = (typeof assetCategories)[number];
export type Aquarium = z.infer<typeof aquariumSchema>;
export type Substrate = z.infer<typeof substrateSchema>;
export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type ObjectGroup = z.infer<typeof objectGroupSchema>;
export type DesignDocument = z.infer<typeof designDocumentSchema>;
