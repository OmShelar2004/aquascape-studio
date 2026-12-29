import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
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
  // Numbers, not the size object: that is replaced on every redraw even when nothing has changed.
  const across = useThree((s) => s.size.width);
  const down = useThree((s) => s.size.height);
  const get = useThree((s) => s.get);
  const { length, width, height } = aquarium;

  /** What the camera was last framed for, and whether it has been moved by hand since. */
  const framed = useRef<unknown[]>([]);
  const isMoved = useRef(false);

  // The controls stop asking for frames while still gliding by up to a millimetre each. What was
  // left would be let out by the next redraw, so that selecting something nudged the view.
  const lastPosition = useRef(new THREE.Vector3());
  useFrame((state) => {
    const { position } = state.camera;
    if (position.distanceToSquared(lastPosition.current) > 1e-12) state.invalidate();
    lastPosition.current.copy(position);
  });

  useEffect(() => {
    if (!controls) return;
    const onStart = () => {
      isMoved.current = true;
    };
    controls.addEventListener('start', onStart);
    return () => controls.removeEventListener('start', onStart);
  }, [controls]);

  useEffect(() => {
    const wanted = [camera, controls, view, viewRequest, length, width, height];
    const isResize = wanted.every((v, i) => v === framed.current[i]);
    // Resizing the window shouldn't lose a view someone has chosen.
    if (isResize && isMoved.current) return;
    framed.current = wanted;
    isMoved.current = false;
    const state = get();
    const cam = state.camera;
    const L = cmToM(length);
    const W = cmToM(width);
    const H = cmToM(height);
    const target = new THREE.Vector3(0, H / 2, 0);

    if (cam instanceof THREE.OrthographicCamera) {
      const [wide, up] = view === 'top' ? [L, W] : view === 'side' ? [W, H] : [L, H];
      cam.position.copy(target);
      if (view === 'top') cam.position.add(new THREE.Vector3(0, 5, 0.0001));
      else if (view === 'side') cam.position.x += 5;
      else cam.position.z += 5;
      cam.zoom = Math.min(
        state.size.width / (wide + MARGIN * 2.4),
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
  }, [camera, controls, across, down, view, viewRequest, length, width, height, get]);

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
