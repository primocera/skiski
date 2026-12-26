// Wren the lamplighter. Units are pixels: about 50 high, faces +z, right hand at -x.
import { V, frame, at, sub, dirOf, ik, along, ident } from './raster.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2;
export const HERO_MATS = {
  skin: { soft: 1, c: ['#7a4038', '#dc9c80', '#f6c6a6', '#ffdfc2', '#ffecd8', '#fff6ea'] },
  blush: { soft: 1, c: ['#d98468', '#e0896c', '#ee9f82', '#f6ad90', '#f6ad90', '#f6ad90'] },
  hair: ['#3a2c3c', '#9c8a94', '#c9b9b6', '#e8dccf', '#f8f0e2', '#fffdf6'],
  tips: { c: ['#6a2a1c', '#c4552a', '#e8813c', '#f7ab5c', '#ffcf8a', '#ffe9c0'], e: .3 },
  scarf: ['#0b2a33', '#12505a', '#1c7a7c', '#2fa39b', '#5fcdb9', '#a5ecd8'],
  coat: ['#0f1222', '#1d2338', '#2b3450', '#3d4a6c', '#56678e', '#7d90b5'],
  trim: ['#4a2a14', '#94602a', '#c78f42', '#e6bd6c', '#f6dc9c', '#fff1cc'],
  pants: ['#1c1420', '#33232f', '#4b3442', '#684b58', '#876674', '#a88794'],
  boot: ['#20130f', '#3c251b', '#5a3826', '#7a5035', '#9d6d48', '#c19164'],
  brass: ['#40260f', '#74471a', '#a96f26', '#d79a3a', '#f3c566', '#ffeaa8'],
  steel: ['#2a2f42', '#59637c', '#8792a8', '#b6c1cf', '#dfe8ee', '#ffffff'],
  wood: ['#25150f', '#43291a', '#653f26', '#875a37', '#a97a4d', '#c79c6b'],
  eye: ['#0c1420', '#0c1420', '#0f2130', '#14303f', '#1c4a56', '#1c4a56'],
  white: ['#dfe9f0', '#dfe9f0', '#eef6fa', '#ffffff', '#ffffff', '#ffffff'],
  glow: { c: ['#ff9a3a', '#ffb24d', '#ffcb66', '#ffe08c', '#fff0b8', '#fffbe6'], e: 1 },
  ember: { c: ['#c8391a', '#ea5a22', '#ff842f', '#ffae48', '#ffd67a', '#fff3c4'], e: .85 }
};
// hands are in chest space (right hand x<0), feet in ground space, w = weapon direction in chest space
const base = { hip: [0, 15.5, 0], yaw: 0, lean: .04, roll: 0, head: [0, 0, 0], hr: [-8, 4, 3], hl: [8, 3.5, 2.5], fr: [-3.4, 0, .5], fl: [3.4, 0, 0], tr: 0, tl: 0, w: [-.25, -.75, .6], blink: 0, wind: 0, gust: 0, tuck: 0, bowD: 0 };
const loopRun = () => t => { const a = t * TAU, s = S(a), c = C(a), leg = p => { const q = (p % 1 + 1) % 1; return q < .5 ? [0, 0, 9 - q * 36] : [0, S((q - .5) * TAU) * 6.5, -9 + (q - .5) * 36]; }, r = leg(t), l = leg(t + .5);
  return { hip: [0, 14.4 + Math.abs(C(a)) * 2.2, 0], yaw: s * .22, lean: .3, roll: 0, head: [-s * .15, .24, 0], fr: [-2.6, r[1], r[2]], fl: [2.6, l[1], l[2]], tr: r[1] > 1 ? .8 : -.15, tl: l[1] > 1 ? .8 : -.15, hl: [7.5, 5 + Math.max(0, c) * 2, c * 6.5], hr: [-8.4, 3.6 - c * .8, -c * 4 - 1.5], w: [-.35, -.35, -.87], wind: 1 }; };
const swordIdle = t => { const b = S(t * TAU); return { hip: [0, 15.3 + b * .35, 0], yaw: -.18, hr: [-8.2, 3.8 + b * .35, 3.5], hl: [7.8, 3.6 + b * .3, 2.4], fr: [-4, 0, -1.6], fl: [3.6, 0, 1.6], head: [.14, b * .03, 0], blink: t > .82 && t < .98 ? 1 : 0, gust: S(t * TAU + 1) * .25 }; };
const anims = {
  idle: { n: 6, fps: 6, loop: 1, fn: swordIdle, W: 1 },
  run: { n: 8, fps: 14, loop: 1, fn: loopRun(), W: 1 },
  atk1: { n: 7, fps: 19, hit: .36, W: 1, keys: [
    [0, { yaw: -.5, lean: .1, hr: [-9, 8, -1], hl: [7, 5, 5], w: [-.5, .7, -.5], fl: [3.5, 0, 3], fr: [-4, 0, -3] }], [.18, { yaw: -1.05, lean: .02, hip: [0, 14.6, -1.5], hr: [-9.5, 11, -4], hl: [6, 6, 7], w: [-.55, .5, -.75], fl: [3.4, 0, 3.4], fr: [-4.2, 0, -4], head: [.7, 0, 0] }, 'out'],
    [.36, { yaw: .35, lean: .3, hip: [0, 13.6, 3], hr: [-3, 6, 10.5], hl: [9, 4, -3], w: [.25, -.05, 1], fl: [3.4, 0, 9], fr: [-4, 0, -6], tr: .5, head: [-.2, 0, 0] }, 'in'], [.55, { yaw: 1, lean: .32, hip: [0, 13.4, 3.4], hr: [5, 4, 10], hl: [9, 4, -5], w: [1, -.25, .35], fl: [3.4, 0, 9], fr: [-4, 0, -6], tr: .6, head: [-.75, 0, 0] }, 'out'],
    [.75, { yaw: .95, lean: .26, hip: [0, 13.8, 3], hr: [5, 4, 9.5], hl: [9, 4, -4], w: [1, -.3, .1], fl: [3.4, 0, 8.6], fr: [-4, 0, -5.6], tr: .4, head: [-.7, 0, 0] }], [1, { yaw: .4, hip: [0, 15, 1], hr: [-3, 4, 7], w: [.6, -.4, .6], fl: [3.4, 0, 4], fr: [-4, 0, -2] }]] },
  atk2: { n: 7, fps: 19, hit: .34, W: 1, keys: [
    [0, { yaw: .9, lean: .2, hip: [0, 14, 2], hr: [5, 5, 9], hl: [9, 4, -3], w: [1, -.2, .1], fl: [3.4, 0, 6], fr: [-4, 0, -4], head: [-.6, 0, 0] }], [.18, { yaw: 1.25, lean: .22, hip: [0, 13.4, 1], hr: [7, 7, 6.5], hl: [8, 4, -5], w: [.8, .3, -.6], fl: [3.4, 0, 5], fr: [-4, 0, -4], head: [-.9, 0, 0] }, 'out'],
    [.34, { yaw: -.1, lean: .26, hip: [0, 13.8, 4], hr: [-5, 7, 10.5], hl: [8, 5, -2], w: [-.1, .1, 1], fr: [-4, 0, 9], fl: [3.4, 0, -5], tl: .5 }, 'in'], [.52, { yaw: -.95, lean: .2, hip: [0, 14, 4.4], hr: [-11, 8.5, 4], hl: [7, 6, 4], w: [-1, .25, -.2], fr: [-4, 0, 9], fl: [3.4, 0, -5], tl: .5, head: [.7, 0, 0] }, 'out'],
    [.76, { yaw: -.9, lean: .16, hip: [0, 14.2, 4], hr: [-10.6, 8, 2], hl: [7, 6, 4], w: [-.95, .1, -.4], fr: [-4, 0, 8.6], fl: [3.4, 0, -4], tl: .3, head: [.65, 0, 0] }], [1, { yaw: -.4, hip: [0, 15, 1], hr: [-9, 5, 3], w: [-.5, -.4, .5], fr: [-4, 0, 3], fl: [3.4, 0, -1] }]] },
  atk3: { n: 9, fps: 17, hit: .5, W: 1, keys: [
    [0, { yaw: -.6, hip: [0, 13.4, 0], lean: .15, hr: [-9, 8, 0], hl: [2, 8, 4], w: [-.4, .6, -.5], fr: [-4, 0, 1], fl: [3.4, 0, -1] }], [.25, { hip: [0, 19.5, 1], yaw: -.25, lean: -.28, hr: [-3.5, 17.5, -2], hl: [1, 17, -2], w: [0, .35, -1], fr: [-3.4, 5, 1], fl: [3.4, 6.5, -2], tr: .5, tl: .6, head: [.1, -.05, 0] }, 'out'],
    [.38, { hip: [0, 20.5, 3], yaw: -.15, lean: -.2, hr: [-2.5, 18, 0], hl: [2, 17.5, 0], w: [0, .6, -.8], fr: [-3.4, 6.5, 3], fl: [3.4, 7, 0], tr: .4, tl: .7 }], [.5, { hip: [0, 11.6, 6], yaw: 0, lean: .62, hr: [-2, 4, 11.5], hl: [1.5, 4, 10.5], w: [0, -.35, 1], fr: [-5, 0, 10], fl: [4.4, 0, -3], tl: .6, head: [0, .42, 0] }, 'in'],
    [.75, { hip: [0, 11.4, 6], lean: .6, hr: [-2, 3.4, 11], hl: [1.5, 3.4, 10], w: [0, -.4, 1], fr: [-5, 0, 10], fl: [4.4, 0, -3], tl: .6, head: [0, .42, 0] }], [1, { hip: [0, 14.6, 2], lean: .2, hr: [-7, 4, 6], hl: [7, 4, 3], w: [-.1, -.4, 1], fr: [-4, 0, 4], fl: [3.4, 0, -1] }]] },
  parry: { n: 5, fps: 18, hit: .3, W: 1, keys: [[0, { yaw: -.5, hr: [-6, 6, 6], w: [.4, .6, .2] }], [.3, { yaw: .3, lean: -.06, hip: [0, 14, -1.5], hr: [-4, 11, 9.5], hl: [4, 9, 8.5], w: [.85, .62, .1], fr: [-4.6, 0, 3], fl: [4, 0, -4.5], tl: .2 }, 'out'], [.65, { yaw: .4, lean: -.1, hip: [0, 13.8, -2], hr: [-4, 12, 9], hl: [4, 10, 8], w: [.85, .66, 0], fr: [-4.6, 0, 3], fl: [4, 0, -5] }], [1, { yaw: 0, hr: [-7, 6, 6], w: [.3, .3, .7] }]] },
  hurt: { n: 4, fps: 14, W: 1, keys: [[0, { lean: -.2, hip: [0, 14.5, -1] }], [.35, { lean: -.5, yaw: .35, hip: [0, 13.6, -3], head: [-.2, .35, .1], hr: [-10.5, 7, 3], hl: [10.5, 8, 2], w: [-.8, .2, .3], fl: [3.4, 0, -5], fr: [-4, 2, 2], tr: -.4, blink: 1 }, 'out'], [1, { lean: -.05, hip: [0, 14.8, -1], hr: [-9, 4, 3], w: [-.4, -.5, .5], blink: 1 }]] },
  dodge: { n: 7, fps: 18, keys: [[0, { hip: [0, 11, 0], lean: .7, hr: [-7, 2, 6], hl: [7, 2, 6], wind: 1 }], [.12, { hip: [0, 9, 2], lean: 1.2, tuck: .7, wind: 1 }, 'out'], [.72, { hip: [0, 9, 2], lean: 1.2 + TAU, tuck: 1, wind: 1 }], [.84, { hip: [0, 10, 1], lean: TAU + .5, hr: [-9, 2, 4], hl: [9, 1, 4], tuck: .2, wind: 1 }], [1, { hip: [0, 13.6, 0], lean: TAU + .2, hl: [8, 2, 5], fr: [-4, 0, 4], fl: [3.4, 0, -4] }]] },
  die: { n: 9, fps: 12, keys: [[0, { lean: -.4, hip: [0, 13.6, -2], head: [0, .3, .1], hr: [-10, 7, 2], hl: [10, 7, 2], blink: 1 }], [.3, { hip: [0, 8, 0], lean: .1, head: [.1, -.35, .1], hr: [-8, 1, 2], hl: [8, 1, 2], fr: [-4, 0, -6], fl: [4, 0, -6], tr: 1.4, tl: 1.4, blink: 1 }, 'in'], [.5, { hip: [0, 7.6, 0], lean: .22, roll: -.12, head: [.1, -.5, .15], hr: [-8, 0, 2], hl: [8, 0, 3], fr: [-4, 0, -6], fl: [4, 0, -6], tr: 1.4, tl: 1.4, blink: 1 }], [.8, { hip: [0, 3.6, 0], lean: .2, roll: -1.45, head: [0, -.1, -.1], hr: [-7, 9, 7], hl: [5, 4, 6], fr: [-2, 1, -8], fl: [5, 2, -9], tr: 1, tl: 1, blink: 1 }, 'in'], [1, { hip: [0, 3.2, 0], lean: .2, roll: -1.5, head: [0, -.1, -.05], hr: [-7, 9, 7], hl: [5, 3, 6], fr: [-2, 1, -8], fl: [5, 2, -9], tr: 1, tl: 1, blink: 1 }]] },
  cast: { n: 7, fps: 15, hit: .5, keys: [[0, { hl: [7, 6, 5], lean: .1 }], [.25, { hip: [0, 13.8, -1], lean: -.15, yaw: .7, hl: [8, 6, -3], hr: [-8, 6, 5], lamp: 1, fr: [-4, 0, 2], fl: [4, 0, -4], head: [-.5, 0, 0] }, 'out'], [.5, { hip: [0, 14.6, 2], lean: .15, yaw: -.35, hl: [4, 14, 10], hr: [-9, 2, -3], lamp: 1, fl: [3.4, 0, 6], fr: [-4, 0, -4], tr: .4, head: [.3, -.1, 0] }, 'in'], [.8, { hip: [0, 14.6, 2], lean: .12, yaw: -.35, hl: [4, 14.6, 9.6], hr: [-9, 2, -3], lamp: 1, fl: [3.4, 0, 6], fr: [-4, 0, -4], tr: .4, head: [.3, -.12, 0] }], [1, { hl: [7.5, 5, 4], lamp: 1 }]] },
  bow: { n: 8, fps: 15, hit: .72, keys: [[0, { yaw: -.5, hl: [6, 7, 7], hr: [0, 7, 7], bowD: 0 }], [.2, { yaw: -1.1, lean: .02, hl: [9, 10.5, 5], hr: [6, 10.5, 5], bowD: .1, fl: [3, 0, 5], fr: [-3, 0, -5], head: [1, 0, 0] }], [.6, { yaw: -1.25, lean: -.04, hl: [11, 10.5, 3], hr: [-4.5, 10.5, 3.5], bowD: 1, fl: [2, 0, 6.5], fr: [-3, 0, -6], head: [1.15, 0, 0] }, 'out'], [.7, { yaw: -1.25, lean: -.05, hl: [11, 10.5, 3], hr: [-4.7, 10.5, 3.5], bowD: 1, fl: [2, 0, 6.5], fr: [-3, 0, -6], head: [1.15, 0, 0] }], [.74, { yaw: -1.3, lean: -.02, hl: [12, 10, 2.5], hr: [-9, 11, -1], bowD: 0, fl: [2, 0, 6.5], fr: [-3, 0, -6], head: [1.2, 0, 0] }, 'in'], [1, { yaw: -.7, hl: [9, 6, 4], hr: [-8, 5, 2], bowD: 0, head: [.6, 0, 0] }]] },
  climb: { n: 6, fps: 9, loop: 1, fn: t => { const s = S(t * TAU), c = C(t * TAU); return { hip: [s * .8, 15 + Math.abs(c) * .8, 1], lean: .06, yaw: s * .1, roll: -s * .08, head: [0, .25, 0], hr: [-5.5, 13.5 + s * 5.5, 6.5], hl: [5.5, 13.5 - s * 5.5, 6.5], fr: [-3.6, 4 - s * 4, 4.5], fl: [3.6, 4 + s * 4, 4.5], tr: .3, tl: .3 }; } },
  fish: { n: 4, fps: 4, loop: 1, rod: 1, fn: t => { const b = S(t * TAU); return { hip: [0, 14.8, -.5], yaw: -.15, lean: -.05 + b * .015, hr: [-4, 6.4 + b * .3, 8], hl: [2.5, 4.4 + b * .3, 6.5], w: [-.5, .74 + b * .03, .4], fr: [-4, 0, 1], fl: [4, 0, -1], head: [.05, -.08, 0], blink: t > .7 ? 1 : 0 }; } },
  cook: { n: 6, fps: 7, loop: 1, ladle: 1, fn: t => { const a = t * TAU; return { hip: [0, 9.4, 0], lean: .34, hr: [-3 + S(a) * 2.6, 5, 9.5 + C(a) * 2], hl: [6, 2, 5.5], w: [S(a) * .15, -1, .3], fr: [-4.4, 0, 4], fl: [4, 0, -5], tl: 1.2, head: [S(a) * .06, -.16, 0] }; } },
  ride: { n: 6, fps: 12, loop: 1, fn: t => { const b = S(t * TAU); return { hip: [0, 4.5 + b * 1.2, -1], lean: .2 + b * .05, hr: [-4, 4.5 - b, 9], hl: [4, 4.5 - b, 9], fr: [-7.6, -3.5 + b * .5, 4], fl: [7.6, -3.5 + b * .5, 4], tr: -.2, tl: -.2, head: [0, 1 * .12 + b * .05, 0], wind: .8, wide: 1 }; } }
};
export const rig = p => { const big = p.lean > 1, k = p.tuck || 0, bf = frame([0, 0, 0], p.yaw * .35, p.lean, p.roll), hipF = frame(k ? V.sub(V.mix(p.hip, [0, 11.5, 2], k), V.mul(bf.Y, 9 * k)) : p.hip, p.yaw * .35, big ? p.lean : p.lean * .3, p.roll), chest = sub(hipF, [0, 0, 0], p.yaw * .65, big ? 0 : p.lean * .7, 0); return { hipF, chest }; };
export const COAT = 9;
function sim(cl, p) {
  const { hipF, chest } = rig(p), w = p.wind || 0, wind = [p.gust * .35, 0, -w * .85], q = w * .3;
  const neck = at(chest, 0, 12.6, -2.5), behind = a => a[2] > neck[2] - .6 ? [a[0], a[1], neck[2] - .6] : a;
  cl.step('s1', V.add(neck, V.mul(chest.X, 1.6)), [3, 3, 3, 2.6], [.15, -.9, -.5], [wind[0], q * .8, wind[2] * 1.15], { grav: .34, damp: .84, push: behind });
  cl.step('s2', V.add(neck, V.mul(chest.X, -.6)), [2.8, 2.8, 2.4], [-.1, -.9, -.5], [wind[0], q * .6, wind[2]], { grav: .36, damp: .82, push: behind });
  // long hair: five strands from the back of the head, down to the hips, lifted by the wind when she runs
  const Hd = headOf(p, chest), nape = at(chest, 0, 6, -5), off = a => { const d = V.dot ? V.dot(V.sub(a, nape), chest.Z) : (a[0] - nape[0]) * chest.Z[0] + (a[1] - nape[1]) * chest.Z[1] + (a[2] - nape[2]) * chest.Z[2]; return p.tuck || d < 0 ? a : V.sub(a, V.mul(chest.Z, d)); };
  for (let i = 0; i < 5; i++) { const s = (i - 2) / 2; cl.step('h' + i, at(Hd, s * 6.2, 4.6 - Math.abs(s) * .6, -4.6 + Math.abs(s) * 2.2), [4.2, 4.2, 4, 3.6, 3].map(l => l * [.84, 1.04, 1.16, .98, .9][i]), V.norm([s * .3, -1, -.4]), [wind[0] + s * .05, q * 1.1, wind[2] * 1.05], { grav: .42, damp: .82, push: off }); }
  const legs = legPts(p, hipF);
  for (let i = 0; i < COAT; i++) { const a = PI + (i / (COAT - 1) - .5) * TAU * .86, sx = S(a), sz = C(a), an2 = at(hipF, sx * 5, 1.2, sz * 3.8); cl.step('c' + i, an2, [5.8, 5.6], dirOf(hipF, sx * .35, -1, sz * .3), [wind[0] + sx * .05, 0, wind[2] * .75 + sz * .04], { grav: .55, damp: .72, stiff: .1, push: P => { for (const L of legs) for (const [m, r] of [[L.mid, 3.4], [V.mix(L.mid, L.end, .4), 3.2], [V.mix(L.a, L.mid, .5), 3.6]]) { const d = V.sub(P, m), l = V.len(d); if (l < r) P = V.add(m, V.mul(d, r / (l || 1))); } return P; } }); }
  const hook = at(hipF, 5.6, .6, 1.2); cl.step('lamp', hook, [3.4], [.1, -1, 0], [wind[0] + .1, 0, wind[2] * .45], { grav: .7, damp: .86, push: a => a[0] < hook[0] + .3 ? [hook[0] + .3, a[1], a[2]] : a });
}
export const headOf = (p, chest) => sub(chest, [0, 13.4 - p.tuck * 2.5, .4 + p.tuck * 2.5], p.head[0], -p.head[1] + p.tuck * .75, p.head[2]);
export const legPts = (p, hipF) => [['fr', -1, p.tr], ['fl', 1, p.tl]].map(([k, s, tip]) => { const a = at(hipF, s * 2.9, -.4, 0); let f = p[k]; if (p.tuck) f = V.mix(f, at(hipF, s * 3.4, -3, 6), Math.min(1, p.tuck * 1.2)); const ank = [f[0], f[1] + 2.4, f[2]]; const r = ik(a, ank, 6.9, 6.7, p.wide ? [s * .9, .3, .6] : dirOf(hipF, s * .12, .1, 1)); return { a, mid: r.mid, end: r.end, tip, s }; });
export function drawLantern(R, top, M, k = 1, dirY = [0, -1, 0]) {
  const f = along(top, V.add(top, dirY)); R.chain([top, at(f, 0, 1.2 * k, 0)], [.5 * k], M.brass, 0, .5); R.ell(f, [0, 2.1 * k, 0], [1.9 * k, .9 * k, 1.9 * k], M.brass, 1, null, .6); R.ell(f, [0, 4 * k, 0], [1.7 * k, 2 * k, 1.7 * k], M.glow, 0, null, .7); R.ell(f, [0, 5.9 * k, 0], [2 * k, .8 * k, 2 * k], M.brass, 0, null, .6);
}
export function weapon(R, kind, h, d, M, side) {
  const f = along(h, V.add(h, d), side), e = y => at(f, 0, y, 0);
  R.mark?.(e(kind === 'sword' ? 3 : 10), e(kind === 'sword' ? 20 : 22));
  if (kind === 'sword') { R.chain([e(-3), e(1)], [.8], M.boot, 0, .3); R.ell(f, [0, -3.4, 0], [1, 1, 1], M.brass, 1); R.box(f, [0, 1.6, 0], [2.7, .7, .9], M.brass, 0); R.box(f, [0, 10, 0], [1.25, 8, .5], M.steel, 0, .72); R.flat([at(f, -.95, 18, .3), at(f, 0, 20.8, 0), at(f, .95, 18, .3)], M.steel, 1); R.chain([e(3.2), e(15.5)], [.55, .4], M.ember, 0, 1.1); }
  else { R.chain([e(-11), e(13)], [.75], M.wood, 0, .2); R.ell(f, [0, 12.4, 0], [1.3, 1.1, 1.3], M.brass, 1); R.box(f, [0, 15, 0], [1.9, 2, .6], M.steel, 0, .8); R.flat([at(f, -1.7, 16.6, .2), at(f, 0, 22, 0), at(f, 1.7, 16.6, .2)], M.steel, 1); R.chain([e(13.8), e(19)], [.6, .4], M.ember, 0, 1.1); for (const s of [-1, 1]) R.chain([e(12), at(f, s * 2, 10, 0), at(f, s * 1.6, 7.6, 0)], [.7, .5], M.scarf, 0); }
}
export function bowDraw(R, g, aim, pull, M, up, hr) { // g grip, aim direction
  const tips = [1, -1].map(s => V.add(V.add(g, V.mul(up, s * 9)), V.mul(aim, -3.6 - pull * 1.8))); R.mark?.(tips[1], tips[0]); for (const s of [0, 1]) { const u = s ? -1 : 1; R.chain([g, V.add(V.add(g, V.mul(up, u * 5)), V.mul(aim, .2)), tips[s]], [1.05, .85, .5], M.wood, 0, .6); R.ball(tips[s], .8, M.brass, 1, .8); }
  const m = pull > .15 ? hr : V.mix(tips[0], tips[1], .5); R.chain([tips[0], m, tips[1]], [.3], M.white, 0); R.ball(g, 1.3, M.boot, 0, .8); if (pull > .05) { const n = V.add(m, V.mul(aim, 14)); R.chain([m, n], [.45], M.wood, 1, .7); R.ball(n, .9, M.ember, 0, 1); }
}
export function makeDraw(kind) {
  return function draw(R, p, cl, M, t, name) {
    const { hipF, chest } = rig(p), H = headOf(p, chest), an = anims[name] || anims.idle;
    for (const L of legPts(p, hipF)) { R.chain([L.a, L.mid, L.end], [2.7, 2.25, 1.8], M.pants); const e = L.end, f = frame(e, p.yaw * .2 + L.s * .12, p.tuck ? p.lean : L.tip, 0); R.chain([V.mix(L.mid, e, .45), e], [2.35, 2.2], M.boot); R.ell(f, [0, -.9, 1], [2.1, 1.6, 3.3], M.boot, 0); }
    const rows = [[], [], []]; for (let i = 0; i < COAT; i++) { const c = cl['c' + i]; if (c) for (let k = 0; k < 3; k++) rows[k].push(c[k]); }
    if (rows[0].length) { R.sheet(rows, M.coat); const hem = rows[2]; for (let i = 0; i < hem.length - 1; i++) R.chain([hem[i], hem[i + 1]], [.55], M.trim, 0, .5); }
    R.ell(hipF, [0, .6, 0], [5, 3, 3.9], M.coat, -1); R.ell(chest, [0, 6.6, 0], [5.4, 6.4, 4.1], M.coat, 0, (x, y, z) => z > .5 && Math.abs(x) < .14 ? [M.trim, 0] : 0); R.ell(hipF, [0, 1.6, 0], [5.3, 1.05, 4.3], M.boot, 0, (x, y, z) => z > .8 && Math.abs(x) < .32 ? [M.brass, 1] : 0, .25);
    R.chain([at(chest, -4.4, 10.6, 2.6), at(chest, 0, 5.8, 4.4), at(chest, 5, 1.6, 2.6)], [.65], M.boot, 0, .3);
    if (!p.lamp && cl.lamp && !p.wide) drawLantern(R, cl.lamp[0], M, .92, V.norm(V.sub(cl.lamp[1], cl.lamp[0])));
    const hands = {}; for (const [k, s] of [['hr', -1], ['hl', 1]]) {
      const sh = at(chest, s * 5.3, 10, 0); let hd = p[k]; if (p.tuck) hd = V.mix(hd, [s * 4, 2, 7], Math.min(1, p.tuck)); const a = ik(sh, at(chest, ...hd), 5.6, 5.4, dirOf(chest, s * .8, -.6, -.7)); hands[k] = a.end;
      R.chain([sh, a.mid, V.mix(a.mid, a.end, .72)], [2.35, 2.05, 2.2], M.coat); R.chain([V.mix(a.mid, a.end, .66), V.mix(a.mid, a.end, .74)], [2.15], M.trim, 0, .1); R.chain([V.mix(a.mid, a.end, .86), a.end], [1.55, 1.7], M.boot, 1, .2);
    }
    const wd = V.norm(dirOf(chest, ...p.w)), isBow = name === 'bow' || (kind === 'bow' && an.W);
    if (an.rod) { const g = hands.hr, tip = V.add(g, V.mul(wd, 21)); R.chain([V.add(g, V.mul(wd, -5)), g, V.add(g, V.mul(wd, 12)), V.add(tip, [0, -1.4, 1])], [1, .8, .55, .35], M.wood, 1, .3); R.ell(ident(V.add(g, V.mul(wd, 2.2))), [0, -1.2, 0], [1.2, 1.2, 1.2], M.brass, 0); }
    else if (an.ladle) { const g = hands.hr, e = V.add(g, V.mul(wd, 7)); R.chain([V.add(g, V.mul(wd, -4)), e], [.6], M.wood, 1); R.ell(ident(e), [0, 0, 0], [1.5, 1.2, 1.5], M.wood, 0); }
    else if (isBow) { if (name === 'bow') bowDraw(R, hands.hl, [0, 0, 1], p.bowD, M, V.norm([.18, 1, 0]), hands.hr); else bowDraw(R, hands.hr, V.norm(dirOf(chest, .5, -.3, .8)), 0, M, V.norm(dirOf(chest, -.35, .75, .55)), hands.hr); }
    else if (an.W) weapon(R, kind, hands.hr, wd, M, chest.X);
    else if (name === 'cast' && p.lamp) drawLantern(R, V.add(hands.hl, [0, -.3, 0]), M, 1.15);
    R.part++; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; R.ball(at(chest, S(a) * 3.7, 12.1 + C(a) * -.5, C(a) * 3.2 + .3), 1.75, M.scarf, S(a * 2) > .5 ? -1 : 0, .3); }
    if (cl.s1) { R.chain(cl.s1, [1.7, 1.8, 1.7, 1.5, .9], M.scarf); R.chain(cl.s2, [1.5, 1.6, 1.4, .8], M.scarf, -1); R.part++; R.ball(cl.s1[4], 1, M.trim, 1, .2); R.ball(cl.s2[3], .9, M.trim, 0, .2); }
    R.part++; for (const i of [0, 4, 1, 3, 2]) { const h = cl['h' + i]; if (!h) continue; R.chain(h.slice(0, 5), [3.5, 3.5, 3.2, 2.7, 2], M.hair, i % 2 ? -1 : 0, .15); R.chain(h.slice(4), [2, .7], M.tips, 0, .15); }
    head(R, H, p, M);
  };
}
export function head(R, H, p, M) {
  const e = (c, r, m, o, pat, b) => R.ell(H, c, r, m, o, pat, b);
  e([0, 7.4, .3], [7.3, 7, 7], M.skin, 0, (x, y) => y < -.62 ? [M.skin, -1] : 0);
  e([0, 9.2, -1.2], [8.5, 7.7, 7.8], M.hair, 0, (x, y, z) => { if (z > .1 && y < .34) return null; if (z > .02 && y < .1) return null; const g = S(Math.atan2(x, z + .3) * 7); return y > .3 && y < .52 && z > -.6 && g > -.3 ? [0, 1] : g > .88 ? [0, -1] : 0; });
  e([0, 5.2, -3.6], [7.4, 5.8, 4.8], M.hair, 0, (x, y) => y < -.1 && S(x * 8) > .8 ? [0, -1] : 0);
  const lock = (a, b, c, r, o = 0) => R.chain([at(H, ...a), at(H, ...b), at(H, ...c)], r, M.hair, o, .2);
  for (const s of [-1, 1]) { lock([s * 6.9, 11, 1.2], [s * 8, 6, 1.4], [s * 7.2, -.6, 2.6], [2.3, 1.9, .7]); lock([s * 6.8, 6, -3], [s * 7.6, 2, -4], [s * 8.6, .2, -5.2], [2.6, 1.9, .5]); }
  lock([-3, 14.4, 3.6], [-5.4, 12.6, 6], [-6.6, 9.6, 5.6], [2.4, 1.9, .5]); lock([0, 14.8, 4], [-2, 12.6, 6.8], [-3, 10.2, 7], [2.4, 1.8, .5]); lock([2.4, 14.6, 3.8], [2.6, 12.8, 6.8], [.8, 10.6, 7.3], [2.4, 1.7, .5]); lock([4, 13.8, 3], [5.6, 12.4, 5.6], [6.4, 9.6, 5.2], [2.3, 1.7, .5]);
  lock([0, 15.8, -1], [2, 18.2, -2], [4.2, 18.4, -1.4], [1.7, 1.1, .4], 1); lock([-1, 15.8, -2.5], [-1.4, 17.8, -4.6], [-3.6, 18.2, -5.4], [1.6, 1, .4]); lock([0, 3, -7], [1, .2, -8], [0, -1.6, -9.4], [2.4, 1.6, .4]);
  for (const s of [-1, 1]) {
    const vis = R.dir(V.norm(dirOf(H, s * .5, 0, .87)))[2]; if (vis < .16) continue;
    if (p.blink > .5) { for (let i = -1; i <= 1; i++) R.ball(at(H, s * 3.3 + i, 5.9, 6.4), .5, M.eye, 0, .9); }
    else { R.ell(H, [s * 3.3, 6.4, 6], [1.2, 2.1, 1.1], M.eye, 0, (x, y) => y < -.35 ? [M.eye, 2] : 0, .6); if (vis > .42) R.ball(at(H, s * 3.3 - .5, 7.3, 7), .6, M.white, 1, .9); }
    if (vis > .42) R.ball(at(H, s * 4.9, 3.9, 5.2), .9, M.blush, 0, .3);
  }
  R.ball(at(H, 0, 3, 6.6), .5, M.trim, -1, .4);
}
const mk = (kind, names) => ({ mats: HERO_MATS, base, sim, draw: makeDraw(kind), anims: Object.fromEntries(names.map(n => [n, anims[n]])), cell: [110, 104, 55, 78], view: .42, scale: 1, line: 2, atlas: 2048 });
const W = Object.keys(anims).filter(n => anims[n].W);
export const HERO = { sword: mk('sword', Object.keys(anims)), spear: mk('spear', W), bow: mk('bow', ['idle', 'run', 'hurt', 'parry']) };
export const heroBase = base;
