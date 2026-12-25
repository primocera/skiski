// Animals of the new areas
import { frame, at, sub, ident } from './raster.js';
const S = Math.sin, TAU = Math.PI * 2;
export const sheep = {
  mats: { wool: ['#3a3550', '#8d86a0', '#b9b1be', '#dcd5d3', '#f3eee2', '#ffffff'], face: ['#0d0b12', '#1f1a24', '#322a34', '#4a3f48', '#665a60', '#8b7c80'], eye: ['#ffd98a', '#ffd98a', '#ffd98a', '#ffe9b8', '#fff', '#fff'] },
  base: { y: 13, head: [0, 0], low: 0, lie: 0, ear: 0 }, cell: [96, 84, 48, 62], view: .42, line: 2.2,
  anims: {
    idle: { n: 6, fps: 4, loop: 1, fn: t => ({ y: 13 + S(t * TAU) * .3, head: [S(t * TAU) * .25, 0], ear: S(t * TAU * 2) * .2 }) },
    run: { n: 6, fps: 5, loop: 1, fn: t => ({ low: 1, head: [S(t * TAU) * .12, .5 + S(t * TAU * 2) * .08] }) }, // grazing
    sit: { n: 6, fps: 3, loop: 1, fn: t => ({ y: 7.5 + S(t * TAU) * .3, lie: 1, head: [.3, .1] }) },
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0]); if (!p.lie) for (const s of [-1, 1]) for (const z of [-7, 6.5]) R.chain([[s * 4, p.y - 4, z], [s * 4, 1, z + .3]], [1.7, 1.3], M.face);
    R.ell(B, [0, 0, 0], [8.4, 7.6, 11.5], M.wool, 0); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 1 - 1.5 * (i + .5) / 26, q = Math.sqrt(1 - v * v); R.ell(B, [Math.cos(a) * q * 7.4, v * 6.6 + .6, Math.sin(a) * q * 10.4], [3.1, 2.9, 3.1], M.wool, i % 3 === 0 ? 1 : 0); }
    const n = p.low ? [0, -5.5, 14] : [0, 4.6, 13], H = sub(B, n, p.head[0], p.head[1] + (p.low ? .5 : .15)); R.chain([at(B, 0, 1, 9), at(H, 0, 0, -1)], [5, 3.6], M.wool); R.ell(H, [0, 0, 1.6], [3.3, 3.5, 5], M.face, 0); R.ell(H, [0, 2.6, -.8], [3.9, 2.8, 3.2], M.wool, 1);
    for (const s of [-1, 1]) { R.ell(sub(H, [s * 4.6, 1 + p.ear, -.4], 0, 0, s * -.4), [0, 0, 0], [2.6, 1.1, 1.5], M.face, 1); R.ball(at(H, s * 2.7, .9, 3.6), .75, M.eye, 0, 1.2); } void ident;
  }
};
