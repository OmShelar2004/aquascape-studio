import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { backgroundStops, getBackground } from '@/assets/backgrounds';
import { maxWater } from '@/engine/aquarium/aquarium';
import type { Aquarium } from '@/types/design';
import { cmToM } from '@/utils/units';
import { SubstrateMesh } from './substrate';

const STAND_MARGIN = 0.05;
const STAND_HEIGHT = 0.03;

function Panel({ position, size }: { position: THREE.Vector3Tuple; size: THREE.Vector3Tuple }) {
  return (
    <mesh position={position} renderOrder={3}>
      <boxGeometry args={size} />
      <meshPhysicalMaterial
        color="#d5ebe2"
        transparent
        opacity={0.1}
        roughness={0.04}
        metalness={0}
        envMapIntensity={1.6}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Lit film on the back glass. Single-sided, so the tank stays open when seen from behind. */
function Backdrop({
  id,
  width,
  height,
  z,
}: {
  id?: string;
  width: number;
  height: number;
  z: number;
}) {
  const { colours } = getBackground(id);
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 256;
    const context = canvas.getContext('2d')!;
    const gradient = context.createLinearGradient(0, 0, 0, 256);
    colours.forEach((colour, i) => gradient.addColorStop(backgroundStops[i], colour));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 4, 256);
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }, [colours]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, height / 2, z]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

export function Tank({ aquarium }: { aquarium: Aquarium }) {
  const L = cmToM(aquarium.length);
  const W = cmToM(aquarium.width);
  const g = cmToM(aquarium.glass);
  const inner = cmToM(maxWater(aquarium));
  const water = cmToM(aquarium.water);
  const innerL = L - 2 * g;
  const innerW = W - 2 * g;

  const edges = useMemo(() => {
    const box = new THREE.BoxGeometry(L, inner + g, W);
    const lines = new THREE.EdgesGeometry(box);
    box.dispose();
    return lines;
  }, [L, W, inner, g]);
  useEffect(() => () => edges.dispose(), [edges]);

  return (
    <group>
      <mesh position={[0, -g - STAND_HEIGHT / 2, 0]} receiveShadow>
        <boxGeometry args={[L + STAND_MARGIN * 2, STAND_HEIGHT, W + STAND_MARGIN * 2]} />
        <meshStandardMaterial color="#3a322a" roughness={0.75} />
      </mesh>

      <mesh position={[0, -g / 2, 0]} receiveShadow>
        <boxGeometry args={[innerL, g, innerW]} />
        <meshStandardMaterial color={aquarium.substrate ? '#4d5f58' : '#8d8472'} roughness={1} />
      </mesh>

      <SubstrateMesh aquarium={aquarium} />

      <Backdrop id={aquarium.background} width={innerL} height={inner} z={-innerW / 2 + 0.0005} />

      <Panel position={[0, (inner - g) / 2, W / 2 - g / 2]} size={[L, inner + g, g]} />
      <Panel position={[0, (inner - g) / 2, -W / 2 + g / 2]} size={[L, inner + g, g]} />
      <Panel position={[L / 2 - g / 2, (inner - g) / 2, 0]} size={[g, inner + g, innerW]} />
      <Panel position={[-L / 2 + g / 2, (inner - g) / 2, 0]} size={[g, inner + g, innerW]} />
      <lineSegments geometry={edges} position={[0, (inner - g) / 2, 0]} renderOrder={4}>
        <lineBasicMaterial color="#e4f3ea" transparent opacity={0.55} />
      </lineSegments>

      {water > 0 && (
        <>
          <mesh position={[0, water / 2, 0]} renderOrder={1}>
            <boxGeometry args={[innerL - 0.001, water, innerW - 0.001]} />
            <meshBasicMaterial color="#3f8d86" transparent opacity={0.13} depthWrite={false} />
          </mesh>
          <mesh position={[0, water, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
            <planeGeometry args={[innerL - 0.001, innerW - 0.001]} />
            <meshPhysicalMaterial
              color="#bfe3da"
              transparent
              opacity={0.24}
              roughness={0.08}
              envMapIntensity={1.4}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

export const standExtent = STAND_MARGIN;
