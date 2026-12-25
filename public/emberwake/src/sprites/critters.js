// The moss hare (mount), old Hobb, and small life.
import { V, frame, at, sub, dirOf, ik, along, ident } from './raster.js';
import { biped, gait } from './foes.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
const eyeSeen = (R, F, s, k = .2) => R.dir(V.norm(dirOf(F, s * .85, .1, .5)))[2] > k;
// ---- moss hare: body along z, seat at the middle of the back
const hareBase = { y: 21, pitch: 0, arch: 0, head: [0, 0], ear: 0, ff: 0, fb: 0, lf: 0, lb: 0, blink: 0, wind: 0, crouch: 0 };
export const hare = {
  mats: { fur: ['#2a1c18', '#553a2c', '#7f5b41', '#a9805a', '#cfa87c', '#eed3a8'], pale: ['#5a4438', '#a58a72', '#cdb598', '#e9d8bd', '#f9efdb', '#ffffff'], moss: ['#152b17', '#28501f', '#417529', '#639d38', '#92c457', '#c8e68c'], bloom: ['#7a5a7e', '#b48ab4', '#dcb8d8', '#f4dcef', '#fff4fb', '#ffffff'], cloth: ['#5b3210', '#9a5a14', '#cd8719', '#eeb12c', '#ffd257', '#ffeb9a'], strap: ['#20130f', '#3c251b', '#5a3826', '#7a5035', '#9d6d48', '#c19164'], eye: ['#0b0d14', '#0b0d14', '#161a26', '#1f2433', '#1f2433', '#1f2433'], white: ['#fff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], pink: ['#7c3f3f', '#a65b58', '#cb7f78', '#e6a59a', '#f7c8bb', '#ffe0d6'] },
  base: hareBase, cell: [150, 130, 75, 92], view: .42, line: 2.6,
  anims: {
    idle: { n: 8, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { y: 20.6 + b * .5, head: [S(t * TAU) * .16, b * .04], ear: S(t * TAU * 2) * .06, blink: t > .84 ? 1 : 0, arch: .1 }; } },
    run: { n: 8, fps: 14, loop: 1, fn: t => { const a = t * TAU, s = S(a), c = C(a); return { y: 21 + Math.max(-.4, s) * 6, pitch: -c * .26, arch: -s * .5, ff: C(a - .5) * 12, fb: C(a + 1.9) * 13, lf: Math.max(0, S(a + .1)) * 7, lb: Math.max(0, S(a - .5)) * 8, head: [0, c * .16], ear: .8 + s * .25, wind: 1 }; } },
    sit: { n: 6, fps: 5, loop: 1, fn: t => ({ y: 17 + S(t * TAU) * .4, pitch: -.45, arch: .3, head: [S(t * TAU) * .2, .4], ear: S(t * TAU) * .05, crouch: 1 }) },
    hurt: { n: 3, fps: 12, keys: [[0, {}], [.5, { y: 20, pitch: -.2, head: [.2, -.2], ear: .9 }], [1, {}]] }
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0], 0, p.pitch), rear = sub(B, [0, 1, -11], 0, -p.arch * .5), fr = sub(B, [0, .5, 11], 0, p.arch * .35);
    const mossy = (x, y, z) => y > .32 && S(x * 9 + z * 4) + S(z * 11) * .7 > .9 - y * 1.9 ? [M.moss, S(x * 21 + z * 17) > .5 ? 1 : 0] : y < -.45 ? [M.pale, -1] : 0;
    // hind legs: big thigh, long foot
    for (const s of [-1, 1]) { const f = [s * 7.6, p.lb * (s > 0 ? 1 : .8), -9 + p.fb + s * 1]; R.ell(sub(rear, [s * 6.4, -3, 1], 0, .3 + p.fb * .03), [0, 0, 0], [5, 9, 8.4], M.fur, 0, (x, y, z) => S(z * 7 + y * 4) > .92 ? [0, 1] : 0); const hk = [f[0], f[1] + 5, f[2] - 5.5]; R.chain([at(rear, s * 7, -8, 2), hk, [f[0], f[1] + 1.8, f[2]]], [3.2, 2.4, 2.2], M.fur); R.ell(frame([f[0], f[1] + 1.7, f[2] + 2.4], 0, p.lb > 1 ? .5 : 0), [0, 0, 0], [2.7, 1.8, 7], M.pale, 0); }
    for (const s of [-1, 1]) { const f = [s * 4.6, p.lf * (s > 0 ? 1 : .75), 12 + p.ff - (p.crouch ? 3 : 0) + s]; const r = ik(at(fr, s * 4.8, -4, 1), [f[0], f[1] + 2, f[2]], 8.5, 8.5, [0, 0, -1]); R.chain([at(fr, s * 4.8, -2, 1), r.mid, r.end], [4, 2.7, 2.1], M.fur); R.ell(ident(r.end), [0, -.4, 1.4], [2.4, 1.7, 3.4], M.pale, 0); }
    // body
    R.ell(rear, [0, 0, 0], [10, 10.4, 11.5], M.fur, 0, mossy); R.ell(B, [0, .8, 0], [9, 9.2, 13], M.fur, 0, mossy); R.ell(fr, [0, -.4, 0], [8.6, 9.4, 9.4], M.fur, 0, (x, y, z) => z > .35 && y < .3 ? [M.pale, S(x * 9) > .7 ? -1 : 0] : mossy(x, y, z)); R.ell(rear, [0, 5, -11.4], [4.4, 4.4, 4], M.pale, 0);
    for (const [x, y, z, k] of [[-5, 8.6, -12, 0], [4, 9.4, -14, 1], [-1, 10.6, -9, 1], [6.4, 6.6, -8, 0]]) { const c = at(rear, x, y, z + 11); R.part++; for (let i = 0; i < 4; i++) R.ball(V.add(c, [S(i * 1.57) * 1.2, .5, C(i * 1.57) * 1.2]), .9, M.bloom, k, .5); R.ball(V.add(c, [0, 1.1, 0]), .6, M.cloth, 1, .8); }
    // blanket, saddle, girth
    R.ell(B, [0, 1.6, -.5], [9.9, 9.4, 7.4], M.cloth, 0, (x, y, z) => y < -.12 ? null : y < .02 ? [M.strap, 1] : Math.abs(Math.abs(z) - .72) < .1 ? [M.strap, 1] : 0); R.ell(B, [0, 10.6, -.6], [5.4, 2.2, 5.6], M.strap, 1); R.ell(B, [0, 12, 4.2], [3, 2, 1.6], M.strap, 1); R.ell(B, [0, .8, .2], [9.6, 9.8, 1.6], M.strap, 0);
    // head and ears
    const N = sub(fr, [0, 7, 5.5], p.head[0], p.pitch * -.6 + .1 - p.head[1]); R.chain([at(fr, 0, 3, 3), at(N, 0, 4, 2)], [7, 5.6], M.fur); const H = sub(N, [0, 8, 5], p.head[0] * .5, 0);
    R.ell(H, [0, 0, 0], [6.8, 6.6, 8.2], M.fur, 0, (x, y, z) => y < -.3 && z > 0 ? [M.pale, 0] : 0); R.ell(H, [0, -1.8, 6], [4.4, 3.8, 4.4], M.pale, 0); R.ell(H, [0, -.2, 10], [1.4, 1, .9], M.pink, 0, null, .5); for (const s of [-1, 1]) R.ell(H, [s * 4.4, -2.6, 2], [3, 3.4, 4], M.pale, -1);
    for (const s of [-1, 1]) { const f = sub(H, [s * 3, 5, -2.6], 0, -.25 - p.ear, -s * .2); R.ell(f, [0, 9.4, 0], [3, 10.4, 1.9], M.fur, 0, (x, y, z) => z > .25 && Math.abs(x) < .6 ? [M.pink, y < -.4 ? -1 : 0] : y > .7 ? [0, -2] : 0); if (eyeSeen(R, H, s)) { if (p.blink > .5) R.chain([at(H, s * 6, 1, 2), at(H, s * 5.6, 1, 4.6)], [.6], M.eye, 0, .8); else { R.ell(H, [s * 5.7, 1.4, 3.4], [1.2, 2, 1.9], M.eye, 0, null, .6); R.ball(at(H, s * 6.6, 2.4, 3.8), .65, M.white, 0, .9); } } }
    R.chain([at(H, -5.4, -1, 5.4), at(H, 0, .8, 8.6), at(H, 5.4, -1, 5.4)], [.8], M.strap, 1, .5); for (const s of [-1, 1]) R.chain([at(H, s * 5.8, -1, 4.6), at(fr, s * 5, 9, 1), at(B, s * 2, 12.6, 3)], [.6], M.strap, 0, .4);
  }
};
// ---- Hobb the ferryman
const HOB = { hipW: 3.2, leg: [6, 6], ank: 2.2, shW: 6.4, shY: 9.6, arm: [5.8, 5.8], neck: 11.6, neckZ: 1.4 };
const hobBase = { hip: [0, 13.6, 0], yaw: 0, lean: .22, roll: 0, head: [0, -.12, 0], hr: [-9, 6, 5], hl: [7, 3, 5], fr: [-3.8, 0, 0], fl: [3.8, 0, .5], tr: 0, tl: 0, wind: 0, t: 0, talk: 0, blink: 0, wave: 0 };
export const hobb = {
  mats: { skin: { soft: 1, c: ['#5e3026', '#b27252', '#d79670', '#efb990', '#fbd4ae', '#ffe9cc'] }, straw: ['#4a3112', '#8a611f', '#bd8d31', '#e0b850', '#f6da82', '#fff2b8'], band: ['#3c1520', '#6b2433', '#983a43', '#bf5a56', '#dc8274', '#f0ad98'], beard: ['#58606e', '#98a2ac', '#c3cbd0', '#e3e8e8', '#f8faf8', '#ffffff'], coat: ['#101f36', '#1b3654', '#2a5074', '#3f7096', '#6296b6', '#92bfd4'], vest: ['#2c1c14', '#543824', '#7c5636', '#a3774b', '#c59b69', '#e2c08f'], boot: ['#1a1412', '#33271f', '#4d3b2d', '#69523d', '#876d52', '#a68b6c'], wood: ['#25150f', '#43291a', '#653f26', '#875a37', '#a97a4d', '#c79c6b'], eye: ['#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420', '#1a1420'] },
  base: hobBase, cell: [110, 104, 50, 78], view: .42, line: 2.1,
  anims: {
    idle: { n: 8, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 13.4 + b * .3, 0], head: [S(t * TAU) * .12, -.1, 0], hr: [-9.4, 7 + b * .2, 5], hl: [5, 3 + b * .4, 6], blink: t > .85 ? 1 : 0 }; } },
    talk: { n: 6, fps: 8, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 13.6 + Math.abs(b) * .4, 0], head: [b * .1, -.14 + S(t * TAU * 2) * .06, b * .05], hr: [-9.4, 7, 5], hl: [8, 9 + b * 2, 7], talk: t % .34 < .17 ? 1 : 0 }; } },
    run: { n: 8, fps: 9, loop: 1, fn: gait({ len: 5.5, lift: 3.4, hip: 13, bob: 1.2, w: 3.4, lean: .28, rock: .06, wind: .5, more: (s, c) => ({ hr: [-9, 7, 5 + c * 2], hl: [7, 3, 3 + c * 3], head: [0, -.16, 0] }) }) }
  },
  draw(R, p, cl, M) {
    const b = biped(HOB, p), ch = b.chest, H = b.neck;
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [2.8, 2.4, 2.2], M.vest, -1); R.chain([V.mix(L.mid, L.end, .3), L.end], [2.7, 2.4], M.boot); R.ell(frame(L.end, L.s * .2, L.tip), [0, -.8, 1.2], [2.5, 1.7, 3.8], M.boot); }
    const ring = (y, x, z) => Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU * .94 + .19; return at(b.hipF, S(a) * x, y, C(a) * z); }); R.sheet([ring(2, 5.6, 4.8), ring(-3, 6.8, 5.8), ring(-7.4, 7.4, 6.4)], M.coat);
    R.ell(ch, [0, 5, 0], [6.6, 6.8, 5.4], M.coat, 0, (x, y, z) => z > .35 && Math.abs(x) < .34 ? [M.vest, y > -.2 && Math.abs(x) < .06 ? 2 : 0] : 0); R.ell(b.hipF, [0, 2, 0], [6.4, 1.1, 5.4], M.boot, 1);
    for (const L of [b.hr, b.hl]) { R.chain([L.a, L.mid, V.mix(L.mid, L.end, .75)], [2.7, 2.4, 2.6], M.coat); R.ball(L.end, 2, M.skin, 1, .2); }
    { const g = b.hr.end, u = V.norm([-.1, 1, .06]), e = y => V.add(g, V.mul(u, y)), f = along(e(16), e(17), [0, 0, 1]); R.chain([e(-Math.max(6, g[1] - 1)), e(17)], [1.05], M.wood, 0); R.box(f, [0, 6, 0], [2.7, 6.4, .7], M.wood, 1, .9); R.ball(e(1), 1.9, M.skin, 1, .5); }
    R.ell(H, [0, 5.6, 0], [6.4, 6.2, 6], M.skin); for (const s of [-1, 1]) { R.ell(H, [s * 6.2, 5.4, -.6], [1.3, 2, 1.4], M.skin, 0); if (R.dir(V.norm(dirOf(H, s * .5, 0, .87)))[2] > .16) { R.ell(H, [s * 2.6, 6.2, 5.5], [.8, p.blink > .5 ? .4 : 1.2, .8], M.eye, 0, null, .5); R.chain([at(H, s * 1.4, 8.2, 5.8), at(H, s * 4.4, 8.4, 4.6)], [.95], M.beard, 1, .6); } }
    R.ell(H, [0, 4.8, 6.4], [1.5, 1.4, 1.7], M.skin, 1, null, .3); R.ell(H, [0, 1, 3], [5.6, 5.2, 4], M.beard, 0, (x, y, z) => p.talk > .5 && z > .5 && Math.abs(x) < .24 && y > .18 && y < .5 ? [M.eye, 0] : S(x * 9 + y * 2) > .8 ? [0, -1] : 0); R.chain([at(H, 0, -2, 4.4), at(H, .6, -5.4, 4.8)], [3, 1], M.beard); for (const s of [-1, 1]) R.chain([at(H, s * .8, 3.6, 6.8), at(H, s * 4.2, 2.6, 5.6)], [1.3, .8], M.beard, 1, .3); R.ell(H, [0, 5, -2.4], [6.6, 5, 4.6], M.beard, -1);
    const hat = sub(H, [0, 9.4, -.4], 0, -.1); R.ell(hat, [0, 0, 0], [12, 1.8, 11.4], M.straw, 0, (x, y, z) => Math.abs((Math.hypot(x, z) * 4.5) % 1 - .5) < .12 ? [0, -1] : 0); R.ell(hat, [0, 2, 0], [6.2, 5, 6], M.straw, 0, (x, y) => y > -.35 && y < 0 ? [M.band, 1] : S(x * 12) > .85 ? [0, -1] : 0);
  }
};
// ---- small life
export const fish = {
  mats: { back: ['#16323c', '#24525c', '#3a7880', '#5aa0a2', '#8ecac2', '#d0f0e2'], belly: ['#6b6a50', '#a8a075', '#d3c897', '#efe6bd', '#fff8dc', '#ffffff'], fin: ['#6b3112', '#a85220', '#d97a34', '#f2a356', '#ffc985', '#ffe5b8'], eye: ['#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14'] },
  base: { a: 0, y: 3 }, cell: [44, 40, 22, 22], view: .6, line: 1.6,
  anims: { idle: { n: 6, fps: 6, loop: 1, fn: t => ({ a: S(t * TAU) * .45 }) }, run: { n: 6, fps: 14, loop: 1, fn: t => ({ a: S(t * TAU) * .8 }) }, jump: { n: 6, fps: 12, keys: [[0, { y: 0, a: .5 }], [.5, { y: 12, a: -.8 }], [1, { y: 0, a: .5 }]] } },
  draw(R, p, cl, M) { const F = frame([0, p.y, 0]), T = sub(F, [0, 0, -4], p.a * .6), T2 = sub(T, [0, 0, -4.4], p.a * .8); R.ell(F, [0, 0, 1], [2.6, 3.2, 6], M.back, 0, (x, y, z) => y < -.1 ? [M.belly, 1] : S(z * 12 + y * 5) > .75 ? [0, 1] : 0); R.ell(T, [0, 0, -1], [1.7, 2.2, 4.4], M.back); R.flat([at(T2, 0, 0, 0), at(T2, 0, 3.8, -4.4), at(T2, 0, .4, -2.8), at(T2, 0, -3.2, -4.4)], M.fin, 1); R.flat([at(F, 0, 2.8, 2), at(F, 0, 5.8, -2), at(F, 0, 2, -4)], M.fin, 0); for (const s of [-1, 1]) { R.flat([at(F, s * 2, -.6, 3), at(F, s * 5.6, -1.6, .4), at(F, s * 2, -1.4, 0)], M.fin, 1); R.ball(at(F, s * 2, .8, 5), .8, M.eye, 0, .4); } }
};
export const crow = {
  mats: { ink: ['#07070f', '#12131f', '#1f2133', '#30354d', '#4b5573', '#7f8fae'], beak: ['#3a2a16', '#6e5226', '#a3803c', '#cfab5c', '#eed28a', '#fff0c0'], eye: { e: .6, c: ['#ffcf5a', '#ffcf5a', '#ffe08a', '#fff0b0', '#fff0b0', '#fff0b0'] } },
  base: { y: 6, wing: 0, fly: 0, head: [0, 0], hop: 0, lean: .3 }, cell: [70, 56, 35, 38], view: .42, line: 1.6,
  anims: { idle: { n: 8, fps: 6, loop: 1, fn: t => ({ y: 6 + S(t * TAU) * .2, head: [t < .5 ? .5 : -.4, t > .6 && t < .8 ? .7 : 0] }) }, run: { n: 6, fps: 13, loop: 1, fn: t => ({ y: 9 + S(t * TAU) * 1.6, fly: 1, wing: C(t * TAU), lean: .1 }) } },
  draw(R, p, cl, M) { const F = frame([0, p.y, 0], 0, p.lean * -.5); R.ell(F, [0, 0, 0], [3.4, 3.6, 5.6], M.ink); R.flat([at(F, -1.6, .4, -4.4), at(F, 1.6, .4, -4.4), at(F, 2.6, -1, -11), at(F, -2.6, -1, -11)], M.ink, 0); const H = sub(F, [0, 3.8, 4], p.head[0], p.head[1]); R.ell(H, [0, .6, .4], [2.7, 2.6, 3], M.ink, 1); R.chain([at(H, 0, .2, 2.6), at(H, 0, -.6, 6)], [1.2, .4], M.beak, 0, .3); for (const s of [-1, 1]) { R.ball(at(H, s * 1.9, 1.2, 1.9), .55, M.eye, 0, .5); if (p.fly) { const a = p.wing * .8, e = [s * (3 + 7 * C(a)), 1.4 + 7 * S(a), .6], q = [s * (3 + 14 * C(a * .8)), 1.4 + 12 * S(a * .8) - 1, -2.4]; R.flat([at(F, s * 2.4, 1.4, 3.4), at(F, ...e.map((v, i) => v + [0, 0, 3.4][i])), at(F, ...q), at(F, e[0], e[1], -5), at(F, s * 2.4, 1.2, -3.4)], M.ink, 1); } else { R.ell(sub(F, [s * 3, .4, -1.4], 0, -.15), [0, 0, 0], [1.2, 2.8, 6], M.ink, 1); R.chain([at(F, s * 1.4, -3, 0), [s * 1.6, .4, .8]], [.6], M.beak, -1); } } }
};
export const frog = {
  mats: { skin: ['#123018', '#1f5226', '#358035', '#5aac44', '#93d35f', '#d2f29a'], belly: ['#6e6a3e', '#a8a05e', '#d6cc86', '#f0eab2', '#fffbdc', '#ffffff'], eye: ['#0c0d12', '#0c0d12', '#0c0d12', '#0c0d12', '#0c0d12', '#0c0d12'], gold: ['#7a5a1c', '#b88c2c', '#e4ba48', '#ffdc74', '#fff0ac', '#ffffff'] },
  base: { y: 3.6, puff: 0, ext: 0 }, cell: [44, 40, 22, 28], view: .5, line: 1.5,
  anims: { idle: { n: 6, fps: 5, loop: 1, fn: t => ({ puff: Math.max(0, S(t * TAU)), y: 3.6 + S(t * TAU) * .2 }) }, run: { n: 6, fps: 11, loop: 1, fn: t => ({ y: 3.6 + Math.max(0, S(t * TAU)) * 9, ext: Math.max(0, S(t * TAU)) }) } },
  draw(R, p, cl, M) { const F = frame([0, p.y, 0], 0, -.25 + p.ext * .15); R.ell(F, [0, 0, 0], [4.4, 3.2, 5.2], M.skin, 0, (x, y, z) => y < -.25 ? [M.belly, 0] : Math.abs(Math.abs(x) - .5) < .1 ? [0, 1] : 0); if (p.puff > .3) R.ell(F, [0, -1.4, 4], [2.6, 2 * p.puff + .6, 2], M.belly, 1); for (const s of [-1, 1]) { R.ell(F, [s * 2.6, 3, 2.6], [1.5, 1.6, 1.5], M.gold, 0); R.ball(at(F, s * 3, 3.2, 3.8), .8, M.eye, 0, .3); const k = p.ext; R.chain([at(F, s * 3.6, -.6, -2.4), [s * 6.6, Math.max(1.4, p.y - 1), -1 - k * 4], [s * 5.4, Math.max(.8, p.y - 2.6 - k), -4 - k * 6]], [2, 1.5, 1.1], M.skin); R.chain([at(F, s * 3, -1.4, 3), [s * 4, Math.max(.8, p.y - 2.8), 4.8 + k * 2]], [1.3, 1], M.skin, 1); } }
};
// ---- Tam the beacon keeper, Hobb's brother: the same bones, an ash green hood coat, a red beard gone grey, no sun hat colours
export const keeper = { ...hobb, mats: { ...hobb.mats, straw: ['#1b2420', '#33443a', '#4b6152', '#67806c', '#88a088', '#b3c5ac'], band: ['#3a1d0f', '#6d3517', '#a35522', '#cd7a34', '#e8a45a', '#f9cf93'], beard: ['#4c241a', '#8a4a30', '#b46a45', '#d08e66', '#e6b594', '#f7dcc6'], coat: ['#2a1616', '#4d2726', '#733b36', '#96554a', '#b87a68', '#d8a792'], vest: ['#1d2126', '#353b42', '#4f5761', '#6c7681', '#8d97a1', '#b5bdc4'] } };
