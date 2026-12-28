// The small sand whirl of the Shifting Sands cape: narrow foot, wide top, bands of sand that run round it, grains thrown out, dust at the ground. It turns once in eight pictures and looks the same from every side.
import { frame, V } from './raster.js';
import { S, C, PI, TAU, abs, hash } from './sweep.js';
import { ramp, glow } from './sellers.js';
const wide = u => 2.6 + 15 * u ** 1.45, mid = (u, t) => [S(t * TAU + u * 5) * 3.4 * u, u * 54, C(t * TAU + u * 5) * 2 * u];
export const twister = { scale: .8, view: .4, line: 6, atlas: 2048, cell: [84, 96, 42, 78], base: { t: 0 }, mats: { sand: ramp('#4a2c14', '#cf9c5a', '#ffeabc'), ochre: ramp('#3a1a0a', '#a8622a', '#eca860'), deep: ramp('#3a1c0c', '#85502a', '#bc8450'), brass: { ...glow('#b07818', '#f0c860', '#fff8d0'), e: .6 } },
  anims: { idle: { n: 8, fps: 17, loop: true, dirs: [0, 0, 0, 0, 0], fn: t => ({ t }) } },
  draw(R, p, cl, M) { const t = p.t;
    // a smooth body of sand, slice on slice. Three light bands climb round it and turn with it; the torn gaps let one look inside
    const n = 30; for (let j = 0; j < n; j++) { const u = j / (n - 1), r = wide(u); R.ell(frame(mid(u, t)), [0, 0, 0], [r, 2.3, r], M.sand, 0, (x, y, z) => { const q = (((Math.atan2(x, z) / TAU + t) * 3 - u * 2.6) % 1 + 2) % 1, h = hash(Math.round(q * 9), j >> 1); return u > .8 && q > .62 && q < .62 + (u - .8) * 1.6 ? null : q < .2 ? [M.sand, 2] : q < .42 ? [M.sand, h > .8 ? 2 : 1] : q < .7 ? [M.sand, h > .85 ? 1 : -1] : [M.ochre, h > .8 ? 1 : 0]; }, 0); }
    { const c = mid(1, t); R.ell(frame(c), [0, 1.6, 0], [wide(1) * .8, 1.2, wide(1) * .8], M.deep, 0, (x, y, z) => { const d = Math.hypot(x, z), q = (((Math.atan2(x, z) / TAU + t) * 3 + d * 1.5) % 1 + 1) % 1; return d < .3 ? -2 : q < .3 ? [M.sand, 0] : q < .55 ? [M.ochre, 0] : 0; }, 0); }
    // two loose ribbons further out
    for (let b = 0; b < 2; b++) { const P = [], w = []; for (let i = 0; i <= 18; i++) { const q = i / 18, u = .35 + b * .3 + q * .28, a = b * PI + t * TAU + q * 3.4, r = wide(u) * 1.25 + 1.5, c = mid(u, t); P.push([c[0] + S(a) * r, c[1], c[2] + C(a) * r]); w.push(.2 + 1.3 * S(q * PI)); } R.chain(P, w, M.sand, b, 0); }
    // grains on their way out, and the dust it drags over the ground
    for (let i = 0; i < 15; i++) { const u = hash(i, 5), life = (t + hash(i, 6)) % 1, a = i * 2.4 + t * TAU, r = wide(u) + 3 + life * 11, c = mid(u, t); R.ball([c[0] + S(a) * r, c[1] + life * 5, c[2] + C(a) * r], 1.25 - life * .7, i % 4 ? M.sand : M.brass, 1, .3); }
    for (let i = 0; i < 8; i++) { const life = (t + i / 8) % 1, a = i * 2.1 + t * TAU, r = 4 + life * 13, k = S(life * PI) * 2.1 + .4; R.ell(frame([S(a) * r, k * .5, C(a) * r * .8]), [0, 0, 0], [k * 1.5, k * .8, k], i % 2 ? M.sand : M.ochre, i % 3 - 1, null, 0); } } };
