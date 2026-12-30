'use client';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { AssetDefinition } from '@/assets/catalogue';
import { thumbnailUrl } from '@/assets/models';
import { attachedAt, goesInGround, GROUND, inGround, isEpiphyte } from '@/engine/objects/attaching';
import { createObject } from '@/engine/objects/objects';
import { addToStack } from '@/engine/objects/stacking';
import { useDragStore } from '@/store/drag-store';
import { useEditorStore } from '@/store/editor-store';

/** Pointer travel, in pixels, that turns a press into a drag. */
const THRESHOLD = 6;
let endedAt = -Infinity;

/** The browser sends a click after a drag that ends on the same card. That is not an "add". */
export const wasJustDragged = () => performance.now() - endedAt < 150;

/**
 * Starts dragging an asset out of the library. Mouse and pen only: on touch the same gesture
 * scrolls the list, so there a tap adds the asset instead.
 */
export function startAssetDrag(event: ReactPointerEvent, asset: AssetDefinition) {
  if (event.pointerType === 'touch' || event.button !== 0) return;
  const { pointerId, clientX, clientY } = event;
  let dragging = false;

  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - clientX, e.clientY - clientY) < THRESHOLD) return;
      dragging = true;
      document.body.style.cursor = 'grabbing';
      void import('@/editor/3d/model').then((m) => m.preloadModel(asset.id));
    }
    e.preventDefault();
    const { document: design } = useEditorStore.getState();
    const at = useDragStore.getState().locate?.(e.clientX, e.clientY, asset.id);
    const created = at && design && createObject(asset.id, design.objects, design.aquarium, at);
    const object =
      at && design && created && isEpiphyte(asset.id)
        ? attachedAt(
            created,
            at.on?.id ?? GROUND,
            at.on?.point ?? [at.across, 0, at.forward],
            design.aquarium,
          )
        : created && goesInGround(created)
          ? inGround(created)
          : created;
    const { stacking } = useEditorStore.getState();
    // Shown where it would come to rest, on top of or beside what is already there.
    const settled =
      design && object && addToStack(object, design.objects, design.aquarium, stacking);
    useDragStore.setState({
      drag: { asset, x: e.clientX, y: e.clientY },
      ghost: settled?.find((o) => o.id === object?.id) ?? null,
    });
  };
  const finish = (place: boolean) => {
    const { ghost } = useDragStore.getState();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('blur', cancel);
    window.removeEventListener('keydown', key, true);
    document.body.style.cursor = '';
    if (!dragging) return;
    endedAt = performance.now();
    useDragStore.setState({ drag: null, ghost: null });
    if (place && ghost) useEditorStore.getState().addObject(ghost);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId === pointerId) finish(true);
  };
  const cancel = () => finish(false);
  const key = (e: KeyboardEvent) => {
    // Other shortcuts would change the design under the object being placed.
    e.stopPropagation();
    e.preventDefault();
    if (e.key === 'Escape') cancel();
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('blur', cancel);
  window.addEventListener('keydown', key, true);
}

/** Picture that follows the pointer until it is over the tank, where the real model takes over. */
export function DragPicture() {
  const drag = useDragStore((s) => s.drag);
  const overTank = useDragStore((s) => s.ghost !== null);
  if (!drag || overTank) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={thumbnailUrl(drag.asset)}
      alt=""
      width={88}
      height={88}
      className="pointer-events-none fixed z-50 -translate-1/2"
      style={{ left: drag.x, top: drag.y }}
    />
  );
}
