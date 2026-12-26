import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getShapeGeometry } from '@/assets/shapes';
import { extentsOf } from '@/engine/objects/objects';
import type { SceneObject } from '@/types/design';
import { CM, cmVecToM, degVecToRad } from '@/utils/units';

/** Shared by every object: colour comes from the shape's own vertex colours. */
const surface = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  side: THREE.DoubleSide,
});

type Props = {
  object: SceneObject;
  onSelect?: (id: string) => void;
  /** Receives the group that carries this object's transform. */
  groupRef?: (group: THREE.Group | null) => void;
};

export function SceneObjectMesh({ object, onSelect, groupRef }: Props) {
  return (
    <group
      ref={groupRef}
      position={cmVecToM(object.position)}
      rotation={degVecToRad(object.rotation)}
      scale={object.scale}
      onClick={
        onSelect &&
        ((event) => {
          event.stopPropagation();
          onSelect(object.id);
        })
      }
    >
      <mesh
        geometry={getShapeGeometry(object.assetId, object.dimensions)}
        material={surface}
        scale={CM}
        castShadow
        receiveShadow
        // Geometry and material are shared, so unmounting one copy must not free them.
        dispose={null}
      />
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
