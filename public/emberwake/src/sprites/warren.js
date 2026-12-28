// The meadow in the valley: the wild rabbit (the moss hare without saddle, moss and flowers, small and round) and Perkin, who keeps them: Hobb's bones, a brown felt hat with a carrot in the band, a fair beard, a mustard coat.
import { V, at, sub, frame, ident, dirOf } from './raster.js';
import { hobb } from './critters.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, max = Math.max;
const base = { y: 9, pitch: 0, neck: 0, head: 0, turn: 0, ear: 0, ff: 0, fb: 0, lf: 0, lb: 0, up: 0, chew: 0, blink: 0 };
export const rabbit = {
  mats: { fur: ['#2b1d17', '#5a4030', '#86654a', '#ab8862', '#cfae84', '#ecd6b0'], pale: ['#66564a', '#a8988a', '#d6cabb', '#f0e8dc', '#fffaf2', '#ffffff'], pink: ['#7c3f3f', '#a65b58', '#cb7f78', '#e6a59a', '#f7c8bb', '#ffe0d6'], eye: ['#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14', '#0b0d14'], white: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'] },
  base, cell: [64, 60, 32, 44], view: .42, line: 1.7,
  anims: {
    idle: { n: 8, fps: 6, loop: 1, fn: t => ({ y: 8.6 + S(t * TAU) * .2, neck: -1.5, head: -.5, chew: S(t * TAU * 3), ear: .55 + S(t * TAU) * .06 }) }, // eats
    sit: { n: 6, fps: 5, loop: 1, fn: t => ({ y: 9.4, up: 1, pitch: -.62, neck: .35, head: .25, turn: S(t * TAU) * .3, ear: -.1 + S(t * TAU * 2) * .05, blink: t > .84 ? 1 : 0 }) }, // has heard something
    run: { n: 6, fps: 15, loop: 1, fn: t => { const a = t * TAU, s = S(a), c = C(a); return { y: 10 + max(0, s) * 6, pitch: -c * .32, neck: .1 + c * .2, head: 0, ear: 1.15 + s * .2, ff: C(a - .5) * 7, fb: C(a + 1.9) * 7.5, lf: max(0, S(a + .1)) * 4, lb: max(0, S(a - .5)) * 5 }; } },
  },
  draw(R, p, cl, M) {
    const B = frame([0, p.y, 0], 0, p.pitch), rear = sub(B, [0, p.up ? -.6 : 0, -4.6]), fr = sub(B, [0, .2, 4.4]), fur = (x, y, z) => y < -.5 ? [M.pale, 0] : S(x * 9 + z * 7) + S(z * 13 - y * 6) > 1.3 ? [0, 1] : 0;
    R.ell(rear, [0, 0, 0], [6.2, 6.6, 6.6], M.fur, 0, fur); R.ell(fr, [0, -.2, 0], [4.9, 5.2, 5.4], M.fur, 0, fur); R.ell(rear, [0, 1.6, -6.4], [2.7, 2.8, 2.5], M.pale, 1);
    for (const s of [-1, 1]) { const z = p.up ? -2.4 : -3.4, f = [s * 4.4, 1.1 + p.lb, z + p.fb]; R.ell(sub(rear, [s * 4, -1.6, .8]), [0, 0, 0], [2.9, 4.6, 4.8], M.fur, 0, (x, y, z) => S(z * 6 + y * 4) > .9 ? [0, 1] : 0); R.chain([at(rear, s * 4.4, -4, 0), [f[0], f[1] + .6, f[2] - 2]], [2, 1.6], M.fur); R.ell(ident(f), [0, 0, 1.4], [1.7, 1.2, 4.2], M.pale, -1); }
    for (const s of [-1, 1]) { const a = at(fr, s * 2.8, -2.4, .8), f = p.up ? at(fr, s * 1.8, -4.4, 5.2) : [s * 2.6, 1 + p.lf, 6.4 + p.ff]; R.chain([a, V.add(V.mix(a, f, .5), [0, 0, p.up ? .6 : -.8]), f], [2, 1.6, 1.4], M.fur); R.ball(f, 1.45, M.pale, 0); }
    const N = sub(fr, [0, 2.6, 3], p.turn, -p.pitch * .8 - p.neck * .55), H = sub(N, [0, 3.6, 3], 0, -p.head * .5); R.chain([at(fr, 0, 1.4, 1.6), at(H, 0, -.6, -1)], [4, 3.6], M.fur);
    R.ell(H, [0, 0, 0], [4.2, 4, 4.8], M.fur, 0, (x, y, z) => y < -.45 && z > -.2 ? [M.pale, 0] : 0); R.ell(H, [0, -1.2 + p.chew * .25, 3.5], [2.5, 2.1, 2.2], M.pale, 0); R.ell(H, [0, -.1, 5.6], [.9, .7, .6], M.pink, 0, null, .6);
    for (const s of [-1, 1]) { const e = sub(H, [s * 1.9, 3, -1.6], 0, -.2 - p.ear, -s * .2); R.ell(e, [0, 5.4, 0], [1.75, 6, 1.2], M.fur, 0, (x, y, z) => z > .2 && Math.abs(x) < .55 && y < .75 ? [M.pink, y < -.3 ? -1 : 0] : y > .72 ? [0, -2] : 0);
      if (p.blink > .5 || R.dir(V.norm(dirOf(H, s * .8, .1, .6)))[2] < .12) continue; R.ell(H, [s * 3.5, .9, 1.7], [.9, 1.35, 1.25], M.eye, 0, null, .7); R.ball(at(H, s * 4.1, 1.7, 2), .42, M.white, 0, .8); }
  }
};
export const perkin = { ...hobb,
  mats: { ...hobb.mats, straw: ['#1c120d', '#3a271b', '#5a3f2b', '#7b5a3d', '#9e7a55', '#c5a27a'], band: ['#17301c', '#28522c', '#3f7a3c', '#619e4c', '#90c066', '#c4e094'], beard: ['#5e3f1c', '#94682e', '#c49346', '#e2b968', '#f4d996', '#fff0c6'], coat: ['#3c240c', '#684212', '#96641c', '#c0882e', '#dfae50', '#f6d68c'], vest: ['#1a2a24', '#2c463a', '#446654', '#628870', '#8aac92', '#bcd4ba'], carrot: ['#5a200c', '#9c3c12', '#d8641c', '#f28c34', '#ffb464', '#ffdca4'], leaf: ['#16331a', '#24562a', '#3a7f38', '#5fa84a', '#92ce68', '#ccf09c'] },
  draw(R, p, cl, M) { hobb.draw(R, p, cl, M); // the carrot stands in the hatband at his left
    const c = frame([0, 13.6, 0]), q = p.hip || [0, 13.6, 0], h = p.head, H = sub(frame([0, q[1] + 25.6, 4.6]), [0, 0, 0], h[0], h[1]); R.chain([at(H, 6.4, -3, 1.4), at(H, 7.8, 3.6, -.2)], [.7, 1.7], M.carrot, 0, 2); for (const [x, y] of [[7.4, 8], [9.2, 8.4], [10.6, 6.8]]) R.chain([at(H, 8, 4.6, -.2), at(H, x, y, -.6)], [.9, .6], M.leaf, 0, 2); }
};
