// The caster of the forest: the shape of the merchant in other colours, with moves of his own. Pixels as units, facing +z.
import { dealer } from './dealer.js';
import { V } from './raster.js';
const S = Math.sin, TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v)), ease = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, H = dealer.base.hip[1];
const glow = { e: 1, c: ['#1f78d8', '#3f9dff', '#66b8ff', '#98d6ff', '#c8f4ff', '#ffffff'] };
export const mage = {
  ...dealer, cell: [170, 150, 85, 110], base: { ...dealer.base, orb: 0 },
  mats: { ...dealer.mats, coat: ['#0b0614', '#1a0f30', '#2c1a4e', '#432a72', '#614298', '#8f6cc4'], rag: ['#070b10', '#101c24', '#1b2f3a', '#294653', '#3c6270', '#5c8894'], lining: ['#04141c', '#08283a', '#0e4058', '#165c78', '#267c98', '#48a8c0'], eye: { e: 1, c: ['#1c7cd0', '#30a0f0', '#54c0ff', '#84d8ff', '#b4ecff', '#ffffff'] }, glare: { e: 1, c: ['#06284c', '#083460', '#0c4478', '#125490', '#1a66a8', '#2a7cc0'] }, blue: glow },
  anims: {
    idle: { n: 6, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, H + b * .4, -1], head: [b * .08, -.34, 0] }; } },
    run: { n: 8, fps: 10, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, H + Math.abs(b) * .9, -1], lean: .56, roll: b * .04, fr: [-3.6, Math.max(0, b) * 3, 1 + b * 4], fl: [3.8, Math.max(0, -b) * 3, -1 - b * 4], hr: [-8, 1 + b, 8 - b * 3], hl: [7, 1 - b, 8 + b * 3] }; } },
    // both hands go up and a light gathers over them
    tell: { n: 6, fps: 7, fn: t => { const u = ease(0, .6, t); return { t: t * .4, hip: [0, H + u * 1.4, -1], lean: .44 - u * .3, head: [0, -.34 + u * .16, 0], hr: [-7 - u * 1.5, 1 + u * 19, 8 + u * 2], hl: [6 + u * 2.5, 1 + u * 19, 9 + u], orb: .2 + ease(.1, 1, t) * .8, vial: u * .5 }; } },
    // and he throws it
    atk: { n: 4, fps: 12, fn: t => { const u = ease(0, .7, t); return { hip: [0, H, -1 + u], lean: .2 + u * .5, head: [0, -.3, 0], hr: [-7, 20 - u * 9, 10 + u * 6], hl: [7, 20 - u * 9, 10 + u * 6], orb: t < .3 ? .8 : 0, vial: .5 }; } },
    hurt: { n: 2, fps: 8, fn: t => ({ hip: [0, H - 1, -2.5], lean: .12, roll: .12, head: [.25, -.1, .1] }) },
    stagger: { n: 4, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b * .5, H - 3.5, -1], lean: .8, roll: b * .08, head: [b * .1, .05, 0], hr: [-6, -4, 9], hl: [6, -4, 9] }; } },
    die: { n: 7, fps: 9, fn: t => { const u = ease(0, 1, t); return { t: t * .3, hip: [0, H - u * 12.5, -1], lean: .44 + u * .8, roll: u * .25, head: [.1, u * .3, .1], hr: [-8, -u * 6, 8 + u * 4], hl: [8, -u * 6, 8 + u * 4], blink: t > .6 ? 1 : 0 }; } },
  },
  draw(R, p, cl, M) { dealer.draw(R, p, cl, M); if (p.orb > .05) { const y = p.hip[1] + 35, r = 1.6 + p.orb * 4, o = [0, y, 13]; R.ball(o, r, M.blue, 1, 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + p.t * 9, q = r + 3.4 - p.orb; R.chain([V.add(o, [S(a) * q, S(a + 1.57) * q, 0]), V.add(o, [S(a + .5) * (q + 1.4), S(a + 2.07) * (q + 1.4), 0])], [.8, .3], M.blue, 0, 3); } } },
};
