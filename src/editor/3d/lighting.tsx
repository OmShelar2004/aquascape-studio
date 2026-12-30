import { Environment, Lightformer } from '@react-three/drei';
import type { Aquarium } from '@/types/design';
import { cmToM } from '@/utils/units';

/** The lamp over the tank and the soft light of the room. */
export function Lighting({ aquarium }: { aquarium: Aquarium }) {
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
        shadow-radius={2.5}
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
