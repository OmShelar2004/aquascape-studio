import { Document, Logger, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { meshopt, prune, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';
import type { AssetSource } from '../../src/assets/catalogue.ts';
import type { Surface } from './surface.ts';

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

export const readGlb = async (path: string) => {
  await MeshoptDecoder.ready;
  return io.read(path);
};

/** Writes a surface as a compressed GLB in metres, with a full and a reduced level of detail. */
export async function writeGlb(
  path: string,
  name: string,
  surface: Surface,
  source: AssetSource,
  triangles: [number, number],
) {
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const document = new Document();
  document.setLogger(new Logger(Logger.Verbosity.ERROR));
  Object.assign(document.getRoot().getAsset(), {
    generator: 'aquascape-studio scripts/assets',
    copyright: `${source.author}. ${source.licence}.`,
    extras: { method: source.method },
  });
  const buffer = document.createBuffer();
  const material = document
    .createMaterial(name)
    .setRoughnessFactor(surface.roughness)
    .setMetallicFactor(0)
    .setDoubleSided(surface.doubleSided ?? false);
  document.createExtension(EXTTextureWebP).setRequired(true);
  const image = async (map: NonNullable<Surface['albedo']>, label: string, quality: number) =>
    document
      .createTexture(label)
      .setMimeType('image/webp')
      .setImage(
        await sharp(map.data, {
          raw: { width: map.width, height: map.height, channels: map.channels ?? 3 },
        })
          .webp({ quality, effort: 6 })
          .toBuffer(),
      );
  if (surface.albedo) material.setBaseColorTexture(await image(surface.albedo, 'colour', 80));
  if (surface.normalMap) material.setNormalTexture(await image(surface.normalMap, 'normal', 82));
  if (surface.cutout) material.setAlphaMode('MASK').setAlphaCutoff(0.5);
  const wrap = surface.tiled ? 10497 : 33071;
  for (const info of [material.getBaseColorTextureInfo(), material.getNormalTextureInfo()])
    info?.setWrapS(wrap).setWrapT(wrap);

  const accessor = (
    type: 'VEC2' | 'VEC3' | 'SCALAR',
    array: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
  ) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const metres = surface.positions.map((v) => v / 100);
  const build = (): Primitive => {
    const primitive = document
      .createPrimitive()
      .setMaterial(material)
      .setIndices(accessor('SCALAR', surface.indices.slice()))
      .setAttribute('POSITION', accessor('VEC3', metres.slice()))
      .setAttribute('NORMAL', accessor('VEC3', surface.normals.slice()));
    if (surface.uvs) primitive.setAttribute('TEXCOORD_0', accessor('VEC2', surface.uvs.slice()));
    if (surface.colors) primitive.setAttribute('COLOR_0', accessor('VEC3', surface.colors.slice()));
    return primitive;
  };
  const scene = document.createScene(name);
  const total = surface.indices.length / 3;
  triangles.forEach((wanted, level) => {
    const primitive = build();
    weldPrimitive(primitive);
    if (wanted < total)
      simplifyPrimitive(primitive, {
        simplifier: MeshoptSimplifier,
        ratio: wanted / total,
        error: level ? 0.03 : 0.004,
      });
    scene.addChild(
      document
        .createNode(`LOD${level}`)
        .setMesh(document.createMesh(`LOD${level}`).addPrimitive(primitive)),
    );
  });
  await document.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(path, document);
}

/** Corner points of a model's outer shape, in centimetres, read back from the file itself. */
export async function measureGlb(path: string) {
  const document = await readGlb(path);
  const levels: Record<string, number> = {};
  const points: number[] = [];
  const v = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    matrix.fromArray(node.getWorldMatrix());
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute('POSITION')!;
      const count = (primitive.getIndices()?.getCount() ?? position.getCount()) / 3;
      levels[node.getName()] = (levels[node.getName()] ?? 0) + count;
      // Reduced levels sit inside the full one, so only the full one is measured.
      if (/^LOD[1-9]/.test(node.getName())) continue;
      for (let i = 0; i < position.getCount(); i++) {
        v.fromArray(position.getElement(i, [])).applyMatrix4(matrix).multiplyScalar(100);
        points.push(v.x, v.y, v.z);
      }
    }
  }
  return { points, levels, outline: outlineOf(points) };
}

/** The points that stick out furthest in evenly spread directions. */
function outlineOf(points: number[]) {
  const sphere = new THREE.IcosahedronGeometry(1, 13).attributes.position.array;
  const size = new THREE.Box3().setFromArray(points).getSize(new THREE.Vector3()).toArray();
  const seen = new Set<string>();
  const chosen = new Set<number>();
  for (let d = 0; d < sphere.length; d += 3) {
    const key = [0, 1, 2].map((a) => sphere[d + a].toFixed(4)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    // Flat or long shapes need their directions squeezed the same way, or thin edges get missed.
    for (const squeeze of [false, true]) {
      const [x, y, z] = [0, 1, 2].map((a) => (squeeze ? sphere[d + a] / size[a] : sphere[d + a]));
      let best = -Infinity;
      let at = 0;
      for (let i = 0; i < points.length; i += 3) {
        const reach = points[i] * x + points[i + 1] * y + points[i + 2] * z;
        if (reach > best) [best, at] = [reach, i];
      }
      chosen.add(at);
    }
  }
  return [...chosen].flatMap((i) =>
    [points[i], points[i + 1], points[i + 2]].map((n) => Number(n.toFixed(2))),
  );
}
