import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraView } from '@/store/editor-store';
import type { Aquarium } from '@/types/design';
import { cmToM } from '@/utils/units';

const FOV = 30;
/** Room left around the tank for the rulers, in metres. */
const MARGIN = 0.07;

type Props = { aquarium: Aquarium; view: CameraView; viewRequest: number; zoomable: boolean };

/**
 * Perspective for composing; true orthographic cameras for front, top and side, so distances in
 * those views can be read straight off the rulers.
 */
export function CameraRig({ aquarium, view, viewRequest, zoomable }: Props) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const size = useThree((s) => s.size);
  const get = useThree((s) => s.get);
  const { length, width, height } = aquarium;

  useEffect(() => {
    const state = get();
    const cam = state.camera;
    const L = cmToM(length);
    const W = cmToM(width);
    const H = cmToM(height);
    const target = new THREE.Vector3(0, H / 2, 0);

    if (cam instanceof THREE.OrthographicCamera) {
      const [across, up] = view === 'top' ? [L, W] : view === 'side' ? [W, H] : [L, H];
      cam.position.copy(target);
      if (view === 'top') cam.position.add(new THREE.Vector3(0, 5, 0.0001));
      else if (view === 'side') cam.position.x += 5;
      else cam.position.z += 5;
      cam.zoom = Math.min(
        state.size.width / (across + MARGIN * 2.4),
        state.size.height / (up + MARGIN * 2.8),
      );
    } else if (cam instanceof THREE.PerspectiveCamera) {
      const direction = new THREE.Vector3(0.42, 0.26, 1).normalize();
      const half = THREE.MathUtils.degToRad(FOV / 2);
      const aspect = state.size.width / state.size.height;
      // Fit the silhouette seen from this direction, not a loose bounding sphere.
      const tall = (H + MARGIN) / 2 + W * 0.3 + 0.02;
      const wide = (L * 0.92 + W * 0.42) / 2 + MARGIN;
      const distance = Math.max(tall, wide / aspect) / Math.tan(half) + W / 2;
      cam.position.copy(target).addScaledVector(direction, distance * 1.06);
    }
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    const orbit = state.controls as OrbitControlsImpl | null;
    if (orbit) {
      orbit.target.copy(target);
      orbit.update();
    }
    state.invalidate();
  }, [camera, controls, size, view, viewRequest, length, width, height, get]);

  return (
    <>
      {view === 'perspective' ? (
        <PerspectiveCamera makeDefault fov={FOV} near={0.01} far={40} />
      ) : (
        <OrthographicCamera makeDefault near={0.01} far={20} />
      )}
      <OrbitControls
        makeDefault
        enableRotate={view === 'perspective'}
        enableZoom={zoomable}
        enablePan={zoomable}
        maxPolarAngle={view === 'perspective' ? Math.PI * 0.52 : Math.PI}
        minDistance={0.15}
        maxDistance={12}
      />
    </>
  );
}
