import * as THREE from 'three';
import { heightAt, normalAt, pathDist, LAYOUT, REGION, LANDS, BORDER, inLand, landAt, GRID_N, GRID_STEP, GRID_HALF, PATH_HALF, QUALITY, U, clamp, lerp, smooth, POND_Y } from '../shared.js';
import { fbm, noise, detailTexture, NIGHT_GLSL, CLOUD_GLSL, baseUniforms } from './util.js';

export const MAP = 300; // metres covered by the painted ground texture
const S = 768;
let px = null; // the painting of the land that is being built
export const mix = (a, b, t) => { a[0] = lerp(a[0], b[0], t); a[1] = lerp(a[1], b[1], t); a[2] = lerp(a[2], b[2], t); };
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
const other = [0, 0, 0], painted = (d, x, z, c) => d.paint ? d.paint(x, z, c) : (d.i === 0 ? paint(x, z) : 0);
/** the land's own painter, or the meadow's; near a border the two lands' colours melt into each other */
export function* paintGround() {
  px = new Uint8Array(S * S * 4); const me = REGION, f = me.paint;
  for (let j = 0; j < S; j++) {
    const z = (j / S - 0.5) * MAP, wz = z + me.oz; let nb = null, t = 0; if (me.i > 0 && wz > BORDER[me.i - 1] - 16) { nb = LANDS[me.i - 1]; t = smooth(-16, 16, wz - BORDER[me.i - 1]); } else if (me.i < LANDS.length - 1 && wz < BORDER[me.i] + 16) { nb = LANDS[me.i + 1]; t = smooth(16, -16, wz - BORDER[me.i]); }
    for (let i = 0; i < S; i++) {
      const x = (i / S - 0.5) * MAP, k = (j * S + i) * 4; let p = 0;
      if (t < 1) p = f ? f(x, z, tmp) : paint(x, z);
      if (t > 0 && Math.abs(x) < 130) { const a = tmp[0], b = tmp[1], c = tmp[2], q = inLand(nb, () => painted(nb, x + me.ox - nb.ox, wz - nb.oz, tmp)); other[0] = tmp[0]; other[1] = tmp[1]; other[2] = tmp[2]; tmp[0] = a; tmp[1] = b; tmp[2] = c; mix(tmp, other, t); p = lerp(p, q, t); }
      px[k] = clamp(tmp[0], 0, 255); px[k + 1] = clamp(tmp[1], 0, 255); px[k + 2] = clamp(tmp[2], 0, 255); px[k + 3] = p * 255;
    }
    if (j % 3 === 2) yield;
  }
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

// One material per land, one program for all: only the painting and the place differ. The rim colours follow the place in the world, so they never jump at a border.
const RIM = { uRimA: { value: [] }, uRimB: { value: [] }, uNightA: { value: [] } }, v3 = a => new THREE.Vector3(...a);
function groundMaterial(tex, d) {
  if (!RIM.uRimA.value.length) for (const l of LANDS) { const o = l.ground || {}; RIM.uRimA.value.push(v3(o.rimA || [.07, .2, .045])); RIM.uRimB.value.push(v3(o.rimB || [.2, .38, .07])); RIM.uNightA.value.push(v3(o.night || [.13, .30, .56])); }
  const GU = { ...RIM, uGround: { value: tex }, uOff: { value: new THREE.Vector2(d.ox, d.oz) } }, mat = new THREE.MeshLambertMaterial(); mat.userData.own = true; mat.customProgramCacheKey = () => 'ground';
  mat.onBeforeCompile = s => {
    baseUniforms(s); Object.assign(s.uniforms, GU, { uDetail: { value: detailTexture() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform sampler2D uGround, uDetail; uniform vec2 uOff; uniform vec3 uRimA[3], uRimB[3], uNightA[3];\n${NIGHT_GLSL}${CLOUD_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */`
      vec3 d1 = texture2D(uDetail, vWP.xz * .09).rgb, d2 = texture2D(uDetail, vWP.zx * .021 + .3).rgb, d3 = texture2D(uDetail, vWP.xz * .31).rgb;
      vec4 g = texture2D(uGround, vWP.xz / ${MAP}. + .5 + (d1.rb - .5) * .0035);
      vec2 wp = vWP.xz + uOff; float out_ = ${LANDS.reduce((a, l) => { const r = l.ground?.rim || [122, 146], e = `smoothstep(${r[0]}., ${r[1]}., length(wp - vec2(${l.ox}., ${l.oz}.)))`; return a ? `min(${a}, ${e})` : e; }, '')};
      float b0 = 1. - smoothstep(${BORDER[0] - 16}., ${BORDER[0] + 16}., wp.y), b1 = 1. - smoothstep(${BORDER[1] - 16}., ${BORDER[1] + 16}., wp.y); vec3 rA = mix(mix(uRimA[0], uRimA[1], b0), uRimA[2], b1), rB = mix(mix(uRimB[0], uRimB[1], b0), uRimB[2], b1);
      vec3 rim = mix(rA, rB, smoothstep(.3, .7, d2.r));
      g.rgb = mix(g.rgb, rim, out_); g.a *= 1. - out_;
      float str = mix(d1.g, d3.g, .5);
      vec3 nt = mix(mix(uNightA[0], uNightA[1], b0), uNightA[2], b1);
      g.rgb *= mix(.46 + .92 * str, .8 + .4 * mix(d1.r, d3.b, .4), g.a) * (.86 + .28 * d2.r);
      nt = mix(nt, vec3(.44, .33, .86), g.a);
      diffuseColor.rgb = nightTone(g.rgb, nt, .3) * mix(cloudShade(wp, uTime), 1., uNight * .6);`);
  };
  return mat;
}
/** the ground of one land, cut off exactly at its borders; everything beyond the round land is coarse */
export function* createGround(scene) {
  const tex = new THREE.DataTexture(px, S, S); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  const me = REGION, mat = groundMaterial(tex, me), v = new THREE.Vector3(), z0 = (me.i < BORDER.length ? BORDER[me.i] - 0.25 : -1e4) - me.oz, z1 = (me.i ? BORDER[me.i - 1] + 0.25 : 1e4) - me.oz, end = LANDS.at(-1).oz;
  const far = (x, z) => { const X = x + me.ox, Z = z + me.oz, D = Math.hypot(X, Z - clamp(Z, end, 0)); return heightAt(x, z) + smooth(150, 200, D) * (fbm(X * 0.02, Z * 0.02) - 0.5) * 26; };
  const mesh = (pos, nor, idx, all) => { // points beyond a border were pulled back onto it, so whole triangles there are flat and can go
    const keep = all ? idx : []; if (!all) for (let i = 0; i < idx.length; i += 3) { const a = pos[idx[i] * 3 + 2], b = pos[idx[i + 1] * 3 + 2], c = pos[idx[i + 2] * 3 + 2]; if (a === b && b === c) continue; keep.push(idx[i], idx[i + 1], idx[i + 2]); } if (!keep.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(keep); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.lim = 330; scene.add(m); return m; };
  const put = (pos, nor, x, z, y) => { z = clamp(z, z0, z1); pos.push(x, (y || far)(x, z), z); normalAt(x, z, v); nor.push(v.x, v.y, v.z); };
  if (me.grid) { // tiles, so only the ones in view are drawn
    const T = 6, C = GRID_N / T, near = (x, z) => heightAt(Math.min(x, GRID_HALF - 1e-3), Math.min(z, GRID_HALF - 1e-3));
    for (let b = 0; b < T; b++) for (let a = 0; a < T; a++) {
      const pos = [], nor = [], idx = [];
      for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { const x = (a * C + i) * GRID_STEP - GRID_HALF, z = (b * C + j) * GRID_STEP - GRID_HALF, k = j * (C + 1) + i; put(pos, nor, x, z, near); if (i < C && j < C) idx.push(k, k + C + 1, k + 1, k + C + 1, k + C + 2, k + 1); }
      const m = mesh(pos, nor, idx); if (m) m.name = 'tile'; yield;
    }
    { const pos = [], nor = [], idx = [], q = 4, n = GRID_N / q; // the same ground in one coarse piece, for eyes in another land
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i; put(pos, nor, i * q * GRID_STEP - GRID_HALF, j * q * GRID_STEP - GRID_HALF, near); if (i < n && j < n) idx.push(k, k + n + 1, k + 1, k + n + 1, k + n + 2, k + 1); } mesh(pos, nor, idx).name = 'plain'; yield; }
    const pos = [], nor = [], idx = [], E = 36, L = [GRID_HALF - 2, 124, 136, 150, 168, 190, 220, 255, 290]; // the land beyond, square loop after square loop
    for (const [l, h] of L.entries()) { for (let k = 0; k < E * 4; k++) { const s = k % E / E * 2 - 1, q = k / E | 0, x = q === 0 ? s * h : q === 1 ? h : q === 2 ? -s * h : -h, z = q === 0 ? -h : q === 1 ? s * h : q === 2 ? h : -s * h; put(pos, nor, x, z, l ? far : (x, z) => far(x, z) - 0.5); if (l) { const w = E * 4, A = (l - 1) * w + k, B = (l - 1) * w + (k + 1) % w; idx.push(A, B, A + w, B, B + w, A + w); } } yield; }
    mesh(pos, nor, idx); return tex;
  }
  const n = QUALITY ? 168 : 116, R = 290, w = u => R * (0.52 * u + 0.48 * u * u * u), pos = [], nor = [], idx = [];
  for (let j = 0; j <= n; j++) { for (let i = 0; i <= n; i++) { put(pos, nor, w(i / n * 2 - 1), w(j / n * 2 - 1)); if (i < n && j < n) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } } if (j % 8 === 7) yield; }
  mesh(pos, nor, idx); return tex;
}

// Open water for regions that have it: a sheet over every cell near or under the surface, with the real depth in each corner.
const LU = {}; let lakeMat = null;
export function createLake(scene, sky, y) {
  const pos = [], dep = [], idx = [], n = GRID_N + 1, id = new Int32Array(n * n).fill(-1), at = (i, j) => { const k = j * n + i; if (id[k] < 0) { id[k] = pos.length / 3; const x = i * GRID_STEP - GRID_HALF, z = j * GRID_STEP - GRID_HALF; pos.push(x, 0, z); dep.push(y - heightAt(Math.min(x, GRID_HALF - 1e-3), Math.min(z, GRID_HALF - 1e-3))); } return id[k]; };
  for (let j = 0; j < GRID_N; j += 2) for (let i = 0; i < GRID_N; i += 2) { if (landAt(j * GRID_STEP - GRID_HALF + REGION.oz) !== REGION.i) continue; let wet = false; for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]]) if (REGION.grid[(j + b) * n + i + a] < y + 0.05) wet = true; if (wet) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const A = at(i + a, j + b), B = at(i + a, j + b + 1), C = at(i + a + 1, j + b), D = at(i + a + 1, j + b + 1); idx.push(A, B, C, B, D, C); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx);
  if (!lakeMat) {
    Object.assign(LU, { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uDetail: { value: detailTexture() }, uTime: U.uTime, uNight: U.uNight, uPlayer: U.uPlayer, uLight: sky.uLight, uZen: sky.uZen, uHaze: sky.uHaze, uLightCol: sky.uLightCol });
    lakeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: LU,
      vertexShader: `attribute float aD; varying vec3 vW; varying float vD;\n#include <fog_pars_vertex>\nvoid main(){ vD = aD; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: /* glsl */`uniform sampler2D uDetail; uniform float uTime, uNight; uniform vec3 uLight, uZen, uHaze, uLightCol, uPlayer; varying vec3 vW; varying float vD;
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        vec2 a = texture2D(uDetail, vW.xz*.045 + uTime*.011).rb, b = texture2D(uDetail, vW.zx*.085 - uTime*.015).rb; float dist = length(cameraPosition - vW), calm = 1. / (1. + dist * .018);
        vec3 n = normalize(vec3((a.x+b.x-1.)*.46*calm, 1., (a.y+b.y-1.)*.46*calm)), V = normalize(cameraPosition - vW), R = reflect(-V, n);
        float f = .10 + .90 * pow(1. - max(dot(V, n), 0.), 3.2), d = vD + (a.x - .5) * .22;
        vec3 deep = mix(vec3(.006,.17,.30), vec3(.010,.028,.14), uNight), mid = mix(vec3(.02,.40,.44), vec3(.018,.09,.30), uNight), shal = mix(vec3(.20,.62,.48), vec3(.05,.22,.42), uNight);
        vec3 c = mix(shal, mid, smoothstep(.05, .7, d)); c = mix(c, deep, smoothstep(.7, 2.4, d));
        c = mix(c, mix(uHaze, uZen, smoothstep(.02, .55, R.y)) * mix(.92, 1.15, uNight), f * .78);
        float str = texture2D(uDetail, vec2(vW.x*.03 + b.x*.05, vW.z*.16 - uTime*.01)).g; c *= .84 + .34 * str;                    // long painted strokes
        float sp = pow(max(dot(R, uLight), 0.), 140.); c += uLightCol * sp * 2.4; c += smoothstep(.80, .9, b.y * a.y * 1.95) * .3 * uLightCol * smoothstep(.5, .12, V.y);
        float foam = smoothstep(.55, .85, sin(d*17. - uTime*1.2 + a.x*5.) * .5 + .5) * smoothstep(.42, .02, d) * smoothstep(-.06, .03, d); c = mix(c, vec3(.88,1.,.98)*mix(1.,.38,uNight), foam * .55);
        float pl = distance(vW.xz, uPlayer.xz); if (pl < 3.) { float rp = sin(pl*9. - uTime*9.) * smoothstep(3., .3, pl) * smoothstep(.02, .12, vD); c += max(rp, 0.) * mix(vec3(.22,.30,.28), vec3(.10,.34,.55), uNight); }
        gl_FragColor = vec4(c, mix(.42, .95, smoothstep(.02, .75, d)) * smoothstep(-.10, .02, d));
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  }
  const m = new THREE.Mesh(g, lakeMat); m.userData.lim = 260; g.computeBoundingSphere(); m.position.y = y; m.renderOrder = 1; scene.add(m); return m;
}

let pondMat = null;
export function createWater(scene, sky) {
  const { x, z, r } = LAYOUT.pond, g = new THREE.CircleGeometry(r + 3, 48); g.rotateX(-Math.PI / 2);
  const mat = pondMat || new THREE.ShaderMaterial({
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
  if (!pondMat) mat.fragmentShader = mat.fragmentShader.replace('#include <fog_fragment>', '').replace('#include <tonemapping_fragment>', '#include <fog_fragment>\n#include <tonemapping_fragment>');
  pondMat = mat; const m = new THREE.Mesh(g, mat); m.position.set(x, POND_Y, z); m.renderOrder = 1; scene.add(m); return m;
}
