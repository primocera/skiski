// Nix, who sells things out of the inside of his coat. Nobody has seen a face in that hood, only the two red eyes.
import { V, at, dirOf, still, ident } from './raster.js';
import { biped } from './foes.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v)), ease = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const NIX = { hipW: 3.4, leg: [8.6, 8.6], ank: 2.2, shW: 7.4, shY: 12.4, arm: [9, 9], neck: 16.2, neckZ: 3.4 };
const base = { hip: [0, 18.6, -1], yaw: 0, lean: .44, roll: 0, head: [0, -.34, 0], hr: [-7, 1, 8], hl: [6, 1, 9], fr: [-3.6, 0, 1], fl: [3.8, 0, -1], tr: 0, tl: 0, t: 0, blink: 0, open: 0, vial: 0 };
export const dealer = {
  mats: { coat: ['#050609', '#0e1017', '#181b24', '#262a35', '#3a3f4c', '#5b606e'], rag: ['#070609', '#141116', '#231e24', '#352d34', '#4b4148', '#6a5e65'], lining: ['#160409', '#33080f', '#530f18', '#741a22', '#962c2e', '#b94a40'], void: { soft: 1, c: ['#020203', '#020203', '#030304', '#040406', '#060609', '#09090d'] }, eye: { e: 1, c: ['#c40d08', '#e81a10', '#ff2c1c', '#ff4a30', '#ff7a58', '#ffc4a8'] }, glare: { e: 1, c: ['#5c0806', '#6e0a08', '#84100c', '#9c1812', '#b4241a', '#cc3424'] },
    claw: ['#0d0e10', '#26292c', '#454a4a', '#6b716c', '#949a90', '#c2c6b8'], iron: ['#12131a', '#2f323e', '#535866', '#7f8594', '#b0b6c2', '#e6e9f0'], brass: ['#2c1c0a', '#5e4016', '#8f6722', '#bf9136', '#e2bd63', '#fbe8ae'], strap: ['#120b08', '#291a12', '#432b1d', '#61412c', '#835c40', '#a97f5c'], bone: ['#3a3226', '#6e6350', '#9b8f76', '#c4b99c', '#e2dac0', '#f8f3e0'],
    green: { e: 1, c: ['#0f6a24', '#1fae3a', '#3fe452', '#80ff78', '#c0ffac', '#f2ffe6'] }, blue: { e: 1, c: ['#123f94', '#2272dc', '#46a4ff', '#86ccff', '#c2eaff', '#ffffff'] }, red: { e: 1, c: ['#8c1c0c', '#d63c14', '#ff6a24', '#ff9a48', '#ffcc84', '#fff2d0'] }, vio: { e: 1, c: ['#4c1c9c', '#7430dc', '#9c56ff', '#c08aff', '#dfc2ff', '#ffffff'] } },
  base, cell: [120, 116, 60, 90], view: .42, line: 2.1,
  anims: {
    // he breathes, looks aside, shuts his eyes; then a hand slides out of the coat with a small bottle and takes it back
    idle: { n: 14, fps: 4.5, loop: 1, dirs: [0, 1, 2, 2, 2], fn: t => { const b = S(t * TAU), v = ease(.42, .56, t) * (1 - ease(.86, .98, t)); return { t, hip: [0, 18.4 + b * .4, -1], lean: .44 + b * .015, head: [S(t * TAU + 2.4) * .16, -.34 + b * .02, b * .03], hr: [-7 - v * 4.4, 1 + v * 6.6, 8 + v * 5.4], vial: v, blink: (t > .2 && t < .27) || (t > .92 && t < .98) ? 1 : 0 }; } },
    // the coat is held open: everything he has hangs in there
    talk: { n: 8, fps: 6, loop: 1, dirs: [0, 1, 1, 1, 1], fn: t => { const b = S(t * TAU); return { t, hip: [0, 18.6 + Math.abs(b) * .3, -1], lean: .32, roll: -.04, head: [.1 + b * .07, -.22 + b * .03, .06 + b * .05], hr: [-8.4, 3 + b * .5, 9], hl: [15 + b * .3, 8.6 + b * .4, 6.4], open: 1, blink: t > .8 && t < .92 ? 1 : 0 }; } } },
  draw(R, p, cl, M) {
    const b = biped(NIX, p), ch = b.chest, H = b.neck, hy = p.hip[1], N = 26, rag = i => [0, 3.2, .8, 4.6, 1.4, 2.6, 0, 5, 2, 3.8, .6, 4.2, 1][i % 13];
    for (const L of [b.fr, b.fl]) { R.chain([L.mid, L.end], [2.6, 2.4], M.strap); R.ell(ident(L.end), [0, -.7, 2.2], [2.4, 1.8, 4.6], M.strap); }
    const ring = (y, x, z, zo = 0, jag = 0) => Array.from({ length: N + 1 }, (_, i) => { const a = (i % N) / N * TAU, w = 1 + S(a * 7 + 1) * .035 + S(a * 3 + p.t * TAU) * .02 * (jag ? 1.4 : .6); return at(b.hipF, S(a) * x * w, y + (jag ? rag(i % N) : 0), zo + C(a) * z * w); });
    const top = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * TAU; return at(ch, S(a) * 7.6, 13.4, C(a) * 5.8 - .6); }), mid = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * TAU; return at(ch, S(a) * 8.6, 4.4, C(a) * 7.4 - .4); });
    R.sheet([ring(-1, 9, 7.6, 0), ring(-8, 10.4, 8.8, .6), ring(-hy + 1.6, 12.2, 10.4, 3.2, 1)], M.rag, -1); // the torn under-coat
    R.sheet([top, mid, ring(-1, 9.4, 8.2, .2), ring(-8, 11, 9.6, 1), ring(-hy + 4.4, 12.8, 11, 3.4, 1)], M.coat);
    for (let i = 1; i < N; i += 4) { const q = ring(-hy + 4.4, 13, 11.2, 3.4, 1)[i], u = ring(-7, 11, 9.6, 1)[i]; R.chain([V.mix(u, q, .2), q, V.add(q, [S(i) * .8, -Math.min(3.4, q[1] - .4), .4])], [.5, .9, .3], M.rag, i % 3 ? 0 : 1, .8); } // loose threads
    { const c0 = at(ch, 0, 10, 6.4), c1 = at(b.hipF, .4, -2, 8.6), c2 = at(b.hipF, .8, -hy + 6, 14.2); R.chain([c0, c1, c2], [.7, 1, 1.3], M.void, 0, 1); R.chain([V.add(c0, [1.1, 0, .2]), V.add(c1, [1.6, 0, .2]), V.add(c2, [2, 0, .2])], [.6, .6, .7], M.lining, 0, 1); } // where the coat closes
    // a patch, a strap, a chain with a key and one small skull of a bird
    R.flat([at(ch, -6.6, 4, 7), at(ch, -3, 3.4, 8.2), at(ch, -3.4, -1, 8.6), at(ch, -7, -.4, 7.4)], M.rag, 1, 1.2); R.chain([at(ch, 6.6, 12.6, 4.8), at(ch, 1, 6, 8), at(ch, -7, .4, 7.4)], [.95], M.strap, 1, 1);
    for (let i = 0; i <= 6; i++) { const u = i / 6; R.ball(at(b.hipF, -7.4 + u * 9, .6 - S(u * Math.PI) * 3, 7.8 + S(u * Math.PI) * 1.4), .62, M.iron, i % 2 ? 1 : -1, 1.6); } R.chain([at(b.hipF, -5.2, -2.4, 9.6), at(b.hipF, -5.4, -5.6, 10.2)], [.55], M.brass, 1, 1.6); R.ball(at(b.hipF, -5.2, -1.8, 9.6), 1, M.brass, 1, 1.6); R.ell(ident(at(b.hipF, -1.6, -4, 10.6)), [0, 0, 0], [1.5, 1.4, 1.4], M.bone, 1, null, 1.4); R.chain([at(b.hipF, -1.6, -4.4, 11.6), at(b.hipF, -1.6, -6.4, 12.6)], [.8, .3], M.bone, 0, 1.4);
    if (p.open) { // the inside of the coat, stretched out by the left hand
      const h = b.hl.end, a = at(ch, 2, 12, 6), e = at(b.hipF, 3, -hy + 6, 13.6), g = V.add(h, [2.4, -20, 1.4]), rows = []; for (let r = 0; r <= 5; r++) { const u = r / 5, L = V.mix(a, e, u), G = V.mix(V.add(h, [.6, 1.4, 0]), g, u); rows.push(Array.from({ length: 6 }, (_, k) => { const w = k / 5, q = V.mix(L, G, w); return V.add(q, [0, r === 5 ? [0, 2.4, .4, 3, .8, 2][k] : -S(w * Math.PI), S(w * Math.PI) * -1.4]); })); }
      R.sheet(rows, M.lining, 0); R.chain(rows.map(r => r[5]), [1, .9, .9, .8, .8, .5], M.coat, 1, .6); R.chain(rows[0], [.9], M.coat, 1, .6);
      const P = (u, w) => { const r = u * 5, i = Math.min(4, r | 0), k = Math.min(4, w * 5 | 0), f = r - i, j = w * 5 - k; return V.add(V.mix(V.mix(rows[i][k], rows[i][k + 1], j), V.mix(rows[i + 1][k], rows[i + 1][k + 1], j), f), [0, 0, 1.4]); };
      [['green', .16, .3], ['blue', .16, .56], ['red', .16, .82], ['vio', .52, .30]].forEach(([m, u, w], i) => { const q = P(u, w), sw = S(p.t * TAU + i) * .4; R.chain([q, V.add(q, [sw, -1.8, .4])], [.35], M.strap, 1, 1.6); R.chain([V.add(q, [sw, -2.2, .6]), V.add(q, [sw, -3.2, .6])], [.7], M.iron, 1, 1.8); R.ball(V.add(q, [sw, -5, .7]), 1.75, M[m], 0, 2); R.ball(V.add(q, [sw - .5, -4.4, 2]), .6, M[m], 3, 2.4); });
      { const q = P(.5, .60); R.chain([V.add(q, [0, .6, .4]), V.add(q, [0, -1.6, .4])], [.75], M.strap, 1, 2); R.flat([V.add(q, [-1.1, -1.8, .6]), V.add(q, [1.1, -1.8, .6]), V.add(q, [.7, -6.4, .6]), V.add(q, [0, -8, .6])], M.iron, 1, 2); R.chain([V.add(q, [-1.7, -1.8, .7]), V.add(q, [1.7, -1.8, .7])], [.5], M.brass, 1, 2.2); }
      { const q = P(.5, .86); R.ball(V.add(q, [0, -1, .4]), 1.2, M.brass, 1, 2); R.chain([V.add(q, [0, -2, .4]), V.add(q, [0, -5.6, .4])], [.45], M.brass, 1, 2); for (const y of [-4.6, -5.6]) R.chain([V.add(q, [0, y, .4]), V.add(q, [1.3, y, .4])], [.42], M.brass, 1, 2); }
    }
    // sleeves too long for him, thin grey fingers
    for (const L of [b.hr, b.hl]) { const w = L.s > 0 ? p.open : p.vial, cu = V.mix(L.mid, L.end, .78); R.chain([L.a, L.mid, cu], [3.7, 3.2, 3.7], M.coat, 0, .4); R.chain([cu, V.add(cu, [0, -2.8, -.6])], [2.4, .6], M.rag, 0, .3); if (w > .25) { R.ball(L.end, 1.7, M.claw, 1, .8); for (let i = -1; i <= 1; i++) R.chain([L.end, V.add(L.end, [i * 1.3, .6, 1.8]), V.add(L.end, [i * 1.5, -.9 + Math.abs(i) * .4, 3.3])], [.8, .62, .4], M.claw, 1, 1.2); } }
    if (p.vial > .55) { const q = V.add(b.hr.end, [0, 1.6, 2.6]); R.ball(V.add(q, [0, 1.6, 0]), 2.15, M.green, 0, 2); R.ball(V.add(q, [-.6, 2.4, 1.6]), .7, M.green, 3, 2.4); R.chain([V.add(q, [0, 3.8, 0]), V.add(q, [0, 5, 0])], [.8], M.iron, 1, 2); R.ball(V.add(q, [0, 5.8, 0]), .8, M.strap, 1, 2); }
    // the hump of his back, a torn cape over the shoulders
    { const cape = [[13.4, 6.6, 5.6], [9.4, 10.4, 8.4], [4.2, 12.2, 9.8]].map(([y, x, z], r) => Array.from({ length: N + 1 }, (_, i) => { const a = (i % N) / N * TAU; return at(ch, S(a) * x, y + (r === 2 ? rag((i + 4) % N) * .7 : 0) + (C(a) < 0 ? 1.4 : 0), C(a) * z - .8); })); R.sheet(cape, M.rag, 1); }
    // the hood: deep, with a peak that hangs over, and nothing in it
    R.ell(H, [0, 5.6, -1.4], [8, 9, 8.4], M.coat, 1, (x, y, z) => z > .22 && Math.hypot(x * 1.04, (y + .16) * .92) < .74 ? null : 0); R.ell(H, [0, 4.8, -.4], [6.6, 7.4, 6.2], M.void, 0);
    const rim = Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - .5) * 5.2; return at(H, S(a) * 6.5, 4.4 + C(a) * 7.7, 4.4 + C(a) * 2.6); }); R.chain(rim, [1.35], M.coat, 1, .8);
    R.chain([at(H, 0, 11.6, 7.6), at(H, 0, 13.4, 4), at(H, 0, 13, -2), at(H, -.6, 10.6, -8.6), at(H, -1.6, 4.6, -12)], [.8, 1.5, 3.4, 3, .8], M.coat, 0);
    for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(H, s * .34, 0, .94)))[2] > .2) { const q = [at(H, s * 1.5, 4.5, 6), at(H, s * 2.9, 5.3, 5.9), at(H, s * 4.3, 6.5, 5.2)]; if (p.blink) R.chain([q[0], q[1]], [.34], M.glare, 0, 3); else { R.chain(q, [1.15, 1.35, .5], M.glare, 0, 2.4); R.chain([q[0], q[1], V.mix(q[1], q[2], .6)], [.75, .95, .4], M.eye, 1, 3.4); } }
  }
};
// his picture in the shop and while he talks
export const dealerFace = (size = 56) => { const k = size / 56, d = still(dealer, { w: size, h: size, cx: 27 * k, cy: 118 * k, scale: 2.35 * k, yaw: .16, view: .06, pose: { hr: [-22, -8, 0], lean: .3, head: [0, -.2, 0] } }), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').putImageData(new ImageData(d, size, size), 0, 0); return c; };
