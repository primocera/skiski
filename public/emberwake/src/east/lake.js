// The lake built by hands: banks, stepping boulders, camp, jetty, bridge, bench, rowboat, lamp stone. Goes into the kits of build.js, so it costs no extra draws.
import * as THREE from 'three';
import { L } from './tex.js';
import { U, lit } from './light.js';
import { SHORE, ISLE, ISLET, STONES, DECKS, P, lakeD } from './lakemap.js';
import { WL, mulberry, noise, clamp, lerp } from './map.js';
const DARK = '#4a2f22', ROCK = L.stone;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// any list of triangles or quads with flat normals; o.vc(x, y, z) may shade a corner
function faces(k, F, col, l, o) { const p = []; for (const f of F) { for (let i = 1; i < f.length - 1; i++) p.push(...f[0], ...f[i], ...f[i + 1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); k.add(g, col, l, { shade: 0, fix: 1, ...o }); }
function raw(k, x, y, z, nx, ny, nz, c, u, v, l) { k.p.push(x, y, z); k.n.push(nx, ny, nz); k.c.push(c.r, c.g, c.b); k.u.push(u, v, l, 0); }
function quad(k, a, b, c, d, n, ca, cb, l, u0, u1, v0, v1) { raw(k, ...a, ...n, ca, u0, v0, l); raw(k, ...c, ...n, cb, u0, v1, l); raw(k, ...b, ...n, ca, u1, v0, l); raw(k, ...b, ...n, ca, u1, v0, l); raw(k, ...c, ...n, cb, u0, v1, l); raw(k, ...d, ...n, cb, u1, v1, l); }

const LIP = new THREE.Color('#c4aa9c'), BACK = new THREE.Color('#3a3022'), TOP = new THREE.Color('#8a7270'), LOW = new THREE.Color('#4e4244'), S = 24 / 128;
export function banks(K, ring, y, h = 1) { // a thin pale lip and a low plum wall along a closed shore line
  const n = ring.length; let run = 0; const N = ring.map((a, i) => { const b = ring[(i + 1) % n], z = ring[(i + n - 1) % n]; let x = b[1] - z[1], w = -(b[0] - z[0]); const l = Math.hypot(x, w) || 1; x /= l; w /= l; return lakeD(a[0] + x * 0.12, a[1] + w * 0.12) > lakeD(a[0] - x * 0.12, a[1] - w * 0.12) ? [-x, -w] : [x, w]; });
  const flip = (() => { const a = ring[0], b = ring[1], m = N[0]; return (b[0] - a[0]) * m[1] - (b[1] - a[1]) * m[0] > 0; })();
  for (let i = 0; i < n; i++) {
    let j = (i + 1) % n, a = ring[i], b = ring[j], p = N[i], q = N[j]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.max(a[1], b[1]) > 27) { run += len; continue; } let u0 = run * S, u1 = (run + len) * S; run += len; if (!flip) { [a, b, p, q, u0, u1] = [b, a, q, p, u1, u0]; }
    const k = K((a[1] + b[1]) / 2), m = clamp(((p[1] + q[1]) / 2 + 0.45) / 0.5), lip = BACK.clone().lerp(LIP, m), o = lerp(0.02, 0.045, m), e = -0.03, yy = y + 0.012;
    quad(k, [a[0] + p[0] * e, yy, a[1] + p[1] * e], [b[0] + q[0] * e, yy, b[1] + q[1] * e], [a[0] + p[0] * o, yy, a[1] + p[1] * o], [b[0] + q[0] * o, yy, b[1] + q[1] * o], [0, 1, 0], lip, lip, L.soft, u0, u1, 0, 0.02);
    const f = 0.02; quad(k, [a[0] + p[0] * o, yy, a[1] + p[1] * o], [b[0] + q[0] * o, yy, b[1] + q[1] * o], [a[0] + p[0] * f, WL - 0.3, a[1] + p[1] * f], [b[0] + q[0] * f, WL - 0.3, b[1] + q[1] * f], [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], TOP, LOW, L.dirt, u0, u1, 0, 0.16 * h);
  }
}
// A boulder with a flat belly: a dome over the wobbling outline of the stepping stone
function boulder(k, s, y, hgt, col, seed) {
  const A = 14, R = 5, r = mulberry(seed * 31 + 7), pt = []; const out = a => s.r * (1 + 0.07 * Math.sin(a * 2 + s.i * 1.9) + 0.05 * Math.sin(a * 3 + s.i * 4.1) + 0.03 * Math.sin(a * 5 + s.i)) - 0.03;
  for (let j = 0; j <= R; j++) { const t = j / R, w = Math.pow(1 - t, 0.42), row = []; for (let i = 0; i < A; i++) { const a = i / A * 6.283, q = out(a) * w * (j && j < R ? 0.95 + r() * 0.1 : 1); row.push([s.x + Math.cos(a) * q, y + hgt * Math.pow(t, 0.8) * (j && j < R ? 0.93 + r() * 0.14 : 1), s.z + Math.sin(a) * q * s.q]); } pt.push(row); }
  const p = [], idx = []; for (const row of pt) for (const v of row) p.push(...v); for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A; idx.push(a, a + A, b, b, a + A, b + A); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, col, ROCK, { shade: 0.3 });
}
export function lakeProps(K, map) {
  const r = mulberry(91);
  banks(K, SHORE, 0); banks(K, ISLE, 0); banks(K, ISLET, 0);
  for (const s of STONES) { const ring = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = s.r * (1 + 0.07 * Math.sin(a * 2 + s.i * 1.9) + 0.05 * Math.sin(a * 3 + s.i * 4.1) + 0.03 * Math.sin(a * 5 + s.i)); ring.push([s.x + Math.cos(a) * q, s.z + Math.sin(a) * q * s.q]); } banks(K, ring, -0.2, 0.6); boulder(K(s.z), s, -0.2, 0.66, ['#a88a78', '#94766a', '#ac8a74', '#b08e78', '#a4846e'][s.i], s.i + 1); }
  { // tent: a dark ridge tent, front to the south, a pole stands before the flap
    const t = P.tent, k = K(t.z), w = 1.12, f = t.z + 1.35, b = t.z - 0.62, h = 1.95, x = t.x, hb = 1.98, D = '#5a3b31', E = '#6d4632';
    faces(k, [[[x - w, 0, f], [x, h, f - 0.1], [x + 0.06, hb, b], [x - w + 0.1, 0, b]]], D, L.cloth); faces(k, [[[x, h, f - 0.1], [x + w, 0, f], [x + w + 0.1, 0, b], [x + 0.06, hb, b]]], E, L.cloth);
    faces(k, [[[x - w, 0, f], [x + w, 0, f], [x, h, f - 0.1]]], '#4b322c', L.cloth); faces(k, [[[x + w, 0, b], [x - w, 0, b], [x + 0.06, hb, b]]], D, L.cloth);
    for (const s of [-1, 1]) k.rod([x + s * w, 0.03, f], [x, h + 0.02, f - 0.09], 0.022, '#3a2620', L.bark); k.rod([x, h, f - 0.05], [x + 0.06, hb, b], 0.022, '#7a4c38', L.bark).rod([x + 0.06, hb - 0.4, b - 0.04], [x + 0.06, hb + 0.14, b - 0.04], 0.035, '#8a4a35', L.bark);
    k.rod([x + 0.02, 0, f + 0.62], [x - 0.02, h + 0.02, f + 0.02], 0.03, '#b0774a', L.bark);
    const q = P.pack; k.at(q.x, 0, q.z, 0.35).box(0, 0, 0, 0.62, 0.75, 0.45, '#7a3f2c', L.plank).box(0, 0.75, 0, 0.68, 0.09, 0.5, '#9a5238', L.plank).end();
  }
  { // standing stone: a leaf shaped slab, twice the hero and more, leaning east
    const m = P.menhir, k = K(m.z), prof = [[0, 0.38], [0.5, 0.46], [1.4, 0.5], [2.3, 0.45], [3, 0.35], [3.5, 0.2], [3.78, 0.06]], lean = y => 0.15 * y + 0.006 * y * y, F = [], Q = [], cut = (h, w, i) => { const c = m.x + lean(h), j = noise(i * 3.1, 2) * 0.05; return { a: [c - w - 0.03 + j, h, m.z - 0.02], b: [c - w + 0.12 + j, h, m.z + 0.2 - h * 0.02], c: [c + w - 0.05, h, m.z + 0.24 - h * 0.02], d: [c + w, h, m.z - 0.05], e: [c, h, m.z - 0.22] }; };
    for (let i = 0; i < prof.length - 1; i++) { const a = cut(prof[i][0] - (i ? 0 : 0.1), prof[i][1], i), b = cut(prof[i + 1][0], prof[i + 1][1], i + 1); Q.push([a.a, a.b, b.b, b.a]); F.push([a.b, a.c, b.c, b.b], [a.c, a.d, b.d, b.c]); Q.push([a.d, a.e, b.e, b.d], [a.e, a.a, b.a, b.e]); }
    const t = cut(3.78, 0.05, 6); F.push([t.b, t.c, t.d, t.e, t.a]); faces(k, F, '#dcbc9c', ROCK); faces(k, Q, '#6b5a5e', ROCK);
  }
  { // bench: two boards on short legs
    const b = P.bench, k = K(b.z); k.box(b.x, 0.36, b.z - 0.13, 1.68, 0.07, 0.2, '#a4604a', L.soft).box(b.x, 0.36, b.z + 0.12, 1.68, 0.07, 0.2, '#8a4a3a', L.soft); for (const s of [-0.62, 0.62]) k.box(b.x + s, 0, b.z, 0.12, 0.36, 0.36, DARK, L.plank);
  }
  { // old mail box on a stump
    const b = P.box, k = K(b.z); k.box(b.x, 0, b.z, 0.42, 0.85, 0.4, '#5c403a', L.plank).box(b.x, 0.85, b.z, 0.54, 0.42, 0.5, '#7a5a54', L.plank).box(b.x, 1.27, b.z, 0.6, 0.07, 0.56, '#8d6660', L.soft);
  }
  { // the lamp stone: a cobbled ring and a leaning wick stone, our own mark
    const s = P.shrine, k = K(s.z); for (const [n, R, w, c] of [[17, 0.86, 0.27, '#c0a48e'], [11, 0.55, 0.29, '#a88e7c']]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R; k.at(s.x + Math.cos(a) * R, -0.03, s.z + Math.sin(a) * R, -a, 0, (r() - 0.5) * 0.12).box(0, 0, 0, w, 0.1 + r() * 0.05, 6.283 * R / n - 0.035, r() < 0.3 ? '#94806f' : c, L.soft).end(); } k.cyl(s.x, 0, s.z, 0.42, 0.4, 0.07, '#6d584a', L.soft, 9);
    k.at(s.x, 0, s.z, 0.2, 0, -0.16).cyl(0, 0, 0, 0.27, 0.23, 0.72, '#c0a08c', ROCK, 7).cyl(0, 0.72, 0, 0.23, 0.13, 0.34, '#cbb0a4', ROCK, 7).end();
  }
  { // the crag beside the jetty path
    const c = P.crag, k = K(c.z), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.86 + noise(x * 1.7 + 9, z * 1.7 + y * 1.3 + 4) * 0.34; p.setXYZ(i, x * q * 1.75 + y * 0.55 + c.x, (y * q + 0.4) * 2.6, z * q * 1.6 + c.z); } g.computeVertexNormals(); k.add(g, '#a07c6a', ROCK, { shade: 0.6 });
    for (const [a, h, q] of [[2.5, 1.1, 0.24], [2.75, 0.75, 0.18], [2.2, 1.5, 0.16], [1.9, 0.6, 0.2]]) k.cyl(c.x + Math.cos(a) * 1.55 + (h - 1) * 0.35, h, c.z + Math.sin(a) * 1.5, q, q * 0.55, 0.09, '#8f3a2c', L.soft, 8);
  }
  for (const d of DECKS) {
    const span = d.kind === 'span', k = K((d.z0 + d.z1) / 2), a0 = span ? d.x0 : d.z0, a1 = span ? d.x1 : d.z1, b0 = span ? d.z0 : d.x0, b1 = span ? d.z1 : d.x1, W = b1 - b0, m = (b0 + b1) / 2; let i = 0;
    for (let a = a0 + 0.13; a < a1; a += 0.27, i++) { const c = ['#b06c48', '#bc764e', '#a46244', '#b47050'][r() * 4 | 0], o = (r() - 0.5) * 0.06, h = d.y - 0.1 - r() * 0.012; if (span) k.box(a, h, m + o, 0.25, 0.1, W, c, L.bark); else k.box(m + o, h, a, W, 0.1, 0.25, c, L.bark, { turn: 1 }); }
    for (const s of [b0 + 0.14, b1 - 0.14]) span ? k.box((a0 + a1) / 2, d.y - 0.32, s, a1 - a0, 0.22, 0.16, DARK, L.bark) : k.box(s, d.y - 0.32, (a0 + a1) / 2, 0.16, 0.22, a1 - a0, DARK, L.bark);
    if (span) { for (const s of [b0 + 0.02, b1 - 0.02]) { for (const a of [a0 + 0.35, a1 - 0.72]) k.box(a, -1, s, 0.26, 1.65, 0.26, '#6d3f2c', L.bark); k.box((a0 + a1) / 2, d.y, s, a1 - a0 - 0.6, 0.09, 0.13, '#7d4a30', L.bark); } }
    else for (const s of [b0 - 0.03, b1 + 0.03]) { k.box(s, d.y - 0.02, (a0 + a1) / 2, 0.1, 0.1, a1 - a0, '#a8683f', L.bark); for (let a = a0 + 0.08, q = 0; a < a1; a += 1.32, q++) { k.box(s, -1.6, a, 0.15, q ? 1.9 : 2.5, 0.15, '#9a5a3a', L.bark); if (!q) k.box(s, 0.9, a, 0.2, 0.08, 0.2, '#5d3324', L.soft); } }
  }
  { // rowboat, seen from above: an open leaf with two thwarts
    const b = P.boat, k = K(b.z).at(b.x, WL - 0.02, b.z, 0.72, 0, 0.05), n = 9, half = t => 0.52 * Math.pow(1 - Math.pow(Math.abs(t), 2.3), 0.8), out = [], inn = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; out.push([half(t), t * 1.25, 0.34 + 0.16 * t * t]); inn.push([half(t) * 0.86, t * 1.16]); }
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [w0, z0, h0] = out[i], [w1, z1, h1] = out[i + 1], [v0, y0] = inn[i], [v1, y1] = inn[i + 1], q = f => s > 0 ? f : [...f].reverse(); faces(k, [q([[s * w1, h1, z1], [s * w0, h0, z0], [s * w0 * 0.8, 0, z0 * 0.94], [s * w1 * 0.8, 0, z1 * 0.94]].reverse())], '#5e3a30', L.soft); faces(k, [q([[s * w0, h0, z0], [s * w1, h1, z1], [s * v1, h1, y1], [s * v0, h0, y0]].reverse())], '#9c7c6c', L.soft); faces(k, [q([[s * v0, h0, y0], [s * v1, h1, y1], [s * v1 * 0.7, 0.05, y1 * 0.92], [s * v0 * 0.7, 0.05, y0 * 0.92]].reverse())], '#6c4638', L.soft); faces(k, [q([[s * v0 * 0.7, 0.05, y0 * 0.92], [s * v1 * 0.7, 0.05, y1 * 0.92], [0, 0.05, y1 * 0.92], [0, 0.05, y0 * 0.92]].reverse())], '#5c5a4a', L.soft); }
    for (const t of [-0.5, 0.42]) k.box(0, 0.24, t * 1.1, half(t) * 1.8, 0.05, 0.13, '#8d5a44', L.soft); k.end();
  }
}
// One extra draw: the glowing ring and wisp of the lamp stone and a thread of smoke over the camp fire
export function lakeFx(scene) {
  const p = [], q = [], idx = []; const add = (x, y, z, k, s) => { const i = p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, z); q.push(a, b, k, s); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  add(P.shrine.x, 0.06, P.shrine.z, 0, 1.62); add(P.shrine.x + 0.5, 1.62, P.shrine.z - 0.1, 1, 0.42); for (let i = 0; i < 7; i++) add(P.fire.x, 0.9, P.fire.z - 0.1, 2 + i / 7, 0.3); for (let i = 0; i < 6; i++) add(P.shrine.x + 0.6, 1.7, P.shrine.z - 0.1, 3 + i / 6, 0.05);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(6.3, 1, 6), 8);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: /* glsl */`attribute vec4 q; uniform float uTime; varying vec4 vQ; void main() {
    vQ = q; vec3 P = position; if (q.z < .5) { P += vec3(q.x, 0., -q.y) * q.w; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); return; }
    float s = q.w, t = fract(q.z); if (q.z < 1.5) P.y += sin(uTime * 1.6) * .06; else if (q.z < 3.) { t = fract(t + uTime * .28); P += vec3(t * t * .5 + sin(t * 9. + q.z * 40.) * .06, t * 1.7, 0.); s *= .5 + t; vQ.w = t; } else { t = fract(t + uTime * .22); P += vec3(t * .9, t * .55 + sin(t * 8. + q.z * 60.) * .12, sin(q.z * 90.) * .25); vQ.w = t; }
    vec4 v = viewMatrix * vec4(P, 1.); v.xy += q.xy * s; gl_Position = projectionMatrix * v; }`, fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform float uTime, uNight; varying vec4 vQ; void main() {
    vec2 p = vQ.xy; float r = length(p); vec3 blue = vec3(.36, .74, 1.);
    if (vQ.z < .5) { p = (floor(p * 46.) + .5) / 46.; r = length(p); float a = atan(p.y, p.x), n = 8., s = fract((a / 6.2832 + uTime * .006) * n) - .5, d = r - .81; vec2 f = vec2(s * 6.2832 / n * r, d);
      float ring = smoothstep(.030, .012, abs(r - .965)) + .8 * smoothstep(.022, .008, abs(r - .66)); // between the rings: eight little lamp flames and wicks
      float drop = abs(length(f * vec2(1.5, 1.) + vec2(0., .02)) - .062 + f.y * .35), rune = smoothstep(.022, .006, drop) + smoothstep(.014, .004, abs(f.x)) * step(-.11, f.y) * step(f.y, -.05), tick = step(.44, abs(s)) * step(abs(d), .10);
      float v = ring + rune * .85 + tick * .35; if (r > 1.) discard; gl_FragColor = vec4(blue * (1. + uNight), (v * .52 + .09 * smoothstep(1., .4, r)) * (.86 + .14 * sin(uTime * 1.4))); }
    else if (vQ.z < 1.5) { float c = smoothstep(.36, .20, r), h = pow(max(1. - r, 0.), 2.); gl_FragColor = vec4(mix(blue, vec3(1.3, 1.5, 1.6), c), min(1., c + h * .75)); }
    else if (vQ.z < 3.) { float n = texture2D(uNoise, p * .06 + vec2(vQ.z * 3., -vQ.w * .1)).b; float a = smoothstep(1., .2, r + (n - .5) * 1.3) * smoothstep(0., .25, vQ.w) * smoothstep(1., .35, vQ.w); gl_FragColor = vec4(mix(vec3(.62, .60, .56), vec3(.25, .28, .34), uNight), a * .36); }
    else gl_FragColor = vec4(vec3(.3, .85, .9) * 1.2, step(max(abs(p.x), abs(p.y)), .9) * sin(vQ.w * 3.14) * .8);
  }` })); m.renderOrder = 5; m.matrixAutoUpdate = false; scene.add(m); return m;
}
