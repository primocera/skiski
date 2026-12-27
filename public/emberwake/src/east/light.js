// One lighting model for the whole valley: sun or moon with shadows, sky light, and warm pools baked from every flame.
import * as THREE from 'three';
import { X0, Z0, W, H, GW, GH, WL, fires, walls, clamp, smooth } from './map.js';
import { shade, LZ } from './lakemap.js';
import { noiseTexture, layers } from './tex.js';
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uFire: { value: 0.4 }, uHero: { value: new THREE.Vector3() }, uMask: { value: null }, uGlow: { value: null }, uNoise: { value: null }, uLay: { value: null },
  uDyn: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, -99, 0, 1)) }, uDynC: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Color(0, 0, 0)) }, uFade: { value: 1 }, uIn: { value: 0 }, uWet: { value: 0 },
};
const LW = W * 2, LH = H * 2; // baked at 2 samples a metre
export function bakeLight(map) {
  U.uNoise.value = noiseTexture(); U.uLay.value = layers();
  const n = GW * GH, M = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { M[i * 4] = clamp((map.water[i] + 3) / 6) * 255; M[i * 4 + 1] = map.path[i] * 255; M[i * 4 + 2] = map.pave[i] * 255; const z = Z0 + (i / GW | 0) / 4; M[i * 4 + 3] = (0.38 + 0.62 * smooth(-0.1, 1.15, map.solidD[i])) * (z > LZ ? shade(X0 + i % GW / 4, z) : 1) * 255; }
  const mt = new THREE.DataTexture(M, GW, GH); mt.magFilter = mt.minFilter = THREE.LinearFilter; mt.needsUpdate = true; U.uMask.value = mt;
  const B = new Float32Array(LW * LH * 4);
  // walls stop light: a tall wall between a flame and a spot leaves it dark
  const segs = walls.filter(w => w.h > 1.6).map(w => ({ ax: w.x - Math.cos(w.ry) * w.l / 2, az: w.z + Math.sin(w.ry) * w.l / 2, bx: w.x + Math.cos(w.ry) * w.l / 2, bz: w.z - Math.sin(w.ry) * w.l / 2, x: w.x, z: w.z, R: w.l / 2 + 9 }));
  const cross = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a);
  for (const f of fires) {
    const near = segs.filter(s => Math.hypot(s.x - f.x, s.z - f.z) < s.R), R = f.r, fy = map.heightAt(f.x, f.z) + f.y;
    for (let j = Math.max(0, (f.z - R - Z0) * 2 | 0); j <= Math.min(LH - 1, (f.z + R - Z0) * 2 | 0); j++) for (let k = Math.max(0, (f.x - R - X0) * 2 | 0); k <= Math.min(LW - 1, (f.x + R - X0) * 2 | 0); k++) {
      const x = X0 + (k + 0.5) / 2, z = Z0 + (j + 0.5) / 2, d = Math.hypot(x - f.x, z - f.z); if (d > R) continue;
      let v = f.k * (1 - d / R) ** 2 * (1.25 / (0.55 + d * 0.32)); const gy = map.heightAt(x, z); v *= smooth(4.4, 1.2, Math.abs(gy + 0.4 - fy));
      for (const s of near) if (cross(s.ax, s.az, s.bx, s.bz, x, z) * cross(s.ax, s.az, s.bx, s.bz, f.x, f.z) < 0 && cross(x, z, f.x, f.z, s.ax, s.az) * cross(x, z, f.x, f.z, s.bx, s.bz) < 0) { v *= 0.08; break; }
      const i = (j * LW + k) * 4; B[i] += v; B[i + 1] += v * fy; B[i + 2] = Math.max(B[i + 2], v); B[i + 3] = 1;
    }
  }
  const O = new Uint16Array(LW * LH * 4), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < LW * LH; i++) { const v = B[i * 4]; O[i * 4] = hf(v); O[i * 4 + 1] = hf(v > 1e-3 ? B[i * 4 + 1] / v : 0); O[i * 4 + 2] = hf(B[i * 4 + 2]); O[i * 4 + 3] = hf(1); }
  const g = new THREE.DataTexture(O, LW, LH, THREE.RGBAFormat, THREE.HalfFloatType); g.magFilter = g.minFilter = THREE.LinearFilter; g.needsUpdate = true; U.uGlow.value = g;
}
export const GLSL = /* glsl */`
uniform float uTime, uNight, uFire, uFade, uIn; uniform vec3 uHero; uniform sampler2D uMask, uGlow, uNoise; uniform vec4 uDyn[6]; uniform vec3 uDynC[6];
varying vec3 vW;
vec2 mapUv(vec2 p) { return (p - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${W.toFixed(1)}, ${H.toFixed(1)}); }
vec2 maskUv(vec2 p) { return (mapUv(p) * vec2(${(GW - 1).toFixed(1)}, ${(GH - 1).toFixed(1)}) + .5) / vec2(${GW.toFixed(1)}, ${GH.toFixed(1)}); }
vec3 fireLight(vec3 p, vec3 n, float wrap) {
  vec2 uv = mapUv(p.xz); vec4 g = textureLod(uGlow, uv, 0.); vec3 c = vec3(0.);
  if (g.r > .004) {
    vec2 e = vec2(.7 / ${W.toFixed(1)}, .7 / ${H.toFixed(1)}); vec2 gr = vec2(textureLod(uGlow, uv + vec2(e.x, 0.), 0.).r - textureLod(uGlow, uv - vec2(e.x, 0.), 0.).r, textureLod(uGlow, uv + vec2(0., e.y), 0.).r - textureLod(uGlow, uv - vec2(0., e.y), 0.).r);
    float up = clamp(g.g - p.y, -1.5, 1.5); vec3 l = normalize(vec3(gr.x * 5., .28 + up * .5, gr.y * 5.) + 1e-4);
    float nl = clamp(dot(n, l) * (1. - wrap) + wrap, 0., 1.); float fl = .93 + .07 * sin(uTime * 9. + p.x * .3) * sin(uTime * 13.7 + p.z * .21);
    float a = g.r * fl; a = a / (1. + a * .42 * uNight); a *= smoothstep(8.5, 1.6, abs(g.g - p.y)); c = mix(mix(vec3(1., .36, .12), vec3(1., .66, .34), clamp(a * .75, 0., 1.)), mix(vec3(1., .285, .09), vec3(1., .375, .14), clamp(a * .7, 0., 1.)), uNight) * a * (.35 + nl * 1.1) * uFire * smoothstep(5.5, 1.5, abs(up));
  }
  for (int i = 0; i < 6; i++) { vec3 d = uDyn[i].xyz - p; float q = length(d) / uDyn[i].w; if (q < 1.) c += uDynC[i] * (1. - q) * (1. - q) * (.4 + .9 * clamp(dot(n, d / (q * uDyn[i].w + .01)) * (1. - wrap) + wrap, 0., 1.)); }
  return c;
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void cutaway(float strength) { // things between the camera and the hero melt away in a dither
  if (vW.z > uHero.z + 2.2 && vW.y < uHero.y + 3.4) return; // low things further down never hide her
  vec3 h = uHero + vec3(0., .9, 0.), d = h - cameraPosition; float L = length(d); d /= L; vec3 q = vW - cameraPosition; float t = dot(q, d);
  float r = length(q - d * t), k = max(smoothstep(1.5, 3.3, r), smoothstep(L - 2.4, L - .9, t)); if (vW.y > uHero.y + .4 && ign(gl_FragCoord.xy) > mix(1., k * .93 + .07, uFade * strength)) discard;
}
`;
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 )', '#if 0 && ( NUM_POINT_LIGHTS > 0 )');
// head: extra declarations, vert: after begin_vertex, color: replaces the colour step, wrap: how soft fire light wraps
export function lit(key, { head = '', vhead = '', vert = '', normal = '', color = '', nfrag = '', extra = '', wrap = 0.25, cut = 0, ...o }) {
  const m = new THREE.MeshLambertMaterial(o); m.customProgramCacheKey = () => 'ee-' + key;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime, uNight; uniform vec3 uHero;\n${vhead}`);
    if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', normal);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`).replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 w4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w4 = instanceMatrix * w4;\n#endif\n vW = (modelMatrix * w4).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uLay;\n${GLSL}\n${head}`)
      .replace('#include <map_fragment>', (cut ? `cutaway(${cut.toFixed(2)});\n` : '') + (color || '#include <map_fragment>')).replace('#include <lights_fragment_begin>', LFB)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + nfrag)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * fireLight(vW, inverseTransformDirection(normal, viewMatrix), ${wrap.toFixed(2)});\n${extra}`).replace('#include <opaque_fragment>', 'if (vW.x > 1.5 && vW.x < 24.2 && vW.z > -76. && vW.z < -47.) outgoingLight *= mix(1. - smoothstep(3.9, 4.5, vW.x - (vW.z + 66.) * .03), 1., uIn);\n#include <opaque_fragment>');
  };
  return m;
}
