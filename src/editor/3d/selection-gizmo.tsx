import { useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { boundsOf, centreOf } from '@/engine/objects/together';
import { useEditorStore } from '@/store/editor-store';
import type { SceneObject, Vec3 } from '@/types/design';
import { cmVecToM, mVecToCm } from '@/utils/units';
import { Handles } from './handles';

const modes = { grab: 'translate', move: 'translate', turn: 'rotate', resize: 'scale' } as const;
const middleOf = (objects: SceneObject[]) => centreOf(boundsOf(objects));

type Props = { objects: SceneObject[]; onRelease: () => void };

/**
 * Drag handles for several objects at once. The handles hold an empty group in the middle of
 * them, and what happens to that group is applied to them all as one piece.
 */
export function SelectionGizmo({ objects, onRelease }: Props) {
  const tool = useEditorStore((s) => s.tool);
  const invalidate = useThree((s) => s.invalidate);
  const [pivot, setPivot] = useState<THREE.Group | null>(null);
  const start = useRef<Vec3>([0, 0, 0]);
  const ids = objects.map((o) => o.id);

  const current = () => {
    const { document } = useEditorStore.getState();
    return document?.objects.filter((o) => ids.includes(o.id)) ?? [];
  };
  const reset = (group: THREE.Group, middle: Vec3) => {
    group.position.set(...cmVecToM(middle));
    group.rotation.set(0, 0, 0);
    group.scale.set(1, 1, 1);
    invalidate();
  };

  useEffect(() => {
    if (!pivot || useEditorStore.getState().gestureStart) return;
    pivot.position.set(...cmVecToM(middleOf(objects)));
    invalidate();
  }, [pivot, objects, invalidate]);

  // If the objects go away mid-drag, close the gesture so undo keeps working.
  useEffect(() => () => useEditorStore.getState().endGesture(), []);

  const handleChange = () => {
    const { transform, gestureStart } = useEditorStore.getState();
    if (!gestureStart || !pivot) return;
    if (tool === 'move') {
      const at = mVecToCm(pivot.position.toArray());
      transform(ids, { move: at.map((v, i) => v - start.current[i]) as Vec3 });
      // Keep the handles with the objects where the pointer has gone past the glass.
      pivot.position.set(...cmVecToM(middleOf(current())));
    }
    if (tool === 'turn') {
      const { y, w } = pivot.quaternion;
      transform(ids, { turn: THREE.MathUtils.radToDeg(2 * Math.atan2(y, w)) });
    }
    if (tool === 'resize') {
      const resize = pivot.scale
        .toArray()
        .reduce((best, s) => (Math.abs(s - 1) > Math.abs(best - 1) ? s : best), 1);
      transform(ids, { resize });
    }
  };

  return (
    <>
      <group ref={setPivot} />
      {pivot && (
        <Handles
          object={pivot}
          mode={modes[tool]}
          // Tipping a whole arrangement would lift its stones off the floor.
          showX={tool !== 'turn'}
          showZ={tool !== 'turn'}
          onMouseDown={() => {
            start.current = middleOf(current());
            useEditorStore.getState().beginGesture();
          }}
          onMouseUp={() => {
            useEditorStore.getState().endGesture();
            reset(pivot, middleOf(current()));
            onRelease();
          }}
          onObjectChange={handleChange}
        />
      )}
    </>
  );
}
