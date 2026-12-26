import { TransformControls } from '@react-three/drei';
import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useEditorStore } from '@/store/editor-store';
import type { Vec3 } from '@/types/design';
import { cmVecToM, degVecToRad, mVecToCm, radVecToDeg } from '@/utils/units';

const modes = { move: 'translate', turn: 'rotate', resize: 'scale' } as const;

type Props = { id: string; target: THREE.Group; onRelease: () => void };

/** Drag handles for the selected object. Each drag is one undo step. */
export function Gizmo({ id, target, onRelease }: Props) {
  const tool = useEditorStore((s) => s.tool);
  const startScale = useRef(1);

  // If the object goes away mid-drag, close the gesture so undo keeps working.
  useEffect(() => () => useEditorStore.getState().endGesture(), [id]);

  const handleChange = useCallback(() => {
    const { placeObject, gestureStart } = useEditorStore.getState();
    if (!gestureStart) return;
    if (tool === 'move') placeObject(id, { position: mVecToCm(target.position.toArray()) });
    if (tool === 'turn') {
      const { x, y, z } = target.rotation;
      placeObject(id, { rotation: radVecToDeg([x, y, z]) });
    }
    if (tool === 'resize') {
      // Real stones don't stretch: whichever handle is pulled, all sides grow together.
      const from = startScale.current;
      const size = target.scale
        .toArray()
        .reduce((best, s) => (Math.abs(s - from) > Math.abs(best - from) ? s : best), from);
      placeObject(id, { scale: [size, size, size] });
    }
    // Show the permitted placement straight away, even where the pointer has gone past the glass.
    const placed = useEditorStore.getState().document?.objects.find((o) => o.id === id);
    if (!placed) return;
    target.position.set(...cmVecToM(placed.position));
    if (tool === 'resize') target.scale.set(...(placed.scale as Vec3));
    if (tool === 'turn') target.rotation.set(...degVecToRad(placed.rotation));
  }, [id, target, tool]);

  return (
    <TransformControls
      object={target}
      mode={modes[tool]}
      size={0.75}
      onMouseDown={() => {
        startScale.current = target.scale.x;
        useEditorStore.getState().beginGesture();
      }}
      onMouseUp={() => {
        useEditorStore.getState().endGesture();
        onRelease();
      }}
      onObjectChange={handleChange}
    />
  );
}
