// The ember grouse (mount): a big round bird, red crest, cream belly, a fan of red-tipped feathers. Body along z, seat in the middle of the back.
import { V, frame, at, sub, dirOf, ik, ident } from './raster.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
const sees = (R, F, s) => R.dir(V.norm(dirOf(F, s * .85, .1, .5)))[2] > .12;
const base = { y: 22, pitch: 0, head: [0, 0], fan: 1, flap: 0, ff: [0, 0], lf: [0, 0], blink: 0, neck: 0, sway: 0 };
export const bird = {
  mats: {
    down: ['#1d1519', '#42343a', '#64525a', '#87737a', '#aa979a', '#cfc0bd'], dark: ['#171014', '#30242a', '#4a3a41', '#66535a', '#846f74', '#a8959a'],
    pale: ['#4e3a30', '#9c7d64', '#c9aa88', '#e6cda9', '#f7e6c8', '#fffaea'], red: ['#3d0f12', '#8a2320', '#bd3a2a', '#e25a38', '#f58454', '#ffb98a'],
    leg: ['#3a1512', '#8b3a26', '#b95532', '#dc7644', '#f39c62', '#ffc692'], beak: ['#33211a', '#7d5632', '#b1803f', '#dcab58', '#f3cf83', '#fff0bd'],
    cloth: ['#0c2a30', '#14474c', '#1f666a', '#2f8986', '#54aca2', '#8fd2c1'], gold: ['#5b3210', '#9a5a14', '#cd8719', '#eeb12c', '#ffd257', '#ffeb9a'], strap: ['#20130f', '#3c251b', '#5a3826', '#7a5035', '#9d6d48', '#c19164'],
    eye: ['#0b0d14', '#0b0d14', '#161a26', '#1f2433', '#1f2433', '#1f2433'], iris: ['#5b3210', '#b06a14', '#e09a1e', '#ffc53a', '#ffdb6a', '#fff0b0'], white: ['#fff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff']
  },
  base, cell: [190, 176, 95, 136], view: .42, line: 2.6, scale: 1.26,
  anims: {
    idle: { n: 8, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { y: 21.8 + b * .5, head: [S(t * TAU) * .22, b * .05], fan: 1 + b * .04, flap: b * .04, blink: t > .84 ? 1 : 0 }; } },
    run: { n: 8, fps: 14, loop: 1, fn: t => { const a = t * TAU, q = S(a * 2); return { y: 22 + q * 1.7, pitch: .12 + q * .04, sway: S(a) * .08, neck: C(a * 2) * 1.6, head: [0, -.05], fan: .74 + q * .06, flap: .34 + q * .22, ff: [C(a) * 11, -C(a) * 11], lf: [Math.max(0, -S(a)) * 9, Math.max(0, S(a)) * 9] }; } },
    jump: { n: 7, fps: 8.75, fn: t => { const u = Math.min(1, t * 1.12), b = Math.abs(S(u * TAU)); return { y: 22 + S(u * Math.PI) * 1.5, pitch: -.2 + u * .34, neck: -1 + u * 2, head: [0, .1 - u * .16], fan: .8 + S(u * Math.PI) * .3, flap: .4 + b * .85, ff: [-5 + u * 9, -8 + u * 11], lf: [S(u * Math.PI) * 7, S(u * Math.PI) * 9] }; } }, // with the rider: two beats of the wings, legs drawn up
    sit: { n: 6, fps: 5, loop: 1, fn: t => ({ y: 13.5 + S(t * TAU) * .4, head: [S(t * TAU) * .2, .1], fan: .7 }) },
    hurt: { n: 3, fps: 12, keys: [[0, {}], [.5, { y: 21, pitch: -.15, head: [.2, -.2], flap: .6 }], [1, {}]] }
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0], 0, p.pitch, p.sway);
    // legs: feathered thigh, bare shank, three long toes
    [-1, 1].forEach((s, i) => { const f = [s * 6, p.lf[i], 1 + p.ff[i]], hip = at(B, s * 6.6, -6, -1); R.ell(sub(B, [s * 6.4, -7, 0], 0, -p.ff[i] * .03), [0, 0, 0], [5, 7, 6], M.dark, 0); const k = ik(hip, [f[0], f[1] + 1.8, f[2]], 9, 9, [0, 0, -1]); R.chain([k.mid, k.end], [2.1, 1.8], M.leg); const up = p.lf[i] > 2 ? -1.6 : 0; for (const q of [-.6, 0, .6]) R.chain([k.end, [f[0] + S(q) * 7, f[1] + .9 + up, f[2] + C(q) * 7]], [1.6, 1.2], M.leg, q ? 0 : 1); R.chain([k.end, [f[0], f[1] + .9, f[2] - 4]], [1.5, 1], M.leg, -1); });
    // tail: a back row and a front row of broad feathers
    const T = sub(B, [0, 5, -11], 0, -.5); for (const [n, len, w, o, z] of [[9, 13.5, 3.5, 0, -1.4], [6, 9, 3.2, -1, 1]]) for (let j = 0; j < n; j++) { const a = (j / (n - 1) - .5) * 2.7 * p.fan, F = sub(T, [0, 0, z], 0, 0, a); R.ell(F, [0, len * .95, 0], [w, len, 1.2], M.down, o, (x, y) => y > .42 ? [M.red, Math.abs(x) < .16 ? 1 : 0] : y > .27 ? [M.pale, 0] : Math.abs(x) < .16 ? [M.dark, 0] : 0); }
    // body, belly with rows of small feathers
    const scale = (x, y, z) => S((y + Math.abs(S(x * 8)) * .13) * 17) > .78;
    R.ell(B, [0, 0, -2], [11.6, 11.6, 13], M.down, 0, (x, y, z) => scale(x, y, z) ? [M.dark, 1] : 0);
    R.ell(B, [0, -.6, 5], [11, 12, 10], M.down, 0, (x, y, z) => z > .3 + Math.abs(x) * .3 && y < .55 ? [M.pale, scale(x * .7, y, z) ? -1 : 0] : scale(x, y, z) ? [M.dark, 1] : 0);
    // saddle cloth, saddle, breast strap with a gold drop
    R.ell(B, [0, .8, -2], [12.4, 11.9, 7], M.cloth, 0, (x, y, z) => y < .05 ? null : y < .2 || Math.abs(Math.abs(z) - .74) < .09 ? [M.gold, 0] : 0); R.ell(B, [0, 11.8, -2], [5.4, 2, 5.6], M.strap, 1); R.ell(B, [0, 12.6, -7], [4.4, 3, 1.5], M.strap, 1);
    R.ell(B, [0, 2, 4.8], [11.6, 2, 10.9], M.strap, 1, (x, y, z) => z < -.2 ? null : 0); R.ball(at(B, 0, .4, 15.6), 1.9, M.gold, 1, 1);
    // wings: a rounded shoulder and three rows of tips
    for (const s of [-1, 1]) { const W = sub(B, [s * 10.6, 5, 2], s * .1, -.12, s * (.12 + p.flap)); for (let j = 0; j < 4; j++) R.ell(sub(W, [s * .6, -5.5 - j * .3, -3 - j * 3.4], 0, .5 + j * .16), [0, -3, 0], [1.6, 6.4 - j * .5, 2.7], M.down, -1, (x, y) => y < -.5 ? [M.red, 0] : y < -.34 ? [M.pale, 0] : 0); R.ell(W, [s * .8, -3.4, -2], [2.6, 7.2, 8.2], M.down, 0, (x, y, z) => S((y * 1.2 - z * .5) * 9 + Math.abs(S(z * 9))) > .72 ? [M.dark, 1] : 0); }
    // neck and head
    const nk = at(B, 0, 17, 12 + p.neck), H = sub(B, [0, 20, 13 + p.neck], p.head[0], -p.pitch + p.head[1], -p.sway); R.chain([at(B, 0, 5, 7), at(B, 0, 12, 10), nk], [8.6, 6.8, 6], M.down); R.ell(sub(B, [0, 9, 11.5]), [0, 0, 0], [6.4, 7, 6], M.pale, 0, (x, y, z) => z < 0 ? null : scale(x, y, z) ? [M.pale, -1] : 0);
    R.ell(H, [0, 0, 0], [6.9, 6.7, 7.2], M.down, 0, (x, y, z) => y < -.35 && z > 0 ? [M.pale, 0] : 0);
    // crest: five red plumes blown back
    for (let j = 0; j < 5; j++) { const a = -.1 + j * .36, l = 9.6 - Math.abs(j - 1.4) * 1.5, z = 3.6 - j * 2.3, y = 5.6 - j * .75; R.chain([at(H, 0, y, z), at(H, 0, y + C(a) * l * .6, z - S(a) * l * .5), at(H, (j % 2 - .5) * 1.2, y + C(a + .4) * l, z - S(a + .5) * l)], [2.1, 1.8, .7], M.red, j % 2); }
    R.chain([at(H, 0, -.4, 6.4), at(H, 0, -1.2, 9.6), at(H, 0, -3, 11.4)], [2.7, 1.9, .8], M.beak, 0); R.chain([at(H, 0, -3.4, 6.6), at(H, 0, -6.6, 7)], [1.4, 1.7], M.red, 0);
    for (const s of [-1, 1]) if (sees(R, H, s)) { R.ell(H, [s * 5.1, 1.8, 3.2], [1.7, 2.7, 2.5], M.red, 0); if (p.blink > .5) R.chain([at(H, s * 6.2, 1.4, 2.4), at(H, s * 5.8, 1.4, 4.6)], [.7], M.eye, 0, 1); else { R.ell(H, [s * 5.6, 1.5, 3.7], [1.4, 1.9, 1.8], M.iris, 1, null, .5); R.ell(H, [s * 6, 1.5, 4.1], [1.1, 1.4, 1.2], M.eye, 0, null, .9); R.ball(at(H, s * 6.5, 2.3, 4.5), .6, M.white, 0, 1.4); } R.chain([at(H, s * 6, -1.6, 5), at(H, s * 6.4, -1.4, 0), at(B, s * 3.4, 14, 1)], [.55], M.strap, 1, .5); }
  }
};
