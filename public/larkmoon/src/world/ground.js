import * as THREE from 'three';
import { heightAt, normalAt, pathDist, LAYOUT, PATH_HALF, QUALITY, U, clamp, lerp, smooth, POND_Y } from '../shared.js';
import { fbm, noise, detailTexture, NIGHT_GLSL, CLOUD_GLSL, baseUniforms } from './util.js';

export const MAP = 300; // metres covered by the painted ground texture
const S = QUALITY ? 768 : 512;
const px = new Uint8Array(S * S * 4);
const mix = (a, b, t) => { a[0] = lerp(a[0], b[0], t); a[1] = lerp(a[1], b[1], t); a[2] = lerp(a[2], b[2], t); };
const C = { deep: [58, 116, 74], mid: [100, 150, 80], lite: [152, 182, 100], gold: [214, 164, 66], rust: [204, 112, 54], path: [212, 176, 128], path2: [182, 138, 96], sand: [206, 180, 124], lav: [142, 116, 200], cream: [226, 222, 176], moss: [54, 92, 78], stone: [142, 140, 126] };

// How golden the meadow is at a point: drives ground colour, blade colour and height.
export function goldAt(x, z) {
  const f = smooth(0.54, 0.66, fbm(x * 0.055 + 40, z * 0.075 + 11));
  const b = 1 - smooth(LAYOUT.boarfield.r - 7, LAYOUT.boarfield.r + 3, Math.hypot(x - LAYOUT.boarfield.x, z - LAYOUT.boarfield.z));
  let s = 0; for (const [sx, sz, sr] of [[9, 20, 4.5], [-13, 25, 5], [9, 38, 5], [-7, 3, 4]]) s = Math.max(s, 1 - smooth(sr * 0.4, sr, Math.hypot(x - sx, (z - sz) * 1.5) + (fbm(x * 0.4, z * 0.4) - 0.5) * 3));
  return clamp(Math.max(f * 0.95, b, s * 0.9));
}
const tmp = [0, 0, 0];
function paint(x, z) {
  const c = tmp, n = fbm(x * 0.05, z * 0.05), m = fbm(x * 0.3 + 5, z * 0.3);
  c[0] = C.mid[0]; c[1] = C.mid[1]; c[2] = C.mid[2];
  mix(c, C.lite, smooth(0.5, 0.75, n)); mix(c, C.deep, smooth(0.5, 0.25, n)); mix(c, C.deep, smooth(0.55, 0.3, m) * 0.4);
  const g = goldAt(x, z); mix(c, m > 0.52 ? C.rust : C.gold, g * 0.6);
  // far flower fields read as tints in the ground, near ones are real flowers
  const fl = fbm(x * 0.07 + 90, z * 0.12 + 33), fk = noise(x * 1.9, z * 1.9); if (fl > 0.56 && fk > 0.45) mix(c, C.lav, smooth(0.56, 0.68, fl) * 0.75);
  const fw = fbm(x * 0.08 + 17, z * 0.13 + 71); if (fw > 0.57 && fk < 0.42) mix(c, C.cream, smooth(0.57, 0.68, fw) * 0.7);
  const hd = Math.hypot(x - LAYOUT.hollow.x, z - LAYOUT.hollow.z); mix(c, C.moss, (1 - smooth(11, 21, hd)) * 0.75);
  const pd = Math.hypot(x - LAYOUT.pond.x, z - LAYOUT.pond.z); mix(c, C.sand, (1 - smooth(12.5, 15.5, pd)) * 0.9);
  const ad = Math.hypot(x - LAYOUT.arena.x, z - LAYOUT.arena.z) + (m - 0.5) * 3; mix(c, C.stone, (1 - smooth(11, 15.5, ad)) * 0.8);
  if (ad < 15) { const w = Math.abs(((ad * 0.42) % 1) - 0.5); mix(c, C.moss, smooth(0.42, 0.5, w) * 0.5); }
  let p = 1 - smooth(PATH_HALF - 0.7, PATH_HALF + 1.0, pathDist(x, z) + (m - 0.5) * 1.2);
  p *= smooth(12, 17, ad);
  for (const h of LAYOUT.cottages) p = Math.max(p, (1 - smooth(3.4, 5.6, Math.hypot(x - h.x, z - h.z) + (m - 0.5) * 2)) * 0.8);
  const path = [C.path[0], C.path[1], C.path[2]]; mix(path, C.path2, smooth(0.35, 0.75, fbm(x * 0.5, z * 0.5 + 30)) * 0.8);
  mix(c, path, p);
  return p;
}
for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
  const p = paint((i / S - 0.5) * MAP, (j / S - 0.5) * MAP), k = (j * S + i) * 4;
  px[k] = tmp[0]; px[k + 1] = tmp[1]; px[k + 2] = tmp[2]; px[k + 3] = p * 255;
}
// Soft contact shade painted under trunks and houses, before the texture is uploaded.
export function shadeSpot(x, z, r, k) {
  const ci = (x / MAP + 0.5) * S, cj = (z / MAP + 0.5) * S, pr = r / MAP * S;
  for (let j = Math.max(0, cj - pr | 0); j < Math.min(S, cj + pr + 1); j++) for (let i = Math.max(0, ci - pr | 0); i < Math.min(S, ci + pr + 1); i++) {
    const d = Math.hypot(i - ci, j - cj) / pr; if (d >= 1) continue;
    const f = 1 - k * (1 - d) * (1 - d) , o = (j * S + i) * 4; px[o] *= f; px[o + 1] *= f; px[o + 2] *= f + (1 - f) * 0.35;
  }
}
export function sample(x, z, out) {
  const i = clamp((x / MAP + 0.5) * S, 0, S - 1) | 0, j = clamp((z / MAP + 0.5) * S, 0, S - 1) | 0, k = (j * S + i) * 4;
  out[0] = px[k]; out[1] = px[k + 1]; out[2] = px[k + 2]; out[3] = px[k + 3] / 255; return out;
}

export function createGround(scene) {
  const tex = new THREE.DataTexture(px, S, S); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  const n = QUALITY ? 168 : 116, R = 290, w = u => R * (0.52 * u + 0.48 * u * u * u);
  const pos = new Float32Array((n + 1) ** 2 * 3), nor = new Float32Array(pos.length), idx = []; const v = new THREE.Vector3();
  for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k += 3) {
    const x = w(i / n * 2 - 1), z = w(j / n * 2 - 1), far = Math.hypot(x, z);
    pos[k] = x; pos[k + 1] = heightAt(x, z) + smooth(150, 200, far) * (fbm(x * 0.02, z * 0.02) - 0.5) * 26; pos[k + 2] = z; normalAt(x, z, v).toArray(nor, k);
    if (i < n && j < n) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uGround = { value: tex }; s.uniforms.uDetail = { value: detailTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform sampler2D uGround, uDetail;\n${NIGHT_GLSL}${CLOUD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */`
      vec3 d1 = texture2D(uDetail, vWP.xz * .09).rgb, d2 = texture2D(uDetail, vWP.zx * .021 + .3).rgb, d3 = texture2D(uDetail, vWP.xz * .31).rgb;
      vec4 g = texture2D(uGround, vWP.xz / ${MAP}. + .5 + (d1.rb - .5) * .0035);
      float r = length(vWP.xz), out_ = smoothstep(122., 146., r);
      vec3 rim = mix(vec3(.07, .2, .045), vec3(.2, .38, .07), smoothstep(.3, .7, d2.r));
      g.rgb = mix(g.rgb, rim, out_); g.a *= 1. - out_;
      float str = mix(d1.g, d3.g, .5);
      g.rgb *= mix(.46 + .92 * str, .8 + .4 * mix(d1.r, d3.b, .4), g.a) * (.86 + .28 * d2.r);
      vec3 nt = mix(vec3(.13, .30, .56), vec3(.44, .33, .86), g.a);
      diffuseColor.rgb = nightTone(g.rgb, nt, .3) * mix(cloudShade(vWP.xz, uTime), 1., uNight * .6);`);
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
  return m;
}

export function createWater(scene, sky) {
  const { x, z, r } = LAYOUT.pond, g = new THREE.CircleGeometry(r + 3, 48); g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uDetail: { value: detailTexture() }, uTime: U.uTime, uNight: U.uNight, uLight: sky.uLight, uZen: sky.uZen, uHaze: sky.uHaze, uLightCol: sky.uLightCol },
    vertexShader: `varying vec3 vW; varying vec2 vL;\n#include <fog_pars_vertex>\nvoid main(){ vL = position.xz; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: /* glsl */`uniform sampler2D uDetail; uniform float uTime, uNight; uniform vec3 uLight, uZen, uHaze, uLightCol; varying vec3 vW; varying vec2 vL;
    #include <common>
    #include <fog_pars_fragment>
    void main(){
      vec2 a = texture2D(uDetail, vW.xz*.05 + uTime*.012).rb, b = texture2D(uDetail, vW.zx*.09 - uTime*.016).rb;
      vec3 n = normalize(vec3((a.x+b.x-1.)*.42, 1., (a.y+b.y-1.)*.42)), V = normalize(cameraPosition - vW), R = reflect(-V, n);
      float f = .12 + .88 * pow(1. - max(dot(V, n), 0.), 3.);
      vec3 deep = mix(vec3(.03,.30,.36), vec3(.012,.04,.16), uNight), shal = mix(vec3(.16,.60,.52), vec3(.03,.13,.32), uNight);
      float e = length(vL) + (a.x-.5)*2.; vec3 c = mix(deep, shal, smoothstep(6., 13., e));
      c = mix(c, mix(uHaze, uZen, smoothstep(0., .7, R.y)), f * .8);
      float sp = pow(max(dot(R, uLight), 0.), 180.); c += uLightCol * sp * 2.2;
      c += step(.78, b.y * a.y * 1.9) * .25 * uLightCol;
      float foam = smoothstep(.5, .8, sin(e*3.4 - uTime*1.1) * .5 + .5) * smoothstep(11.4, 12.8, e); c = mix(c, vec3(.9,1.,1.)*mix(1.,.3,uNight), foam * .45);
      gl_FragColor = vec4(c, mix(.93, .55, smoothstep(10.5, 13.5, e)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  });
  // fog must be mixed before tone mapping to match the built-in materials' haze in linear space
  mat.fragmentShader = mat.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>');
  const m = new THREE.Mesh(g, mat); m.position.set(x, POND_Y, z); m.renderOrder = 1; scene.add(m); return m;
}
