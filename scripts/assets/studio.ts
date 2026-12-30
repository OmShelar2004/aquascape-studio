import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { letLightThrough } from '../../src/editor/3d/leaf-light.ts';

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(512, 512, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#f4f7ee', '#6a5a46', 1.7));
const sun = new THREE.DirectionalLight('#fff3dd', 3.4);
sun.position.set(-2, 3, 2.4);
const rim = new THREE.DirectionalLight('#cfe6e0', 1.4);
rim.position.set(3, 1.5, -2);
scene.add(sun, rim);
const camera = new THREE.PerspectiveCamera(26, 1, 0.01, 10);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function photograph(path: string) {
  const { scene: model } = await loader.loadAsync(path);
  model.traverse((o) => {
    if (/^LOD[1-9]/.test(o.name)) o.visible = false;
  });
  if (path.includes('/plants/')) letLightThrough(model);
  scene.add(model);
  // Fit what the camera sees, so long wood and tall stone both fill the picture.
  const direction = new THREE.Vector3(0.5, 0.36, 1).normalize();
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  camera.position
    .copy(direction)
    .multiplyScalar((sphere.radius / Math.sin(THREE.MathUtils.degToRad(13))) * 0.9);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  const image = renderer.domElement.toDataURL('image/png');
  scene.remove(model);
  return image;
}
Object.assign(window, { photograph });
