// Nix as he fights in the arena: the merchant of dealer.js unchanged, with a knife out of his coat and moves of his own (those of his family in mage.js, quicker). Pixels as units, facing +z.
import { dealer } from './dealer.js';
import { mage } from './mage.js';
import { biped } from './foes.js';
import { V } from './raster.js';
const S = Math.sin, TAU = Math.PI * 2, clamp = v => Math.min(1, Math.max(0, v)), ease = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, H = dealer.base.hip[1], BODY = { hipW: 3.4, leg: [8.6, 8.6], ank: 2.2, shW: 7.4, shY: 12.4, arm: [9, 9], neck: 16.2, neckZ: 3.4 };
const cutR = t => { const u = ease(0, .45, t), v = ease(.55, 1, t); return { t: t * .3, hip: [u * 1.4, H - u * 1.6, -1 + u * 5 - v * 2], lean: .52 + u * .26, yaw: -.5 + u * 1.1, head: [0, -.42, 0], hr: [-13 + u * 17, 7 - u * 3, 4 + u * 15 - v * 5], hl: [8, 0, 5 - u * 4], fr: [-3.6, 0, -2], fl: [3.8, 0, 3 + u * 4], knife: 1 }; };
export const nix = { ...dealer, cell: [170, 150, 85, 110], base: { ...dealer.base, knife: 0 },
  anims: {
    idle: { n: 6, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, H + b * .4, -1], lean: .44 + b * .015, head: [b * .1, -.34, 0], knife: 1 }; } },
    run: { n: 8, fps: 12, loop: 1, fn: t => ({ ...mage.anims.run.fn(t), lean: .68, hr: [-9, 0, -2 - S(t * TAU) * 3], knife: 1 }) },
    tell: { n: 4, fps: 9, fn: t => { const u = ease(0, .8, t); return { hip: [0, H - u * 2.4, -1 - u * 2], lean: .5 + u * .12, yaw: -.5 * u, hr: [-7 - u * 6, 1 + u * 6, 8 - u * 4], knife: 1 }; } },
    atk: { n: 5, fps: 15, hit: .3, fn: cutR },
    atk2: { n: 5, fps: 15, hit: .3, fn: t => { const p = cutR(t), u = ease(0, .45, t); return { ...p, yaw: .5 - u * 1, hr: [6 - u * 16, 3 + u * 5, 10 + u * 8] }; } },
    hurt: mage.anims.hurt, stagger: mage.anims.stagger, die: mage.anims.die },
  draw(R, p, cl, M) { dealer.draw(R, p, cl, M); if (!p.knife) return; const h = biped(BODY, p).hr.end, d = V.norm([S(p.yaw) * .5, .25, 1]), at = k => V.add(h, [d[0] * k, d[1] * k, d[2] * k]); R.ball(h, 1.8, M.claw, 1, 1.2); R.chain([at(-1.6), at(2)], [.95], M.strap, 1, 1.6); R.chain([V.add(at(2.2), [-1.9, 0, 0]), V.add(at(2.2), [1.9, 0, 0])], [.65], M.brass, 1, 2); R.chain([at(2.6), at(7), at(11.5)], [1.25, 1.1, .2], M.iron, 2, 2); } };
