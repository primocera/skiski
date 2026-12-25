import * as THREE from 'three';
import { mulberry, lerp, U } from '../shared.js';

const perm = new Float32Array(65536); { const r = mulberry(77); for (let i = 0; i < 65536; i++) perm[i] = r(); }
const at = (x, y) => perm[((y & 255) << 8) | (x & 255)];
export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(at(ix, iy), at(ix + 1, iy), fx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy);
}
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + noise(x * 4.3 + 2, y * 4.3 + 7) * 0.15;
export const lin = hex => new THREE.Color(hex); // hex is read as sRGB and stored linear

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

// Tiling brush-stroke noise used by the ground, clouds and water.
let detail;
export function detailTexture() {
  if (detail) return detail;
  const n = 256, d = new Uint8Array(n * n * 4);
  const tile = (x, y, p) => { // periodic value noise
    const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const m = (a, b) => at(((a % p) + p) % p + p * 3, ((b % p) + p) % p);
    return lerp(lerp(m(ix, iy), m(ix + 1, iy), fx), lerp(m(ix, iy + 1), m(ix + 1, iy + 1), fx), fy);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4;
    const a = tile(u * 8, v * 8, 8) * 0.4 + tile(u * 16, v * 16, 16) * 0.3 + tile(u * 32, v * 32, 32) * 0.3;
    const b = tile(u * 32, v * 8, 32 > 8 ? 32 : 8) * 0.5 + tile(u * 64, v * 32, 64) * 0.5;
    d[i] = a * 255; d[i + 1] = b * 255; d[i + 2] = tile(u * 64, v * 64, 64) * 255; d[i + 3] = 255;
  }
  detail = new THREE.DataTexture(d, n, n);
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.magFilter = THREE.LinearFilter;
  detail.minFilter = THREE.LinearMipmapLinearFilter; detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true;
  return detail;
}

// Night turns every surface navy and violet but keeps some of its own hue, so it stays readable.
export const NIGHT_GLSL = /* glsl */`
uniform float uNight, uTime, uDusk;
vec3 nightTone(vec3 c, vec3 tint, float keep) {
  float l = dot(c, vec3(.3, .55, .15)); l = l * 1.25 / (1. + 1.6 * l);
  return mix(c, mix(l * tint, c * vec3(.40, .52, .92), keep), uNight);
}`;
export const CLOUD_GLSL = /* glsl */`
float cloudShade(vec2 p, float t) {
  float s = sin(p.x * .047 + t * .06 + sin(p.y * .061) * 1.6) * sin(p.y * .052 - t * .035 + sin(p.x * .039 + 1.) * 1.8) + .28 * sin(p.x * .17 + p.y * .13 + t * .08);
  return mix(.72, 1.1, smoothstep(-.42, .34, s));
}`;
export const baseUniforms = s => { s.uniforms.uNight = U.uNight; s.uniforms.uTime = U.uTime; s.uniforms.uDusk = U.uDusk; };

// Collects primitives into one vertex-coloured mesh. glow = [night glow, ring glow].
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.stack = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = 0, ring = 0, vary = 0.08 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = this.stack.at(-1).clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), c = lin(color), P = g.attributes.position, N = g.attributes.normal;
    const k0 = 1 + (perm[(this.p.length * 7) & 65535] - 0.5) * vary * 2;
    geo.computeBoundingBox(); const bb = geo.boundingBox, hy = Math.max(1e-3, bb.max.y - bb.min.y);
    for (let i = 0; i < P.count; i++) {
      const k = k0 * (0.86 + 0.2 * (P.getY(i) - bb.min.y) / hy); // painted-in gradient
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r * k, c.g * k, c.b * k); this.g.push(glow, ring);
    }
    return this;
  }
  box(w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(rt, rb, h, color, o = {}, seg = 8) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, o); }
  ball(r, color, o, d = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), color, o); }
  /** the same as build, one list at a time */
  * buildSlow() {
    const g = new THREE.BufferGeometry(); for (const [name, key, size] of [['position', 'p', 3], ['normal', 'n', 3], ['color', 'c', 3], ['aGlow', 'g', 2]]) {
      const a = this[key], d = new Float32Array(a.length); for (let i = 0; i < a.length;) { const e = Math.min(a.length, i + 60000); for (; i < e; i++) d[i] = a[i]; yield; } g.setAttribute(name, new THREE.BufferAttribute(d, size)); this[key] = null; }
    return g;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aGlow', f(this.g, 2));
    return g;
  }
}
