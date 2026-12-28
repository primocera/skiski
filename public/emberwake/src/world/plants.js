import * as THREE from 'three';
import { X0, Z0, W, H, trees, bushes, STONES, DECKS, RAISED, WL, mulberry, noise, fbm, smooth, clamp, lerp, edgeD } from './map.js';
import { OLD_W } from './meadow.js';
import { U, lit } from './light.js';
import { leafTexture } from './tex.js';

const WIND = `float gust = sin(dot(P.xz, vec2(.23, .15)) - uTime * 1.3 + sin(P.z * .13 + uTime * .3) * 1.8);`;
export function tuft(blades, seed, wide, spread) {
  const r = mulberry(seed), p = [], idx = [];
  for (let b = 0; b < blades; b++) {
    const a = b / blades * 6.283 + r(), d = spread * (0.3 + r() * 0.8), ox = Math.cos(a) * d, oz = Math.sin(a) * d, w = wide * (0.7 + r() * 0.6), h = 0.55 + r() * 0.45, l = 0.12 + r() * 0.3, lx = Math.cos(a) * l, lz = Math.sin(a) * l, i = p.length / 3;
    p.push(ox - w, 0, oz, ox + w, 0, oz, ox + lx * 0.4 - w * 0.75, h * 0.6, oz + lz * 0.4, ox + lx * 0.4 + w * 0.75, h * 0.6, oz + lz * 0.4, ox + lx, h, oz + lz); idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4);
  }
  return { p, c: null, idx };
}
export function flower(petal, heart, seed) {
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
    vC *= mix(.45, 1., iCol.a);
  }`,
  head: 'varying vec3 vC;', color: 'diffuseColor.rgb = vC;', nfrag: 'normal = normalize(vNormal);',
});
export function field(scene, geo, mat, items, CELL, shadow) {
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
  let r = mulberry(31); const st = mobile ? 0.34 : 0.27, grass = [], reeds = [], fl = [[], [], []], S = map.sample, m8 = v => clamp(Math.round(v), 0, 255);
  const sow = (r, a, b, z0, z1) => { for (let z = z0; z < z1; z += st) for (let x = a; x < b; x += st) {
    const X = x + (r() - 0.5) * st * 1.6, Z = z + (r() - 0.5) * st * 1.6, w = r(), k = r(), e = edgeD(X, Z); if (e < -8) continue;
    const wd = S(map.water, X, Z); if (wd < 0.18) continue; const p = S(map.path, X, Z), pv = S(map.pave, X, Z); if (p > 0.32 + k * 0.2 || pv > 0.42 + (k > 0.93 ? 1 : 0)) continue;
    const y = map.ground(X, Z); if (Math.abs(map.ground(X + 0.25, Z) - map.ground(X - 0.25, Z)) + Math.abs(map.ground(X, Z + 0.25) - map.ground(X, Z - 0.25)) > 0.55) continue;
    const sd = S(map.solidD, X, Z); if (sd < 0.05 || RAISED.some(b => X > b.x0 - 0.1 && X < b.x1 + 0.1 && Z > b.z0 - 0.1 && Z < b.z1 + 0.15) || DECKS.some(b => X > b.x0 - 0.1 && X < b.x1 + 0.1 && Z > b.z0 - 0.1 && Z < b.z1 + 0.1)) continue;
    const cl = noise(X * 0.42, Z * 0.42), big = fbm(X * 0.09, Z * 0.09); if (cl < 0.3 && k > 0.45) continue;
    let h = (0.2 + cl * 0.42) * (0.75 + k * 0.5) * (1 - p) + (cl > 0.62 ? 0.16 : 0) + (e < 1.5 ? 0.12 : 0);
    const gold = smooth(0.52, 0.66, fbm(X * 0.12 + 40, Z * 0.12)), v = noise(X * 1.1 + 9, Z * 1.1), t = r(); // stored as square roots
    let c = [lerp(92, 122, big) + gold * 34 + v * 20, lerp(118, 142, big) + gold * 10 + v * 16, lerp(52, 60, big)]; if (t < 0.06) c = [168, 146, 74]; else if (t > 0.9) c = [82, 118, 70];
    grass.push({ x: X, y: y - 0.03, z: Z, w, a: r() * 6.283, h, c: [m8(c[0]), m8(c[1]), m8(c[2]), m8(255 * smooth(-0.3, 1, sd))] });
  } }; sow(r, X0 + 1, X0 + OLD_W - 1, -156, 28); sow(mulberry(1229), X0 + OLD_W - 1, X0 + W - 1, -84, -10); if (mobile) { let n = 0; for (let i = 0; i < grass.length; i++) if (!map.added(grass[i].x, grass[i].z) || i % 5 < 2) grass[n++] = grass[i]; grass.length = n; } /* phones: less grass on the new ground */ r = mulberry(31 + (mobile ? 545494 : 866016) * 0x6D2B79F5); // the reeds and flowers go on where they always did
  for (let i = 0; i < (mobile ? 9000 : 14000); i++) { const X = X0 + 2 + r() * (OLD_W - 4), Z = 24 - r() * 136, d = S(map.water, X, Z); if (d < -1.1 || d > 0.55 || noise(X * 0.3 + 5, Z * 0.3) < 0.56 || S(map.path, X, Z) > 0.25 || S(map.solidD, X, Z) < 0.1 || edgeD(X, Z) < -6) continue; if (DECKS.some(b => X > b.x0 - 0.5 && X < b.x1 + 0.5 && Z > b.z0 - 0.8 && Z < b.z1 + 0.6) || STONES.some(b => Math.hypot(b.x - X, b.z - Z) < 1.3) || (Math.hypot(X + 8, Z - 1) < 3)) continue; const y = Math.max(map.ground(X, Z), WL - 0.45); reeds.push({ x: X, y, z: Z, w: r(), a: r() * 6.283, h: 0.95 + r() * 0.75 + (d < 0 ? 0.3 : 0), c: r() < 0.3 ? [150, 142, 78, 255] : [104, 132, 66, 255] }); }
  const okF = (x, z) => !DECKS.some(b => x > b.x0 - 0.4 && x < b.x1 + 0.4 && z > b.z0 - 0.4 && z < b.z1 + 0.4) && S(map.water, x, z) > 0.3 && S(map.path, x, z) < 0.3 && S(map.pave, x, z) < 0.55 && S(map.solidD, x, z) > 0.15 && edgeD(x, z) > -1.2 && z > -155 && !RAISED.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  for (let i = 0; i < 150; i++) { const cx = X0 + 6 + r() * (OLD_W - 12), cz = 24 - r() * 176, k = i % 3 === 2 ? 1 + (i / 3 | 0) % 2 : 0; for (let q = 0; q < 34; q++) { const a = r() * 6.283, d = 2.6 * Math.sqrt(r()), x = cx + Math.cos(a) * d * 1.4, z = cz + Math.sin(a) * d; if (okF(x, z)) { const o = { x, y: map.ground(x, z) - 0.02, z, w: r(), a: r() * 6.283, h: 0.9 + r() * 0.5, c: [255, 255, 255, 255] }; if (!map.added(x, z)) fl[k].push(o); } } }
  r = mulberry(1230); for (let i = 0; i < 34; i++) { const cx = 16 + r() * 37, cz = -20 - r() * 44, k = i % 3 === 2 ? 1 + (i / 3 | 0) % 2 : 0; for (let q = 0; q < 34; q++) { const a = r() * 6.283, d = 2.6 * Math.sqrt(r()), x = cx + Math.cos(a) * d * 1.4, z = cz + Math.sin(a) * d, w = r(), t = r() * 6.283, h = 0.9 + r() * 0.5; if (map.added(x, z) && okF(x, z)) fl[k].push({ x, y: map.ground(x, z) - 0.02, z, w, a: t, h, c: [255, 255, 255, 255] }); } }
  const gm = bladeMat(0); field(scene, tuft(mobile ? 4 : 5, 3, 0.03, 0.17), gm, grass, mobile ? 12 : 8); field(scene, tuft(6, 8, 0.028, 0.2), gm, reeds, mobile ? 30 : 16);
  const fm = bladeMat(1); field(scene, flower('#f0ead2', '#e8b23a', 2), fm, fl[0], mobile ? 30 : 24); field(scene, flower('#e08a3c', '#7a3a1c', 4), fm, fl[1], mobile ? 30 : 24); field(scene, flower('#8f86d8', '#f0e6b0', 6), fm, fl[2], mobile ? 30 : 24);
  return { grass: grass.length, reeds: reeds.length };
}

// ---- trees ----------------------------------------------------------------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function treeGeo(kind, seed, q) {
  const r = mulberry(seed), P = [], Nn = [], T = [], C = [], K = [], I = []; let n = 0; // C = shade, K = 1 leaf 0 wood
  const vert = (p, m, u, v, c, k) => { P.push(p.x, p.y, p.z); Nn.push(m.x, m.y, m.z); T.push(u, v); C.push(c); K.push(k); return n++; };
  const tube = (pts, r0, r1, seg) => { const cu = new THREE.CatmullRomCurve3(pts), m = pts.length + 2; let prev; for (let i = 0; i <= m; i++) { const t = i / m, c = cu.getPointAt(t), ring = [], R = lerp(r0, r1, t) + r0 * 0.9 * (r0 > 0.2 ? Math.pow(1 - t, 9) : 0); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.283, d = V(Math.cos(a), 0, Math.sin(a)); ring.push(vert(c.clone().addScaledVector(d, R), d, (k / seg) * 0.2 + 0.77, t, (k & 1 ? 0.8 : 1.1) * (0.7 + t * 0.5), 0)); } if (prev) for (let k = 0; k < seg; k++) I.push(prev[k], ring[k], prev[k + 1], prev[k + 1], ring[k], ring[k + 1]); prev = ring; } };
  const card = (c, nrm, face, sx, sy, tile, sh, flip, up) => { const u = up ? V(face.z, 0, -face.x).normalize() : V(-face.z, 0.001, face.x).normalize(), v = up || V(0, 0, 0).crossVectors(face, u).normalize(); const u0 = tile / 4 + 0.004, u1 = (tile + 1) / 4 - 0.004, q0 = (a, b) => vert(c.clone().addScaledVector(u, a * sx * (flip ? -1 : 1)).addScaledVector(v, b * sy), nrm, a < 0 ? u0 : u1, b < 0 ? 0.01 : 0.99, sh + b * 0.13, 1), i = [q0(-1, -1), q0(1, -1), q0(1, 1), q0(-1, 1)]; I.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  const ball = (c, R, ry, cards, size, lo, hi) => { for (let i = 0; i < cards; i++) { const cy = 1 - 1.72 * (i + 0.5) / cards, a = i * 2.39996 + r() * 0.5, s = Math.sqrt(1 - cy * cy), d = V(Math.cos(a) * s, cy, Math.sin(a) * s), p = V(c.x + d.x * R, c.y + d.y * ry, c.z + d.z * R), f = V(d.x + (r() - 0.5), d.y * 0.7 + 0.55, d.z + 0.45 + (r() - 0.5)).normalize(), nn = V(d.x, d.y + 0.45, d.z).normalize(), sh = 0.2 + 0.5 * (cy * 0.5 + 0.5) + 0.42 * (p.y - lo) / (hi - lo); card(p, nn, f, size * (0.85 + r() * 0.3), size * (0.85 + r() * 0.3), 0, sh, r() < 0.5); } };
  if (kind === 'oak') {
    const top = V((r() - 0.5) * 0.8, 3.5, (r() - 0.5) * 0.5); tube([V(0, -0.3, 0), V(0.15 - top.x * 0.3, 1.3, 0.1), V(top.x * 0.7, 2.5, 0), top], 0.36, 0.2, 7);
    const B = [[top.x, 5, 0, 1.75, 1.2]]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + r() * 0.6, d = 1.45 + r() * 0.35, e = V(top.x + Math.cos(a) * d, 3.55 + r() * 0.7, Math.sin(a) * d); tube([V(top.x * 0.8, 2.7, 0), V(top.x + Math.cos(a) * d * 0.5, 3.3, Math.sin(a) * d * 0.5), e], 0.14, 0.05, 4); B.push([e.x, e.y + 0.3, e.z, 1.2 + r() * 0.3, 0.86]); }
    for (const b of B) ball(V(b[0], b[1], b[2]), b[3], b[4], q ? 15 : 22, q ? 0.72 : 0.6, 2.9, 6.2);
  } else if (kind === 'willow') {
    tube([V(0, -0.3, 0), V(0.3, 1.2, 0.1), V(-0.1, 2.4, 0), V(0.2, 3.6, 0)], 0.42, 0.24, 7); ball(V(0.1, 4.3, 0), 1.9, 0.85, q ? 26 : 40, 0.62, 3.2, 5.2);
    for (let i = 0; i < (q ? 30 : 46); i++) { const a = i * 2.39996, d = 1.5 + 1.25 * Math.sqrt((i % 11) / 11), len = 1 + r() * 0.55, y = 4.25 - d * 0.32 - len; const o = V(Math.cos(a), 0, Math.sin(a)); card(V(o.x * d + 0.1, y, o.z * d), V(o.x, 0.55, o.z).normalize(), V(o.x * 0.5 + (r() - 0.5) * 0.5, 0, 1).normalize(), 0.55, len, 1, 0.5 + r() * 0.2, r() < 0.5, V(o.x * -0.08, 1, o.z * -0.08)); }
  } else if (kind === 'pine') {
    tube([V(0, -0.3, 0), V(0, 3, 0), V(0, 6, 0)], 0.26, 0.05, 6); for (let l = 0; l < 7; l++) { const y = 1.5 + l * 0.75, R = 1.85 * (1 - l / 7.6), m = Math.max(4, 8 - l); for (let k = 0; k < m; k++) { const a = k / m * 6.283 + l * 0.7, o = V(Math.cos(a), 0, Math.sin(a)); card(V(o.x * R * 0.55, y - 0.12 * R, o.z * R * 0.55), V(o.x, 0.8, o.z).normalize(), V(o.x * 0.5, 0.85, o.z * 0.5 + 0.3).normalize(), 0.62 + R * 0.16, R * 0.62, 2, 0.36 + l * 0.075, false, V(-o.x, 0.55, -o.z).normalize()); } }
  } else for (let i = 0; i < 4; i++) ball(V((r() - 0.5) * 0.9, 0.35 + r() * 0.3, (r() - 0.5) * 0.7), 0.5 + r() * 0.16, 0.42, q ? 8 : 13, 0.34, 0, 1.1);
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(Nn, 3)); g.setAttribute('uv', f(T, 2)); g.setAttribute('aS', f(C, 1)); g.setAttribute('aK', f(K, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
export function createTrees(scene, map, mobile) {
  const q = mobile ? 1 : 0, geo = { oak: treeGeo('oak', 3, q), oak2: treeGeo('oak', 14, q), willow: treeGeo('willow', 5, q), pine: treeGeo('pine', 6, q), bush: treeGeo('bush', 9, q) }, tex = leafTexture();
  const vhead = 'attribute float aS, aK; attribute vec3 iTint; varying float vS, vK; varying vec3 vT;', sway = 'vS = aS; vK = aK; vT = iTint; { vec3 P = vec3(instanceMatrix[3]); float s = aK * position.y * .012; transformed.xz += vec2(1., .5) * s * (sin(uTime * 1.1 + P.x * .5) + .6 * sin(uTime * 2.7 + position.x * 1.7 + P.z + position.y)); }';
  const mat = lit('tree', { map: tex, alphaTest: 0.5, side: THREE.DoubleSide, wrap: 0.55, cut: 1, vhead, vert: sway, head: 'varying float vS, vK; varying vec3 vT;', nfrag: 'normal = normalize(vNormal);',
    color: 'vec4 tx = texture2D(map, vMapUv); if (vK > .5) { diffuseColor = vec4(vT * mix(vec3(.30, .42, .42), vec3(1.6, 1.45, 1.05), clamp(vS, 0., 1.)) * (tx.r * 1.15 + .12), tx.a); } else { vec3 b = texture(uLay, vec3(vMapUv * vec2(3., 1.2), 4.)).rgb * 1.4; diffuseColor = vec4(vec3(.20, .115, .066) * b * vS, 1.); }',
    extra: 'if (vK > .5) totalEmissiveRadiance += diffuseColor.rgb * .10 * (1. - uNight);' });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  depth.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a = texture2D(map, vMapUv).a;'); };
  const cells = new Map(), all = [...trees.map((t, i) => ({ ...t, k: t.kind === 'oak' && (t.alt ?? i & 1) && !mobile ? 'oak2' : t.kind })), ...bushes.map(b => ({ ...b, k: 'bush' }))], C = mobile ? 40 : 24;
  for (const t of all) { const own = map.added(t.x, t.z), c = own ? 26 : C, k = t.k + (own ? 'new' : '') + Math.floor(t.x / c) + ',' + Math.floor(t.z / c); /* the new ground in cells of its own: nobody else pays for it */ (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0), pal = { oak: ['#5f8a2e', '#78952f', '#4c7a34', '#8f9a34'], willow: ['#86a243', '#7a9a3e'], pine: ['#2f6a44', '#3a7440'], bush: ['#4f7f30', '#6d9030', '#85902f'] };
  for (const l of cells.values()) {
    const src = geo[l[0].k], g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index); g.boundingSphere = src.boundingSphere;
    const m = new THREE.InstancedMesh(g, mat, l.length), Tn = new Float32Array(l.length * 3), p = pal[l[0].k === 'oak2' ? 'oak' : l[0].k];
    l.forEach((t, i) => { m.setMatrixAt(i, M.compose(V(t.x, map.ground(t.x, t.z) - 0.05, t.z), Q.setFromAxisAngle(up, t.ry), V(t.s, t.s, t.s))); new THREE.Color(p[t.tone * p.length | 0]).toArray(Tn, i * 3); });
    g.setAttribute('iTint', new THREE.InstancedBufferAttribute(Tn, 3)); m.computeBoundingSphere(); m.receiveShadow = true; m.castShadow = !(mobile && map.added(l[0].x, l[0].z)); m.customDepthMaterial = depth; scene.add(m); // phones: the trees of the new ground throw no shadow, it would cost too much
  }
}
