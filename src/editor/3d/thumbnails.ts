import * as THREE from 'three';
import { assetCatalogue } from '@/assets/catalogue';
import { getShapeGeometry } from '@/assets/shapes';

let pending: Promise<Record<string, string>> | null = null;

/** Pictures of the actual shapes, drawn once per visit with one short-lived renderer. */
export function renderThumbnails(): Promise<Record<string, string>> {
  pending ??= Promise.resolve().then(() => {
    const size = 160;
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(size, size, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#f4f7ee', '#5a4b38', 1.6));
    const sun = new THREE.DirectionalLight('#fff3dd', 3);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 1000);
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    const images: Record<string, string> = {};
    for (const asset of assetCatalogue.filter((a) => a.placeable)) {
      const mesh = new THREE.Mesh(getShapeGeometry(asset.id, asset.dimensions), material);
      scene.add(mesh);
      const reach = mesh.geometry.boundingSphere!.radius;
      camera.position
        .set(0.55, 0.45, 1)
        .normalize()
        .multiplyScalar(reach * 3.7);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      images[asset.id] = renderer.domElement.toDataURL('image/png');
      scene.remove(mesh);
    }
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    return images;
  });
  return pending;
}
