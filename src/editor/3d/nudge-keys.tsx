import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { isTyping } from '@/components/editor/use-shortcuts';
import { useEditorStore } from '@/store/editor-store';
import type { Vec3 } from '@/types/design';

const right = new THREE.Vector3();

/**
 * Arrow keys move the selection 1 cm, or 5 cm with Shift, in the direction they point on screen
 * from wherever the camera is. Holding one down is a single undo step.
 */
export function NudgeKeys() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    let move: Vec3 | null = null;
    const onKeyDown = (e: KeyboardEvent) => {
      const across = { ArrowRight: 1, ArrowLeft: -1 }[e.key] ?? 0;
      const away = { ArrowUp: 1, ArrowDown: -1 }[e.key] ?? 0;
      const { selectedIds, gestureStart, beginGesture, transform } = useEditorStore.getState();
      if ((!across && !away) || !selectedIds.length || isTyping(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || (gestureStart && !move)) return;
      e.preventDefault();
      if (!move) {
        beginGesture();
        move = [0, 0, 0];
      }
      // Whichever of the tank's directions is nearest to "right" on screen.
      right.setFromMatrixColumn(get().camera.matrixWorld, 0);
      const alongX = Math.abs(right.x) >= Math.abs(right.z);
      const [x, z] = alongX ? [Math.sign(right.x), 0] : [0, Math.sign(right.z)];
      const step = e.shiftKey ? 5 : 1;
      const next: Vec3 = [
        move[0] + step * (across * x + away * z),
        0,
        move[2] + step * (across * z - away * x),
      ];
      if (transform(selectedIds, { move: next })) move = next;
    };
    const finish = () => {
      if (move) useEditorStore.getState().endGesture();
      move = null;
    };
    const onKeyUp = (e: KeyboardEvent) => e.key.startsWith('Arrow') && finish();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', finish);
    return () => {
      finish();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', finish);
    };
  }, [get]);
  return null;
}
