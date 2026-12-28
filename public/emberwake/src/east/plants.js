import * as THREE from 'three';
import { X0, Z0, W, H, trees, bushes, LZ, DECKS, RAISED, WL, mulberry, noise, fbm, smooth, clamp, lerp, edgeD } from './map.js';
import { lit } from './light.js';
import { leafTexture, grassTexture } from './tex.js'; import { bareAt } from '../game/riddle-places.js';
import { shade, meadow, REEDS, FRAMED } from './lakemap.js';

const WIND = `float gust = sin(dot(P.xz, vec2(.23, .15)) - uTime * 1.3 + sin(P.z * .13 + uTime * .3) * 1.8);`;
// grass is a card that faces the camera (which never turns): two triangles a tuft, drawn pixels for the blades
const card = top => ({ p: [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], c: null, idx: [0, 1, 2, 0, 2, 3], top });
const cardMat = top => lit('card' + top, { map: grassTexture(), alphaTest: 0.5, side: THREE.DoubleSide, wrap: 0.5,
  vhead: 'attribute vec4 iPos; attribute vec2 iRot; attribute vec4 iCol; varying vec2 vG; varying vec3 vC;', normal: 'vec3 objectNormal = vec3(0., 1., 0.);',
  vert: /* glsl */`{ vec3 P = iPos.xyz; float H = iRot.y; ${WIND}
    transformed = vec3(position.x * iRot.x, position.y * H, 0.); float hh = position.y * position.y * H; transformed.xz += vec2(.9, .3) * hh * (.05 + .09 * gust + .03 * sin(uTime * 3.1 + P.x * 1.9 + P.z * 2.3));
    vec2 aw = P.xz - uHero.xz; float pl = length(aw), push = (1. - smoothstep(.25, 1., pl)) * step(abs(P.y - uHero.y), 1.2); transformed.x += sign(aw.x + .01) * push * position.y * .3; transformed.y *= 1. - push * .5; transformed += P;
    vG = vec2((iPos.w + .5 + position.x * .96) / 8., position.y * ${top.toFixed(3)}); vC = iCol.rgb * iCol.rgb * 2. * mix(.6, 1., iCol.a); }`,
  head: 'varying vec2 vG; varying vec3 vC;', color: 'vec4 tx = texture2D(map, vG); if (tx.a < .5) discard; vec3 leaf = mix(vec3(.030, .040, .012), vec3(.325, .360, .068), tx.r * tx.r * .55 + tx.r * .45) * vC; diffuseColor = vec4(tx.g > .75 ? vec3(.200, .062, .030) * (.35 + tx.r) : tx.g > .25 ? vec3(.115, .075, .045) * (.4 + tx.r * 1.6) : leaf, 1.);',
  nfrag: 'normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);' });
function flower(petal, heart, seed) {
  const r = mulberry(seed), p = [], c = [], idx = []; const tri = (a, col) => { const i = p.length / 3, k = new THREE.Color(col); for (const v of a) { p.push(...v); c.push(k.r, k.g, k.b); } idx.push(i, i + 1, i + 2); };
  for (let f = 0; f < 4; f++) {
    const a = f * 1.7 + r(), d = 0.06 + r() * 0.24, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.32 + r() * 0.24, R = 0.085; tri([[x - 0.014, 0, z], [x + 0.014, 0, z], [x, h, z]], '#5d7d34');
    for (let k = 0; k < 4; k++) { const t = k * 1.571 + 0.4, u = t + 0.75, w = t - 0.75; tri([[x, h, z], [x + Math.cos(w) * R, h + 0.02 - Math.sin(w) * 0.05, z + Math.sin(w) * R], [x + Math.cos(u) * R, h + 0.02 - Math.sin(u) * 0.05, z + Math.sin(u) * R]], petal); }
    tri([[x - 0.035, h + 0.03, z + 0.02], [x + 0.035, h + 0.03, z + 0.02], [x, h + 0.045, z - 0.04]], heart);
  }
  return { p, c, idx };
}
const bladeMat = kind => lit('blade' + kind, {
  side: THREE.DoubleSide, wrap: 0.75,
  vhead: `attribute vec4 iPos, iCol; attribute vec2 iRot; ${kind ? 'attribute vec3 aCol;' : ''} varying vec3 vC;`,
  normal: 'vec3 objectNormal = normalize(vec3((fract(iPos.w * 13.) - .5) * .7, 1., .35));',
  vert: /* glsl */`{
    vec3 P = iPos.xyz; float H = iRot.y; ${WIND}
    transformed = vec3(position.x * cos(iRot.x) - position.z * sin(iRot.x), position.y, position.x * sin(iRot.x) + position.z * cos(iRot.x)) * vec3(mix(1., H, .5), H, mix(1., H, .5));
    float hh = position.y * position.y * H; transformed.xz += vec2(.9, .4) * hh * (.10 + .13 * gust + .04 * sin(uTime * 3.1 + P.x * 1.9 + P.z * 2.3));
    vec2 aw = P.xz - uHero.xz; float pl = length(aw), push = (1. - smoothstep(.2, 1., pl)) * step(abs(P.y - uHero.y), 1.2); transformed.xz += aw / max(pl, .06) * push * position.y * .4; transformed.y *= 1. - push * .6;
    transformed += P;
    ${kind ? 'vC = aCol;' : 'vec3 b = iCol.rgb * iCol.rgb; vC = b * mix(vec3(.42, .50, .44), vec3(1.55, 1.42, 1.15), position.y) * (1. + .18 * max(gust, 0.) * position.y);'}
    vC *= mix(.45, 1., iCol.a); { float g = dot(vC, vec3(.35, .5, .15)); vC = mix(vC, vec3(g * 1.12, g * 1., g * .68), uNight * .6); }
  }`,
  head: 'varying vec3 vC;', color: 'diffuseColor.rgb = vC;', nfrag: 'normal = normalize(vNormal);',
});
function field(scene, geo, mat, items, CELL, shadow) {
  const cells = new Map(); for (const it of items) { const k = Math.floor(it.x / CELL) + ',' + Math.floor(it.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
  const pos = new THREE.Float32BufferAttribute(geo.p, 3), col = geo.c && new THREE.Float32BufferAttribute(geo.c, 3);
  for (const l of cells.values()) {
    const n = l.length, P = new Float32Array(n * 4), R = new Float32Array(n * 2), C = new Uint8Array(n * 4); let y0 = 1e9, y1 = -1e9;
    l.forEach((t, i) => { P.set([t.x, t.y, t.z, t.w], i * 4); R.set([t.a, t.h], i * 2); C.set(t.c, i * 4); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y); });
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.idx); g.setAttribute('position', pos); g.setAttribute('normal', pos); if (col) g.setAttribute('aCol', col);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iRot', new THREE.InstancedBufferAttribute(R, 2)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(C, 4, true)); g.instanceCount = n;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((Math.floor(l[0].x / CELL) + 0.5) * CELL, (y0 + y1) / 2 + 0.4, (Math.floor(l[0].z / CELL) + 0.5) * CELL), CELL * 0.72 + (y1 - y0) / 2 + 0.6);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
  }
}
export function createGrass(scene, map, mobile) {
  const r = mulberry(31), st = 0.33, grass = [], reeds = [], fl = [[], [], []], S = map.sample, m8 = v => clamp(Math.round(v), 0, 255), M = [0, 0];
  for (let z = -156; z < 28; z += st) for (let x = X0 + 1; x < X0 + W - 1; x += st) {
    const X = x + (r() - 0.5) * st * 1.6, Z = z + (r() - 0.5) * st * 2.2, w = r(), k = r(), e = edgeD(X, Z), lake = Z > LZ; if (e < (lake ? -19 : -8)) continue;
    const wd = S(map.water, X, Z); if (wd < (lake ? 0.14 : 0.18)) continue; const p = S(map.path, X, Z), pv = S(map.pave, X, Z); if (p > 0.32 + k * 0.2 || pv > 0.42 + (k > (Z < -49 && Z > -73 ? 0.985 : 0.93) ? 1 : 0)) continue;
    let h; if (lake) { meadow(X, Z, M); h = k > M[0] ? (0.26 + noise(X * 0.5, Z * 0.5) * 0.24) * (0.8 + w * 0.5) : 0.98 * M[1] * (0.8 + w * 0.36); if (k > M[0] && w < 0.2) continue; } else { const cl = noise(X * 0.42, Z * 0.42); if (cl < 0.46 && k > 0.25) continue; h = (0.42 + cl * 0.42) * (0.75 + k * 0.4) * (1 - p) + (e < 1.5 ? 0.12 : 0); }
    if (Math.abs(map.ground(X + 0.25, Z) - map.ground(X - 0.25, Z)) + Math.abs(map.ground(X, Z + 0.25) - map.ground(X, Z - 0.25)) > (lake ? 0.75 : 0.55)) continue;
    const sd = S(map.solidD, X, Z); if (sd < 0.05 || RAISED.some(b => X > b.x0 - 0.1 && X < b.x1 + 0.1 && Z > b.z0 - 0.1 && Z < b.z1 + 0.15) || DECKS.some(b => X > b.x0 - 0.2 && X < b.x1 + 0.2 && Z > b.z0 - 0.1 && Z < b.z1 + 0.1)) continue;
    const y = map.ground(X, Z), big = fbm(X * 0.09, Z * 0.09), t = r(), v = 0.88 + noise(X * 0.8 + 9, Z * 0.8) * 0.24; const c = [lerp(168, 190, big) * v, lerp(178, 184, big) * v, lerp(172, 180, big) * v]; // stored as square roots
    grass.push({ x: X, y: y - 0.03, z: Z, w: t * 4 | 0, a: (k * 97 % 1 < 0.5 ? -1 : 1) * (0.6 + w * 0.16), h, c: [m8(c[0]), m8(c[1]), m8(c[2]), m8(255 * smooth(-0.3, 1, sd) * (lake ? shade(X, Z) ** 1.6 : 1))] });
  }
  const reed = (x, z, h, d) => reeds.push({ x, y: Math.max(map.ground(x, z), WL - 0.3) - 0.03, z, w: 5 + (r() * 3 | 0), a: (r() < 0.5 ? -1 : 1) * 0.6, h, c: [178, 180, 176, 255] });
  for (const [a, b, n, deep] of REEDS) for (let i = 0; i < n; i++) { const t = (i + r()) / n; reed(lerp(a[0], b[0], t) + (r() - 0.5) * deep, lerp(a[1], b[1], t) + (r() - 0.5) * deep, 1.42 + r() * 0.42); }
  for (let i = 0; i < 6500; i++) { const X = X0 + 2 + r() * (W - 4), Z = 24 - r() * 136, d = S(map.water, X, Z), lake = Z > LZ; if (d < (lake ? 0.12 : -1.1) || d > 0.55 || noise(X * 0.3 + 5, Z * 0.3) < 0.56 || lake && FRAMED(X, Z) || S(map.path, X, Z) > 0.25 || S(map.solidD, X, Z) < 0.1 || edgeD(X, Z) < -6 || DECKS.some(b => X > b.x0 - 0.5 && X < b.x1 + 0.5 && Z > b.z0 - 0.8 && Z < b.z1 + 0.6)) continue; reed(X, Z, 1.2 + r() * 0.5); }
  { // tufts that hang over the earth bank, and dry ones on its face
    for (let i = 0; i < 620; i++) { const x = 9.6 + r() * 11.5, z = -9.8 + r() * 4.8, d = S(map.water, x, z); if (d < 0.2 || d > 0.95) continue; const y = map.ground(x, z); if (y < 0.12) continue; const top = y > 0.85, v = 0.8 + r() * 0.35; grass.push({ x, y: y - 0.06, z: z + 0.03, w: r() * 4 | 0, a: 0.6, h: top ? 0.7 : 0.5, c: top ? [m8(172 * v), m8(176 * v), 170, 255] : [m8(196 * v), m8(118 * v), 120, 255] }); }
  }
  for (const [x, z] of [[1.05, 11.85], [-12.8, -0.9], [-11.9, -1.3], [-13.6, 0.4], [-12.4, 0.7], [-9.2, -7.2], [-8.6, -6.8], [18.4, -10], [17.6, -10.6], [11.3, 11.4], [12.6, 11.2], [22.6, 1.2], [19.4, 5.2]]) for (let i = 0; i < 2; i++) grass.push({ x: x + i * 0.12, y: map.ground(x, z) - 0.02, z: z + i * 0.1, w: 4, a: i ? -0.8 : 0.85, h: 0.78, c: [180, 180, 180, 255] });
  const okF = (x, z) => !DECKS.some(b => x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4) && S(map.water, x, z) > 0.3 && S(map.path, x, z) < 0.3 && S(map.pave, x, z) < 0.55 && S(map.solidD, x, z) > 0.15 && edgeD(x, z) > -1.2 && z > -155 && !RAISED.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  for (let i = 0; i < 188; i++) { const cx = X0 + 6 + r() * (W - 12), cz = 24 - r() * 176, k = i % 3 === 2 && cz > -44 ? 1 + (i / 3 | 0) % 2 : 0; for (let q = 0; q < (cz < -44 ? 11 : 34); q++) { const a = r() * 6.283, d = 2.6 * Math.sqrt(r()), x = cx + Math.cos(a) * d * 1.4, z = cz + Math.sin(a) * d; if (okF(x, z)) fl[k].push({ x, y: map.ground(x, z) - 0.02, z, w: r(), a: r() * 6.283, h: 0.9 + r() * 0.5, c: [255, 255, 255, 255] }); } }
  { const bare = bareAt('east'); for (const l of [grass, ...fl]) for (let i = l.length; i--;) if (bare(l[i].x, l[i].z)) l.splice(i, 1); } // the small fire on the right side
  field(scene, card(0.375), cardMat(0.375), grass, mobile ? 16 : 12); field(scene, card(1), cardMat(1), reeds, mobile ? 40 : 24);
  const fm = bladeMat(1); field(scene, flower('#f0ead2', '#e8b23a', 2), fm, fl[0], mobile ? 30 : 24); field(scene, flower('#e08a3c', '#7a3a1c', 4), fm, fl[1], mobile ? 30 : 24); field(scene, flower('#8f86d8', '#f0e6b0', 6), fm, fl[2], mobile ? 30 : 24);
  return { grass: grass.length, reeds: reeds.length };
}

// ---- trees ----------------------------------------------------------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function treeGeo(kind, seed, q) {
  const r = mulberry(seed), P = [], Nn = [], T = [], C = [], K = [], I = []; let n = 0; // C = shade, K = 1 leaf 0 wood
  const vert = (p, m, u, v, c, k) => { P.push(p.x, p.y, p.z); Nn.push(m.x, m.y, m.z); T.push(u, v); C.push(c); K.push(k); return n++; };
  const tube = (pts, r0, r1, seg) => { const cu = new THREE.CatmullRomCurve3(pts), m = pts.length + 2; let prev; for (let i = 0; i <= m; i++) { const t = i / m, c = cu.getPointAt(t), ring = [], R = lerp(r0, r1, t) + r0 * 0.9 * (r0 > 0.2 ? Math.pow(1 - t, 9) : 0); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.283, d = V(Math.cos(a), 0, Math.sin(a)); ring.push(vert(c.clone().addScaledVector(d, R), d, (k / seg) * 0.2 + 0.77, t, (k & 1 ? 0.8 : 1.1) * (0.7 + t * 0.5), 0)); } if (prev) for (let k = 0; k < seg; k++) I.push(prev[k], ring[k], prev[k + 1], prev[k + 1], ring[k], ring[k + 1]); prev = ring; } };
  const card = (c, nrm, face, sx, sy, tile, sh, flip, up) => { const u = up ? V(face.z, 0, -face.x).normalize() : V(-face.z, 0.001, face.x).normalize(), v = up || V(0, 0, 0).crossVectors(face, u).normalize(); const u0 = tile / 4 + 0.004, u1 = (tile + 1) / 4 - 0.004, q0 = (a, b) => vert(c.clone().addScaledVector(u, a * sx * (flip ? -1 : 1)).addScaledVector(v, b * sy), nrm, a < 0 ? u0 : u1, b < 0 ? 0.01 : 0.99, sh + b * 0.13, 1), i = [q0(-1, -1), q0(1, -1), q0(1, 1), q0(-1, 1)]; I.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  const ball = (c, R, ry, cards, size, lo, hi) => { for (let i = 0; i < cards; i++) { const cy = 1 - 1.72 * (i + 0.5) / cards, a = i * 2.39996 + r() * 0.5, s = Math.sqrt(1 - cy * cy), d = V(Math.cos(a) * s, cy, Math.sin(a) * s), p = V(c.x + d.x * R, c.y + d.y * ry, c.z + d.z * R), f = V(d.x * 0.45 + (r() - 0.5) * 0.6, 0.75 + d.y * 0.3, 0.85 + d.z * 0.35 + (r() - 0.5) * 0.4).normalize(), nn = V(d.x, d.y + 0.45, d.z).normalize(), sh = 0.02 + 0.78 * (cy * 0.5 + 0.5) + 0.3 * (p.y - lo) / (hi - lo); card(p, nn, f, size * (0.85 + r() * 0.3), size * (0.85 + r() * 0.3), 0, sh, r() < 0.5); } };
  if (kind === 'oak') {
    const top = V((r() - 0.5) * 0.7, 2.5, (r() - 0.5) * 0.5); tube([V(0, -0.3, 0), V(0.12 - top.x * 0.3, 0.9, 0.1), V(top.x * 0.7, 1.8, 0), top], 0.34, 0.2, 7);
    const B = [[top.x, 4, 0, 1.35, 0.9]]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + r() * 0.6, d = 1.45 + r() * 0.65, e = V(top.x + Math.cos(a) * d, 2.6 + r() * 0.8, Math.sin(a) * d); if (i % 2) tube([V(top.x * 0.8, 1.9, 0), V(top.x + Math.cos(a) * d * 0.5, 2.3, Math.sin(a) * d * 0.5), e], 0.14, 0.05, 4); B.push([e.x, e.y + 0.3, e.z, 0.85 + r() * 0.35, 0.62]); }
    for (const b of B) ball(V(b[0], b[1], b[2]), b[3], b[4], q ? 11 : 16, q ? 0.66 : 0.56, 1.9, 4.8);
  } else if (kind === 'willow') {
    tube([V(0, -0.3, 0), V(0.15, 0.7, 0.1), V(-0.1, 1.4, 0), V(0.1, 2.1, 0)], 0.3, 0.16, 7); const B = [[0.1, 3.3, -0.4, 0.62, 0.5], [-1.45, 2.9, -0.2, 0.5, 0.42], [1.7, 2.8, -0.2, 0.55, 0.45], [0.3, 2.55, 0.6, 0.72, 0.45], [-0.95, 2.35, 0.6, 0.55, 0.38], [2.15, 2.4, 0.4, 0.4, 0.32], [-1.85, 2.15, 0.3, 0.34, 0.3], [1.1, 2.35, 0.75, 0.5, 0.36]];
    for (const b of B) ball(V(b[0], b[1], b[2]), b[3], b[4], q ? 10 : 15, q ? 0.58 : 0.5, 1.7, 3.9);
    for (const b of B) for (let i = 0; i < (q ? 5 : 8); i++) { const a = (i + r()) / (q ? 5 : 8) * 6.283, o = V(Math.cos(a), 0, Math.sin(a)), len = (b[1] + (b[0] > 0.2 ? 0.25 : -0.3)) * (0.36 + r() * 0.17); if (o.z < -0.4) continue; card(V(b[0] + o.x * b[3], b[1] - 0.05 - len, b[2] + o.z * b[3] * 0.9), V(o.x, 0.6, o.z + 0.3).normalize(), V(o.x * 0.4, 0, 1).normalize(), 0.4, len, 1, 0.95 + r() * 0.3, r() < 0.5, V(o.x * -0.06, 1, o.z * -0.06)); }
  } else if (kind === 'pine') {
    tube([V(0, -0.3, 0), V(0, 3, 0), V(0, 6, 0)], 0.26, 0.05, 6); for (let l = 0; l < 7; l++) { const y = 1.5 + l * 0.75, R = 1.85 * (1 - l / 7.6), m = Math.max(4, 8 - l); for (let k = 0; k < m; k++) { const a = k / m * 6.283 + l * 0.7, o = V(Math.cos(a), 0, Math.sin(a)); card(V(o.x * R * 0.55, y - 0.12 * R, o.z * R * 0.55), V(o.x, 0.8, o.z).normalize(), V(o.x * 0.5, 0.85, o.z * 0.5 + 0.3).normalize(), 0.62 + R * 0.16, R * 0.62, 2, 0.36 + l * 0.075, false, V(-o.x, 0.55, -o.z).normalize()); } }
  } else for (let i = 0; i < 4; i++) ball(V((r() - 0.5) * 0.9, 0.35 + r() * 0.3, (r() - 0.5) * 0.7), 0.5 + r() * 0.16, 0.42, q ? 8 : 13, 0.34, 0, 1.1);
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(Nn, 3)); g.setAttribute('uv', f(T, 2)); g.setAttribute('aS', f(C, 1)); g.setAttribute('aK', f(K, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
export function createTrees(scene, map, mobile) {
  const q = mobile ? 1 : 0, geo = { oak: treeGeo('oak', 3, q), oak2: treeGeo('oak', 14, q), willow: treeGeo('willow', 5, q), pine: treeGeo('pine', 6, q), bush: treeGeo('bush', 9, q) }, tex = leafTexture();
  const vhead = 'attribute float aS, aK; attribute vec3 iTint; varying float vS, vK; varying vec3 vT;', sway = 'vS = aS; vK = aK; vT = iTint; { vec3 P = vec3(instanceMatrix[3]); float s = aK * position.y * .012; transformed.xz += vec2(1., .5) * s * (sin(uTime * 1.1 + P.x * .5) + .6 * sin(uTime * 2.7 + position.x * 1.7 + P.z + position.y)); }';
  const bark = (key, cut, pre) => lit(key, { map: tex, alphaTest: 0.5, side: THREE.DoubleSide, wrap: 0.55, cut, vhead, vert: sway, head: 'varying float vS, vK; varying vec3 vT;', nfrag: 'normal = normalize(vNormal);',
    color: pre + 'vec4 tx = texture2D(map, vMapUv); if (vK > .5) { diffuseColor = vec4(mix(vT * mix(vec3(.22, .24, .24), vec3(1.25, 1.12, .85), clamp(vS, 0., 1.)) * (tx.r * tx.r * 1.75 + .06), vT * mix(vec3(.30, .42, .42), vec3(1.6, 1.45, 1.05), clamp(vS, 0., 1.)) * (tx.r * 1.15 + .12), uNight), tx.a); } else { vec3 b = texture(uLay, vec3(vMapUv * vec2(3., 1.2), 4.)).rgb * 1.4; diffuseColor = vec4(vec3(.27, .095, .045) * b * vS, 1.); }',
    extra: 'if (vK > .5) totalEmissiveRadiance += diffuseColor.rgb * .10 * (1. - uNight) + tx.r * tx.r * smoothstep(.45, 1.25, vS) * vec3(.050, .165, .070) * uNight;' }), mat = bark('tree', 1, '');
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  depth.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = texture2D(map, vMapUv).a;'); };
  const cells = new Map(), all = [...trees.map((t, i) => ({ ...t, k: t.kind === 'oak' && i & 1 && !mobile ? 'oak2' : t.kind })), ...bushes.map(b => ({ ...b, k: 'bush' }))], C = mobile ? 40 : 24;
  for (const t of all) { const k = t.k + Math.floor(t.x / C) + ',' + Math.floor(t.z / C); (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), pal = { oak: ['#6c7c24', '#787f26', '#60742b', '#84842a'], willow: ['#7b8a2a', '#74862a'], pine: ['#2f6a44', '#3a7440'], bush: ['#4f7f30', '#6d9030', '#85902f'] };
  for (const l of cells.values()) {
    const src = geo[l[0].k], g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index); g.boundingSphere = src.boundingSphere;
    const m = new THREE.InstancedMesh(g, mat, l.length), Tn = new Float32Array(l.length * 3), p = pal[l[0].k === 'oak2' ? 'oak' : l[0].k];
    l.forEach((t, i) => { m.setMatrixAt(i, M.compose(V(t.x, map.ground(t.x, t.z) - 0.05 + (t.dy || 0), t.z), Q.setFromAxisAngle(up, t.z > LZ ? Math.sin(t.ry) * 0.45 : t.ry), V(t.s, t.s, t.s))); new THREE.Color(p[t.tone * p.length | 0]).toArray(Tn, i * 3); });
    g.setAttribute('iTint', new THREE.InstancedBufferAttribute(Tn, 3)); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depth; scene.add(m);
  }
  return { geo, mat: bark('tree2', 0, 'if (vT.b < 1.) cutaway(1.); vec3 T2 = vec3(vT.rg, vT.b < 1. ? vT.b : vT.b - 2.);\n#define vT T2\n'), depth }; // the loose ones stay whole in the air
}
