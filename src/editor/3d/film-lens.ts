import * as THREE from 'three';

/** Samples taken for the blur at each point of the picture. */
const TAPS = 40;

/**
 * A camera lens: draws the scene, then blurs what is out of focus by how far it is from the
 * sharp distance. Glass and water don't write depth, so they never count as the thing in focus.
 */
export function createLens() {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const uniforms = {
    picture: { value: target.texture },
    depth: { value: target.depthTexture },
    near: { value: 0.1 },
    far: { value: 10 },
    focus: { value: 1 },
    /** Blur of something infinitely far away, as a share of the picture's height. */
    blur: { value: 0 },
    aspect: { value: 1 },
    light: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`,
    fragmentShader: `
      #include <common>
      #include <packing>
      varying vec2 vUv;
      uniform sampler2D picture, depth;
      uniform float near, far, focus, blur, aspect, light;
      float distanceAt( vec2 at ) { return - perspectiveDepthToViewZ( texture2D( depth, at ).x, near, far ); }
      // Only things very near the lens blur more than those infinitely far away.
      float widest() { return min( 0.045, blur * 1.3 ); }
      float blurAt( float d ) { return min( widest(), blur * abs( d - focus ) / d ); }
      bool isBroken( vec3 c ) { float all = c.r + c.g + c.b; return isnan( all ) || isinf( all ); }
      void main() { float here = distanceAt( vUv );
        float own = blurAt( here );
        // A pixel that isn't a number, from a sliver of a leaf, would be spread around by the blur.
        vec3 sum = texture2D( picture, vUv ).rgb;
        float count = 1.0;
        if ( isBroken( sum ) ) { sum = vec3( 0.0 ); count = 0.001; own = 0.01; }
        // Turning the pattern at each pixel hides its repeats in what looks like film grain.
        float start = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) );
        for ( int i = 1; i < ${TAPS}; i ++ ) {
          float reach = widest() * sqrt( float( i ) / ${TAPS}.0 );
          float turn = start + float( i ) * 2.39996;
          vec2 at = vUv + reach * vec2( cos( turn ) / aspect, sin( turn ) );
          float there = distanceAt( at );
          float size = blurAt( there );
          // Something blurred behind must not spill over something sharp in front of it.
          if ( there > here ) size = min( size, own * 2.0 );
          float share = smoothstep( reach - 0.004, reach + 0.002, size );
          if ( share > 0.0 ) { vec3 colour = texture2D( picture, at ).rgb; if ( isBroken( colour ) ) continue; sum += mix( sum / count, colour, share ); } else sum += sum / count;
          count += 1.0;
        }
        vec2 off = ( vUv - 0.5 ) * vec2( 1.0, 0.85 );
        float corners = 1.0 - 0.9 * smoothstep( 0.1, 0.75, dot( off, off ) * 1.6 );
        vec3 colour = max( sum / count, 0.0 );
        // A little more contrast and colour, as footage is graded.
        colour = max( mix( vec3( luminance( colour ) ), colour, 1.15 ), 0.0 );
        colour = 1.2 * pow( colour, vec3( 1.2 ) );
        gl_FragColor = vec4( colour * corners * light * light, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const triangle = new THREE.BufferGeometry();
  triangle.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  triangle.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const screen = new THREE.Mesh(triangle, material);
  screen.frustumCulled = false;
  const flat = new THREE.Camera();
  const size = new THREE.Vector2();

  return {
    render(
      gl: THREE.WebGLRenderer,
      scene: THREE.Scene,
      camera: THREE.PerspectiveCamera,
      look: { focus: number; opening: number; light: number },
    ) {
      gl.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
      const height = 2 * look.focus * Math.tan((camera.fov * Math.PI) / 360);
      uniforms.near.value = camera.near;
      uniforms.far.value = camera.far;
      uniforms.focus.value = look.focus;
      uniforms.blur.value = look.opening / height / 2;
      uniforms.aspect.value = camera.aspect;
      uniforms.light.value = look.light;
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.render(screen, flat);
    },
    dispose() {
      target.depthTexture?.dispose();
      target.dispose();
      material.dispose();
      triangle.dispose();
    },
  };
}
