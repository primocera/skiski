// Tallow, who sells magic out of a hollow stump in the Glowing Wood: a small hunched body, a great pumpkin for a head, a cold light in it.
// Three looks of the same man. LOOK says which one the game shows.
import { V, at, dirOf, still, sub } from './raster.js';
import { biped } from './foes.js';
export const LOOK = 1;
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v)), ease = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const BODY = { hipW: 3.6, leg: [10.4, 10], ank: 2, bow: 1.2, shW: 6.6, shY: 10.6, arm: [11, 11.4], neck: 12.6, neckZ: 5 };
const base = { hip: [0, 7.4, -5], yaw: 0, lean: .5, roll: 0, head: [0, -.62, 0], hr: [-13.4, -3, 13], hl: [13, -3.6, 13], fr: [-8.6, 0, 6], fl: [8.6, 0, 5.4], tr: 0, tl: 0, t: 0, lid: 0, open: 0, wink: 0 };
const TEAL = { e: 1, c: ['#0c8a78', '#14b89c', '#2ce0bc', '#6cf6d6', '#b4ffec', '#f0fffa'] }, COMMON = { lit: TEAL, tooth: ['#4a4632', '#8c8460', '#c0b688', '#e4dcb0', '#f8f4d8', '#ffffff'], mouth: { soft: 1, c: ['#04211f', '#063430', '#0a4c44', '#0e665a', '#148070', '#1a9a86'] },
  stem: ['#12160c', '#28301a', '#434f28', '#66753a', '#8f9c54', '#c0c884'], skin: ['#0c1412', '#1a2c28', '#2c463e', '#456658', '#668a76', '#9cbca0'], nail: ['#2a2618', '#5c543a', '#8c8260', '#b8ae88', '#dcd4b0', '#f8f4dc'], straw: ['#2c1e0c', '#6a4c1e', '#a07c34', '#cba952', '#ead07e', '#fff0b4'],
  strap: ['#140a08', '#2e1a12', '#4a2e1e', '#6a472e', '#8e6643', '#b48c60'], brass: ['#2c1c0a', '#5e4016', '#8f6722', '#bf9136', '#e2bd63', '#fbe8ae'], red: { e: .9, c: ['#7c0c18', '#b81824', '#ec3438', '#ff6c5c', '#ffac94', '#fff0e4'] }, vio: { e: 1, c: ['#4c1c9c', '#7430dc', '#9c56ff', '#c08aff', '#dfc2ff', '#ffffff'] }, blue: { e: 1, c: ['#123f94', '#2272dc', '#46a4ff', '#86ccff', '#c2eaff', '#ffffff'] } };
// the carving, on the front of the head (x to the side, y up, both -1 to 1): 'lit', 'cut' the dark edge, 'tooth', or nothing
const mouth = o => (x, y) => { const X = Math.abs(x) / o.wide; if (X > 1) return 0; const m = o.at + X * X * o.curl + (o.skew || 0) * x, w = o.tall * Math.sqrt(1 - X ** 3), d = y - m; if (Math.abs(d) > w + .06) return 0; if (Math.abs(d) > w) return 'cut'; const n = o.teeth, saw = k => 1 - Math.abs((((x * n + k) % 1) + 1) % 1 - .5) * 2, long = i => o.long ? .75 + .5 * Math.abs(S(i * 2.7 + 1)) : 1;
  const up = saw(.5) * w * o.up * long(Math.floor(x * n + .5)), lo = saw(0) * w * o.low * long(Math.floor(x * n) + 9); return w - d < up || w + d < lo ? 'tooth' : 'lit'; };
export const LOOKS = {
  // squat and orange under a torn hood, eyes like slits, the widest grin
  1: { r: [12.4, 8.6, 10.6], ribs: 9, hood: 1, eye: (x, y) => { const s = Math.abs(x) - .43, q = y - .3, d = Math.min(.27 - Math.abs(s), .13 + s * .95 - q, q + .13 - s * .35); return d > .05 ? 'lit' : d > -.035 ? 'cut' : 0; }, mouth: mouth({ wide: .86, at: -.42, curl: .52, tall: .34, teeth: 4, up: 1.15, low: .95, long: 1 }),
    mats: { rind: ['#1c0808', '#4c180c', '#84300e', '#b85216', '#de7e30', '#f8b066'], groove: ['#120405', '#2c0c0a', '#50190c', '#762c0e', '#9c4818', '#c06c30'], cloth: ['#050c10', '#0c1d22', '#15323a', '#214c54', '#357072', '#5c9a92'], rag: ['#080a0e', '#12181e', '#1f2a32', '#304048', '#485c62', '#6c8284'] } },
  // a tall crooked gourd, green going black, with a battered hat; one eye bigger than the other
  2: { r: [9.8, 11.2, 9], ribs: 7, hat: 1, lean: .1, eye: (x, y) => { const b = x < 0, s = x - (b ? -.42 : .4), q = y - (b ? .26 : .3), r = b ? .27 : .18, d = r - Math.hypot(s, q * .9), p = Math.hypot(s - .03, q + .02); return d > .05 ? p < (b ? .11 : .08) ? 'lit' : 'dark' : d > -.04 ? 'cut' : 0; }, mouth: mouth({ wide: .84, at: -.36, curl: .44, tall: .3, teeth: 5.5, up: 1.3, low: 1.25, skew: .1 }),
    mats: { rind: ['#0c100a', '#1f2a14', '#36461e', '#54662a', '#7e8c40', '#b4b868'], groove: ['#080a06', '#121a0c', '#222e14', '#36461e', '#4e6028', '#6c8038'], cloth: ['#0a0612', '#1a1030', '#2e1c4e', '#462c70', '#664694', '#9270bc'], rag: ['#0c080e', '#1a121e', '#2c2030', '#443348', '#604a62', '#846c84'] } },
  // pale as bone, warts, a sack for a cowl, the grin sewn at the corners
  3: { r: [12, 9.6, 10.2], ribs: 11, cowl: 1, warts: 1, eye: (x, y) => { const s = Math.abs(x) - .4, q = y - .28, d = Math.min(q + .2 - Math.abs(s) * .1, .24 - q - Math.abs(s) * 1.25 + (s < 0 ? -.05 : .02)); return d > .06 ? 'lit' : d > -.03 ? 'cut' : 0; }, mouth: mouth({ wide: .88, at: -.42, curl: .36, tall: .31, teeth: 3.4, up: 1.05, low: 1.2, long: 1 }), sewn: 1,
    mats: { rind: ['#1e1a22', '#4a4248', '#7c7068', '#aa9c86', '#d0c4a4', '#f2ead0'], groove: ['#141018', '#2e282e', '#524a48', '#786c60', '#9c907c', '#bcb298'], cloth: ['#12050a', '#2c0c14', '#4c1620', '#6e242a', '#94403a', '#bc6a54'], rag: ['#100a08', '#2a1c14', '#483222', '#6a4c34', '#90704e', '#b8986e'] } } };
export const merchant = K => ({
  mats: { ...COMMON, ...K.mats }, base, cell: [128, 120, 64, 92], view: .42, line: 2,
  anims: {
    // he sits and grins; the light in him breathes, the fingers drum one after the other, now and then he cocks his head
    idle: { n: 14, fps: 5, loop: 1, dirs: [0, 1, 2, 2, 2], fn: t => { const b = S(t * TAU), k = ease(.5, .58, t) * (1 - ease(.84, .92, t)); return { t, hip: [0, 7.4 + b * .3, -5], lean: .5 + b * .012, head: [.06 * b + k * .24, -.62 + b * .02, k * .3], lid: .3 + .3 * S(t * TAU * 2), wink: t > .24 && t < .3 ? 1 : 0 }; } },
    // both long hands open over his wares, three lights go round over one of them
    talk: { n: 10, fps: 7, loop: 1, dirs: [0, 1, 1, 1, 1], fn: t => { const b = S(t * TAU); return { t, hip: [0, 7.8 + Math.abs(b) * .5, -4.6], lean: .42, roll: b * .03, head: [b * .16, -.58 + Math.abs(b) * .07, -b * .14], lid: .5 + .5 * Math.abs(b), hr: [-16, 4.6 + b * .8, 12], hl: [15.6, 3.4 - b * .7, 12.4], open: 1 }; } } },
  draw(R, p, cl, M) {
    const b = biped(BODY, p), ch = b.chest, N = 24, T = p.t * TAU, rag = i => [0, 2.6, .6, 3.8, 1.2, 2, 0, 4.2, 1.6, 3, .4, 3.4][i % 12];
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, V.mix(L.mid, L.end, .6)], [3.4, 3, 2.5], M.rag); R.chain([V.mix(L.mid, L.end, .5), L.end], [1.5, 1.3], M.skin); for (const k of [-1, 0, 1]) R.chain([L.end, V.add(L.end, [k * 1.8 + L.s * .8, -1, 2.6]), V.add(L.end, [k * 2.6 + L.s, -1.7, 5])], [1.3, 1, .45], M.skin, k ? 0 : 1); }
    const ring = (f, y, x, z, zo, jag) => Array.from({ length: N + 1 }, (_, i) => { const a = (i % N) / N * TAU, w = 1 + S(a * 6 + 1) * .05; return at(f, S(a) * x * w, y + (jag ? rag(i % N) * jag : 0), zo + C(a) * z * w); });
    R.ell(ch, [0, 5, 0], [6, 7.6, 5], M.rag, 0); R.ell(b.hipF, [0, 0, 0], [6.4, 4, 5], M.rag, 0);
    { const rows = [ring(ch, 11.8, 7, 5.6, -.4, 0), ring(ch, 7, 9.6, 7.8, -1, 0), ring(ch, 1, 11, 9, -2, 0), ring(b.hipF, -5.6, 14, 11.6, -3, 1)].map(r => r.slice(3, N - 2)); R.sheet(rows, M.cloth, 0); for (const i of [0, rows[0].length - 1]) R.chain(rows.map(r => r[i]), [.8, .9, .9, .7], M.cloth, 1, .5); } // a cloak that is open in front
    { const a = at(ch, 5.6, 10, 4.6), c = at(ch, -5, 0, 5.8), P = u => V.add(V.mix(a, c, u), V.mul(ch.Z, S(u * 3.14) * 1.4)); R.chain([0, .3, .6, 1].map(P), [1.1], M.strap, 1, .6); [['vio', .3], ['red', .56], ['blue', .82]].forEach(([m, u]) => { const q = V.add(P(u), V.mul(ch.Z, 1)); R.ball(V.add(q, [0, -1.7, .8]), 1.5, M[m], 0, 1.4); R.chain([V.add(q, [0, .1, .8]), V.add(q, [0, .9, .8])], [.6], M.brass, 1, 1.6); }); }
    // arms too long for him, long fingers that end in nails
    for (const L of [b.hr, b.hl]) { const cu = V.mix(L.mid, L.end, .5), up = p.open; R.chain([L.a, L.mid, cu], [3.3, 2.9, 3.7], M.cloth, 0, .3); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; R.chain([cu, V.add(cu, [S(a) * 2.4, -2.6 - i % 2 * 1.8, C(a) * 2.4])], [2, .5], M.cloth, -1, .1); }
      R.chain([cu, L.end], [1.5, 1.9], M.skin, 0, .4); for (let i = 0; i < 4; i++) { const s = (i - 1.5) * 1.55, tap = .6 * Math.max(0, S(T * 2 - i * .8)), A = V.add(L.end, [s * .7, .3, 1]), B = V.add(L.end, up ? [s * 1.6, 1.6, 4] : [s * 1.25, 1.7 + tap, 4]), D = V.add(L.end, up ? [s * 2.3, 4.6, 5.4] : [s * 1.5, -2.2 + tap, 6.6]); R.chain([A, B, V.mix(B, D, .75)], [1.15, 1.05, .75], M.skin, 1, .8); R.chain([V.mix(B, D, .7), D], [.7, .35], M.nail, 1, 1); } R.chain([L.end, V.add(L.end, [-L.s * 2.8, .4, 1.8]), V.add(L.end, [-L.s * 3.6, up ? 2 : -1.4, 3.6])], [1.1, .9, .4], M.skin, 0, .8); }
    if (p.open) ['blue', 'vio', 'red'].forEach((m, i) => { const a = T + i * TAU / 3, q = V.add(b.hl.end, [C(a) * 4.4, 8.4 + S(a * 2) * .9, 3 + S(a) * 3.2]); R.ball(q, 1.7, M[m], 0, 1); R.ball(V.add(q, [-.5, .6, 1.4]), .6, M[m], 3, 1.4); });
    if (!K.hood) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + .1, l = 5 + i * 7 % 4; R.chain([at(ch, S(a) * 4, 12, C(a) * 3.4 + 2), at(ch, S(a) * (4 + l * .6), 11, C(a) * (3.4 + l * .5) + 2), at(ch, S(a) * (4 + l), 8.8 - (i % 4) * .8, C(a) * (3.4 + l * .8) + 2)], [1.2, 1, .4], K.cowl ? M.rag : M.straw, i % 3 - 1, .3); }
    head(R, b.neck, p, M, K);
  }
});
function head(R, H, p, M, K) {
  const T = p.t * TAU, r = K.r, cy = r[1] * .82, cz = .6, c = [0, cy, cz], hot = p.lid;
  R.ell(H, c, r, M.rind, 0, (x, y, z) => {
    if (z > .05) { const fx = x, g = p.wink ? 0 : K.eye(fx, y), k = g || K.mouth(fx, y); if (k === 'lit') return [M.lit, Math.hypot(x, y + .3) < .45 ? 1 : 0]; if (k === 'dark') return [M.mouth, -1]; if (k === 'cut') return [M.mouth, -2]; if (k === 'tooth') return [M.tooth, 0]; if (p.wink && Math.abs(y - .28) < .05 && Math.abs(Math.abs(x) - .42) < .22) return [M.mouth, -1]; }
    const q = C(Math.atan2(x, z) * K.ribs); if (K.warts && S(x * 13 + 2) * S(y * 11 + 1) * S(z * 12) > .62) return [0, 1]; return q < -.8 ? [M.groove, 0] : q > .72 && y > -.1 && y < .6 ? [0, 1] : 0; });
  for (const s of [-1, 1]) { const on = p.wink ? 0 : 1; R.chain([at(H, s * r[0] * .12, cy + r[1] * .3, cz + r[2] * .98), at(H, s * r[0] * .4, cy + r[1] * .56, cz + r[2] * .86), at(H, s * r[0] * .74, cy + r[1] * (.66 + .06 * on), cz + r[2] * .58)], [.8, 1.2, .5], M.rind, 0, .2); } // brows, always angry
  if (K.sewn) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = V.add(at(H, s * r[0] * (.8 + i * .045), cy - r[1] * (.12 - i * .16), cz + r[2] * (.62 - i * .08)), [0, 0, .4]); R.chain([V.add(a, [-1.2 * s, .9, .3]), V.add(a, [.9 * s, -.7, 0])], [.45], M.strap, 1, 1.6); }
  const top = (x, y, z) => at(H, x, cy + r[1] + y, cz + z);
  if (K.hood) { // a hood pulled far over, torn at the rim, its tip hangs to one side
    R.ell(H, [0, cy + 1.8, cz - 2.6], [r[0] + 1.9, r[1] + 2, r[2] + .8], M.cloth, 0, (x, y, z) => z > .16 && y < .6 - Math.abs(x) * .1 && Math.hypot(x * .95, y * .9) < 1.02 ? null : z > -.2 && y < -.72 ? null : 0);
    const rim = Array.from({ length: 23 }, (_, i) => { const a = (i / 22 - .5) * 4; return at(H, S(a) * (r[0] + 1.2), cy + 1.6 + C(a) * (r[1] + .6) + S(i * 2.3) * .35, cz + 2.4 + C(a) * 2.2); }); R.chain(rim, [1.5], M.cloth, 1, .8); for (const i of [3, 6, 15, 18, 20]) R.chain([rim[i], V.add(rim[i], [0, -1.6, .8]), V.add(rim[i], [S(i) * .6, -3.4 - i % 3, .8])], [.9, .7, .3], M.cloth, 0, 1); R.chain([top(0, 1.6, -3), top(3, 5.4, -5), top(8, 7, -6), top(12.4, 3.6, -5), top(13.6, -.4, -3.6)], [5, 3.8, 2.4, 1.5, .7], M.cloth, 0); R.ball(top(13.8, -1.8, -3.4), 1.3, M.brass, 1);
    for (let i = 0; i < 4; i++) { const a = top(-6.4 + i * 1.5, 3.2 + i * .5, 2.6 - i * .4); R.chain([V.add(a, [-.5, .9, .8]), V.add(a, [.6, -.9, 1.2])], [.4], M.straw, 1, 2.4); } // sewn with straw
  } else if (K.hat) { // a hat that somebody sat on
    const L = sub(H, [-.6, cy + r[1] * .74, cz - 1], 0, -.14, .16); const brim = [[4, 1.2], [9.4, .2], [15, -1.6]].map(([q, y], k) => Array.from({ length: 27 }, (_, i) => { const a = (i % 26) / 26 * TAU; return at(L, S(a) * q * (1 + S(a * 5) * .04 * k), y + S(a * 2 + .6) * k * 1.1, C(a) * q * .92); })); R.sheet(brim, M.cloth, 0); R.sheet(brim.map(l => l.map(v => V.add(v, [0, -.7, 0]))), M.cloth, -2);
    R.chain([at(L, 0, .6, 0), at(L, .4, 5.4, -.6), at(L, -1.6, 9.6, -1.4), at(L, -6, 13, -1.6), at(L, -11, 12.6, 0), at(L, -13.4, 9, 1.4)], [7, 5.4, 4, 2.9, 1.8, .7], M.cloth, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; R.ball(at(L, S(a) * 6.7, 2, C(a) * 6.3), 1.15, M.strap, i % 2); } R.ball(at(L, 1.4, 2.4, 7), 1.7, M.brass, 1, .6); R.ball(at(L, 1.4, 2.4, 8.4), .8, M.red, 1, 1); for (const s of [0, 1, 2]) R.chain([at(L, -5 + s, 2.4, 4.6), at(L, -8 - s, 7 + s * 2, 4 - s)], [.7, .3], M.straw, 1, .4);
    R.ball(at(L, -13.8, 7.6, 1.6), 1.2, M.vio, 0);
  } else { // the lid is off a little and the light gets out; a sack round the neck
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, w = S(T * 2 + i * 2.1), h = 4.6 + w * 1.4 + (i % 2) * 1.8, x = S(a) * 5.8, z = C(a) * 5; R.chain([top(x * .9, -2, z * .9), top(x * 1.08 + w * .4, h * .5 - 1, z * 1.08), top(x * .96 + w * .8, h - 1, z * .96)], [1.5, 1.1, .4], M.lit, i % 2 - 1, .3); }
    const L = sub(H, [-1, cy + r[1] + .6 + hot * 1.4, cz - .8], 0, -.16, .22 + hot * .1); R.ell(L, [0, 0, 0], [7, 2.4, 6.2], M.rind, 0, (x, y, z) => y < -.35 ? [M.groove, -1] : C(Math.atan2(x, z) * K.ribs) < -.78 ? [M.groove, 0] : 0); R.chain([at(L, 0, 1.6, 0), at(L, .4, 4.8, -.4), at(L, 2.4, 7.6, -.4), at(L, 6, 8, .6), at(L, 7.4, 6, 1.4)], [2.1, 1.6, 1.35, 1, .5], M.stem, 0, .4);
    R.chain(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - .5) * 3.6; return at(H, S(a) * (r[0] * .92), cy - r[1] * .72 + Math.abs(S(a)) * 2.2, cz - 1 + C(a) * r[2] * .8); }), [2.5], M.rag, 0, 0);
  }
}
export const pumpkin = merchant(LOOKS[LOOK]);
// his picture in the shop and while he talks
export const pumpkinFace = (size = 56) => { const k = size / 56, d = still(pumpkin, { w: size, h: size, cx: 27 * k, cy: 66 * k, scale: 1.8 * k, yaw: .16, view: .1, pose: { hr: [-22, -12, 0], hl: [22, -12, 0], lean: .2, lid: .5, head: [0, -.22, .05], t: .1 } }), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').putImageData(new ImageData(d, size, size), 0, 0); return c; };
