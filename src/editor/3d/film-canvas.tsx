'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import type * as THREE from 'three';
import { cameraAt, momentAt, type Shot } from '@/engine/film/shots';
import type { Aquarium, DesignDocument } from '@/types/design';
import { cmToM, cmVecToM } from '@/utils/units';
import { createLens } from './film-lens';
import { current } from './leaf-light';
import { Lighting } from './lighting';
import { SceneObjectMesh } from './scene-object';
import { Tank } from './tank';

type Props = {
  design: DesignDocument;
  shots: Shot[];
  playing: boolean;
  /** Seconds into the film. Held outside, so that the controls can move it. */
  clockRef: RefObject<number>;
  onShot: (index: number) => void;
};

function Camera({
  tank,
  shots,
  playing,
  clockRef,
  onShot,
}: Omit<Props, 'design'> & { tank: Aquarium }) {
  const lens = useRef<ReturnType<typeof createLens> | null>(null);
  const shown = useRef(-1);
  useEffect(
    () => () => {
      lens.current?.dispose();
      lens.current = null;
      // The editor draws the same leaves, and there they stay still.
      current.strength.value = 0;
    },
    [],
  );
  // A priority above 0 takes over drawing from React Three Fiber.
  useFrame((state, delta) => {
    // A slow first frame shouldn't skip the opening.
    if (playing) clockRef.current += Math.min(delta, 0.05);
    const { index, share, light } = momentAt(shots, clockRef.current);
    // Nothing that casts a shadow moves, so they are drawn at the start and then once at each cut,
    // in case a model has arrived since.
    state.gl.shadowMap.autoUpdate = clockRef.current < 1;
    if (index !== shown.current) state.gl.shadowMap.needsUpdate = true;
    if (index !== shown.current) {
      shown.current = index;
      onShot(index);
    }
    const { eye, look, frame, focus } = cameraAt(shots[index], share, tank);
    const camera = state.camera as THREE.PerspectiveCamera;
    camera.position.set(...cmVecToM(eye));
    camera.lookAt(...cmVecToM(look));
    // Fit the wanted width and height, whatever the shape of the screen.
    const tall = Math.max(frame[1], frame[0] / (state.size.width / state.size.height));
    const distance = Math.hypot(...eye.map((v, i) => v - look[i]));
    camera.fov = (Math.atan(tall / 2 / distance) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    current.time.value = clockRef.current;
    current.strength.value = 1;
    lens.current ??= createLens();
    lens.current.render(state.gl, state.scene, camera, {
      focus: cmToM(focus),
      opening: cmToM(shots[index].opening),
      light,
    });
  }, 1);
  return null;
}

/** Plays a film of the design. Nothing in it can be picked or moved. */
export function FilmCanvas({ design, ...film }: Props) {
  return (
    <Canvas
      shadows="percentage"
      frameloop={film.playing ? 'always' : 'demand'}
      dpr={[1, 1.25]}
      camera={{ near: 0.02, far: 12 }}
    >
      <color attach="background" args={['#0c1210']} />
      <Lighting aquarium={design.aquarium} />
      <Tank aquarium={design.aquarium} />
      {design.objects
        .filter((o) => o.visible)
        .map((o) => (
          <SceneObjectMesh key={o.id} object={o} />
        ))}
      <Camera tank={design.aquarium} {...film} />
    </Canvas>
  );
}
