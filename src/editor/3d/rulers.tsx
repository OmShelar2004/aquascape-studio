import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { CameraView } from '@/store/editor-store';
import type { Aquarium } from '@/types/design';
import { CM } from '@/utils/units';

const labels = new Map<string, THREE.CanvasTexture>();
function labelTexture(text: string) {
  const cached = labels.get(text);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const context = canvas.getContext('2d')!;
  context.font = '500 40px "Hanken Grotesk Variable", sans-serif';
  context.fillStyle = '#ece6d8';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, 64, 34);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  labels.set(text, texture);
  return texture;
}

type Mark = { at: THREE.Vector3Tuple; text: string };

/** Centimetre scales along the front, the right side and the front-right corner. */
export function Rulers({ aquarium: a, view }: { aquarium: Aquarium; view: CameraView }) {
  const { geometry, marks } = useMemo(() => {
    const points: number[] = [];
    const found: Mark[] = [];
    const x0 = -a.length / 2;
    const zFront = a.width / 2;
    const xRight = a.length / 2;
    const y = -a.glass + 0.05;
    const every = a.length > 90 ? 20 : 10;
    // Seen level, numbers on the stand would be edge-on, so hang them in front of it instead.
    const level = view === 'front' || view === 'side';
    const labelY = level ? y - 1.8 : y + 1.3;
    const labelOut = level ? 7 : 3.9;
    const tick = (n: number) => (n % 10 === 0 ? 2 : 1);

    for (let n = 0; view !== 'side' && n <= a.length + 1e-6; n += 5) {
      points.push(x0 + n, y, zFront + 0.6, x0 + n, y, zFront + 0.6 + tick(n));
      if (n % every === 0) found.push({ at: [x0 + n, labelY, zFront + labelOut], text: String(n) });
    }
    for (let n = 0; view !== 'front' && n <= a.width + 1e-6; n += 5) {
      points.push(xRight + 0.6, y, zFront - n, xRight + 0.6 + tick(n), y, zFront - n);
      if (n % every === 0 && n > 0)
        found.push({ at: [xRight + labelOut, labelY, zFront - n], text: String(n) });
    }
    for (let n = 5; view !== 'top' && n <= a.height + 1e-6; n += 5) {
      const h = -a.glass + n;
      // Run the marks outwards in whichever direction this view shows.
      const mark = (out: number): THREE.Vector3Tuple =>
        view === 'side' ? [xRight, h, zFront + out] : [xRight + out, h, zFront];
      points.push(...mark(0.4), ...mark(0.4 + tick(n)));
      if (n % 10 === 0) found.push({ at: mark(4), text: String(n) });
    }
    const lines = new THREE.BufferGeometry();
    lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return { geometry: lines, marks: found };
  }, [a.length, a.width, a.height, a.glass, view]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // Keep numbers legible when a long tank is framed from further away.
  const labelSize = Math.max(0.8, Math.min(2, Math.max(a.length, a.width) / 60));

  return (
    <group scale={CM}>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial color="#cbbf9f" transparent opacity={0.75} />
      </lineSegments>
      {marks.map(({ at, text }) => (
        <sprite
          key={at.join()}
          position={at}
          scale={[4.6 * labelSize, 2.3 * labelSize, 1]}
          renderOrder={5}
        >
          <spriteMaterial map={labelTexture(text)} transparent opacity={0.85} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}
