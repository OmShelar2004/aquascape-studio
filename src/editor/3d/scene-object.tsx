import { useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { extentsOf } from '@/engine/objects/objects';
import type { SceneObject } from '@/types/design';
import { CM, cmVecToM, degVecToRad } from '@/utils/units';
import { Model } from './model';
import { startPieceDrag } from './piece-drag';

type Props = {
  object: SceneObject;
  onClick?: (event: ThreeEvent<MouseEvent>) => void;
  onDoubleClick?: (event: ThreeEvent<MouseEvent>) => void;
  onPointerDown?: (event: ThreeEvent<PointerEvent>) => void;
  /** Receives the group that carries this object's transform. */
  groupRef?: (group: THREE.Group | null) => void;
};

export function SceneObjectMesh({
  object,
  onClick,
  onDoubleClick,
  onPointerDown,
  groupRef,
}: Props) {
  return (
    <group
      ref={groupRef}
      position={cmVecToM(object.position)}
      rotation={degVecToRad(object.rotation)}
      scale={object.scale}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
      userData={{ pieceId: object.id }}
    >
      <Model assetId={object.assetId} dimensions={object.dimensions} />
    </group>
  );
}

type DraggableProps = Omit<Props, 'onPointerDown'> & { onRelease: () => void };

/** A piece that can be taken hold of anywhere and dragged. */
export function DraggablePiece({ onRelease, ...props }: DraggableProps) {
  const get = useThree((s) => s.get);
  const { id, locked } = props.object;
  const setCursor = (cursor: string) => {
    // While something is being dragged, the drag decides the cursor.
    if (!document.body.style.cursor) get().gl.domElement.style.cursor = cursor;
  };
  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        setCursor(locked ? '' : 'grab');
      }}
      onPointerOut={() => setCursor('')}
    >
      <SceneObjectMesh {...props} onPointerDown={(e) => startPieceDrag(e, id, get, onRelease)} />
    </group>
  );
}

/** Measured outline: the space the object really takes up in the tank. */
export function SelectionBox({ object }: { object: SceneObject }) {
  const geometry = useMemo(() => {
    const { min, max } = extentsOf(object);
    const size = max.map((v, i) => v - min[i]) as THREE.Vector3Tuple;
    const box = new THREE.BoxGeometry(...size);
    box.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [object]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments
      geometry={geometry}
      position={cmVecToM(object.position)}
      scale={CM}
      renderOrder={6}
    >
      <lineBasicMaterial color={object.locked ? '#d2a253' : '#f3efe2'} transparent opacity={0.9} />
    </lineSegments>
  );
}
