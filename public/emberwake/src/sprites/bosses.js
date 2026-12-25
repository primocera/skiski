// Five optional bosses. Units are pixels, facing +z, right hand at -x, like foes.js.
import { V, frame, at, sub, dirOf, ik, along, ident } from './raster.js';
import { biped } from './foes.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const B0 = { yaw: 0, lean: 0, roll: 0, head: [0, 0, 0], tr: 0, tl: 0, wind: 0, glow: 1, t: 0, w: [0, 1, 0], fall: 0, jaw: 0 };
// a turned shape: profile [[y, r, material, tone]...] round the Y axis of frame f; pick(i, a, y) may change the material
export function lathe(R, f, prof, seg = 22, pick = null, squash = 1) {
  R.part++; const P = prof.map(([y, r]) => Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * TAU; return at(f, S(a) * r, y, C(a) * r * squash); }));
  for (let k = 0; k < prof.length - 1; k++) { const dy = prof[k + 1][0] - prof[k][0], dr = prof[k + 1][1] - prof[k][1], l = Math.hypot(dy, dr) || 1, nr = dy / l, ny = -dr / l;
    for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, n0 = dirOf(f, S(a0) * nr, ny, C(a0) * nr), n1 = dirOf(f, S(a1) * nr, ny, C(a1) * nr); let m = prof[k + 1][2], o = prof[k + 1][3] || 0; if (pick) { const g = pick(k, (a0 + a1) / 2, (prof[k][0] + prof[k + 1][0]) / 2); if (g === null) continue; if (g) { m = g[0] || m; o += g[1]; } }
      R.tri(P[k][i], P[k + 1][i], P[k + 1][i + 1], n0, n0, n1, m, o); R.tri(P[k][i], P[k + 1][i + 1], P[k][i + 1], n0, n1, n1, m, o); } }
}
const ring = (R, f, y, r, th, m, o = 0, n = 22, sq = 1) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push(at(f, S(a) * r, y, C(a) * r * sq)); } R.chain(p, [th], m, o); };
const flame = (R, F, c, k, m, t, n = 6) => { R.part++; for (let i = 0; i < n; i++) { const u = i / (n - 1), ph = t * TAU * 2 + i * 1.1; R.ball(at(F, c[0] + S(ph) * u * 1.6 * k, c[1] + u * 8 * k, c[2] - u * 1.6 * k), (3.6 - 3 * u) * k, m, u < .4 ? 2 : u < .7 ? 0 : -1); } };

// ---------------------------------------------------------------- the Drowned Toller: a ferry bell that walked out of the lake on its own mooring posts
export const toller = {
  mats: {
    bronze: ['#0d1a1a', '#1d3a36', '#33605a', '#4f8a7a', '#7db89c', '#c2e6c6'], gold: ['#2e1a0c', '#5e3a16', '#946022', '#c98c36', '#ecbb5c', '#ffe7a2'], wood: ['#17110f', '#302420', '#4c3a31', '#6c5546', '#8f7560', '#b89c80'], iron: ['#0e1016', '#23262f', '#3b404c', '#5a606e', '#838a98', '#b6bcc6'],
    rope: ['#3a2c1c', '#6a5434', '#96794c', '#bf9f6a', '#dfc490', '#f6e6bc'], weed: ['#0f2416', '#1c4424', '#2f6a2e', '#4f9238', '#82ba4e', '#bfe27c'], shell: ['#5a4a4a', '#94807a', '#c2aca0', '#e2d2c2', '#f6ece0', '#ffffff'], dark: ['#04080a', '#071013', '#0a171b', '#0f2126', '#142c32', '#1c3a41'], glow: { e: 1, c: ['#1f9fa0', '#35c6bd', '#62e6d0', '#9cf8e2', '#d2fff2', '#ffffff'] }
  },
  base: { y: 27, tip: 0, roll: 0, swing: [0, 0], glow: 1, t: 0, legs: 0, lift: [0, 0, 0, 0], step: [0, 0, 0, 0] }, cell: [250, 210, 125, 158], view: .42, line: 3.2, atlas: 2048,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, y: 27 + b * 1.2, roll: S(t * TAU) * .05, swing: [S(t * TAU + .8) * .3, .1] }; } },
    tell2: { n: 5, fps: 8, keys: [[0, {}], [.7, { y: 40, tip: -.62, swing: [.5, -.5], glow: 1.5, legs: 1, step: [6, 6, 0, 0], lift: [0, 0, 0, 0] }, 'out'], [1, { y: 43, tip: -.7, swing: [.2, -.9], glow: 1.7, legs: 1, step: [6, 6, 0, 0], lift: [0, 0, 0, 0] }]] },
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0], 0, p.tip, p.roll), hot = p.glow > .2;
    // four mooring posts for legs: knee above the shoulder, iron shoe
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => { const a = at(B, sx * 19, 44, sz * 9), f = [sx * (40 + (i % 2) * 2), p.lift[i], sz * 25 + p.step[i]], r = ik(a, [f[0], f[1] + 3, f[2]], 34, 58, [sx * .8, 1, sz * .5]);
      R.chain([a, r.mid], [5.4, 6], M.wood, 0); R.chain([r.mid, V.mix(r.mid, r.end, .82)], [6.4, 4.6], M.wood, 0); const L = along(r.mid, r.end, [0, 0, 1]); R.chain([V.mix(r.mid, r.end, .78), r.end], [5, 3.4], M.iron, 0, .3); R.ball(r.end, 3.4, M.iron, 1, .2);
      for (const u of [.12, .5]) R.chain([V.mix(r.mid, r.end, u), V.mix(r.mid, r.end, u + .05)], [6.7 - u * 1.6], M.iron, 1, .5); R.ell(ident(r.mid), [0, 1, 0], [7.4, 6.6, 7.4], M.rope, 0, (x, y) => S(y * 17) > .2 ? [0, -1] : 0, .3);
      const w = at(L, sz > 0 ? 3 : -2, 14, 4.6); R.chain([w, V.add(w, [0, -11, 1])], [1.7, .7], M.weed, 0, .6); if (i < 2) for (const [q, s] of [[24, 2.2], [29, 1.6], [33, 2]]) { const b = at(L, -sx * 2, q, 5); R.ball(b, s, M.shell, 0, .8); R.ball(V.add(b, [0, .3, s * .8]), s * .4, M.dark, 0, 1.2); } });
    // the hole under the bell, the clapper with its light
    const lip = 27; if (hot) R.ell(B, [0, 3, 0], [lip - 6, 7, lip - 6], M.glow, -1); R.ell(B, [0, 6, 0], [lip - 3, 7, lip - 3], M.dark, 0, (x, y, z) => hot && Math.hypot(x, z) < .3 * p.glow ? [M.glow, -1] : 0);
    const k0 = at(B, 0, 12, 0), k1 = V.add(k0, dirOf(B, S(p.swing[0]) * 26, -22, S(-p.swing[1]) * 26)); R.chain([k0, k1], [2.4], M.iron, 1, 1); R.ell(ident(k1), [0, 0, 0], [8.2, 8.6, 8.2], M.gold, 0, (x, y, z) => Math.abs(y - .1) < .1 ? [M.iron, 1] : hot && Math.abs(x + S(y * 6) * .16) < .17 && y < .8 ? [M.glow, 1] : 0, 1);
    // bell body, thick at the lip, one great crack with light behind it
    const prof = [[0, 24.5, M.bronze], [1.5, 28.5, M.gold, 0], [6, 28, M.gold, 0], [9, 25, M.bronze, 1], [18, 21.4, M.bronze], [28, 19.4, M.bronze], [31, 19.8, M.gold, 0], [34, 19.4, M.gold, 1], [42, 17.6, M.bronze], [49, 14, M.bronze], [54, 8.6, M.bronze, 1], [56, 0, M.bronze, 1]];
    lathe(R, B, prof, 34, (k, a, y) => { const u = Math.atan2(S(a - .42), C(a - .42)), w = .02 + (30 - y) * .0065; if (hot && k > 0 && k < 6 && Math.abs(u - S(y * 1.1) * .13) < Math.max(.1, w * .7)) return [M.glow, k % 2 ? 1 : 0]; const n = S(a * 7 + y * .4) + S(a * 3 - y * .7 + 2); return k > 2 && k < 6 && n > 1.55 ? [M.gold, -1] : n < -1.5 ? [0, -1] : 0; });
    // a face cast in the bronze: heavy brow, two lit eye slots
    for (const s of [-1, 1]) { const e = at(B, s * 8.2, 24.4, 19); if (R.dir(V.norm(dirOf(B, s * .4, 0, .9)))[2] > .1) { R.ell(sub(B, [s * 8.2, 22, 18.4], 0, 0, s * .28), [0, 0, 0], [6.8, 5.4, 2.4], M.dark, 0, null, .6); R.ell(sub(B, [s * 7.8, 22.2, 19.6], 0, 0, s * .28), [0, 0, 0], [4.2, 2.7, 2], hot ? M.glow : M.dark, 2, null, 1.6); R.chain([at(B, s * 2, 24.6, 22), at(B, s * 8.6, 28.8, 20), at(B, s * 15.6, 29.4, 14.6)], [2.2, 2.4, 1.6], M.gold, 1, .8); } }
    // yoke: a driftwood beam, crown loops, ropes, wet weed
    const Y = sub(B, [0, 58, 0]); R.chain([at(B, -5, 53, 0), at(B, -5.4, 60, 0), at(B, 5.4, 60, 0), at(B, 5, 53, 0)], [2.6], M.gold, 0); R.chain([at(Y, -31, 1, 0), at(Y, -12, 4, 1), at(Y, 14, 3.4, 0), at(Y, 33, 7, -1)], [4.4, 5.6, 5.4, 3.6], M.wood, 1); for (const x of [-12, 12]) for (const q of [-1.6, 1.6]) ring(R, sub(Y, [x + q, 3.6, 0], 0, 0, PI / 2), 0, 6.4, 1.3, M.rope, q > 0 ? 1 : 0, 12);
    for (const [x, l, m, z] of [[-24, 17, 'weed', 2], [-18, 25, 'weed', 3], [22, 21, 'rope', 2], [27, 14, 'weed', 1], [6, 11, 'weed', 5], [-4, 14, 'weed', 5]]) { const a = at(Y, x, 1, z), sw = S(p.t * TAU + x) * 1.6; R.chain([a, V.add(a, [sw * .4, -l * .5, 1]), V.add(a, [sw, -l, 1.4])], [2, 1.7, .7], M[m], 0, .5); }
    R.chain([at(Y, 27, 7, 0), at(Y, 29, 17, 0)], [1.4, 1.2], M.iron, 0); { const g = sub(Y, [29, 21, 0]); R.box(g, [0, 0, 0], [3.4, 4, 3.4], M.iron, 0, .8); if (hot) R.ell(g, [0, 0, 0], [2.7, 3.2, 4.2], M.glow, 1, null, .6); R.box(g, [0, 5, 0], [4.2, 1.2, 4.2], M.gold, 0, .5); }
  }
};

// ---------------------------------------------------------------- Candlehart: a birch-white stag with the lost lamps of the valley in its antlers
const hartBase = { y: 57, pitch: 0, neck: .15, head: 0, turn: 0, legs: [0, 0, 0, 0], lift: [0, 0, 0, 0], t: 0, glow: 1, wind: 0, tail: 0 };
export const hart = {
  mats: {
    hide: ['#1d2230', '#4b5263', '#7f8796', '#b3b8bd', '#dcdcd4', '#fbf7e8'], bark: ['#0e0f18', '#1c1d2b', '#2d2e3f', '#444556', '#606272', '#878a97'], horn: ['#160f12', '#2f2023', '#4e3632', '#735147', '#9c7460', '#c79e80'], moss: ['#10261a', '#1f4824', '#356d2c', '#569438', '#8cc04e', '#cbea80'], leaf: ['#5a1a14', '#922f1a', '#c9521f', '#ec8030', '#ffb052', '#ffdc92'],
    brass: ['#331c0c', '#653a14', '#9a5f20', '#cc8d34', '#efbd5a', '#ffe79e'], glass: { e: 1, c: ['#e0641a', '#ff8c2a', '#ffb347', '#ffd471', '#ffeeb0', '#ffffff'] }, eye: { e: 1, c: ['#ffb347', '#ffc966', '#ffe08c', '#fff2c0', '#ffffff', '#ffffff'] }, hoof: { e: .9, c: ['#8a2a10', '#d0531a', '#ff8a30', '#ffb84e', '#ffe08c', '#fff6cc'] }, dark: ['#08080e', '#0e0e17', '#151521', '#1d1d2c', '#262637', '#323246']
  },
  base: hartBase, cell: [270, 230, 135, 172], view: .42, line: 2.8, atlas: 2048,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, y: 57 + b * .7, head: b * .05, turn: S(t * TAU) * .12, tail: b * .3 }; } },
    atk3: { n: 6, fps: 13, loop: 1, fn: t => { const a = t * TAU; return { t, y: 54 + Math.max(-.3, S(a)) * 7, pitch: .1 - C(a) * .14, neck: 1.02, head: .75, legs: [C(a - .4) * 27, C(a + .2) * 27, C(a + 2.3) * 27, C(a + 2.9) * 27], lift: [Math.max(0, S(a)) * 13, Math.max(0, S(a + .5)) * 13, Math.max(0, S(a - .8)) * 13, Math.max(0, S(a - .3)) * 13], wind: 1, tail: 1.2, glow: 1.4 }; } },
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0], 0, p.pitch), birch = (x, y, z) => { const n = S(z * 17 + S(x * 5 + y * 3) * 1.6) * S(y * 7 + z * 3); return y > .45 && S(x * 8 + z * 5) + S(z * 13) * .7 > .5 - (y - .45) * 2.4 ? [M.moss, S(z * 19 + x * 11) > .4 ? 1 : 0] : n > .78 ? [M.bark, 0] : 0; };
    // legs: long, dark below the knee, hooves that burn
    [[-1, 19, 0], [1, 19, 1], [-1, -20, 2], [1, -20, 3]].forEach(([s, z, i]) => { const f = [s * 8.4, p.lift[i] + 4, z + p.legs[i] + (z < 0 ? -3 : 1)], a = at(B, s * 7.6, -2, z), hind = z < 0; const r = ik(a, f, hind ? 27 : 24.6, hind ? 31 : 28, [0, 0, hind ? -1 : .7]);
      R.ell(sub(B, [s * 7.4, -2, z], 0, hind ? .3 : 0), [0, 0, 0], [6, hind ? 13 : 11, hind ? 10.4 : 8], M.hide, 0, birch); R.chain([a, r.mid], [6, 3.6], M.hide); R.chain([r.mid, r.end], [3.5, 2.5], M.bark, 0); R.ball(r.mid, 3.9, M.hide, 0, .3); R.chain([V.add(r.end, [0, 3.4, 0]), V.add(r.end, [0, 1.6, .4])], [4], M.hide, 1); R.chain([V.add(r.end, [0, .4, .6]), V.add(r.end, [0, -3, 1.6])], [2.9, 3.6], p.glow > .2 ? M.hoof : M.dark, 0); });
    // body, deep chest, saddle of moss and red leaves
    R.ell(B, [0, 0, -17], [12.4, 13.4, 16], M.hide, 0, birch); R.ell(B, [0, 0, 0], [11.4, 12.6, 20], M.hide, 0, birch); R.ell(B, [0, -.4, 17], [12.8, 15, 13.4], M.hide, 0, birch);
    for (let i = 0; i < 13; i++) { const z = 14 - i * 3.4, x = (i * 7 % 5 - 2) * 3; R.chain([at(B, x, 12.4 - Math.abs(x) * .25, z), at(B, x * 1.3, 15 - Math.abs(x) * .3, z - 3.4 - p.wind * 2)], [2.2, 1], i % 3 ? M.leaf : M.moss, i % 2, .4); } R.chain([at(B, 0, 6, -31), at(B, 0, 7 + p.tail * 5, -37), at(B, S(p.t * TAU) * 1.4, 3 + p.tail * 9, -41)], [4, 3.6, 1], M.hide, 1);
    // neck, mane, head
    const N = sub(B, [0, 6, 24], p.turn * .5, p.neck * .9), nk = at(N, 0, 27, 6 - p.neck * 2), mid = at(N, 0, 13, 5); R.chain([at(B, 0, 2, 20), mid, nk], [11.4, 8.4, 6.2], M.hide, 0); for (let i = 0; i < 16; i++) { const u = i / 15, a = (i * 2.4) % 2.6 - 1.3, c = V.mix(at(B, 0, -1, 28), at(N, 0, 24, 9), u), d = [S(a) * 9 * (1.15 - u * .5), 0, C(a) * 5 * (1 - p.neck * .4)]; R.chain([V.add(c, d), V.add(c, [d[0] * 1.15, -9 + u * 2, d[2] + 2 - p.wind * 5])], [2.8, .8], i % 5 === 2 ? M.leaf : i % 3 ? M.hide : M.moss, i % 2 ? 0 : 1, .3); }
    const H = { ...sub({ ...frame([0, 0, 0], 0, 0), o: nk }, [0, 0, 0], p.turn, .1 + p.head) }; R.ell(H, [0, 1.6, 1], [6.6, 6.6, 7], M.hide, 0); R.chain([at(H, 0, 1, 5), at(H, 0, -2.4, 15)], [5.6, 3.7], M.hide, 0); R.ell(H, [0, -2.2, 17.4], [3.5, 2.8, 2.6], M.dark, 1, null, .3); R.chain([at(H, 0, 5.6, 5), at(H, 0, 2, 14)], [1.7, 1], M.bark, 0, .8);
    for (const s of [-1, 1]) { R.chain([at(H, s * 6, 3, -1), at(H, s * 13, 5, -3), at(H, s * 17, 3, -4)], [2.4, 3, .8], M.hide, 0); if (R.dir(V.norm(dirOf(H, s * .85, .1, .5)))[2] > -.1) R.ell(H, [s * 5.4, 2.4, 6.4], [1.7, 1.6, 2.2], p.glow > .2 ? M.eye : M.dark, 1, null, .9); }
    // antlers: two great branches, a lamp on every fork
    const lamps = []; for (const s of [-1, 1]) { const q = [[s * 4, 7, -1], [s * 13, 16, -7], [s * 27, 25, -9], [s * 34, 40, -4], [s * 29, 53, 3]].map(v => at(H, ...v)); R.chain(q, [3.4, 3.2, 2.7, 2.1, .8], M.horn, 0); const br = (i, u, e, r = 2) => { const a = V.mix(q[i], q[i + 1], u); R.chain([a, V.mix(a, at(H, ...e), .55), at(H, ...e)], [r, r * .8, .6], M.horn, 1); return at(H, ...e); };
      br(0, .8, [s * 10, 22, 8]); br(1, .3, [s * 14, 36, -7], 2.3); lamps.push([br(1, .85, [s * 33, 23, 7]), 1.15]); lamps.push([br(2, .5, [s * 45, 37, -7]), 1.3]); br(2, .95, [s * 24, 50, -10]); lamps.push([br(3, .5, [s * 22, 43, 6], 1.6), .85]); for (const [i, u] of [[1, .5], [2, .3]]) { const m = V.mix(q[i], q[i + 1], u); R.ell(ident(m), [0, 1.6, 0], [4, 2, 3.4], M.moss, 1, null, .3); } }
    lamps.forEach(([a, k], i) => { const sw = S(p.t * TAU + i * 1.7) * 1.6, c = V.add(a, [sw, -9 * k, -p.wind * 3]), f = frame(c, 0, -p.wind * .3, sw * .05); R.chain([a, at(f, 0, 6 * k, 0)], [.7], M.brass, 0, .5); ring(R, f, 4.4 * k, 3.4 * k, .9, M.brass, 0, 10); if (p.glow > .2) { R.ell(f, [0, 0, 0], [4.4 * k, 5.2 * k, 4.4 * k], M.glass, 0, (x, y, z) => Math.abs(x) > .74 ? [0, -2] : Math.hypot(x, y + .2) < .5 ? [0, 2] : [0, -1], .4); } else R.ell(f, [0, 0, 0], [3.9 * k, 4.6 * k, 3.9 * k], M.dark, 0); for (const x of [-1, 0, 1]) R.chain([at(f, x * 4.3 * k, 4.6 * k, x ? 1 : 4.4 * k), at(f, x * 4.3 * k, -4.8 * k, x ? 1 : 4.4 * k)], [.62], M.horn, 0, 1.6); R.ell(f, [0, -5.6 * k, 0], [5 * k, 1.5 * k, 5 * k], M.brass, 0, null, 2); R.ell(f, [0, 5.4 * k, 0], [5.2 * k, 2.2 * k, 5.2 * k], M.brass, 0, null, 2); });
  }
};

// ---------------------------------------------------------------- Mother Sallow: queen of the lamp moths
const mothWing = (R, M, F, s, a, big, p) => { // thin plates with painted scales, cut to a ragged edge
  const f = sub(sub(F, [s * 5, big ? 6 : -1, -4], s * (.36 + p.back), 0, s * a), [s * (big ? 37 : 25), big ? 9 : -8, 0], 0, 0, s * (big ? .34 : -.5)), rx = big ? 38 : 27, ry = big ? 22 : 21;
  R.ell(f, [0, 0, 0], [rx, ry, 2.2], M.wing, 0, (x, y, z) => { x *= s; const r = Math.hypot(x, y), an = Math.atan2(y, x), rag = 1 - Math.max(0, S(an * 13)) * .07 - (S(an * 5 + 1) > .82 ? .09 : 0); if (r > rag) return null; if (big && y > .2 + x * .55 + .5) return null;
    const ex = big ? .3 : .18, ey = big ? .1 : -.12, e = Math.hypot((x - ex) * (big ? 1.5 : 1.2), y - ey); if (e < .1) return [M.dark, 0]; if (e < .21) return [p.glow > .3 ? M.eye : M.dark, e < .16 ? 1 : 0]; if (e < .3) return [M.dark, 1]; if (e < .37) return [M.rose, 1];
    if (r > rag - .1) return [M.dark, 1]; if (r > .72) return [M.rose, S(an * 26) > 0 ? 0 : -1]; if (Math.abs(r - .66) < .035) return [M.pale, 1]; const vein = Math.abs(S((an + 3.3) * 7)) < .1 && x > -.8; return vein ? [M.rose, -1] : x < -.45 ? [M.pale, 0] : S(x * 9 + y * 4) > .6 ? [0, 1] : 0; });
};
const mothBase = { y: 62, lean: .12, flap: .1, back: 0, head: [0, 0], legs: 0, glow: 1, t: 0, tail: 0 };
export const moth = {
  mats: {
    wing: ['#2c2438', '#594a62', '#8a7584', '#b8a19c', '#dcc8b2', '#f8ead0'], pale: ['#5a4c56', '#94828a', '#c4b1ae', '#e6d8cc', '#f9f1e4', '#ffffff'], rose: ['#2e1430', '#58264e', '#87406a', '#b46382', '#da909c', '#f6c3bc'], dark: ['#0b0813', '#171022', '#251933', '#352546', '#48355c', '#5f4a74'], fur: ['#4c3b42', '#86706c', '#b89e8e', '#dcc7ae', '#f5e8ce', '#ffffff'], gold: ['#4a2a10', '#8a5418', '#c48226', '#ecb040', '#ffd777', '#fff2bc'],
    eye: { e: .95, c: ['#2aa79a', '#4accb6', '#7ee8cc', '#b6f8e0', '#e2fff2', '#ffffff'] }, lamp: { e: 1, c: ['#e08a2a', '#ffae3e', '#ffcb62', '#ffe395', '#fff4cc', '#ffffff'] }
  },
  base: mothBase, cell: [270, 220, 135, 160], view: .42, line: 3, atlas: 2048,
  anims: {
    idle: { n: 8, fps: 10, loop: 1, fn: t => { const a = t * TAU; return { t, y: 62 + S(a + 2) * 4, flap: .12 + S(a) * .5, back: .1 + C(a) * .14, tail: S(a + 1) * .12, head: [S(a) * .05, 0] }; } },
    tell2: { n: 5, fps: 8, keys: [[0, {}], [.7, { y: 70, lean: -.3, flap: .72, back: -.05, legs: 1, glow: 1.5, tail: -.35, head: [0, -.2] }, 'out'], [1, { y: 73, lean: -.36, flap: .8, back: -.1, legs: 1, glow: 1.7, tail: -.45, head: [0, -.25] }]] },
  },
  draw(R, p, cl, M) {
    const F = frame([0, p.y, 0], 0, p.lean), hot = p.glow > .3;
    for (const s of [-1, 1]) { mothWing(R, M, F, s, p.flap * .55 - .22, false, p); mothWing(R, M, F, s, p.flap, true, p); }
    // tail end: rings of fur and gold, a lamp at the tip
    let c = sub(F, [0, -5, -2], 0, -.1 + p.tail); for (let i = 0; i < 6; i++) { const r = 9.8 - i * 1.25; R.ell(c, [0, -3, 0], [r, 5.4, r * .94], i % 2 ? M.gold : M.fur, i % 2 ? 0 : -(i > 2), (x, y, z) => S(Math.atan2(x, z) * 9 + i) > .82 ? [0, -1] : 0); c = sub(c, [0, -6.6, 0], 0, .1 + p.tail * .5); } if (hot) { R.ell(c, [0, -2.4, 0], [4.6, 5.6, 4.6], M.lamp, 0, (x, y) => Math.hypot(x, y) < .5 ? [0, 2] : 0); }
    // legs, thin, gold at the joints
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = at(F, s * 5, 1 - i * 4, 6), k = at(F, s * (13 + i * 2 + p.legs * 6), -3 - i * 5 + p.legs * 8, 13 - i * 2 + p.legs * 3), e = at(F, s * (8 + i * 1 + p.legs * 12), -15 - i * 5 + p.legs * 17, 16 - i * 3 + p.legs * 5); R.chain([a, k, e], [1.7, 1.4, .6], M.dark, 1, .4); R.ball(k, 1.9, M.gold, 0, .6); }
    // thorax with a great ruff, a small face with a golden mask
    R.ell(F, [0, 2, 0], [9.6, 10.6, 9], M.fur, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 13; i++) { const a = (i / 13 + r * .04) * TAU, q = 11.4 - r * 1.8; R.chain([at(F, S(a) * 6, 10 - r * 3, C(a) * 5.4), at(F, S(a) * q * 1.1, 6.4 - r * 4.4, C(a) * q)], [3, 1.2], M.fur, r === 0 ? 1 : i % 2 ? 0 : -1); }
    const H = sub(F, [0, 14.4, 3], p.head[0], p.head[1] + .06); R.ell(H, [0, 4, 0], [7.4, 6.8, 6.8], M.dark, 1); R.ell(H, [0, 4, 1], [6.4, 6.4, 6.6], M.gold, 0, (x, y, z) => z > .1 && Math.abs(x) < .72 - Math.abs(y - .1) * .5 ? (Math.abs(x) < .07 ? [0, -2] : 0) : null); for (const s of [-1, 1]) { if (R.dir(V.norm(dirOf(H, s * .75, .1, .6)))[2] > -.05) { R.ell(sub(H, [s * 4.6, 4.2, 4.4], 0, 0, s * .4), [0, 0, 0], [2.5, 3.7, 2.4], hot ? M.eye : M.dark, 1, null, .7); } R.chain([at(H, s * 1.6, -1.4, 6.4), at(H, s * 2.4, -4, 7.4)], [1, .5], M.dark, 2, .5);
      const q = [[s * 3, 9, 1], [s * 9, 19, 3], [s * 17, 27, 2], [s * 25, 30, -2]].map(v => at(H, ...v)); R.chain(q, [1.4, 1.3, 1.1, .7], M.gold, 1); for (let i = 0; i < 9; i++) { const u = i / 8 * 2.7 + .2, j = Math.min(2, u | 0), b = V.mix(q[j], q[j + 1], u - j), l = 8.5 - Math.abs(i - 3.4) * 1.3; for (const d of [-1, 1]) R.chain([b, V.add(b, dirOf(H, d * l * .75 * s + 1 * s, d * -l * .62 + 1.6, 0))], [1.05, .45], M.fur, d > 0 ? 0 : 1); } }
    for (let i = -1; i <= 1; i++) { const h = 7 - Math.abs(i) * 2; R.chain([at(H, i * 3.2, 9.6, 1.6), at(H, i * 3.8, 9.6 + h, 1)], [1.5, .5], M.gold, 1); }
  }
};

// ---------------------------------------------------------------- the Yard Porter: masonry that kept its post, with a door for a shield and a key for a club
const POR = { hipW: 10, leg: [13, 13], ank: 5, shW: 25, shY: 29, arm: [19, 19], neck: 33, neckZ: 5, bow: .2, waist: 2 };
const porBase = { ...B0, hip: [0, 27, 0], lean: .14, hr: [-29, 4, 12], hl: [22, 6, 23], fr: [-14, 0, -4], fl: [13, 0, 5], w: [-.32, .94, .14], sh: 0, shr: 0 };
export const porter = {
  mats: {
    stone: ['#1a1c22', '#3a3d43', '#5c5f61', '#84857f', '#aeab9d', '#d8d3bf'], pale: ['#2c2820', '#5a5140', '#8a7d62', '#b5a684', '#d8caa6', '#f6ecce'], dark: ['#0a0b10', '#12141b', '#1b1e27', '#262a35', '#333845', '#434958'], wood: ['#1c100c', '#3d2218', '#643824', '#8d5433', '#b57648', '#dba06a'], iron: ['#0e1016', '#22252f', '#3a3f4d', '#5a6171', '#868d9b', '#bcc2ca'], ivy: ['#0f2416', '#1c4622', '#316b2a', '#529234', '#86bb48', '#c4e678'],
    brass: ['#30190b', '#603412', '#95591c', '#c9872c', '#edb94e', '#ffe394'], glow: { e: 1, c: ['#2a72d8', '#3f97f2', '#66bffc', '#9ee2ff', '#d6f7ff', '#ffffff'] }, rune: { e: .8, c: ['#1f58ac', '#2f78d0', '#4a9eec', '#7cc6fb', '#b8e8ff', '#ffffff'] }
  },
  base: porBase, cell: [260, 210, 130, 154], view: .42, line: 3.4, atlas: 2048,
  anims: {
    idle: { n: 6, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 26.7 + b * .5, 0], hr: [-29, 4 + b * .7, 12], hl: [21, 6 + b * .5, 24], head: [S(t * TAU + 1) * .1, .04, 0] }; } },
    tell: { n: 5, fps: 8, keys: [[0, {}], [.7, { hip: [0, 25, -5], yaw: -.5, lean: -.04, hr: [-25, 37, -2], hl: [30, 9, 12], w: [-.5, .8, -.45], fr: [-15, 0, -10], fl: [14, 0, 10], head: [.45, .1, 0], glow: 1.5, sh: .35 }, 'out'], [1, { hip: [0, 24.6, -6], yaw: -.58, lean: -.08, hr: [-24, 39, -4], hl: [31, 9, 11], w: [-.5, .74, -.55], fr: [-15, 0, -10], fl: [14, 0, 10], head: [.5, .1, 0], glow: 1.7, sh: .4 }]] },
  },
  draw(R, p, cl, M) {
    const b = biped(POR, p), ch = b.chest, H = b.neck, hot = p.glow > .2;
    const block = (f, c, h, m, o = 0, t = 1) => R.box(f, c, h, m, o, t);
    // legs of stacked blocks, broad plinth feet
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [5, 5, 5], M.dark); const f1 = along(L.a, L.mid, [0, 0, 1]), f2 = along(L.mid, L.end, [0, 0, 1]); block(f1, [0, 6, 0], [7.4, 5.4, 7], M.stone, -1); block(f2, [0, 3, .6], [8.4, 3.6, 8], M.pale, 0, .95); block(f2, [0, 9.4, 0], [7.4, 3, 7.4], M.stone, 0); const ft = frame(L.end, L.s * .2, L.tip); block(ft, [0, -2.8, 2.4], [9, 2.4, 11], M.pale, 0, .9); }
    block(b.hipF, [0, 3, 0], [15, 5.4, 11], M.stone, -1); block(b.hipF, [0, -4, 9], [6.6, 6, 2.4], M.pale, 0, 1.08); if (hot) for (const [x, y, w, h] of [[0, -2, 2, 2], [0, -6, 1, 3]]) block(b.hipF, [x, y, 11.6], [w, h, .5], M.rune, 0);
    // trunk: courses of ashlar round an arch with the light of an old gate inside
    const cr = (y, w, d, h, n, m, o) => { R.ell(ch, [0, y, 0], [w - 1, h + .4, d - 1], M.dark, 0); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, q = w / n; block(ch, [u * w, y, 0], [q - .5, h - .35, d * (1 - Math.abs(u) * .12)], (i * 5 + Math.round(y)) % 4 === 0 ? M.pale : m, o + ((i * 3 + Math.round(y)) % 3 === 0 ? -1 : 0)); } };
    cr(5, 15, 11, 3.4, 3, M.stone, 0); cr(12, 18, 12.6, 3.6, 4, M.stone, 0); cr(19.4, 21.4, 13.6, 3.7, 5, M.stone, 0); cr(27, 24, 13.4, 3.8, 4, M.pale, 0);
    { const g = sub(ch, [0, 12, 13.6]); R.ell(g, [0, 5, 0], [7.4, 9, 1.6], hot ? M.rune : M.dark, 0, (x, y, z) => y < -.62 ? null : Math.abs(S(x * 6.4)) < .3 || Math.abs(y - .1) < .07 ? [M.iron, 0] : [0, y > .3 ? -1 : 1], .8); for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 3.5; block(sub(g, [S(a) * 9.4, 5 + C(a) * 10.4, .4], 0, 0, -a), [0, 0, 0], [2.6, 2.4, 2], M.pale, i === 4 ? 1 : 0); } }
    // ivy over one shoulder
    // right arm with the great key
    for (const [k, L] of [['hr', b.hr], ['hl', b.hl]]) { R.chain([L.a, L.mid, L.end], [4, 3.6, 3.6], M.dark); { const el = along(L.a, L.mid, ch.Z); el.o = L.mid; block(el, [0, 0, 0], [5.4, 5, 5.4], M.stone, -1); } const f1 = along(L.a, L.mid, ch.Z), f = along(L.mid, L.end, ch.Z); block(f1, [0, 10, 0], [6.4, 5.4, 6.4], M.stone, 0); block(f, [0, 6.4, 0], [7, 5, 7], M.stone, 0, 1.1); block(f, [0, 13.4, 0], [8, 2.6, 8], M.pale, 0); const e = { ...f, o: L.end }; block(e, [0, .6, 0], [6.4, 5.4, 6.4], M.stone, 1); for (const q of [-1, 0, 1]) block(e, [q * 4.2, 5.6, 3], [1.9, 2.6, 3.4], M.pale, -1);
      const pd = sub(ch, [L.s * 26, 32, 0], 0, 0, -L.s * .16); block(pd, [0, 0, 0], [11.4, 7.4, 12], M.stone, 0, .84); block(pd, [0, 8.6, 0], [10.4, 1.9, 11], M.pale, 0, .9); if (k === 'hr') for (const [x, z] of [[-5, 5], [5, -5], [5, 5], [-5, -5]]) block(pd, [x, 12, z], [3, 2.6, 3], M.pale, 0); else { R.ell(pd, [0, 9.4, 0], [11, 4, 11.4], M.ivy, 0, (x, y, z) => S(x * 13 + z * 5) * S(z * 11 - x * 4) > .5 ? null : S(x * 23 + z * 17) > .3 ? [0, 1] : 0); for (let i = 0; i < 9; i++) { const x = -10 + i * 2.5, l = 8 + (i * 5 % 4) * 4; R.chain([at(pd, x, 8, 11.6), at(pd, x + 1, 8 - l, 12.6)], [2.3, 1], M.ivy, i % 3 - 1, .4); } } }
    { const g = b.hr.end, d = V.norm(dirOf(ch, ...p.w)), f = along(g, V.add(g, d), ch.X), e = y => at(f, 0, y, 0); R.chain([e(-13), e(39)], [2.6], M.iron, 1); for (const y of [-6, 9, 30]) R.ball(e(y), 3.7, M.brass, 0, .3); const bow = sub(f, [0, 50, 0], 0, PI / 2, 0); { const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, q = 11 + C(a * 3) * 2.4; pts.push(at(f, 0, 50 + C(a) * q, S(a) * q)); } R.chain(pts, [3.1], M.brass, 0); } if (hot) R.ball(e(50), 3.4, M.glow, 1); for (const [y, l] of [[-12.4, 11], [-5.6, 8]]) block(f, [0, y, l * .7], [1.7, 1.9, l * .6], M.brass, 0); void bow; }
    // the shield: a whole gate leaf, iron bound, with a ring
    { const g = b.hl.end, F = sub({ ...ch, o: g }, [2, 2, 8], .1 + p.sh, -p.lean * .8, -.03 + p.shr); const pts = [[-20, -30], [20, -30], [20, 22], [15, 33], [6, 39], [-6, 39], [-15, 33], [-20, 22]]; for (let i = 0; i < 6; i++) { const x = -16.6 + i * 6.65, top = 22 + Math.sqrt(Math.max(0, 1 - (x / 21) ** 2)) * 15; R.box(F, [x, (top - 30) / 2, 0], [3.1, (top + 30) / 2, 1.8], M.wood, i % 2 ? 0 : (i % 3 ? 1 : -1)); }
      R.chain([...pts, pts[0]].map(([x, y]) => at(F, x, y, .4)), [2.7], M.iron, 0); for (const y of [-19, 1, 21]) { R.box(F, [0, y, 2], [19.4, 2.2, 1.1], M.iron, 0); for (let i = 0; i < 5; i++) R.ball(at(F, -16 + i * 8, y, 3.2), 1.3, M.brass, 1, .4); } R.ell(F, [0, 9, 3], [6.4, 6.4, 3], M.brass, 0, (x, y, z) => Math.hypot(x, y) < .4 ? [hot ? M.glow : M.dark, 0] : 0, .4); { const q = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; q.push(at(F, S(a) * 6.4, 2 + C(a) * 6.4 - 3, 6)); } R.chain(q, [1.4], M.iron, 2, .8); } }
    // head: a keystone with a knocker ring in its jaw
    block(H, [0, 1, -1], [6, 3, 6], M.dark); block(H, [0, 9.4, 0], [9.6, 7.2, 8.8], M.stone, 0, 1.16); block(H, [0, 17.6, 0], [12.6, 2, 11.4], M.pale, 0, .9); block(H, [0, 21, 0], [8, 1.8, 7.4], M.stone, 1, .7); block(H, [0, 13.6, 9.6], [10.4, 1.9, 1.6], M.pale, 0); block(H, [0, 8, 10], [1.9, 4.6, 1.5], M.pale, 0); for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(H, s * .3, 0, .95)))[2] > .05) block(H, [s * 5.2, 10.4, 9.4], [2.6, 1.3, .8], hot ? M.glow : M.dark, 2); { const q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; q.push(at(H, S(a) * 4, -.4 + C(a) * 4, 11.8)); } R.chain(q, [1.2], M.brass, 1, .6); }
  }
};

// ---------------------------------------------------------------- Old Sluice: an eel grown into the copper of the drowned mill
const eelMats = {
  back: ['#08161a', '#12313a', '#1d505a', '#2f747a', '#54a09a', '#9cd6c0'], belly: ['#4a3a2a', '#857052', '#b49e74', '#d8c598', '#f1e4bc', '#fffbe4'], copper: ['#2c120b', '#5e2715', '#944222', '#c86836', '#ec985a', '#ffcf98'], fin: ['#25102c', '#4a1c46', '#7a2f5a', '#ab4c68', '#d87a7c', '#f8b49c'], verd: ['#16342e', '#28594c', '#43836c', '#68ad8c', '#9bd4b0', '#d4f4d8'], tooth: ['#5a5240', '#a89a78', '#d6caa4', '#f2e9cc', '#ffffff', '#ffffff'], maw: ['#14060e', '#2a0c1c', '#4a142c', '#74203e', '#a03652', '#c8586a'], mud: ['#17100c', '#2f2118', '#4a3625', '#694e35', '#8a6b4a', '#af8d66'],
  spark: { e: 1, c: ['#2ab4d8', '#4ed6ee', '#86f0fa', '#bcfbff', '#e8ffff', '#ffffff'] }
};
const eelBody = (R, M, pts, rs, p, up) => { // one long body: rings of copper, a sail along the back, sparks in the seams
  const n = 40, P = [], T = []; const at1 = u => { const x = u * (pts.length - 1), i = Math.min(pts.length - 2, x | 0), f = x - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); }; const rad = u => { const x = u * (rs.length - 1), i = Math.min(rs.length - 2, x | 0); return rs[i] + (rs[i + 1] - rs[i]) * (x - i); };
  for (let i = 0; i <= n; i++) P.push(at1(i / n)); for (let i = 0; i <= n; i++) T.push(V.norm(V.sub(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)])));
  const side = i => { const s = V.cross(T[i], up(i / n)); return V.norm(s); }, back = i => V.norm(V.cross(side(i), T[i]));
  R.part++; for (let i = 0; i <= n; i++) { const r = rad(i / n), f = { o: P[i], X: side(i), Y: T[i], Z: back(i) }, plate = i % 7 === 3 || i % 7 === 4; const q = R.part; R.ell(f, [0, 0, 0], [r * (plate ? 1.1 : 1), r * (plate ? .62 : .8), r * (plate ? 1.1 : 1)], M.back, 0, (x, y, z) => z < -.38 ? [M.belly, i % 2 ? -1 : 0] : plate ? [M.copper, i % 7 === 3 ? -1 : Math.abs(S(x * 4.7)) < .2 ? 2 : 0] : Math.abs(z + .3) < .09 && p.glow > .3 ? [M.spark, i % 3 ? 0 : 1] : S(x * 7 + i * 1.3) * S(z * 6 + i) > .55 ? [M.verd, 0] : i % 7 === 5 ? [0, -1] : 0); if (!plate) R.part = q; }
  for (let i = 2; i < n - 2; i += 2) { const r = rad(i / n), h = (6 + (i % 4) * 1.6) * Math.min(1, i / 8), b = back(i), a0 = V.add(P[i], V.mul(b, r * .85)), a1 = V.add(P[i + 2], V.mul(back(i + 2), rad((i + 2) / n) * .85)), tip = V.add(a0, V.add(V.mul(b, h), V.mul(T[i], -4))); R.flat([a0, tip, a1], M.fin, i % 4 ? 0 : 1, .3); }
  return { end: P[n], T: T[n], X: side(n), Z: back(n), r: rad(1) };
};
const splash = (R, M, r, t) => { for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, k = 1 + (i * 7 % 5) * .1; R.ell(frame([S(a) * r * k, 1.4, C(a) * r * k * .92], a), [0, 0, 0], [6.4, 5.4 + (i * 3 % 4), 4.6], M.mud, (i * 5 % 3) - 1); } void t; };
export const eel = {
  mats: eelMats, base: { t: 0, glow: 1, jaw: .2, pose: 0, dx: 0, dy: 0, body: 0 }, cell: [270, 220, 135, 164], view: .42, line: 2.8, atlas: 2048,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => ({ t, jaw: .22 + S(t * TAU) * .08, dx: S(t * TAU) * 4, dy: C(t * TAU) * 2 }) },
    tell: { n: 5, fps: 8, keys: [[0, {}], [.7, { jaw: 1, pose: 1, glow: 1.6 }, 'out'], [1, { jaw: 1.15, pose: 1.1, glow: 1.8 }]] },
    hoop: { n: 6, fps: 6, loop: 1, fn: t => ({ t, body: 1, dx: S(t * TAU) * 2 }) }, tail: { n: 6, fps: 6, loop: 1, fn: t => ({ t, body: 2, dx: S(t * TAU) * 5 }) },
  },
  draw(R, p, cl, M) {
    if (p.body === 1) { eelBody(R, M, [[-33 , 6, 0], [-30, 19, 0], [-16, 34 + p.dx, 1], [6, 38 + p.dx, 1], [25, 24, 0], [31, 6, 0]], [11, 12, 12.4, 12, 11, 10], p, u => [C(u * PI) * -1, S(u * PI), .25]); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; R.ell(frame([s * 32 + S(a) * 13, 1, C(a) * 12]), [0, 0, 0], [5.6, 5 + i % 3, 4.4], M.mud, i % 3 - 1); } return; }
    if (p.body === 2) { const e = eelBody(R, M, [[0, 5, 0], [-4, 18, 0], [2 + p.dx, 34, 0], [16 + p.dx, 50, 0], [24 + p.dx * 1.6, 60, 0]], [9.4, 8.4, 6.6, 4.4, 2.4], p, () => [-1, .4, .2]); const f = { o: e.end, X: e.X, Y: e.T, Z: e.Z }; for (const [a, l] of [[-.7, 14], [-.2, 19], [.3, 19], [.8, 13]]) R.flat([at(f, 0, -5, 0), at(f, 1, C(a) * l, S(a) * l - 3), at(f, 0, C(a + .3) * l * .7, S(a + .3) * l * .7)], M.fin, a > 0 ? 1 : 0); splash(R, M, 11, p.t); return; }
    const q = p.pose, neck = [[0, 7, -5], [0, 22, -14 - q * 4], [p.dx * .3, 44, -17 - q * 9], [p.dx * .7, 70 + p.dy, -8 - q * 13], [p.dx, 85 + p.dy + q * 3, 9 - q * 9]]; const e = eelBody(R, M, neck, [15.6, 14.4, 13, 11.6, 10.4], p, u => [0, .15, -1]);
    splash(R, M, 18, p.t);
    // head: long copper-clad jaws, whiskers, a lamp-blue eye
    const H = sub({ ...ident(e.end) }, [0, 2, 2], p.dx * .02, .22 - q * .32), open = p.jaw * .42, U = sub(H, [0, 2, 0], 0, -open * .65), D = sub(H, [0, -3, 0], 0, open);
    R.ell(H, [0, 0, -1], [11.4, 11, 12], M.back, 0, (x, y, z) => y < -.4 ? [M.belly, 0] : S(x * 8) * S(z * 7) > .6 ? [M.verd, 0] : 0);
    if (p.jaw > .3) { R.ell(H, [0, -1, 9], [8, 7 * p.jaw, 12], M.maw, 0); if (p.glow > 1.2) R.ell(H, [0, -1, 12], [4, 3.6, 4], M.spark, 1, null, 2); }
    R.ell(D, [0, -2, 13], [8.2, 4, 16], M.belly, 0, (x, y, z) => y > .3 ? [M.maw, 0] : Math.abs(z - .3) < .1 ? [M.copper, 0] : 0); R.ell(U, [0, 2.4, 13], [9, 5.8, 18], M.back, 0, (x, y, z) => y < -.45 ? [M.maw, -1] : z > .62 || Math.abs(z - .18) < .09 ? [M.copper, 0] : Math.abs(x) < .12 ? [M.copper, 1] : 0);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 6 + i * 4, x = s * (8 - i * .85); R.chain([at(U, x, -1, z), at(U, x * 1.02, -5.6 + (i % 2) * 1.6, z + .8)], [1.35, .4], M.tooth, 0, .7); if (i < 5) R.chain([at(D, x * .9, .6, z), at(D, x * .92, 4.4 - (i % 2), z + .8)], [1.2, .4], M.tooth, 0, .7); }
    for (const s of [-1, 1]) { if (R.dir(V.norm(dirOf(U, s * .8, .4, .3)))[2] > -.15) { R.ell(U, [s * 7.4, 6, 5], [3.2, 3, 3.6], M.copper, 0, null, .3); R.ell(U, [s * 8.2, 6.4, 6], [2.4, 2.1, 2.7], M.spark, 1, null, 1.1); } const w = S(p.t * TAU + s) * 3; R.chain([at(U, s * 6, 1, 28), at(U, s * 16, -4 + w, 34), at(U, s * 22, -16 + w, 32)], [1.4, 1.1, .5], M.fin, 1); R.chain([at(D, s * 5, -4, 24), at(D, s * 10, -13 - w, 27)], [1.2, .4], M.fin, 0);
      const g = sub(H, [s * 9, 1, -6], s * -.5); for (let i = 0; i < 4; i++) { const a = -.7 + i * .5, l = 21 - Math.abs(i - 1.4) * 4; R.flat([at(g, 0, -3, 0), at(g, s * C(a) * l, S(a) * l + 3, -9), at(g, s * C(a + .5) * l * .72, S(a + .5) * l * .72 + 2, -6)], M.fin, i % 2 ? 1 : 0, -.4); R.chain([at(g, 0, 0, 0), at(g, s * C(a) * l, S(a) * l + 3, -9)], [1.3, .5], M.copper, 1); } }
    for (let i = 0; i < 5; i++) { const z = -6 + i * 4.4; R.flat([at(H, 0, 8, z + 4), at(H, 0, 17 + S(i * .8) * 6, z - 5), at(H, 0, 8, z - 4)], M.fin, i % 2, .5); }
    if (p.glow > 1.2) for (let i = 0; i < 5; i++) { const a = i * 1.3 + p.t * 9, r = 17 + (i % 3) * 5, c = V.add(e.end, [S(a) * r, C(a * 1.7) * 13, C(a) * 9]); R.chain([c, V.add(c, [4, 5, 1]), V.add(c, [2, 8, 0]), V.add(c, [7, 13, 1])], [1, .9, .8, .4], M.spark, 1, 4); }
  }
};
