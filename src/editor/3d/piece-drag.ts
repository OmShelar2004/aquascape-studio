import type { RootState, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { turnAboutVertical } from '@/engine/aquarium/bounds';
import { GROUND, isEpiphyte, isInGround, rootOf } from '@/engine/objects/attaching';
import { ridersOf } from '@/engine/objects/stacking';
import { boundsOf, centreOf } from '@/engine/objects/together';
import { TURN_STEP, useEditorStore } from '@/store/editor-store';
import type { Vec3 } from '@/types/design';
import { cmVecToM } from '@/utils/units';
import { placeUnder, surfaceUnder, toPointer } from './surface';

/** Pointer travel, in pixels, beyond which a press is a drag and not a click. */
export const DRAG_THRESHOLD = 5;

/**
 * Drags a piece, or everything selected with it, by taking hold of it anywhere. It stays on the
 * surface under it, and the whole drag is one undo step. Turning works without letting go.
 */
export function startPieceDrag(
  event: ThreeEvent<PointerEvent>,
  id: string,
  get: () => RootState,
  onRelease: () => void,
) {
  const { button, shiftKey, ctrlKey, metaKey, pointerId, clientX, clientY } = event.nativeEvent;
  const editor = useEditorStore.getState();
  const piece = editor.document?.objects.find((o) => o.id === id);
  if (editor.tool !== 'grab' || button !== 0 || shiftKey || ctrlKey || metaKey) return;
  event.stopPropagation();
  if (!piece || piece.locked || editor.gestureStart) return;

  const { gl, camera } = get();
  const controls = get().controls as { enabled: boolean } | null;
  if (controls) controls.enabled = false;

  let follow: ((x: number, y: number) => void) | null = null;
  let turn = 0;
  let move: Vec3 = [0, 0, 0];
  let apply = () => {};

  const begin = () => {
    if (!useEditorStore.getState().selectedIds.includes(id)) editor.pick(id);
    editor.beginGesture();
    const { document, selectedIds, stacking } = useEditorStore.getState();
    if (!document) return;
    const moving = document.objects.filter((o) => selectedIds.includes(o.id) && !o.locked);
    const ids = moving.map((o) => o.id);
    const carried = [...ids, ...ridersOf(ids, document.objects, document.aquarium)];
    // With stacking off, pieces go beside each other, so only the floor counts. Rooted plants and
    // woven wood slide along the ground behind and between stones, and nothing rests on them.
    const others =
      stacking && !moving.every(isInGround)
        ? document.objects
            .filter((o) => o.visible && !o.attachedTo && !carried.includes(o.id))
            .map((o) => o.id)
        : [];

    // Follow the foot of what is dragged, not the spot that was grabbed, so that it lands where
    // it appears to be whatever the height it was held at.
    const plant = moving.length === 1 && isEpiphyte(moving[0].assetId) ? moving[0] : null;
    const box = boundsOf(moving);
    const middle = centreOf(box);
    const [across, height, forward] = plant ? rootOf(plant) : [middle[0], box.min[1], middle[2]];
    const foot = new THREE.Vector3(...cmVecToM([across, height, forward])).project(camera);
    const footPointer = new THREE.Vector2(foot.x, foot.y);
    const hold = footPointer.clone().sub(toPointer(gl.domElement, clientX, clientY));
    if (plant) {
      // A plant goes exactly where its base is pointed: on stone or wood, or else in the ground.
      const hosts = document.objects.filter(
        (o) => o.visible && o.id !== plant.id && o.category !== 'plants',
      );
      const hostIds = hosts.map((o) => o.id);
      let to = plant.attachedTo ?? GROUND;
      let point: Vec3 = [across, height, forward];
      apply = () => void editor.attach(plant.id, to, point, turn);
      follow = (x, y) => {
        const pointer = toPointer(gl.domElement, x, y).add(hold);
        const surface = surfaceUnder(pointer, get(), hostIds);
        const ground = surface ? null : placeUnder(pointer, get(), []);
        if (surface) [to, point] = [surface.id, surface.point];
        else if (ground)
          [to, point] = [GROUND, [ground.across ?? across, height, ground.forward ?? forward]];
        apply();
      };
      return;
    }
    const start = placeUnder(footPointer, get(), others);
    // The foot may be hidden behind another piece or standing on one. Begin from where it is.
    const offset = {
      across: start ? across - (start.across ?? across) : 0,
      forward: start ? forward - (start.forward ?? forward) : 0,
    };
    let from: { x: number; y: number } | null = { x: clientX, y: clientY };

    apply = () => {
      if (moving.length > 1) {
        // A turn that can't fit is not made, but the pieces still follow the pointer.
        if (!editor.transform(ids, { move, turn }) && turn !== 0) editor.transform(ids, { move });
        return;
      }
      const [o] = moving;
      editor.placeObject(o.id, {
        position: o.position.map((v, i) => v + move[i]) as Vec3,
        ...(turn !== 0 && { rotation: turnAboutVertical(o.rotation, turn) }),
      });
    };
    follow = (x, y) => {
      const at = placeUnder(toPointer(gl.domElement, x, y).add(hold), get(), others);
      if (!at) return;
      // Let the starting offset fade over the first stretch, so nothing jumps.
      const travelled = from ? Math.hypot(x - from.x, y - from.y) : Infinity;
      const keep = Math.max(0, 1 - travelled / 120);
      if (keep === 0) from = null;
      const isSmall = Math.hypot(offset.across, offset.forward) < 3;
      const share = isSmall ? 1 : keep;
      move = [
        at.across === null ? 0 : at.across + offset.across * share - across,
        0,
        at.forward === null ? 0 : at.forward + offset.forward * share - forward,
      ];
      apply();
    };
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    if (!follow) {
      if (Math.hypot(e.clientX - clientX, e.clientY - clientY) < DRAG_THRESHOLD) return;
      begin();
      document.body.style.cursor = 'grabbing';
      gl.domElement.style.cursor = 'grabbing';
    }
    follow?.(e.clientX, e.clientY);
  };
  const turnBy = (degrees: number) => {
    turn += degrees;
    apply();
  };
  const onWheel = (e: WheelEvent) => {
    if (!follow) return;
    e.preventDefault();
    e.stopPropagation();
    // A mouse wheel clicks round in steps; a trackpad turns smoothly.
    turnBy(Math.max(-TURN_STEP, Math.min(TURN_STEP, (e.deltaY || e.deltaX) * 0.15)));
  };
  const onKey = (e: KeyboardEvent) => {
    // Other shortcuts would change the design in the middle of the drag.
    e.preventDefault();
    e.stopPropagation();
    if (!follow) return;
    if (e.key === ',' || e.key === '<') turnBy(-TURN_STEP);
    if (e.key === '.' || e.key === '>') turnBy(TURN_STEP);
    if (e.key === 'Escape') finish(false);
  };
  const finish = (keep: boolean) => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('blur', onCancel);
    window.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('keydown', onKey, true);
    document.body.style.cursor = '';
    gl.domElement.style.cursor = '';
    if (controls) controls.enabled = true;
    if (!follow) return;
    if (keep) editor.endGesture();
    else editor.cancelGesture();
    onRelease();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === pointerId) finish(true);
  };
  const onCancel = () => finish(false);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
  window.addEventListener('blur', onCancel);
  window.addEventListener('wheel', onWheel, { capture: true, passive: false });
  window.addEventListener('keydown', onKey, true);
}
