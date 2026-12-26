'use client';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { AssetDefinition } from '@/assets/catalogue';
import { CM } from '@/utils/units';
import { Model } from './model';

export function ModelPreview({ asset }: { asset: AssetDefinition }) {
  const reach = (Math.hypot(...asset.dimensions) * CM) / 2;
  const distance = reach / Math.sin((15 * Math.PI) / 180);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{
        fov: 30,
        near: 0.005,
        far: 20,
        position: [distance * 0.42, distance * 0.3, distance * 0.82],
      }}
    >
      <hemisphereLight color="#eef6ea" groundColor="#5a4b38" intensity={1.6} />
      <directionalLight position={[-2, 3, 2.4]} intensity={3} color="#fff3dd" />
      <directionalLight position={[3, 1.5, -2]} intensity={1.2} color="#cfe6e0" />
      <Model assetId={asset.id} dimensions={asset.dimensions} />
      <OrbitControls enablePan={false} minDistance={reach * 1.6} maxDistance={distance * 1.3} />
    </Canvas>
  );
}
