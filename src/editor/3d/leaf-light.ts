import * as THREE from 'three';

/** Water moving past the leaves. Still in the editor, where pieces have to be placed exactly. */
export const current = { time: { value: 0 }, strength: { value: 0 } };

/**
 * Lets light through leaves. Without it, a leaf seen from its shaded side is almost black, as if
 * cut from card. Light arriving on the far side comes out softer and more saturated.
 */
export function letLightThrough(root: THREE.Object3D) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const material: unknown = node.material;
    // Copies share one material, which only needs this once.
    if (!(material instanceof THREE.MeshStandardMaterial) || material.userData.isLeaf) return;
    material.userData.isLeaf = true;
    // Smooths the cut edges of moss, which would otherwise shimmer.
    material.alphaToCoverage = material.alphaTest > 0;
    node.geometry.computeBoundingBox();
    const { min, max } = node.geometry.boundingBox!;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.time = current.time;
      shader.uniforms.strength = current.strength;
      shader.uniforms.reach = { value: new THREE.Vector2(min.y, max.y - min.y) };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float time, strength;
          uniform vec2 reach;`,
        )
        // Only what is seen moves. Shadows are looked up where the leaf was, or they would flicker.
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          if ( strength > 0.0 ) {
            vec3 place = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
            float up = clamp( ( position.y - reach.x ) / reach.y, 0.0, 1.0 );
            float tall = length( modelMatrix[ 1 ].xyz ) * reach.y;
            float slow = sin( time * 0.9 - place.x * 9.0 + place.z * 5.0 );
            float quick = sin( time * 1.9 + place.x * 31.0 + place.y * 14.0 + place.z * 23.0 );
            vec3 push = vec3( slow + 0.35 * quick, 0.0, 0.5 * quick ) * up * up * tall * 0.035 * strength;
            mvPosition += viewMatrix * vec4( push, 0.0 );
            gl_Position = projectionMatrix * mvPosition;
          }`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <lights_physical_pars_fragment>',
          `${THREE.ShaderChunk.lights_physical_pars_fragment.replace(
            'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
            `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
            float through = saturate( 0.25 - 0.75 * dot( geometryNormal, directLight.direction ) );
            reflectedLight.directDiffuse += 0.6 * through * directLight.color * BRDF_Lambert( throughLeaf( material.diffuseContribution ) );`,
          )}`,
        )
        .replace(
          '#include <common>',
          `#include <common>
          vec3 throughLeaf( vec3 colour ) {
            float most = max( max( colour.r, colour.g ), max( colour.b, 0.001 ) );
            return colour * mix( vec3( 1.0 ), sqrt( colour / most ), 0.6 ) * 1.2;
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          #if NUM_HEMI_LIGHTS > 0
            reflectedLight.indirectDiffuse += 0.4 * getHemisphereLightIrradiance( hemisphereLights[ 0 ], - geometryNormal ) * BRDF_Lambert( throughLeaf( material.diffuseContribution ) );
          #endif`,
        );
    };
    material.customProgramCacheKey = () => 'leaf';
    material.needsUpdate = true;
  });
}
