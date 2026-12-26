import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { useDragStore } from '@/store/drag-store';
import { mToCm } from '@/utils/units';
import { SceneObjectMesh, SelectionBox } from './scene-object';

const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hit = new THREE.Vector3();
const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Shows what is being dragged from the library, standing where it would land. */
export function DropGhost() {
  const ghost = useDragStore((s) => s.ghost);
  const get = useThree((s) => s.get);

  useEffect(() => {
    useDragStore.setState({
      locate: (x, y) => {
        const { camera, gl } = get();
        const box = gl.domElement.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
        pointer.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
        ray.setFromCamera(pointer, camera);
        const { origin, direction } = ray.ray;
        if (camera instanceof THREE.OrthographicCamera && Math.abs(direction.y) < 0.01) {
          // Seen from the front or side the floor is a line, so only the sideways place is known.
          return Math.abs(direction.z) > 0.5
            ? { across: mToCm(origin.x), forward: 0 }
            : { across: 0, forward: mToCm(origin.z) };
        }
        // Pointing above the horizon means as far back as the tank goes.
        direction.y = Math.min(direction.y, -0.04);
        direction.normalize();
        if (!ray.ray.intersectPlane(floor, hit)) return null;
        return { across: mToCm(hit.x), forward: mToCm(hit.z) };
      },
    });
    return () => useDragStore.setState({ locate: null });
  }, [get]);

  if (!ghost) return null;
  return (
    <>
      <SceneObjectMesh object={ghost} />
      <SelectionBox object={ghost} />
    </>
  );
}
