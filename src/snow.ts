// The snow surface material: soft white Lambert, plus the ski-track map read as a dent with
// ridges (its own normal tilt, so it looks the same near and far) and a cool tint in the grooves.
import * as THREE from 'three';
import type { Tracks } from './tracks';
import { patchSnowGlow } from './night';

/** The snow material for one tile of the track map. */
export function snowMaterial(tracks: Tracks, tile: number): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ color: '#f3f1fc' });
  const target = tracks.targets[tile];
  const tex = target.texture;
  const texel = new THREE.Vector2(1 / target.width, 1 / target.height);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.tracksMap = { value: tex };
    shader.uniforms.tracksTexel = { value: texel };
    shader.uniforms.tracksStrength = { value: 3.6 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTrackUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTrackUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTrackUv;\nuniform sampler2D tracksMap;\nuniform vec2 tracksTexel;\nuniform float tracksStrength;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        // off the track map (out in the wild) the snow is untouched: one read for the tint, no bumps
        bool onTracks = all(greaterThanEqual(vTrackUv, vec2(0.0))) && all(lessThanEqual(vTrackUv, vec2(1.0)));
        float trackH = texture2D(tracksMap, vTrackUv).r;
        diffuseColor.rgb *= mix(vec3(0.80, 0.82, 0.97), vec3(1.0), smoothstep(0.30, 0.5, trackH));
        diffuseColor.rgb *= 1.0 + 0.06 * smoothstep(0.5, 0.62, trackH);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (onTracks) {
          float hL = texture2D(tracksMap, vTrackUv - vec2(tracksTexel.x, 0.0)).r;
          float hR = texture2D(tracksMap, vTrackUv + vec2(tracksTexel.x, 0.0)).r;
          float hD = texture2D(tracksMap, vTrackUv - vec2(0.0, tracksTexel.y)).r;
          float hU = texture2D(tracksMap, vTrackUv + vec2(0.0, tracksTexel.y)).r;
          vec2 g = vec2(hR - hL, hU - hD) * tracksStrength;
          // uv.x runs along world +x, uv.y down the hill (world -z)
          vec3 tilt = vec3(-g.x, 0.0, g.y);
          normal = normalize(normal + (viewMatrix * vec4(tilt, 0.0)).xyz);
        }`);
    // lamp light and the neon ski glow at night
    patchSnowGlow(shader);
  };
  mat.customProgramCacheKey = () => 'snow';
  return mat;
}
