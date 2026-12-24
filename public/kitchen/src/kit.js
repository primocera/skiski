// Interior modelling kit: smooth vertex-coloured parts that share one material. Items, food and walls are all built with it.
// aGlow = [night glow or pattern code, gloss]. gloss 0..1 is wood to glaze, 1..2 is metal.
import * as THREE from 'three';
import { U, QUALITY } from './shared.js';
import { detailTexture } from './world/util.js';

const S = n => QUALITY ? n : Math.max(6, Math.round(n * 0.66));
const _c = new THREE.Color(), _v = new THREE.Vector3(), _nm = new THREE.Matrix3();
const cache = new Map();
const memo = (k, f) => { let g = cache.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); cache.set(k, g); } return g; };

function roundBox(w, h, d, r) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], p = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    p[0] = P.getX(i); p[1] = P.getY(i); p[2] = P.getZ(i); let l = 0;
    for (let a = 0; a < 3; a++) { const s = Math.sign(p[a]) || 1, inner = H[a] - r, outer = Math.abs(p[a]) > 0.4; q[a] = outer ? s : 0; p[a] = s * inner; l += q[a] * q[a]; }
    l = Math.sqrt(l) || 1; P.setXYZ(i, p[0] + q[0] / l * r, p[1] + q[1] / l * r, p[2] + q[2] / l * r); N.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
  }
  return g;
}

export class Kit3 {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.stack = [new THREE.Matrix4()]; this.k = 1; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s, glow = 0, gloss = 0, grad = 0.16, col } = {}) {
    let g = geo; if (g.index) g = g.toNonIndexed(); if (!g.boundingBox) g.computeBoundingBox();
    const m = this.stack.at(-1).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    _nm.getNormalMatrix(m); const bb = g.boundingBox, hy = Math.max(1e-3, bb.max.y - bb.min.y), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const k = (1 - grad) + grad * 1.35 * (P.getY(i) - bb.min.y) / hy; _c.set(color); if (col) col(_c, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i));
      _v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r * k, _c.g * k, _c.b * k); this.g.push(glow, gloss);
    }
    return this;
  }
  box(w, h, d, color, o) { return this.add(memo('b' + w + ',' + h + ',' + d, () => new THREE.BoxGeometry(w, h, d)), color, o); }
  rbox(w, h, d, color, o = {}) { if (!QUALITY && Math.min(w, h, d) < 0.06) return this.box(w, h, d, color, o); const r = o.r ?? 0.035; return this.add(memo('r' + w + ',' + h + ',' + d + ',' + r, () => roundBox(w, h, d, r)), color, o); }
  cyl(rt, rb, h, color, o = {}) { const seg = S(o.seg ?? 16), open = !!o.open; return this.add(memo('c' + rt + ',' + rb + ',' + h + ',' + seg + open, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)), color, o); }
  ball(r, color, o = {}) { const a = S(o.seg ?? 14), b = Math.max(5, Math.round(a * 0.7)); return this.add(memo('s' + r + ',' + a, () => new THREE.SphereGeometry(r, a, b)), color, o); }
  dome(r, color, o = {}) { const a = S(o.seg ?? 16); return this.add(memo('d' + r + ',' + a, () => new THREE.SphereGeometry(r, a, 6, 0, 6.2832, 0, 1.5708)), color, o); }
  cone(r, h, color, o = {}) { const a = S(o.seg ?? 14); return this.add(memo('k' + r + ',' + h + ',' + a, () => new THREE.ConeGeometry(r, h, a)), color, o); }
  tor(r, t, color, o = {}) { const a = S(o.seg ?? 20), b = o.tseg ?? 7, arc = o.arc ?? 6.2832; return this.add(memo('t' + r + ',' + t + ',' + a + ',' + b + ',' + arc, () => new THREE.TorusGeometry(r, t, b, a, arc)), color, o); }
  ring(r, t, color, o = {}) { return this.tor(r, t, color, { rx: Math.PI / 2, ...o }); }
  disc(r, color, o = {}) { const a = S(o.seg ?? 20); return this.add(memo('o' + r + ',' + a, () => new THREE.CircleGeometry(r, a).rotateX(-Math.PI / 2)), color, { grad: 0, ...o }); }
  lathe(pts, color, o = {}) { const a = S(o.seg ?? 20); return this.add(memo('l' + pts.join(';') + a, () => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), a); return g; }), color, o); }
  tube(pts, r, color, o = {}) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.tub ?? Math.max(4, pts.length * 3), r, o.seg ?? 6); return this.add(g, color, o); }
  /** Flat leaf or petal: bent ellipse, two sided. */
  leaf(len, w, color, o = {}) { return this.add(memo('f' + len + ',' + w + ',' + (o.bend ?? 0.3), () => {
    const v = [], n = [], q = QUALITY ? 5 : 4, bend = o.bend ?? 0.3, at = (i, s) => { const t = i / q, ww = Math.sin(Math.PI * Math.pow(t, 0.75)) * w / 2; return [s * ww, bend * len * (t - t * t) + Math.abs(s) * ww * 0.25, t * len]; };
    for (let i = 0; i < q; i++) for (const s of [-1, 1]) { const a = at(i, 0), b = at(i + 1, 0), c = at(i, s), d = at(i + 1, s); for (const t of [[a, b, c], [b, d, c]]) { if (s > 0) t.reverse(); t.reverse(); for (const e of t) { v.push(...e); n.push(s * 0.35, 1, 0); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; }), color, o); }
  arrays() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c), g: new Float32Array(this.g) }; }
  build() { return toGeo(this.arrays()); }
}
export function toGeo(a) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.c, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(a.g, 2)); if (a.l) g.setAttribute('aLamp', new THREE.BufferAttribute(a.l, 3)); return g;
}

// Pattern colours for the player's chosen wall and floor.
export const STYLE = { uWK: { value: 0 }, uWA: { value: new THREE.Color('#f4e4c6') }, uWB: { value: new THREE.Color('#e9d2a8') }, uFK: { value: 0 }, uFA: { value: new THREE.Color('#c98a4e') }, uFB: { value: new THREE.Color('#a9683a') } };
const PAT = /* glsl */`
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float ln(float d, float w){ float f = fwidth(d); return 1. - smoothstep(w, w + f * 1.4, abs(d)); }
float star(vec2 p, float r){ float a = atan(p.x, p.y), k = 6.28318 / 5., s = abs(mod(a + k * .5, k) - k * .5) / (k * .5); return 1. - smoothstep(r * mix(1., .45, s), r * mix(1., .45, s) + fwidth(p.x) * 1.5, length(p)); }
vec3 planks(vec2 p, float w, float len, vec3 a, vec3 b, float dt, out float gap){ float c = floor(p.x / w), off = h1(vec2(c, 3.)) * len; float r = floor((p.y + off) / len); float v = h1(vec2(c, r + 7.)); vec2 e = vec2(fract(p.x / w) - .5, fract((p.y + off) / len) - .5); gap = max(ln(abs(e.x) * w - w * .5, .010), ln(abs(e.y) * len - len * .5, .008)); return mix(a, b, v * .8) * (.84 + .32 * dt); }
vec3 floorPat(float k, vec2 p, vec3 a, vec3 b, float dt, out float gl){ gl = .32; float g; vec3 c;
  if (k < .5) { c = planks(p, .24, 1.9, a, b, dt, g); return mix(c, b * .42, g); }
  if (k < 1.5) { vec2 q = p * 2.; float ck = mod(floor(q.x) + floor(q.y), 2.); g = max(ln(fract(q.x + .5) - .5, .016), ln(fract(q.y + .5) - .5, .016)); gl = .62; return mix(mix(a, b, ck) * (.93 + .12 * dt), a * .62, g * .8); }
  if (k < 2.5) { vec2 q = vec2(p.x * 1.6, p.y * 1.6); vec2 r = vec2(1., 1.732), h = r * .5, A = mod(q, r) - h, B = mod(q - h, r) - h; vec2 m = dot(A, A) < dot(B, B) ? A : B; vec2 id = q - m; vec2 am = abs(m); float d = max(dot(am, vec2(.5, .866)), am.x); g = ln(d - .5, .022); gl = .5; return mix(mix(a, b, h1(floor(id * 7. + .5))) * (.86 + .26 * dt), b * .5, g); }
  if (k < 3.5) { vec2 q = p * 2.2; float c0 = floor(q.x), z = mod(c0, 2.); vec2 s = vec2(q.x, q.y + (z < .5 ? fract(q.x) : 1. - fract(q.x)) * .8); float r = floor(s.y * 2.6); g = max(ln(fract(q.x + .5) - .5, .02), ln(fract(s.y * 2.6 + .5) - .5, .045)); return mix(mix(a, b, h1(vec2(c0, r))) * (.86 + .28 * dt), b * .4, g); }
  if (k < 4.5) { vec2 q = p * 1.5; q.x += .5 * mod(floor(q.y), 2.); g = max(ln(fract(q.x + .5) - .5, .02), ln(fract(q.y + .5) - .5, .02)); gl = .25; return mix(mix(a, b, h1(floor(q))) * (.82 + .36 * dt), a * 1.25 + .05, g * .75); }
  if (k < 5.5) { vec2 q = p, id = floor(q), f = fract(q) - .5; g = max(ln(fract(q.x + .5) - .5, .01), ln(fract(q.y + .5) - .5, .01)); c = a * (.86 + .28 * dt); c = mix(c, b, star(f, .2)); c = mix(c, b * .8, ln(length(f) - .36, .012)); gl = .7; return mix(c, b * .7, g * .8); }
  c = planks(p, .3, 2.4, a, b, dt, g); gl = .15; return mix(c, b * .35, g); }
vec3 wallPat(float k, vec2 p, vec3 a, vec3 b, float dt){
  if (k < .5) return a * (.94 + .12 * dt);
  if (k < 1.5) { float s = step(.5, fract(p.x * 2.5)); return mix(a, b, s * .85) * (.96 + .08 * dt); }
  if (k < 2.5) { vec2 q = p * 3.4; q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q) - .5; float d = length(f * vec2(1., 1.15)), e = fwidth(d); vec3 c = a * (.96 + .08 * dt); c = mix(c, b, 1. - smoothstep(.17, .17 + e, d)); f.y -= .19; return mix(c, vec3(.16, .34, .14), 1. - smoothstep(.055, .055 + e, length(f * vec2(.7, 1.4)))); }
  if (k < 3.5) { vec2 q = p * 2.; vec2 id = floor(q), f = fract(q) - .5; float r = h1(id); f += (vec2(r, h1(id + 9.)) - .5) * .5; return mix(a * (.92 + .16 * dt), b, star(f, .06 + .08 * r) * step(.25, r)); }
  if (k < 4.5) { vec2 q = p * vec2(3.1, 6.6); q.x += .5 * mod(floor(q.y), 2.); float g = max(ln(fract(q.x + .5) - .5, .035), ln(fract(q.y + .5) - .5, .07)); return mix(mix(a, b, h1(floor(q))) * (.8 + .4 * dt), vec3(.62, .5, .4), g * .75); }
  if (k < 5.5) { vec2 q = p * 4.4; q.x += .5 * mod(floor(q.y), 2.); float g = max(ln(fract(q.x + .5) - .5, .03), ln(fract(q.y + .5) - .5, .03)); return mix(mix(a, b, h1(floor(q)) * .8), vec3(.9, .88, .82), g * .85); }
  float g; vec3 c = planks(p, .34, 9., a, b, dt, g); return mix(c, b * .55, g); }`;

const mats = [];
/** o.cut: walls slice down to a low curb. o.dyn: moving things take the lamp light from uLampDyn instead of baked light. */
export function kitMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: o.side ?? THREE.FrontSide });
  const u = m.userData.u = { uCut: { value: 9 }, uFade: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTintK: { value: 0 }, uLampDyn: { value: new THREE.Color(0, 0, 0) }, uCook: { value: 0 }, uFlash: { value: 0 }, uDetail: { value: detailTexture() }, uNight: U.uNight, uEve: U.uEve, uTime: U.uTime, ...STYLE };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; attribute vec3 aLamp; varying vec2 vGlow; varying vec3 vLamp, vWP, vWN, vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vLamp = aLamp; vOP = position; vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGlow; varying vec3 vLamp, vWP, vWN, vOP; uniform float uCut, uFade, uTintK, uCook, uFlash, uNight, uEve, uTime; uniform vec3 uTint, uLampDyn, uWA, uWB, uFA, uFB; uniform float uWK, uFK; uniform sampler2D uDetail; float kGloss;\n${PAT}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vWP.y > uCut) discard;
      if (uFade < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > uFade) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an = abs(vWN); vec2 sp = an.y > .6 ? vWP.xz : an.x > .6 ? vWP.zy : vWP.xy; float dt = texture2D(uDetail, (an.y > .6 ? sp.yx : sp) * vec2(.16, .62)).r; kGloss = vGlow.y;
      if (vGlow.x < -2.5) { diffuseColor.rgb *= floorPat(7., vWP.xz, vec3(.60, .36, .18), vec3(.44, .25, .12), dt, kGloss); }
      else if (vGlow.x < -1.5) diffuseColor.rgb *= floorPat(uFK, vWP.xz, uFA, uFB, dt, kGloss);
      else if (vGlow.x < -.5) diffuseColor.rgb *= wallPat(uWK, an.x > .6 ? vWP.zy : vWP.xy, uWA, uWB, dt);
      else diffuseColor.rgb *= mix(.80 + .40 * dt, 1., clamp(kGloss * 1.4, 0., 1.));
      if (uCook > 0.) { float cn = texture2D(uDetail, vOP.xz * 1.7 + vOP.y).r; float a = smoothstep(cn * .7, cn * .7 + .5, uCook); vec3 gold = diffuseColor.rgb * vec3(1., .66, .30) + vec3(.03, .008, 0.); diffuseColor.rgb = mix(diffuseColor.rgb, gold, a * .85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .022, .018), smoothstep(1.2 + cn * .3, 1.8 + cn * .3, uCook) * .9); }
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTintK);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kGloss > 1. ? mix(.5, .16, kGloss - 1.) : mix(.92, .14, kGloss);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kGloss > 1. ? .82 : 0.;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 lamp = vLamp + uLampDyn; float gw = max(vGlow.x, 0.);
      totalEmissiveRadiance += diffuseColor.rgb * lamp * uEve * (1. - .6 * metalnessFactor);
      totalEmissiveRadiance += diffuseColor.rgb * gw * (.25 + 2.3 * uEve) * (.94 + .06 * sin(uTime * 7. + vWP.x * 5. + vWP.z * 3.));
      totalEmissiveRadiance += uFlash * vec3(.35, .3, .16);`);
  };
  m.customProgramCacheKey = () => 'kit'; mats.push(m); return m;
}
/** Small painted sky so glazes, pans and glasses have something to reflect. */
export function makeEnv(renderer) {
  const sc = new THREE.Scene(), g = new THREE.SphereGeometry(5, 24, 16), P = g.attributes.position, c = [], a = new THREE.Color(), top = new THREE.Color('#bfe0ff'), mid = new THREE.Color('#fff3dc'), low = new THREE.Color('#8a6a4c');
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 5; a.copy(mid).lerp(y > 0 ? top : low, Math.min(1, Math.abs(y) * 1.8)); c.push(a.r, a.g, a.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h] of [[2.4, 3, 2, 1.7, 1.3], [-3, 2, 1.4, 1.1, 1.6], [0, 3.6, -2, 2.2, .7]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.6, 5.8), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0.02); pm.dispose(); return rt.texture;
}
