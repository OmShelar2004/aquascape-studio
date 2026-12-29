import { create } from 'zustand';
import type { AssetDefinition } from '@/assets/catalogue';
import type { FloorPoint } from '@/engine/objects/objects';
import type { SceneObject, Vec3 } from '@/types/design';

type DragState = {
  /** What is being dragged out of the library, and where the pointer is on screen. */
  drag: { asset: AssetDefinition; x: number; y: number } | null;
  /** The object as it would be placed if let go now; null when the pointer is outside the tank view. */
  ghost: SceneObject | null;
  /**
   * Provided by the viewport: turns a screen position into a place on the tank floor. For plants
   * that grow on stone and wood, `on` is the point of the surface there.
   */
  locate:
    | ((
        x: number,
        y: number,
        assetId: string,
      ) => (FloorPoint & { on?: { id: string; point: Vec3 } }) | null)
    | null;
};

export const useDragStore = create<DragState>(() => ({ drag: null, ghost: null, locate: null }));
