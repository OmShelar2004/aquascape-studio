'use client';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { useRef, useState } from 'react';
import type * as THREE from 'three';
import { useEditorStore, type CameraView } from '@/store/editor-store';
import type { DesignDocument } from '@/types/design';
import { CameraRig } from './camera-rig';
import { DropGhost } from './drop-ghost';
import { Gizmo } from './gizmo';
import { Lighting } from './lighting';
import { NudgeKeys } from './nudge-keys';
import { DRAG_THRESHOLD } from './piece-drag';
import { Rulers } from './rulers';
import { DraggablePiece, SceneObjectMesh, SelectionBox } from './scene-object';
import { SelectionGizmo } from './selection-gizmo';
import { Tank } from './tank';

const NONE: string[] = [];

export type PickHandler = (id: string | null, how: { add: boolean; alone: boolean }) => void;

type Props = {
  document: DesignDocument;
  view?: CameraView;
  viewRequest?: number;
  selectedIds?: string[];
  /** Omit for a display-only tank that can be turned but not edited or zoomed. */
  onPick?: PickHandler;
  rulers?: boolean;
};

export function TankCanvas({
  document: design,
  view = 'perspective',
  viewRequest = 0,
  selectedIds = NONE,
  onPick,
  rulers = true,
}: Props) {
  const [target, setTarget] = useState<{ id: string; group: THREE.Group } | null>(null);
  const releasedAt = useRef(0);
  const handles = useEditorStore((s) => s.tool !== 'grab') && onPick !== undefined;
  const chosen = design.objects.filter((o) => selectedIds.includes(o.id));
  const shown = chosen.filter((o) => o.visible);
  const single = chosen.length === 1 ? shown[0] : undefined;
  const movable = chosen.filter((o) => !o.locked);

  const release = () => {
    releasedAt.current = performance.now();
  };
  // The click that ends a drag on a handle is not a click on what lies behind it.
  const endsDrag = (event: MouseEvent) => event.timeStamp - releasedAt.current <= 120;
  const isAdding = (event: MouseEvent) => event.shiftKey || event.ctrlKey || event.metaKey;
  const pickObject = (id: string, alone: boolean) => (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta > DRAG_THRESHOLD || endsDrag(event.nativeEvent)) return;
    const add = isAdding(event.nativeEvent);
    if (!(alone && add)) onPick?.(id, { add, alone });
  };

  return (
    <Canvas
      // A display tank sits in a scrolling page, so leave vertical swipes to the page.
      className={onPick ? undefined : 'touch-pan-y! [&_*]:touch-pan-y!'}
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true }}
      onPointerMissed={(event) => {
        if (!endsDrag(event)) onPick?.(null, { add: isAdding(event), alone: false });
      }}
    >
      <CameraRig
        aquarium={design.aquarium}
        view={view}
        viewRequest={viewRequest}
        zoomable={onPick !== undefined}
      />
      <Lighting aquarium={design.aquarium} />
      <Tank aquarium={design.aquarium} />
      {rulers && <Rulers aquarium={design.aquarium} view={view} />}
      {design.objects
        .filter((o) => o.visible)
        .map((object) =>
          onPick ? (
            <DraggablePiece
              key={object.id}
              object={object}
              onRelease={release}
              onClick={pickObject(object.id, false)}
              onDoubleClick={pickObject(object.id, true)}
              groupRef={
                object.id === single?.id
                  ? (group) => {
                      if (group)
                        setTarget((t) => (t?.group === group ? t : { id: object.id, group }));
                    }
                  : undefined
              }
            />
          ) : (
            <SceneObjectMesh key={object.id} object={object} />
          ),
        )}
      {onPick && <DropGhost />}
      {onPick && <NudgeKeys />}
      {onPick && shown.map((o) => <SelectionBox key={o.id} object={o} />)}
      {handles && single && !single.locked && target?.id === single.id && (
        <Gizmo key={single.id} id={single.id} target={target.group} onRelease={release} />
      )}
      {handles && chosen.length > 1 && shown.length > 0 && movable.length > 0 && (
        <SelectionGizmo
          key={movable.map((o) => o.id).join()}
          objects={movable}
          onRelease={release}
        />
      )}
    </Canvas>
  );
}
