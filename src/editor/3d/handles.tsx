import { TransformControls } from '@react-three/drei';
import { useCallback, type ComponentProps } from 'react';
import type { TransformControls as TransformControlsImpl } from 'three-stdlib';

type Internals = {
  pointerHover: (pointer: unknown) => void;
  pointerDown: (pointer: unknown) => void;
  updateMatrixWorld: () => void;
};

/**
 * Drag handles that respond correctly before their first frame is drawn. The library only sizes
 * and lines up its hidden grab areas while drawing. Until then they covered the whole tank and
 * swallowed clicks, and a drag begun too soon made the object jump to the pointer. That is easy
 * to do by touch or on a slow computer.
 */
export function Handles(props: ComponentProps<typeof TransformControls>) {
  const keepLinedUp = useCallback((controls: TransformControlsImpl | null) => {
    if (!controls) return;
    // Private in the library's types, but it offers no event early enough to do this instead.
    const internals = controls as unknown as Internals;
    const { pointerHover, pointerDown } = internals;
    // Finds which handle is under the pointer, so the handles must be the right size.
    internals.pointerHover = (pointer) => {
      internals.updateMatrixWorld();
      pointerHover(pointer);
    };
    // Finds where that handle was grabbed, on a plane that faces a different way for each one.
    internals.pointerDown = (pointer) => {
      internals.updateMatrixWorld();
      pointerDown(pointer);
    };
    return () => {
      internals.pointerHover = pointerHover;
      internals.pointerDown = pointerDown;
    };
  }, []);
  return <TransformControls ref={keepLinedUp} size={0.75} {...props} />;
}
