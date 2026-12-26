import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, noise3, seededRandom } from './noise';

export type RockStyle = {
  seed: number;
  base: string;
  dark: string;
  light: string;
  /** Number of hollows and how deep they cut, as a fraction of the radius. */
  pits: number;
  pitDepth: number;
  /** Strength of sharp ridges and of horizontal layering. */
  ridges: number;
  layers: number;
};

export function buildRock(style: RockStyle): THREE.BufferGeometry {
  const sphere = new THREE.IcosahedronGeometry(1, 22);
  sphere.deleteAttribute('uv');
  sphere.deleteAttribute('normal');
  const geometry = mergeVertices(sphere, 1e-4);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const random = seededRandom(style.seed);
  const v = new THREE.Vector3();

  const pits = Array.from({ length: style.pits }, () => ({
    direction: new THREE.Vector3(
      random() * 2 - 1,
      random() * 1.7 - 0.7,
      random() * 2 - 1,
    ).normalize(),
    radius: 0.09 + random() ** 2 * 0.24,
  }));
  // A few flat cuts give the silhouette broken faces instead of a lumpy ball.
  const cuts = Array.from({ length: 9 }, () => ({
    direction: new THREE.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize(),
    distance: 0.66 + random() * 0.24,
  }));

  const base = new THREE.Color(style.base);
  const dark = new THREE.Color(style.dark);
  const light = new THREE.Color(style.light);
  const color = new THREE.Color();

  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const d = v.clone();
    let radius = 1 + 0.42 * fbm(d.x * 1.4, d.y * 1.4, d.z * 1.4, style.seed);
    for (const cut of cuts) {
      const along = d.dot(cut.direction);
      if (along > 0.05) radius = Math.min(radius, cut.distance / along);
    }
    const ridge = 1 - Math.abs(noise3(d.x * 3.2, d.y * 5.5, d.z * 3.2, style.seed + 7));
    radius += style.ridges * (ridge ** 3 - 0.35);
    radius += style.layers * Math.sin(d.y * 17 + 3 * noise3(d.x * 2, d.y * 2, d.z * 2, style.seed));
    radius += 0.05 * fbm(d.x * 7, d.y * 7, d.z * 7, style.seed + 31, 3);

    let hollow = 0;
    for (const pit of pits) {
      const distance = Math.acos(Math.min(1, d.dot(pit.direction)));
      if (distance < pit.radius) {
        const t = 1 - (distance / pit.radius) ** 2;
        hollow = Math.max(hollow, t * (0.5 + pit.radius * 2.4));
      }
    }
    radius -= hollow * style.pitDepth;
    v.multiplyScalar(radius);
    position.setXYZ(i, v.x, v.y, v.z);

    const grain = fbm(d.x * 5, d.y * 9, d.z * 5, style.seed + 53, 3);
    color.copy(base).lerp(light, Math.max(0, Math.min(1, 0.35 + grain + style.ridges * ridge)));
    color.lerp(dark, Math.min(1, hollow * 1.1 + Math.max(0, -grain) * 0.9));
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
