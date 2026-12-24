// Rig kit: parts are baked into ONE skinned geometry per creature (vertex colour, glow and weapon tint
// live in attributes), and a small keyframe animator layers actions over procedural locomotion.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, clamp } from './shared.js';

// ---------- geometry ----------
export const sph = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
export const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), seg);
export const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0);
export const torus = (r, t, a = 6, b = 20) => new THREE.TorusGeometry(r, t, a, b).rotateX(Math.PI / 2);
/** Tapered tube through points; rad(0..1) gives the radius. */
export function taper(points, rad, tub = 8, radial = 7) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, tub, 1, radial), pos = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= tub; i++) {
    curve.getPointAt(i / tub, c); const k = Math.max(rad(i / tub), 1e-3);
    for (let j = 0; j <= radial; j++) {
      const n = i * (radial + 1) + j;
      pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * k, c.y + (pos.getY(n) - c.y) * k, c.z + (pos.getZ(n) - c.z) * k);
    }
  }
  return g;
}
/** Smooth limb hanging down -Y: radii r0 at the top, r1 at the joint, r2 at the end. */
export function limb(len, r0, r1, r2, seg = 12) {
  const p = [[0, -len - r2 * .8], [r2 * .75, -len - r2 * .55], [r2, -len]];
  for (let i = 1; i < 7; i++) { const t = i / 7; p.push([t < .5 ? r2 + (r1 - r2) * t * 2 : r1 + (r0 - r1) * (t - .5) * 2, -len * (1 - t)]); }
  p.push([r0, 0], [r0 * .7, r0 * .6], [0, r0 * .85]);
  return lathe(p, seg);
}
export const hash3 = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
export function rock(r, seed = 1, amt = .22, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = v => Math.round(v / r * 40);
    const k = 1 + (hash3(q(x) + seed, q(y), q(z)) - .5) * 2 * amt; p.setXYZ(i, x * k, y * k, z * k);
  }
  return g;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _c2 = new THREE.Color();
/** Bake colour, glow and transform into a part so everything can merge. */
export function part(geo, color, o = {}) {
  let g = geo;
  const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
  _m.compose(new THREE.Vector3(...(o.p || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.r || [0, 0, 0]))), new THREE.Vector3(...s));
  g.applyMatrix4(_m);
  if (o.flat) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal;
  if (!g.index) g.setIndex([...Array(n).keys()]);
  const col = new Float32Array(n * 3), fx = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    _c.set(color);
    if (o.grad) _c.lerp(_c2.set(o.grad[0]), clamp((P.getY(i) - o.grad[1]) / (o.grad[2] - o.grad[1])));
    if (o.col) o.col(_c, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), i);
    if (o.vary) { const f = Math.floor(i / 3); _c.multiplyScalar(1 + (hash3(f, 3.1, 7.7) - .5) * o.vary); }
    _c.toArray(col, i * 3); fx[i * 2] = o.emit || 0; fx[i * 2 + 1] = o.tint || 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aFx', new THREE.BufferAttribute(fx, 2));
  g.morphAttributes = {}; g.clearGroups();
  return g;
}
export const merge = list => mergeGeometries(list, false);

export class RigBuilder {
  constructor() { this.defs = []; this.idx = {}; this.geos = []; }
  bone(name, parent, x, y, z) {
    const p = parent ? this.defs[this.idx[parent]].w : [0, 0, 0];
    this.idx[name] = this.defs.length;
    this.defs.push({ name, parent: parent ? this.idx[parent] : -1, l: [x, y, z], w: [p[0] + x, p[1] + y, p[2] + z] });
    return this;
  }
  /** o.to = [bone, yStart, yEnd]: weights slide from this bone to that one for bendy elbows and knees. */
  add(bone, geo, color, o = {}) {
    const g = part(geo, color, o), i = this.idx[bone], d = this.defs[i], n = g.attributes.position.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), P = g.attributes.position;
    for (let v = 0; v < n; v++) {
      let w = 0;
      if (o.to) { w = clamp((P.getY(v) - o.to[1]) / (o.to[2] - o.to[1])); w = w * w * (3 - 2 * w); si[v * 4 + 1] = this.idx[o.to[0]]; }
      si[v * 4] = i; sw[v * 4] = 1 - w; sw[v * 4 + 1] = w;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.translate(...d.w); this.geos.push(g); return this;
  }
  bake() { return { geo: merge(this.geos), defs: this.defs, idx: this.idx }; }
}
export function spawnRig(baked, material, radius = 2, cy = 1) {
  const bones = baked.defs.map(d => { const b = new THREE.Bone(); b.name = d.name; b.position.set(...d.l); return b; });
  const top = new THREE.Group();
  baked.defs.forEach((d, i) => (d.parent < 0 ? top : bones[d.parent]).add(bones[i]));
  const inv = baked.inv || (baked.inv = baked.defs.map(d => new THREE.Matrix4().makeTranslation(-d.w[0], -d.w[1], -d.w[2])));
  const skeleton = new THREE.Skeleton(bones, inv), mesh = new THREE.SkinnedMesh(baked.geo, material);
  // Bones and mesh share the same parent, so binding at identity in detached mode keeps skinning in local space.
  mesh.bind(skeleton, new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cy, 0), radius);
  mesh.castShadow = true; mesh.receiveShadow = true;
  top.add(mesh);
  const b = {}; baked.defs.forEach((d, i) => (b[d.name] = bones[i]));
  return { top, mesh, bones, skeleton, b, baked };
}

// ---------- material ----------
const ramp = (() => {
  const n = 64, d = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1), s = (a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }; d[i] = 255 * (.2 + .42 * s(.36, .54) + .38 * s(.62, .84)); }
  const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const NOISE = `
float cHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(cHash(i),cHash(i+vec3(1,0,0)),f.x),mix(cHash(i+vec3(0,1,0)),cHash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(cHash(i+vec3(0,0,1)),cHash(i+vec3(1,0,1)),f.x),mix(cHash(i+vec3(0,1,1)),cHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** Soft three-tone shading, rim light, and per-creature flash, ice, moonlight and dissolve. o.vertex injects motion. */
export function creatureMat(o = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  const u = m.userData.u = {
    uFlash: { value: 0 }, uIce: { value: 0 }, uMoon: { value: o.moon ? 1 : 0 }, uDis: { value: 0 }, uGlow: { value: 1 },
    uWeapon: { value: new THREE.Color(0x35d8ff) }, uRim: { value: new THREE.Color(o.rim ?? 0xbfe0ff) }, uRimK: { value: o.rimK ?? .35 }, uH: { value: o.height ?? 1.5 }, uNight: U.uNight, uTime: U.uTime, uNear: { value: 0 },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aFx; varying vec2 vFx; varying vec3 vObj; uniform float uTime; ${o.head || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vFx=aFx; vObj=position; ${o.vertex || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vFx; varying vec3 vObj; uniform float uFlash,uIce,uMoon,uDis,uGlow,uRimK,uH,uNight,uTime,uNear; uniform vec3 uWeapon,uRim; float cEdge; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      cEdge=0.;
      if(uNear>.5){ float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(dn>smoothstep(3.2,6.2,vViewPosition.z)) discard; } // rivals never block the view
      if(uDis>.001){float n=cNoise(vObj*7./uH)*.7+cNoise(vObj*19./uH)*.3; float k=n-uDis*1.05+.02; if(k<0.)discard; cEdge=1.-smoothstep(0.,.09,k);}
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uWeapon,vFx.y);
      vec3 moonC=mix(vec3(.10,.42,.85),vec3(.46,.12,.85),smoothstep(0.,1.,vObj.y/uH));
      float cl=dot(diffuseColor.rgb,vec3(.3,.6,.1));
      diffuseColor.rgb=mix(diffuseColor.rgb,moonC*(.35+cl*1.5),uMoon*.72*(1.-vFx.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.72,.95)*(.55+cl*.8),uIce*.85);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float cF=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
      totalEmissiveRadiance+=diffuseColor.rgb*vFx.x*uGlow*(1.-uIce*.7);
      totalEmissiveRadiance+=mix(uRim*uRimK*.6,mix(uRim,vec3(.18,.5,1.),.6)*uRimK,uNight)*cF*(.4+.6*clamp(normal.y+.5,0.,1.));
      totalEmissiveRadiance+=uMoon*(moonC*.16+cF*vec3(.45,.5,1.4));
      totalEmissiveRadiance+=uIce*(cF*vec3(.5,.9,1.2)+.05);
      totalEmissiveRadiance+=cEdge*vec3(.5,1.6,2.4);
      totalEmissiveRadiance+=uFlash*vec3(1.,.95,.85);${o.fragment || ''}`);
  };
  m.customProgramCacheKey = () => 'creature' + (o.key || '');
  return m;
}

// ---------- animation ----------
const EASE = { l: t => t, i: t => t * t * t, o: t => 1 - (1 - t) ** 3, io: t => t * t * (3 - 2 * t), b: t => { const s = 1.9; t -= 1; return t * t * ((s + 1) * t + s) + 1; } };
/** Action source: { dur, hold, keys: [[time, ease, { bone:[rx,ry,rz], 'bone.p':[..], 'bone.s':[..] }], ...] } */
export function compile(baked, src) {
  const out = {};
  for (const name in src) {
    const a = src[name], tracks = {};
    for (const [t, ease, pose] of a.keys) for (const k in pose) {
      const [bn, ch] = k.split('.'), off = baked.idx[bn] * 9 + (ch === 'p' ? 3 : ch === 's' ? 6 : 0);
      (tracks[off] ||= { off, t: [], v: [], e: [] }); tracks[off].t.push(t); tracks[off].v.push(pose[k]); tracks[off].e.push(EASE[ease]);
    }
    out[name] = { name, dur: a.dur, hold: !!a.hold, tracks: Object.values(tracks) };
  }
  return out;
}
export class Animator {
  constructor(rig, actions) {
    this.rig = rig; this.actions = actions; const n = rig.bones.length * 9;
    this.base = new Float32Array(n); this.out = new Float32Array(n); this.snap = new Float32Array(n);
    this.act = null; this.t = 0; this.dur = 1; this.bt = 1; this.bd = .06; this.n = n; this.reset(this.out); this.reset(this.snap);
  }
  reset(a = this.base) { a.fill(0); for (let i = 6; i < a.length; i += 9) a[i] = a[i + 1] = a[i + 2] = 1; }
  rot(b, x, y = 0, z = 0) { const i = this.rig.baked.idx[b] * 9, p = this.base; p[i] += x; p[i + 1] += y; p[i + 2] += z; }
  pos(b, x, y, z) { const i = this.rig.baked.idx[b] * 9 + 3, p = this.base; p[i] += x; p[i + 1] += y; p[i + 2] += z; }
  scl(b, x, y, z) { const i = this.rig.baked.idx[b] * 9 + 6, p = this.base; p[i] *= x; p[i + 1] *= y; p[i + 2] *= z; }
  shoot(d) {
    this.snap.set(this.out);
    for (let i = 0; i < 9; i += 9) this.snap[i + 1] = Math.atan2(Math.sin(this.snap[i + 1]), Math.cos(this.snap[i + 1])); // root turns never unwind
    this.bt = 0; this.bd = d;
  }
  play(name, dur) { const a = this.actions[name]; if (!a) return; this.shoot(.06); this.act = a; this.t = 0; this.dur = dur || a.dur; }
  stop(d = .14) { if (this.act) { this.shoot(d); this.act = null; } }
  get progress() { return this.act ? this.t / this.dur : -1; }
  update(dt) {
    const o = this.out, base = this.base;
    if (this.act) { this.t += dt; if (this.t >= this.dur) { if (this.act.hold) this.t = this.dur; else this.stop(.16); } }
    o.set(base);
    this.bt = Math.min(1, this.bt + dt / this.bd);
    if (this.bt < 1) { const k = this.bt * this.bt * (3 - 2 * this.bt); for (let i = 0; i < this.n; i++) o[i] = this.snap[i] + (o[i] - this.snap[i]) * k; }
    if (this.act) {
      const p = this.t / this.dur;
      for (const tr of this.act.tracks) {
        let j = 0; while (j < tr.t.length && p >= tr.t[j]) j++;
        for (let c = 0; c < 3; c++) {
          const i = tr.off + c;
          if (j === tr.t.length) { o[i] = tr.v[j - 1][c]; continue; }
          const t0 = j ? tr.t[j - 1] : 0, a = j ? tr.v[j - 1][c] : this.snap[i];
          o[i] = a + (tr.v[j][c] - a) * tr.e[j]((p - t0) / (tr.t[j] - t0));
        }
      }
    }
    const B = this.rig.bones, D = this.rig.baked.defs;
    for (let i = 0, k = 0; i < B.length; i++, k += 9) {
      const b = B[i], l = D[i].l;
      b.rotation.set(o[k], o[k + 1], o[k + 2]); b.position.set(l[0] + o[k + 3], l[1] + o[k + 4], l[2] + o[k + 5]);
      b.scale.set(Math.max(o[k + 6], 1e-3), Math.max(o[k + 7], 1e-3), Math.max(o[k + 8], 1e-3));
    }
  }
}
