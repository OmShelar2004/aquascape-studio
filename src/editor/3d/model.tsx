import { useGLTF } from '@react-three/drei';
import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { getAsset, type AssetDefinition } from '@/assets/catalogue';
import { modelUrl } from '@/assets/models';
import { reportFailedModel, useModelStatus } from '@/store/model-status';
import type { Vec3 } from '@/types/design';
import { CM } from '@/utils/units';
import { letLightThrough } from './leaf-light';

/** Camera distance in metres beyond which the lighter version is drawn. */
const FAR = 3;

/** Draco is off: its decoder would be fetched from another site. Models use Meshopt instead. */
const useModel = (url: string) => useGLTF(url, false, true);

export function preloadModel(assetId: string) {
  const asset = getAsset(assetId);
  if (asset) useGLTF.preload(modelUrl(asset), false, true);
}

export function retryFailedModels() {
  for (const id of useModelStatus.getState().failed) {
    const asset = getAsset(id);
    if (asset) useGLTF.clear(modelUrl(asset));
  }
  useModelStatus.setState(({ attempt }) => ({ failed: [], attempt: attempt + 1 }));
}

function LoadedModel({ asset }: { asset: AssetDefinition }) {
  const { scene } = useModel(modelUrl(asset));
  const instance = useMemo(() => {
    // Copies the nodes only. Geometry, materials and textures stay shared between all copies.
    const copy = scene.clone();
    copy.traverse((node) => {
      node.castShadow = true;
      node.receiveShadow = true;
    });
    if (asset.category === 'plants') letLightThrough(copy);
    const near = copy.getObjectByName('LOD0');
    const far = copy.getObjectByName('LOD1');
    if (!near || !far) return copy;
    const lod = new THREE.LOD();
    lod.addLevel(near, 0);
    lod.addLevel(far, FAR, 0.1);
    return lod;
  }, [scene, asset.category]);
  return <primitive object={instance} dispose={null} />;
}

/** Outline of the listed size, shown while a model downloads or if it can't be. */
function SizeBox({ dimensions, failed = false }: { dimensions: Vec3; failed?: boolean }) {
  const [x, y, z] = dimensions;
  const edges = useMemo(() => {
    const box = new THREE.BoxGeometry(x * CM, y * CM, z * CM);
    const lines = new THREE.EdgesGeometry(box);
    box.dispose();
    return lines;
  }, [x, y, z]);
  useEffect(() => () => edges.dispose(), [edges]);
  return (
    <group>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={failed ? '#e58f70' : '#ece6d8'} />
      </lineSegments>
      {/* Keeps the object clickable while there is no model to click on. */}
      <mesh>
        <boxGeometry args={[x * CM, y * CM, z * CM]} />
        <meshBasicMaterial
          color={failed ? '#e58f70' : '#ece6d8'}
          transparent
          opacity={0.12}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

class ModelBoundary extends Component<
  { assetId: string; fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    reportFailedModel(this.props.assetId);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** A catalogue model at a given size in centimetres, centred on its origin. */
export function Model({ assetId, dimensions }: { assetId: string; dimensions: Vec3 }) {
  const attempt = useModelStatus((s) => s.attempt);
  const asset = getAsset(assetId);
  if (!asset) return <SizeBox dimensions={dimensions} failed />;
  const scale = dimensions.map((d, i) => d / asset.dimensions[i]) as Vec3;
  return (
    <ModelBoundary
      key={attempt}
      assetId={assetId}
      fallback={<SizeBox dimensions={dimensions} failed />}
    >
      <Suspense fallback={<SizeBox dimensions={dimensions} />}>
        <group scale={scale}>
          <LoadedModel asset={asset} />
        </group>
      </Suspense>
    </ModelBoundary>
  );
}
