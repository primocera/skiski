// The blood dagger: a short dark blade with a thin red glow, and the quick stabs that go with it. The body is hers, only what she holds and how she moves is new.
import { V, at, dirOf, ik, along } from './raster.js';
import { HERO2 } from './hero2.js';
import { rig } from './hero.js';
const S = Math.sin, TAU = Math.PI * 2;
export const BLOOD = { blade: { e: .10, c: ['#0a0508', '#1a0d13', '#2c1820', '#45262f', '#6e3c46', '#b87078'] }, edge: { e: 1, c: ['#a80c14', '#d0141c', '#f42a2c', '#ff5648', '#ff9078', '#ffd4c0'] }, guard: ['#0c0a10', '#231c28', '#3d3344', '#5e5066', '#8a788e', '#c0b0c0'], grip: ['#1a0709', '#3a1014', '#5c1a1e', '#7e2a2a', '#a04440', '#c4685c'], ruby: { e: 1, c: ['#8c0810', '#c41018', '#ff2c30', '#ff6a5c', '#ffb0a0', '#fff0e8'] } };
export function bloodBlade(R, h, d, M, side, k = 1) {
  const f = along(h, V.add(h, d), side), e = (x, y, z = 0) => at(f, x * k, y * k, z * k);
  R.chain([e(0, -3), e(0, 1)], [.95 * k], M.grip, 0, .3); R.ball(e(0, -3.6), 1.1 * k, M.ruby, 0, .5); R.chain([e(-2.6, 2.6), e(-1.2, 1.5), e(1.2, 1.5), e(2.6, 2.6)], [.6 * k, .85 * k, .85 * k, .6 * k], M.guard, 1, .4);
  // the blade leans a little, with a barb near the hilt
  const L = [e(-1.5, 2.2), e(-1.9, 6), e(-1.5, 9.6), e(.7, 14)], Q = [e(1.5, 2.2), e(1.35, 6), e(1.5, 9.6), e(.7, 14)]; R.part++; const n = f.Z; for (let i = 0; i < 3; i++) { R.tri(L[i], Q[i], Q[i + 1], n, n, n, M.blade, i === 1 ? 1 : 0, .2); R.tri(L[i], Q[i + 1], L[i + 1], n, n, n, M.blade, i === 1 ? 1 : 0, .2); }
  R.chain([e(0, 2), e(-.1, 7), e(.5, 13)], [.8 * k, .75 * k, .3 * k], M.blade, 0, 0); // has some body from every side
  R.chain([e(1.5, 2.8), e(1.45, 7), e(1.5, 9.8), e(.7, 14)], [.38 * k, .42 * k, .42 * k, .3 * k], M.edge, 1, 1);
}
const stab = (a, b, c) => ({ n: 5, fps: 12.5, hit: .3, W: 1, keys: [[0, a], [.16, a, 'out'], [.36, b, 'in'], [.62, b], [1, { ...c }]] });
const anims = {
  idle: { n: 6, fps: 7, loop: 1, W: 1, fn: t => { const b = S(t * TAU); return { hip: [0, 14 + b * .35, 0], lean: .16, yaw: -.22, head: [.2, .05, 0], hr: [-9.6, 5.4 + b * .5, 5], hl: [7.4, 7 - b * .4, 4.6], w: [-.62, .42, .72], fr: [-4.4, 0, -2.6], fl: [3.8, 0, 2.6], blink: t > .84 ? 1 : 0 }; } },
  run: HERO2.sword.anims.run,
  // right, across, up from below, and a deep one with the whole body
  atk1: stab({ yaw: -.8, lean: .14, hip: [0, 13.8, 0], hr: [-8.6, 7.4, -2], hl: [6, 8, 7], w: [.15, .05, 1], fl: [3.6, 0, 5], fr: [-4, 0, -4], head: [.6, 0, 0] }, { yaw: .5, lean: .34, hip: [0, 13, 4], hr: [-5, 8.6, 12], hl: [9, 4, -3], w: [-.42, .1, 1], fl: [3.6, 0, 9], fr: [-4, 0, -6], tr: .5, head: [-.4, 0, 0] }, { yaw: .1, lean: .22, hip: [0, 13.8, 2], hr: [-5, 6, 8], w: [.2, .1, 1], fl: [3.6, 0, 6], fr: [-4, 0, -4] }),
  atk2: stab({ yaw: .75, lean: .2, hip: [0, 13.4, 2], hr: [5, 7, 5], hl: [9, 4, -3], w: [.1, .1, 1], fl: [3.6, 0, 6], fr: [-4, 0, -4], head: [-.5, 0, 0] }, { yaw: -.35, lean: .34, hip: [0, 13, 5], hr: [-6.4, 9.4, 11.4], hl: [8, 6, -1], w: [.05, .16, 1], fr: [-4, 0, 9.4], fl: [3.6, 0, -5], tl: .5, head: [.3, 0, 0] }, { yaw: -.3, lean: .24, hip: [0, 13.8, 3], hr: [-7, 6, 7], w: [.3, .1, 1], fr: [-4, 0, 6], fl: [3.6, 0, -4] }),
  atk3: stab({ yaw: -.6, lean: .46, hip: [0, 11.6, 1], hr: [-9, 1, -1], hl: [6, 7, 7], w: [.1, .1, 1], fl: [3.8, 0, 5], fr: [-4.4, 0, -5], head: [.4, .1, 0] }, { yaw: .4, lean: .12, hip: [0, 15, 5], hr: [-2, 12.4, 11.6], hl: [9, 3, -3], w: [0, .55, 1], fl: [3.6, 0, 9], fr: [-4, 0, -4], tr: .7, head: [-.3, .1, 0] }, { yaw: .1, lean: .2, hip: [0, 14, 3], hr: [-5, 8, 8], w: [.1, .3, 1], fl: [3.6, 0, 6], fr: [-4, 0, -4] }),
  atk4: stab({ yaw: -1.1, lean: .05, hip: [0, 13, -2], hr: [-9.4, 10, -5], hl: [3, 9, 9], w: [.3, -.05, 1], fl: [3.6, 0, 3], fr: [-4.4, 0, -5], head: [.9, 0, 0] }, { yaw: .7, lean: .55, hip: [0, 10.8, 8], hr: [-1, 8, 13.4], hl: [9.4, 5, -6], w: [-.2, -.12, 1], fl: [4, 0, 14], fr: [-4.4, 0, -7], tr: .8, head: [-.55, .3, 0] }, { yaw: .2, lean: .26, hip: [0, 13.4, 4], hr: [-5, 6, 8], w: [.2, .1, 1], fl: [3.8, 0, 7], fr: [-4, 0, -4] }),
  parry: HERO2.sword.anims.parry, hurt: HERO2.sword.anims.hurt, smile: HERO2.sword.anims.smile };
export const dagger = { ...HERO2.sword, mats: { ...HERO2.sword.mats, ...BLOOD, aura: { e: .5, c: ['#5c060c', '#5c060c', '#80090f', '#ac1218', '#dc2424', '#ff5a48'] } }, anims,
  draw(R, p, cl, M, t, name, dir) {
    HERO2.sword.draw(R, p, cl, M, t, 'dodge', dir); // her body without a weapon
    const { chest } = rig(p), a = ik(at(chest, -5, 9.8, 0), at(chest, ...p.hr), 5.6, 5.4, dirOf(chest, -.8, -.6, -.7)); bloodBlade(R, a.end, V.norm(dirOf(chest, ...p.w)), M, chest.X); { const q = V.norm(dirOf(chest, ...p.w)); R.mark(V.add(a.end, V.mul(q, 2)), V.add(a.end, V.mul(q, 12))); }
    const w = R.w, add = [], ph = Math.floor(t * 8); for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) { const m = R.m[y * w + x]; if (m !== M.blade && m !== M.edge) continue; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j, k = Y * w + X, q = Math.hypot(i, j); if (X < 2 || Y < 2 || X > w - 3 || Y > R.h - 3 || R.m[k]) continue; if (q <= 1.01 || (q < 2.3 && (X * 7 + Y * 13 + ph * 5) % 9 === 0)) add.push([k, X, Y, q <= 1.01 ? 3 : 4]); } }
    R.part++; for (const [k, X, Y, o] of add) if (!R.m[k] || o === 3) R.put(k, X, Y, -1e6, M.aura, o, 0, 0); // a thin red line round it
  } };
