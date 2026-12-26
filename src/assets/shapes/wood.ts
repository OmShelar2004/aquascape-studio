import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise3, seededRandom } from './noise';

/** Sweeps a tapering, slightly knotted tube along a curve. */
function branch(points: THREE.Vector3[], startRadius: number, endRadius: number, seed: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  const steps = 26;
  const sides = 9;
  const geometry = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const pale = new THREE.Color('#a9794e');
  const deep = new THREE.Color('#4f3322');
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = Math.floor(i / (sides + 1)) / steps;
    curve.getPointAt(t, centre);
    v.fromBufferAttribute(position, i).sub(centre);
    const n = noise3(v.x * 1.6 + t * 9, v.y * 1.6, v.z * 1.6 + seed, seed);
    const taper = startRadius + (endRadius - startRadius) * t ** 0.8;
    v.multiplyScalar(taper * (1 + 0.28 * n)).add(centre);
    position.setXYZ(i, v.x, v.y, v.z);
    color
      .copy(deep)
      .lerp(pale, 0.5 + 0.5 * n)
      .toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildSpiderWood(seed: number): THREE.BufferGeometry {
  const random = seededRandom(seed);
  const parts: THREE.BufferGeometry[] = [];
  const grow = (
    from: THREE.Vector3,
    heading: THREE.Vector3,
    length: number,
    radius: number,
    depth: number,
  ) => {
    const points = [from.clone()];
    const direction = heading.clone().normalize();
    const at = from.clone();
    for (let i = 0; i < 4; i++) {
      direction
        .add(
          new THREE.Vector3(random() - 0.5, (random() - 0.45) * 0.7, random() - 0.5).multiplyScalar(
            0.75,
          ),
        )
        .normalize();
      at.addScaledVector(direction, length / 4);
      points.push(at.clone());
    }
    parts.push(branch(points, radius, radius * 0.22, Math.floor(random() * 1e6)));
    if (depth === 0) return;
    for (let i = 0; i < 2; i++) {
      const joint = points[1 + Math.floor(random() * 3)];
      const split = direction
        .clone()
        .add(new THREE.Vector3(random() - 0.5, random() * 0.6, random() - 0.5).multiplyScalar(1.8));
      grow(joint, split, length * 0.58, radius * 0.5, depth - 1);
    }
  };
  const arms = 7;
  for (let i = 0; i < arms; i++) {
    const angle = (i / arms) * Math.PI * 2 + random() * 0.5;
    const rise = 0.15 + random() * 0.85;
    grow(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle), rise, Math.sin(angle)),
      9 + random() * 5,
      1.25,
      2,
    );
  }
  return mergeGeometries(parts);
}
