import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Surface } from './surface.ts';
import { seededRandom } from './noise.ts';

/** A folded, pointed-oval leaf blade on a thin stalk. */
function leaf(length: number, width: number, stalk: number) {
  const rows = 8;
  const columns = 4;
  const blade = new THREE.PlaneGeometry(1, 1, columns, rows);
  const position = blade.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const deep = new THREE.Color('#1f4a26');
  const fresh = new THREE.Color('#5f9440');
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) * 2;
    const t = position.getY(i) + 0.5;
    const outline = Math.sin(Math.PI * Math.min(1, t ** 0.72)) ** 0.75;
    const droop = -0.35 * length * t * t;
    position.setXYZ(
      i,
      across * outline * width * 0.5,
      droop + Math.abs(across) * outline * width * 0.13,
      stalk * 0.55 + t * length,
    );
    color
      .copy(deep)
      .lerp(fresh, 0.25 + 0.5 * Math.abs(across) + 0.2 * t)
      .toArray(colors, i * 3);
  }
  blade.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const stem = new THREE.CylinderGeometry(0.1, 0.14, stalk, 5, 1);
  stem.translate(0, stalk / 2, 0);
  stem.rotateX(0.55);
  stem.translate(0, -stalk * 0.85, 0);
  const stemColors = new Float32Array(stem.attributes.position.count * 3);
  for (let i = 0; i < stemColors.length; i += 3) deep.toArray(stemColors, i);
  stem.setAttribute('color', new THREE.BufferAttribute(stemColors, 3));
  const whole = mergeGeometries([blade, stem]);
  whole.translate(0, stalk * 0.85, 0);
  return whole;
}

export function buildAnubias(seed: number): Surface {
  const random = seededRandom(seed);
  const leaves: THREE.BufferGeometry[] = [];
  const count = 22;
  for (let i = 0; i < count; i++) {
    const ring = i / count;
    const blade = leaf(3.4 + random() * 1.4, 2.3 + random() * 0.8, 2.6 + (1 - ring) * 3.6);
    blade.rotateX(-0.75 * (1 - ring) + (random() - 0.5) * 0.25);
    blade.rotateY(i * 2.399 + random() * 0.4);
    leaves.push(blade);
  }
  const geometry = mergeGeometries(leaves);
  geometry.computeVertexNormals();
  return {
    positions: new Float32Array(geometry.attributes.position.array),
    normals: new Float32Array(geometry.attributes.normal.array),
    colors: new Float32Array(geometry.attributes.color.array),
    indices: new Uint32Array(geometry.index!.array),
    roughness: 0.6,
    doubleSided: true,
  };
}
