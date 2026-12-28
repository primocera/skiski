// The way to the frozen lake: out of the last snow of the wood onto a ledge, then over hanging bridges from landing to landing, up along the gorge, to the snow above the wall of ice.
// Only the way: rock far off on both sides, cloud below, the icy mountain ahead. A few weak lanterns, nothing else.
import * as THREE from 'three';
import { road, roadAt, noise, fbm, lerp, clamp, smooth } from './engine.js';
import { L } from '../world/tex.js';
import { sky, sheets, ice } from './peaks-ice.js';
import { mountains, lair } from './peaks-mount.js';
import { MIST } from './peaks.js';
import { field, apart, fieldCamps, dress } from './snowfield.js'; import { basket } from '../world/meadow-build.js';
const { abs, max, min, hypot, sin, cos, PI } = Math;
// landings: centre, height, the wall they hang on (-1 west, 1 east). Half sizes W x D; the two corners towards the gorge are cut off, there the bridges begin
const W = 6.5, D = 5.6, C = 3.4, STOPS = [[-13.3, 4, -23.9, -1], [12.8, 8.5, -47.7, 1], [-12.3, 13, -70.9, -1], [12.3, 17.5, -93.5, 1]], TOP = { x: -3, y: 22, z: -108 };
const corner = ([x, y, z, s], n) => [x - s * (W - C / 2), y, z + n * (D - C / 2)]; // n: 1 = the south corner (coming), -1 = the north one (going)
const WIDE = 1.5, BRIDGES = [[[3.8, .3, -7.4], corner(STOPS[0], 1)], ...[0, 1, 2].map(i => [corner(STOPS[i], -1), corner(STOPS[i + 1], 1)]), [corner(STOPS[3], -1), [TOP.x, TOP.y, TOP.z]]].map(([a, b]) => { const l = hypot(b[0] - a[0], b[2] - a[2]); return { a, b, l, dx: (b[0] - a[0]) / l, dz: (b[2] - a[2]) / l, sag: l * .045 }; });
const along = (b, x, z) => [(x - b.a[0]) * b.dx + (z - b.a[2]) * b.dz, (x - b.a[0]) * b.dz - (z - b.a[2]) * b.dx], plankY = (b, t) => lerp(b.a[1], b.b[1], t) - sin(clamp(t) * PI) * b.sag;
const deckD = ([X, , Z, s], x, z) => { const u = -s * (x - X), v = abs(z - Z); return max(u - W, -u - W + .5, v - D, (u + v - (W + D - C)) * .7071); };
const bridgeD = (b, x, z) => { const [u, v] = along(b, x, z); return max(abs(v) - WIDE + .05, -1 - u, u - b.l - 1.8); };
// the two pieces of snow: below 0 = ground she walks on
const ledgeD = (x, z) => max(abs(x) - 9.4 + (noise(z * .3, 4) - .5) * 2.4, -7.9 - z + (noise(x * .5, 9) - .5) * 1.8 * smooth(1.5, 4, abs(x - 3.8)), z - 18.6 + (noise(x * .4, 30) - .5) * 2);
const brink = x => -107.6 - 1.2 * smooth(-7, -4.6, x) * smooth(3.6, 1.2, x) - (noise(x * .5, 19) - .5) * 1.8 * smooth(1.5, 4, abs(x - TOP.x)); // the edge of the upper snow, with a dent where the bridge comes in
const topOld = (x, z) => max(abs(x + 3) - 9.6 + (noise(z * .3, 14) - .5) * 2.6, z - brink(x), -125 - z + (noise(x * .4, 33) - .5) * 2);
const topD = (x, z) => z > -109 ? topOld(x, z) : min(topOld(x, z), field(x, z)); // since 28 Dec the snowfield lies on both sides
const roomD = (x, z) => { let d = topD(x, z); for (const s of STOPS) d = min(d, deckD(s, x, z)); for (const b of BRIDGES) d = min(d, bridgeD(b, x, z)); return d; };
const WAY = [road(1.3, [[-1.4, 34, -.2], [-1.2, 20, -.1], [-.8, 11, 0], [1, 3, .15], [3.2, -3, .3], [3.8, -7.4, .3], [3.8, -8.4, .3]]), road(1.3, [[TOP.x, -107, TOP.y], [-3, -112, 22.1], [-3.4, -120, 22.4], [-2, -131, 22.6], [-1, -146, 21.6]])];
function at(x, z) {
  const north = z < -60, d = north ? topD(x, z) : ledgeD(x, z), lip = north ? z - brink(x) : -7.9 - z + (noise(x * .5, 9) - .5) * 1.8 * smooth(1.5, 4, abs(x - 3.8)), [rd, ry] = roadAt(WAY, x, z);
  let y = (north ? TOP.y + smooth(-112, -122, z) * .4 : lerp(-.1, .3, smooth(12, -4, z))); if (rd < 6) y = lerp(ry, y, smooth(0, 5, rd));
  y += ((fbm(x * .35, z * .35) - .5) * 1.0 + .25) * smooth(0, 2.2, rd) * smooth(-.3, -2.5, lip); // drifts, but level at the brink
  if (d > 0) y += (smooth(0, 3, d) * (1.5 + noise(x * .4, z * .4) * 1.3) + smooth(3, 12, d) * 2) * smooth(.4, 6, rd) * smooth(-.2, -3, lip); // a bank of snow round the sides, the way goes through it
  if (lip > 0) y = max(-24, y - lip * 6 - min(lip, 1) * 3 + (noise(x * .8, z * .8) - .5) * 1.5 * smooth(0, 1, lip));
  return { y, path: lip < .4 ? smooth(.5, -.3, rd + (fbm(x * .7 + 30, z * .7) - .5) * .9) : roomD(x, z) < 0 ? 1 : 0, water: clamp(y / 14, -2.9, 2.9) };
}
const w1 = '#6b4d38', w2 = '#7d5b41', DK = '#3f2d24', ROPE = '#6b5a48', SNOW = '#b9cbe4', IRON = '#3f444e', BARE = { e: .012, turn: 1 }; // e: a board that glows by a hair takes no snow of its own, the snow on it is laid by hand
// how high the way runs at z, and the two walls: far off, coming near only where a landing hangs on them
const level = z => { let y = .3; const p = [[-7, .3], ...STOPS.map(s => [s[2], s[1]]), [TOP.z, TOP.y]]; for (let i = 0; i < p.length - 1; i++) { const [a, u] = p[i], [b, v] = p[i + 1]; if (z <= a) y = lerp(u, v, clamp((a - z) / (a - b))); } return y; };
const reach = (s, z) => { let x = 27 + (noise(z * .07 + s * 5 + 30, 8) - .5) * 7; x = lerp(x, 13.2, smooth(-13, -2, z)) + apart(z); let k = 0; for (const [X, , Z, S] of STOPS) if (S === s) { const q = smooth(13, 6.4, abs(z - Z)); x = lerp(x, abs(X) + W - .25, q); k = max(k, q); } return [x, k]; };
const face = (s, z, y) => { const [X, k] = reach(s, z), w = noise(z * .10 + s * 9 + 40, 3) * 3, h = y * .30 + w, f = h - Math.floor(h), big = 1 - abs(noise(z * .13 + 30 + s * 7, y * .035 + 9) * 2 - 1), mid = noise(z * .42 + 60, y * .16 + s * 5 + 30), fine = noise(z * 1.3 + 80, y * .8 + 40), o = 1.9 - big * 3 - (mid - .5) * 2.2 - (fine - .5) * .7 - smooth(.55, 1, f) * .9; return X + lerp(o, abs(o) * .3, max(k, smooth(-6, 0, z))) - smooth(level(z) - 6, level(z) - 26, y) * 2.4 * (1 - k * .5); };
function walls(ctx) { const step = ctx.mobile ? .95 : .7, z0 = -9, N = Math.round(139 / step), A = 24, S = 6, B = 9, R = A + S + B + 3;
  for (const s of [-1, 1]) { const P = [], I = []; for (let i = 0; i <= N; i++) { const z = z0 - i * step, l = level(z), rim = l + 1.5 + noise(z * .3 + s * 4 + 20, 5) * 1.5 + smooth(-6, 4, z) * 1.2, hi = 5 + noise(z * .11 + s * 3 + 50, 2) * 9, [, k] = reach(s, z), open = smooth(-24, -9, z) ** 2 * 26, back = 6 + noise(z * .16 + 9, s + 4) * 4;
      for (let j = 0; j <= R; j++) { let x, y; if (j <= A) { y = lerp(l - 32, rim, j / A); x = face(s, z, y) + smooth(A - 2, A, j) * .5; } else if (j <= A + S) { const t = (j - A) / S; x = face(s, z, rim) + .5 + t * back; y = rim + t * 1.6 + (noise(z * .4, j + s * 9 + 20) - .5) * 1.1 * sin(t * PI); } else if (j <= A + S + B) { const t = (j - A - S) / B; y = rim + 1.6 + t * hi; x = face(s, z, rim) + .5 + back + t * 1.2 - (noise(z * .42 + 7, y * .3 + s) - .5) * 2.6 * sin(t * PI) - (noise(z * 1.1, y * .7 + 9) - .5) * .8; } else { const t = j - A - S - B; y = rim + 1.6 + hi + t * .7 + (noise(z * .3, t + 60) - .5) * 1.2; x = face(s, z, rim) + 1.7 + back + t * t * 1.9; } P.push(s * (x + open), y - open * .3, z); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + 1, c = a + R + 1, d = c + 1; s > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = Math.ceil(24 / step); // one skin, handed out in pieces
    for (let q = 0; q < N; q += n) { const p = new THREE.BufferGeometry(), z = z0 - (q + n / 2) * step; p.setAttribute('position', g.attributes.position); p.setAttribute('normal', g.attributes.normal); p.setIndex(I.slice(q * R * 6, min(N, q + n) * R * 6)); const t = p.toNonIndexed(); ctx.kit(-1000 - q, s * 10, 's').add(t, z > -20 ? '#667081' : z > -62 ? '#6a7c96' : '#7595b8', L.rock, { shade: 0 }); }
    for (let i = 0; i < 120; i++) { const z = -8 - ctx.rnd() * 112, l = level(z), y = l - 7 + ctx.rnd() * 8.5; ice.hang(ctx.kit(-1000 - Math.floor((z0 - z) / step / n) * n, s * 10, 's'), s * (face(s, z, y) - .1), y, z, .7 + ctx.rnd() * 2.2, i); } }
}
function* build(ctx) {
  yield;
  const { kit, map, trees, lamps, U, rnd: r, mobile } = ctx, y = map.ground, n0 = ctx.scene.children.length; U.uFade.value = 1; ctx.lights = []; 
  yield;
  sky(ctx, MIST); mountains(ctx, MIST); ctx.lair = lair(ctx, MIST, 36.5); ctx.high = ctx.scene.children.slice(n0); ctx.high[1].geometry.translate(...FAR); ctx.lair.m.position.add(new THREE.Vector3(...FAR)); sheets(ctx, MIST); walls(ctx);
  yield;
  for (const o of ctx.scene.children) if (o.material?.fragmentShader?.includes('vec3(.40, .50, .64)')) { o.material.fragmentShader = o.material.fragmentShader.replace('vec3(.115, .165, .250)', 'vec3(.050, .092, .170)').replace('vec3(.40, .50, .64)', 'vec3(.205, .305, .455)'); } // seen from above the cloud is night blue, so that boards and snow stand out
  yield;
  const lantern = (k, x, Y, z, s = .8) => { k.at(x, Y, z).box(0, -.03, 0, .34 * s, .05, .34 * s, IRON, L.metal).box(0, .02, 0, .25 * s, .40 * s, .25 * s, '#ffc070', L.soft, { e: 1.8, shade: 0 }).cyl(0, .42 * s, 0, .27 * s, .05, .18 * s, IRON, L.metal, 4).end(); lamps.push({ x, y: Y + .2, z, size: 3 * s, c: [.30, .14, .04], k: .5 }); ctx.lights.push({ x, y: Y, z, r: 6 }); };
  // the wall of ice under the last snow
  yield;
  { const X = 60, Y = 34, P = [], I = []; for (let j = 0; j <= Y + 2; j++) for (let i = 0; i <= X; i++) { const x = -30 + i, h = lerp(-14, 21.4, min(1, j / Y)), b = max(0, j - Y), rr = 1 - abs(noise(x * .22 + 39, h * .03 + 4) * 2 - 1); P.push(x, h - b * .3, brink(x) + 1 + (rr * 2.6 + (noise(x * .9 + 40, h * .25 + 30) - .5) * 1.4) * smooth(0, 5, 21.4 - h) * lerp(1, smooth(2, 7, abs(along(BRIDGES[4], x, -105)[1])), smooth(12, 17, h)) - b * 1.5); } for (let j = 0; j < Y + 2; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i; I.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); kit(-2000, 0, 's').add(g, '#86b4da', L.soft, { shade: .1, e: .03 }); }
  // ---- landings: boards on beams, struts down into the rock, a rope round the open sides
  yield;
  for (const [X, Y, Z, s] of STOPS) { const k = kit(Z, X), q = -s, n = 31, bw = (2 * W + .8) / n; for (let i = 0; i < n; i++) { const u = -W - .8 + (i + .5) * bw, h = D - max(0, u - (W - C)); const g = new THREE.BoxGeometry(bw - .04, .12, 2 * h), m = g.attributes.normal; for (let j = 8; j < 12; j++) m.setXYZ(j, 0, .56, .83); g.translate(X + q * u, Y - .06, Z); k.add(g, i % 3 ? w1 : w2, L.plank, { turn: 1 }); } // the leaning light lets the snow of the material lie in patches only
    for (const a of [-.8, 0, .8]) { const in1 = W - max(0, abs(a) * D - (D - C)) - .1; k.rod([X - q * (W + .6), Y - .28, Z + a * D], [X + q * in1, Y - .28, Z + a * D], .15, DK, L.bark).rod([X + q * (in1 - 2), Y - .4, Z + a * D], [X - q * (W + .8), Y - 7, Z + a * D], .16, DK, L.bark); }
    const V = [[-W + .3, -D], [W - C, -D], [W, -D + C], [W, D - C], [W - C, D], [-W + .3, D]].map(([u, v]) => [X + q * u, Z + v]), rail = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, Math.round(l / 1.9)); for (let i = 0; i <= m; i++) { const x = lerp(a[0], b[0], i / m), z = lerp(a[1], b[1], i / m); k.rod([x, Y - .3, z], [x, Y + 1.05, z], .06, DK, L.bark); if (i < m) for (const h of [.5, .96]) k.rod([x, Y + h, z], [lerp(a[0], b[0], (i + 1) / m), Y + h, lerp(a[1], b[1], (i + 1) / m)], .03, ROPE, L.bark); } };
    rail(V[0], V[1]); rail(V[2], V[3]); rail(V[4], V[5]); for (let i = 0; i < 5; i++) k.rod([V[i][0], Y - .1, V[i][1]], [V[i + 1][0], Y - .1, V[i + 1][1]], .1, DK, L.bark);
    for (let i = 0; i < 16; i++) { const e = i % 5, t = r(), a = V[e], b = V[e + 1]; ice.hang(k, lerp(a[0], b[0], t), Y - .18, lerp(a[1], b[1], t), .4 + r() * .9, i); }
    for (let i = 0; i < 9; i++) { const v = (i / 8 - .5) * 2 * (D - .3), a = .7 + r() * .5; kit(Z, X, 's').rock(X - q * (W + .1), Y - .05, Z + v, a, .42, i + X, SNOW); } } // snow blown against the rock
  // ---- hanging bridges
  yield;
  for (const b of BRIDGES) { const n = Math.round(b.l / .42), ry = Math.atan2(b.dx, b.dz), px = cos(ry), pz = -sin(ry), p = t => [b.a[0] + b.dx * b.l * t, plankY(b, clamp(t)) + (t > 1 ? .04 : 0), b.a[2] + b.dz * b.l * t]; for (let i = b === BRIDGES[0] ? -2 : 0; i < n + (b === BRIDGES[4] ? 4 : 0); i++) { const q = p((i + .5) / n), o = p((i + 1) / n), e = Math.atan2(q[1] - o[1], b.l / n / 2), k = kit(q[2], q[0]); k.at(q[0], q[1], q[2], ry, e, (r() - .5) * .04).box(0, -.1, 0, 2 * WIDE, .1, .34, i % 3 ? w1 : w2, L.plank, BARE); if (i % 4 && i >= 0 && i < n) k.box((r() - .5) * .8, 0, 0, 2 * WIDE * (.3 + r() * .4), .03, .30, SNOW, L.soft); k.end(); }
    const m = mobile ? 14 : 22; for (const s of [-1, 1]) { const x = s * px * (WIDE + .04), z = s * pz * (WIDE + .04), up = t => 1.02 + .5 * (2 * t - 1) ** 4; for (let i = 0; i < m; i++) { const t = i / m, u = (i + 1) / m, a = p(t), c = p(u), k = kit(a[2], a[0]); k.rod([a[0] + x, a[1] - .06, a[2] + z], [c[0] + x, c[1] - .06, c[2] + z], .06, ROPE, L.bark).rod([a[0] + x, a[1] + up(t), a[2] + z], [c[0] + x, c[1] + up(u), c[2] + z], .04, ROPE, L.bark); if (i) k.rod([a[0] + x, a[1], a[2] + z], [a[0] + x, a[1] + up(t), a[2] + z], .024, ROPE, L.bark); }
      for (const t of [0, 1]) { const a = p(t), X = a[0] + x * 1.13, Z = a[2] + z * 1.13; kit(a[2], a[0]).rod([X, a[1] - 1, Z], [X, a[1] + 1.95, Z], .14, DK, L.bark); if (!t && s === (b.dx > 0 ? -1 : 1)) lantern(kit(a[2], a[0]), X, a[1] + 2, Z); } } }
  yield;
  for (let i = 0; i < 90; i++) { const top = true, z = top ? -108.5 - r() * 22 : 20 - r() * 27, x = (r() - .5) * 26 - (top ? 3 : 0), d = top ? topOld(x, z) : ledgeD(x, z), [rd] = roadAt(WAY, x, z); if (rd < 1.6 || d > 3 || d < -2.2) continue; const s = .22 + r() * r() * .9; kit(z, x).rock(x, y(x, z) + s * .15, z, s, .9, i, '#616876'); if (s > .34) map.solids.push({ x, z, r: s * .85 }); }
  { let q = 90817; dress({ kit, map, trees, lantern, basket, r: () => (q = q * 16807 % 2147483647) / 2147483647 }); }
  // needles of rock standing in the cloud, far below the bridges
  yield;
  for (const [x, z, h, s] of [[5, -21, -4.5, 3.2], [-3.5, -45, -1, 3.8], [-9, -51, -3.5, 2.6], [4, -70, 3, 3.6], [9, -75, .5, 2.8], [-6, -93, 7, 3.6]]) { const g = new THREE.CylinderGeometry(s * .42, s * 1.5, 26, 11, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), q = .72 + noise(cos(a) * 1.6 + x + 40, sin(a) * 1.6 + Y * .28 + 40) * .62; p.setXYZ(i, X * q + noise(Y * .2 + 9, x + 40) * s * .5, Y + (Y > 12.9 ? noise(X * .9 + 20, Z * .9 + x + 30) * 1.4 : 0), Z * q); } const f = g.toNonIndexed(); f.computeVertexNormals(); f.translate(x, h - 13, z); kit(z, x, 's').add(f, '#6a7c96', L.rock, { shade: .2 }); }
}
const FAR = [0, -12, -62];
const NAME = { id: 'cliff', name: 'The Hanging Bridges' };
// everything the highlands need of it, already in their coordinates
export const OFF = [-2.8, 5.8, -78.9]; const [OX, OY, OZ] = OFF;
export const north = { NAME, next: { x: -3.2 + OX, z: -119 + OZ }, camps: STOPS.map(([x, , z]) => ({ x: x + OX, z: z + OZ, r: 3.4, kinds: ['orc', 'orc*'] })), roomD: (x, z) => roomD(x - OX, z - OZ), at(x, z) { const o = at(x - OX, z - OZ); return { ...o, y: o.y + OY }; },
  *build(ctx) { // the same tools, but what they make comes out in its place
    const own = new Map(), c = { ...ctx, map: { ...ctx.map, ground: (x, z) => ctx.map.ground(x + OX, z + OZ) - OY, solids: [] }, trees: [], lamps: [], scene: new THREE.Group(), kit(z, x = 0, soft = '') { const k = ctx.kit(z + OZ, x + OX, soft + 'n'); if (!own.has(k)) { own.set(k, 1); k.at(OX, OY, OZ); } return k; } }; yield* build(c); ctx.scene.add(c.scene);
    for (const t of c.trees) ctx.trees.push({ ...t, x: t.x + OX, z: t.z + OZ }); for (const t of c.lamps) ctx.lamps.push({ ...t, x: t.x + OX, y: t.y + OY, z: t.z + OZ }); for (const t of c.map.solids) ctx.map.solids.push({ ...t, x: t.x + OX, z: t.z + OZ }); for (const l of c.lights) { l.x += OX; l.y += OY; l.z += OZ; } const seen = new Set(); for (const o of c.scene.children) if (o !== c.lair.m && o !== c.high[0] && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.translate(OX, o === c.high[1] ? OY : 0, OZ); } c.lair.m.position.add(new THREE.Vector3(OX, OY, OZ)); return c; },
  field: fieldCamps, heightAt(X, Z, land) { const x = X - OX, z = Z - OZ; for (const s of STOPS) if (deckD(s, x, z) < .3) return s[1] + OY; for (const b of BRIDGES) { const [u, v] = along(b, x, z); if (u > 0 && u < b.l && abs(v) < WIDE + .3) return plankY(b, u / b.l) + OY; if (u > -2.2 && u < b.l + 2.2 && abs(v) < WIDE + .3) return max(land(X, Z), plankY(b, clamp(u / b.l)) + OY); } return land(X, Z); },
  ground: `vec3 moss = mix(vec3(.060, .115, .085), vec3(.115, .185, .125), nB.r) * mix(vec3(1.), lay(px, 9.), .7), sn = mix(vec3(.36, .45, .60), vec3(.60, .69, .82), smoothstep(.25, .75, nB.r * .6 + big * .4)) * mix(vec3(1.), lay(px, 0.), .45); float sk = smoothstep(.40, .56, nB.r * .55 + big * .35 + .34); c = mix(moss, sn, floor(sk * 4. + .5) / 4.); float pt = smoothstep(.40, .66, m.g + rnd * .2); c = mix(c, mix(vec3(.17, .15, .15), vec3(.28, .26, .27), nB.r) * mix(vec3(1.), lay(px, 8.), .8), pt * (1. - smoothstep(.44, .62, nB.b * .5 + big * .4))); float cl = step(wn.y, .62 + (nB.b - .5) * .3); c = mix(c, mix(vec3(.10, .115, .15), vec3(.21, .235, .29), nB.r) * mix(vec3(1.), lay(side * .8, 3.), .9), cl);`,
};
