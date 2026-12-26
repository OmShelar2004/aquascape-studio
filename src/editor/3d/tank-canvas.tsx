'use client';
import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useRef, useState } from 'react';
import type * as THREE from 'three';
import type { CameraView } from '@/store/editor-store';
import type { Aquarium, DesignDocument } from '@/types/design';
import { cmToM } from '@/utils/units';
import { CameraRig } from './camera-rig';
import { DropGhost } from './drop-ghost';
import { Gizmo } from './gizmo';
import { Rulers } from './rulers';
import { SceneObjectMesh, SelectionBox } from './scene-object';
import { Tank } from './tank';

function Lighting({ aquarium }: { aquarium: Aquarium }) {
  const reach = cmToM(Math.max(aquarium.length, aquarium.width, aquarium.height)) * 0.85;
  return (
    <>
      <hemisphereLight color="#eef6ea" groundColor="#5a4b38" intensity={1.1} />
      <directionalLight
        key={reach}
        position={[reach * 0.5, reach * 2.4, reach * 0.9]}
        intensity={2.6}
        color="#fff6e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.002}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={reach * 5}
      />
      {/* Built from simple shapes, so no environment image has to be downloaded. */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          position={[0, 4, 1]}
          scale={[6, 1.4, 1]}
          rotation-x={Math.PI / 2}
          intensity={2}
        />
        <Lightformer
          position={[-5, 1.5, 2]}
          scale={[1.2, 4, 1]}
          rotation-y={Math.PI / 2}
          intensity={1}
        />
        <Lightformer position={[4, 1, 5]} scale={[1, 3, 1]} rotation-y={Math.PI} intensity={0.7} />
      </Environment>
    </>
  );
}

type Props = {
  document: DesignDocument;
  view?: CameraView;
  viewRequest?: number;
  selectedId?: string | null;
  /** Omit for a display-only tank that can be turned but not edited or zoomed. */
  onSelect?: (id: string | null) => void;
  rulers?: boolean;
};

export function TankCanvas({
  document: design,
  view = 'perspective',
  viewRequest = 0,
  selectedId = null,
  onSelect,
  rulers = true,
}: Props) {
  const [target, setTarget] = useState<{ id: string; group: THREE.Group } | null>(null);
  const releasedAt = useRef(0);
  const selected = design.objects.find((o) => o.id === selectedId && o.visible);

  return (
    <Canvas
      // A display tank sits in a scrolling page, so leave vertical swipes to the page.
      className={onSelect ? undefined : 'touch-pan-y! [&_*]:touch-pan-y!'}
      shadows="percentage"
      frameloop="demand"
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true }}
      onPointerMissed={(event) => {
        // The click that ends a drag on a handle is not a click on empty space.
        if (event.timeStamp - releasedAt.current > 120) onSelect?.(null);
      }}
    >
      <CameraRig
        aquarium={design.aquarium}
        view={view}
        viewRequest={viewRequest}
        zoomable={onSelect !== undefined}
      />
      <Lighting aquarium={design.aquarium} />
      <Tank aquarium={design.aquarium} />
      {rulers && <Rulers aquarium={design.aquarium} view={view} />}
      {design.objects
        .filter((o) => o.visible)
        .map((object) => (
          <SceneObjectMesh
            key={object.id}
            object={object}
            onSelect={onSelect}
            groupRef={
              object.id === selectedId
                ? (group) => {
                    if (group)
                      setTarget((t) => (t?.group === group ? t : { id: object.id, group }));
                  }
                : undefined
            }
          />
        ))}
      {onSelect && <DropGhost />}
      {onSelect && selected && <SelectionBox object={selected} />}
      {onSelect && selected && !selected.locked && target?.id === selected.id && (
        <Gizmo
          key={selected.id}
          id={selected.id}
          target={target.group}
          onRelease={() => {
            releasedAt.current = performance.now();
          }}
        />
      )}
    </Canvas>
  );
}
