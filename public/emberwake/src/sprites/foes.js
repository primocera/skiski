// Enemies and the boss. Units are pixels, facing +z, right hand at -x.
import { V, frame, at, sub, dirOf, ik, along, ident } from './raster.js';
const S = Math.sin, C = Math.cos, PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// two-legged rig shared by every body plan
export function biped(sp, p) {
  const hipF = frame(p.hip, p.yaw * .35, p.lean * .35, p.roll), chest = sub(hipF, [0, sp.waist || 0, 0], p.yaw * .65, p.lean * .65, 0), limbs = {};
  for (const [k, s] of [['fr', -1], ['fl', 1]]) { const a = at(hipF, s * sp.hipW, 0, 0), r = ik(a, [p[k][0], p[k][1] + sp.ank, p[k][2]], sp.leg[0], sp.leg[1], dirOf(hipF, s * (sp.bow || .15), .1, 1)); limbs[k] = { a, mid: r.mid, end: r.end, s, tip: k === 'fr' ? p.tr : p.tl }; }
  for (const [k, s] of [['hr', -1], ['hl', 1]]) { const a = at(chest, s * sp.shW, sp.shY, 0), r = ik(a, at(chest, ...p[k]), sp.arm[0], sp.arm[1], dirOf(chest, s * .9, -.5, -.6)); limbs[k] = { a, mid: r.mid, end: r.end, s }; }
  return { hipF, chest, neck: sub(chest, [0, sp.neck, sp.neckZ || 0], p.head[0], p.head[1], p.head[2]), ...limbs };
}
// walk or run cycle for any size: len stride, lift, hip height
export const gait = (o) => t => { const a = t * TAU, s = S(a), c = C(a), leg = p => { const q = (p % 1 + 1) % 1; return q < .5 ? [0, o.len * (1 - q * 4)] : [S((q - .5) * TAU) * o.lift, o.len * (-1 + (q - .5) * 4)]; }, r = leg(t), l = leg(t + .5);
  return { hip: [s * (o.sway || 0), o.hip + Math.abs(c) * o.bob, 0], yaw: s * (o.twist ?? .18), roll: -s * (o.rock || 0), lean: o.lean, fr: [-o.w, r[0], r[1]], fl: [o.w, l[0], l[1]], tr: r[0] > 1 ? .6 : 0, tl: l[0] > 1 ? .6 : 0, wind: o.wind ?? 1, t, ...(o.more ? o.more(s, c, t) : 0) }; };
const breathe = (o, f) => t => { const b = S(t * TAU); return { t, ...f(b, t) }; };
const B0 = { yaw: 0, lean: 0, roll: 0, head: [0, 0, 0], tr: 0, tl: 0, wind: 0, glow: 1, t: 0, w: [0, 1, 0], fall: 0, jaw: 0 };
const eyes = (R, F, x, y, z, r, m, o = 0) => { for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(F, s * .45, 0, .9)))[2] > .12) R.ell(F, [s * x, y, z], r, m, o, null, .6); };

// ---------------------------------------------------------------- bog imp
const IMP = { hipW: 2.6, leg: [4, 4.2], ank: 1.4, shW: 5, shY: 7, arm: [6, 6.4], neck: 8.5, neckZ: 1, bow: .7 };
const impBase = { ...B0, hip: [0, 7.6, 0], hr: [-8, 1, 4], hl: [8, 1, 4], fr: [-4, 0, 1], fl: [4, 0, 0], lean: .2 };
export const imp = {
  mats: { mud: ['#1d1426', '#35233f', '#4e3354', '#6c4867', '#8e6480', '#b58a9c'], belly: ['#3a2536', '#6b4a55', '#8f6a66', '#b58f7c', '#d3b196', '#e8cfb2'], leaf: ['#12301f', '#1f4d2a', '#32702f', '#549a38', '#86c24a', '#c2e676'], bloom: ['#6b2347', '#a83d68', '#d9638a', '#f294ad', '#ffc3cf', '#ffe4e6'], claw: ['#33261a', '#6b5632', '#9c8449', '#cbb56c', '#ead999', '#fbf2c8'], eye: { e: 1, c: ['#ff9d2e', '#ffb03a', '#ffc64f', '#ffd96b', '#ffe996', '#fff6c8'] }, mouth: ['#120a17', '#120a17', '#1a0f20', '#231428', '#231428', '#231428'] },
  base: impBase, cell: [76, 70, 38, 50], view: .42, line: 1.8,
  anims: {
    idle: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { hip: [0, 7.4 + b * .5, 0], head: [S(t * TAU + 1) * .15, 0, S(t * TAU) * .08], hr: [-8, 1 + b, 4], hl: [8, 1 - b, 4] }; } },
    run: { n: 6, fps: 12, loop: 1, fn: gait({ len: 6, lift: 5, hip: 7.6, bob: 3, w: 3.6, lean: .5, rock: .14, more: (s, c) => ({ hr: [-8, 5 + c * 3, -1 - c * 5], hl: [8, 5 - c * 3, -1 + c * 5], head: [0, -.3, 0] }) }) },
    tell: { n: 4, fps: 9, keys: [[0, {}], [.7, { hip: [0, 5.2, -3], lean: -.1, hr: [-9, 13, -2], hl: [9, 13, -2], head: [0, -.2, 0], fr: [-5, 0, 2], fl: [5, 0, -3], jaw: 1 }, 'out'], [1, { hip: [0, 4.8, -3.6], lean: -.15, hr: [-9, 14, -3], hl: [9, 14, -3], head: [0, -.2, 0], fr: [-5, 0, 2], fl: [5, 0, -3], jaw: 1 }]] },
    atk: { n: 6, fps: 15, hit: .35, keys: [[0, { hip: [0, 7, 0], hr: [-9, 13, 0], hl: [9, 13, 0], jaw: 1 }], [.2, { hip: [0, 12, 4], lean: .3, hr: [-8, 13, 4], hl: [8, 13, 4], fr: [-4, 5, -2], fl: [4, 6, -3], tr: .8, tl: .8, jaw: 1, head: [0, -.3, 0] }, 'out'], [.4, { hip: [0, 6, 8], lean: .9, hr: [-3, 3, 11], hl: [3, 3, 11], fr: [-5, 0, 8], fl: [5, 0, 4], jaw: 1, head: [0, -.5, 0] }, 'in'], [.7, { hip: [0, 5.6, 8], lean: .85, hr: [-1, 1, 10], hl: [1, 1, 10], fr: [-5, 0, 8], fl: [5, 0, 4], head: [0, -.5, 0] }], [1, { hip: [0, 7, 3] }]] },
    hurt: { n: 3, fps: 13, keys: [[0, { lean: -.3 }], [.5, { hip: [0, 7, -4], lean: -.7, hr: [-10, 8, 2], hl: [10, 8, 2], head: [.3, -.2, .3], fr: [-4, 3, 3] }, 'out'], [1, { hip: [0, 7.4, -1], lean: 0 }]] },
    stagger: { n: 6, fps: 8, loop: 1, fn: t => ({ t, hip: [S(t * TAU) * 1.4, 6.6, 0], lean: .35, roll: S(t * TAU) * .14, head: [S(t * TAU) * .5, .3, C(t * TAU) * .3], hr: [-7, -2, 4], hl: [7, -2, 4], glow: 0 }) },
    die: { n: 7, fps: 13, keys: [[0, { lean: -.4, hr: [-10, 9, 0], hl: [10, 9, 0] }], [.3, { hip: [0, 11, -5], lean: -1, hr: [-10, 9, 0], hl: [10, 9, 0], fr: [-4, 8, 3], fl: [4, 9, 2], jaw: 1 }, 'out'], [.6, { hip: [0, 4, -8], lean: -1.5, fr: [-5, 2, 0], fl: [5, 3, 0], hr: [-9, 7, 1], hl: [9, 7, 1], glow: 0 }, 'in'], [1, { hip: [0, 3.4, -8], lean: -1.55, fr: [-5, 0, 0], fl: [5, 0, 1], hr: [-9, 6, -1], hl: [9, 6, -1], glow: 0 }]] }
  },
  draw(R, p, cl, M) {
    const b = biped(IMP, p), H = b.neck;
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [2.1, 1.7, 1.5], M.mud); R.ell(frame(L.end, L.s * .4, L.tip), [0, -.5, 1.4], [2, 1.1, 3.2], M.mud, 1); }
    R.ell(b.chest, [0, 3.4, 0], [5.8, 6, 5.2], M.mud, 0, (x, y, z) => z > .5 && Math.abs(x) < .55 && y < .5 ? [M.belly, S(y * 14) > .4 ? -1 : 0] : 0);
    for (let i = 0; i < 5; i++) { const a = PI + (i - 2) * .6; R.chain([at(b.hipF, S(a) * 4.6, 1, C(a) * 4), at(b.hipF, S(a) * 6, -4 - (i % 2) * 1.4, C(a) * 6)], [1.4, .6], M.leaf, -1); }
    for (const L of [b.hr, b.hl]) { R.chain([L.a, L.mid, L.end], [1.7, 1.4, 1.9], M.mud); const d = V.norm(V.sub(L.end, L.mid)); for (const k of [-1, 0, 1]) R.chain([L.end, V.add(L.end, V.add(V.mul(d, 4.2), V.mul(b.chest.X, k * 1.7)))], [1, .5], M.claw, 1, .3); }
    // big head, wide mouth, lily pad cap with a flower
    R.ell(H, [0, 4.6, .6], [8.6, 6.4, 7], M.mud, 0, (x, y, z) => z > .3 && Math.abs(y + .42 - x * x * .35) < (p.jaw > .5 ? .24 : .1) && Math.abs(x) < .72 ? [p.jaw > .5 && Math.abs(S(x * 13)) > .75 ? M.claw : M.mouth, 1] : 0);
    for (const s of [-1, 1]) { const e = R.dir(V.norm(dirOf(H, s, .1, -.2)))[2] > -.9; if (e) R.chain([at(H, s * 7.4, 5, -.5), at(H, s * 11.5, 7.2, -2), at(H, s * 14, 6, -3.4)], [2, 1.7, .5], M.mud, 1); }
    if (p.glow > .5) eyes(R, H, 3.7, 6, 5.6, [1.9, 1.8, 1.4], M.eye); else eyes(R, H, 3.7, 6, 5.9, [1.9, .6, 1.4], M.mouth);
    for (const s of [-1, 1]) if (p.glow > .5 && R.dir(V.norm(dirOf(H, s * .45, 0, .9)))[2] > .3) R.ell(H, [s * 3.5, 5.8, 7.2], [.55, 1.2, .6], M.mouth, 0, null, .7);
    const cap = sub(H, [0, 10.2, -.4], 0, -.12, .06); R.ell(cap, [0, 0, 0], [9.4, 1.7, 8.8], M.leaf, 0, (x, y, z) => { const a = Math.atan2(x, -z); if (Math.abs(a) < .22 && x * x + z * z > .1) return null; return Math.abs(S(a * 4)) < .16 ? [0, 1] : 0; });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; R.ball(at(cap, 3 + S(a) * 1.5, 2, 1 + C(a) * 1.5), 1.25, M.bloom, i % 2, .2); } R.ball(at(cap, 3, 3, 1), .9, M.claw, 1, .4);
    R.chain([at(cap, -7, -.6, 5), at(cap, -8, -4, 6)], [.7, .5], M.leaf, 0);
  }
};

// ---------------------------------------------------------------- husk soldier: hollow armour with a cold light inside
const HUSK = { hipW: 3.6, leg: [8, 8], ank: 2.4, shW: 7.2, shY: 11.5, arm: [6.6, 6.4], neck: 14.6, waist: 1 };
const huskBase = { ...B0, hip: [0, 18, 0], lean: .1, hr: [-9, 5, 5], hl: [8, 6, 6], fr: [-4.6, 0, -2.5], fl: [4.2, 0, 2.5], w: [.1, 1, .12] };
export const husk = {
  mats: { iron: ['#151a26', '#2b3343', '#454f61', '#69758a', '#98a5b4', '#d5dfe4'], rust: ['#2b1512', '#53291e', '#7d402a', '#a65c37', '#c77f4e', '#e5ab76'], cloth: ['#1f0f1c', '#3c1a2d', '#5d263a', '#7f3645', '#a14d53', '#c0716a'], dark: ['#0a0d14', '#10141d', '#171c28', '#1f2633', '#2a3240', '#36404f'], wood: ['#1e130e', '#3a271b', '#574029', '#745838', '#92734b', '#b09164'], blade: ['#2d3546', '#5f6d82', '#8b9aac', '#bac7d1', '#e4edf0', '#ffffff'], glow: { e: 1, c: ['#3fb6c9', '#5fd0dd', '#8be6ea', '#b8f5f1', '#dcfff9', '#ffffff'] } },
  base: huskBase, cell: [130, 116, 65, 88], view: .42, line: 2.2,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 17.7 + b * .4, 0], yaw: -.15, head: [.15 + S(t * TAU + 2) * .1, .05, .05 * b], hr: [-9, 5 + b * .4, 5], hl: [8.5, 4, 4] }; } },
    run: { n: 8, fps: 11, loop: 1, fn: gait({ len: 8, lift: 6, hip: 17, bob: 1.6, w: 3.8, lean: .32, sway: .6, rock: .05, more: (s, c) => ({ hr: [-9, 5 - c, 4 - c * 2], hl: [6, 6, 7 + c * 2], w: [.35, .62, .72], head: [0, -.12, 0] }) }) },
    tell: { n: 5, fps: 9, keys: [[0, {}], [.7, { hip: [0, 16, -3], yaw: -1, lean: .02, hr: [-10, 12, -5], hl: [2, 13, 4], w: [-.35, .55, -.8], fl: [4, 0, 6], fr: [-5, 0, -5], head: [.75, 0, 0] }, 'out'], [1, { hip: [0, 15.6, -3.4], yaw: -1.1, lean: 0, hr: [-10, 12.6, -5.6], hl: [2, 13.4, 3.6], w: [-.38, .5, -.85], fl: [4, 0, 6], fr: [-5, 0, -5], head: [.8, 0, 0] }]] },
    atk: { n: 7, fps: 15, hit: .33, keys: [[0, { hip: [0, 15.6, -3], yaw: -1.1, hr: [-10, 12.6, -5.6], hl: [2, 13.4, 3.6], w: [-.38, .5, -.85], fl: [4, 0, 6], fr: [-5, 0, -5], head: [.8, 0, 0] }], [.33, { hip: [0, 15, 5], yaw: .2, lean: .4, hr: [-4, 5, 11], hl: [4, 5, 10], w: [.25, -.1, 1], fl: [4, 0, 11], fr: [-5, 0, -6], tr: .5, wind: .6 }, 'in'], [.55, { hip: [0, 14.8, 5.4], yaw: .95, lean: .4, hr: [2, 3, 11], hl: [8, 4, 5], w: [.95, -.25, .4], fl: [4, 0, 11], fr: [-5, 0, -6], tr: .5, head: [-.6, 0, 0] }, 'out'], [.8, { hip: [0, 15, 5], yaw: .95, lean: .36, hr: [2, 3, 11], hl: [8, 4, 5], w: [.95, -.3, .35], fl: [4, 0, 11], fr: [-5, 0, -5], head: [-.6, 0, 0] }], [1, { hip: [0, 17, 2], w: [.3, .9, .3] }]] },
    hurt: { n: 3, fps: 13, keys: [[0, { lean: -.15 }], [.5, { hip: [0, 16.6, -4], lean: -.5, yaw: .4, hr: [-11, 8, 3], hl: [11, 9, 2], w: [-.5, .8, .2], head: [-.2, -.3, .25], fl: [4, 2, 4] }, 'out'], [1, { hip: [0, 17.4, -1], lean: 0 }]] },
    stagger: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b, 9, 0], lean: .5 + b * .05, head: [b * .2, .35, .12], hr: [-8, 10, 7], hl: [6, -1, 7], w: [.05, 1, .05], fr: [-5, 0, -8], fl: [4.5, 0, 5], tr: 1.2, glow: .4 }; } },
    die: { n: 9, fps: 12, keys: [[0, { lean: -.4, head: [0, -.4, 0], hr: [-11, 8, 2], hl: [11, 8, 2], w: [-.4, .8, 0] }], [.3, { hip: [0, 10, 0], lean: .1, head: [0, .5, .1], hr: [-9, 3, 4], hl: [9, 0, 3], w: [-.6, .5, .5], fr: [-5, 0, -8], fl: [5, 0, -7], tr: 1.3, tl: 1.3, glow: .4 }, 'in'], [.7, { hip: [0, 6, 0], lean: 1, head: [.4, .8, .3], hr: [-12, 5, 3], hl: [12, 5, 3], w: [-.9, .1, .4], fr: [-6, 0, -9], fl: [6, 0, -9], tr: 1.4, tl: 1.4, glow: 0, fall: .7 }, 'in'], [1, { hip: [0, 3, 0], lean: 1.4, head: [.9, .6, .6], hr: [-13, 2, 3], hl: [13, 2, 2], w: [-1, 0, .3], fr: [-7, 0, -10], fl: [7, 0, -10], tr: 1.5, tl: 1.5, glow: 0, fall: 1 }]] }
  },
  sim(cl, p) { const b = biped(HUSK, p), w = -(p.wind || 0) * .9; for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.9, a = at(b.chest, x, 11, -4.2 + Math.abs(x) * .22); cl.step('k' + i, a, [6, 6, 6 + (i * 7 % 4)], dirOf(b.chest, x * .05, -1, -.25), [S((p.t + i * .13) * TAU) * .12, 0, w], { grav: .6, damp: .78, push: q => q[2] > a[2] - .5 && p.fall < .3 ? [q[0], Math.max(q[1], .5), a[2] - .5] : [q[0], Math.max(q[1], .5), q[2]] }); } },
  draw(R, p, cl, M) {
    const b = biped(HUSK, p), ch = b.chest, sag = p.fall * 3;
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [2.4, 2, 1.8], M.dark); R.chain([V.mix(L.mid, L.end, .2), L.end], [2.9, 2.5], M.iron); R.ell(ident(L.mid), [0, 0, .6], [2.7, 2.7, 2.7], M.rust, 0, null, .3); R.ell(frame(L.end, L.s * .25, L.tip), [0, -1, 1.4], [2.6, 1.7, 4], M.iron, -1); }
    if (cl.k0) { const rows = [0, 1, 2, 3].map(k => [0, 1, 2, 3, 4, 5].map(i => cl['k' + i][k])); R.sheet(rows, M.cloth); }
    // kilt plates, breastplate with a crack of light
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, f = sub(b.hipF, [S(a) * 4.8, 1, C(a) * 3.8], a, -.18); R.box(f, [0, -3.6, 0], [2.3, 3.8, .5], i % 3 === 1 ? M.rust : M.iron, i % 2 ? -1 : 0); }
    R.ell(ch, [0, 2.4, 0], [5, 4, 4], M.dark); R.ell(ch, [0, 8.4 - sag, .2], [7.4, 6.4, 5.4], M.iron, 0, (x, y, z) => { if (z > .35 && p.glow > .2 && Math.abs(x - .25 - S(y * 7) * .09) < .075 && y < .5 && y > -.7) return [M.glow, 0]; if (y < -.62) return [M.rust, 0]; return Math.abs(x) < .06 && z > .5 ? [0, 1] : (x * 3.1 + y * 5.3 + 9) % 2.3 < .22 ? [M.rust, 0] : 0; });
    for (const [k, L] of [['hr', b.hr], ['hl', b.hl]]) { R.chain([L.a, L.mid, L.end], [1.9, 1.7, 1.5], M.dark); R.chain([V.mix(L.mid, L.end, .1), V.mix(L.mid, L.end, .8)], [2.3, 2.6], M.iron); R.ball(L.end, 2.1, M.rust, 0, .2); const sh = sub(ch, [L.s * 7.6, 12.4 - sag, 0], 0, 0, -L.s * .45); R.ell(sh, [0, 0, 0], [4.3, 3.2, 4.4], k === 'hr' ? M.iron : M.rust, 0, (x, y) => y < -.35 ? [M.dark, 0] : Math.abs(y - .1) < .1 ? [0, 1] : 0); if (k === 'hr') R.chain([at(sh, -2, 2, 0), at(sh, -4, 6, 0)], [1.2, .4], M.iron, 1); }
    // notched halberd
    { const g = b.hr.end, d = V.norm(dirOf(ch, ...p.w)), f = along(g, V.add(g, d), ch.X), e = y => at(f, 0, y, 0); R.chain([e(-14), e(21)], [.85], M.wood); R.box(f, [0, 22.5, 0], [.9, 4.5, .9], M.blade, 0, .3); R.flat([at(f, .5, 21, .2), at(f, 7.5, 23.5, 0), at(f, 8.6, 19, 0), at(f, 7, 14.5, 0), at(f, .5, 17, .2)], M.blade, 0); R.flat([at(f, 7.5, 23.5, .2), at(f, 9.6, 19, .2), at(f, 7, 14.5, .2)], M.blade, 2, .3); R.flat([at(f, -.5, 20.5, 0), at(f, -5.4, 18.2, 0), at(f, -.5, 17, 0)], M.rust, 0); R.ball(e(16), 1.4, M.rust, 0); }
    // helm: tall, slit visor, broken horn
    const H = p.fall > .5 ? { ...b.neck, o: V.add(b.neck.o, V.mul([5, -1, 7], (p.fall - .5) * 2)) } : b.neck; if (p.fall > .5) H.o[1] = Math.max(1, H.o[1]);
    R.ell(H, [0, 1, 0], [3, 2.4, 3], M.dark); R.ell(H, [0, 6.4, .2], [5.9, 7.2, 6.4], M.iron, 0, (x, y, z) => { if (z > .28 && Math.abs(y - .02) < .13 && Math.abs(x) < .8) return p.glow > .2 ? [M.glow, 0] : [M.dark, 0]; if (z > .5 && Math.abs(x) < .085 && y < .02) return p.glow > .2 ? [M.glow, -1] : [M.dark, 0]; if (Math.abs(x) < .1) return [M.rust, 1]; return y < -.6 ? [0, -1] : 0; });
    R.chain([at(H, 5, 8.6, 0), at(H, 9, 10.6, -.4), at(H, 10.6, 14.6, 0)], [1.6, 1.3, .5], M.rust, 1); R.chain([at(H, -5, 8.6, 0), at(H, -8, 9.8, -.4)], [1.6, 1.2], M.rust, 0);
  }
};

// ---------------------------------------------------------------- wisp archer: a floating robe around a flame
const ARCH = { hipW: 2, leg: [3, 3], ank: 1, shW: 5.2, shY: 11, arm: [6.4, 6.4], neck: 14.4 };
const archBase = { ...B0, hip: [0, 17, 0], lean: .06, hr: [-7, 4, 5], hl: [8, 6, 6], fr: [-2, 6, 0], fl: [2, 6, 0], draw: 0 };
const flame = (R, F, c, k, m, t, n = 6) => { R.part++; for (let i = 0; i < n; i++) { const u = i / (n - 1), ph = t * TAU * 2 + i * 1.1; R.ball(at(F, c[0] + S(ph) * u * 1.6 * k, c[1] + u * 8 * k, c[2] - u * 1.6 * k), (3.6 - 3 * u) * k, m, u < .4 ? 2 : u < .7 ? 0 : -1); } };
export const archer = {
  mats: { robe: ['#10122c', '#1d2148', '#2c3264', '#434c86', '#6472aa', '#93a3cc'], line: ['#201638', '#3b2a5c', '#5c4384', '#8363ab', '#ab8bcb', '#d2b9e6'], gold: ['#3c2a14', '#6f5122', '#a37c34', '#d2a94e', '#f0d17c', '#fff0b8'], void: ['#05060f', '#070917', '#0a0d20', '#0e1229', '#131833', '#18203f'], fire: { e: 1, c: ['#2b7fe0', '#3f9df0', '#62c3fb', '#93e2ff', '#c9f6ff', '#ffffff'] }, bowm: { e: .7, c: ['#2f6fc9', '#4a94e2', '#74bdf5', '#a5e0ff', '#d5f7ff', '#ffffff'] } },
  base: archBase, cell: [100, 104, 50, 78], view: .42, line: 2,
  anims: {
    idle: { n: 8, fps: 8, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 17 + b * 1.6, 0], roll: S(t * TAU + 1) * .04, hr: [-7, 4 + b, 4], hl: [8, 5 - b, 6], head: [S(t * TAU) * .12, .06, 0] }; } },
    run: { n: 8, fps: 11, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b * .8, 16.6 + S(t * TAU * 2) * .9, 0], lean: .36, yaw: b * .1, hr: [-8, 5, -1 + b], hl: [8, 5, 5 - b], head: [0, -.2, 0], wind: 1 }; } },
    tell: { n: 6, fps: 9, keys: [[0, {}], [.4, { yaw: -1, hl: [10, 10.5, 4], hr: [2, 10, 6], draw: .1, head: [.9, 0, 0] }, 'out'], [.85, { yaw: -1.2, lean: -.05, hip: [0, 18, -1.5], hl: [12, 11, 2.5], hr: [-6, 11, 3], draw: 1, head: [1.1, 0, 0] }, 'out'], [1, { yaw: -1.2, lean: -.06, hip: [0, 18.4, -1.8], hl: [12, 11, 2.5], hr: [-6.4, 11, 3], draw: 1, head: [1.1, 0, 0] }]] },
    atk: { n: 5, fps: 13, hit: .1, keys: [[0, { yaw: -1.2, hip: [0, 18, -1.5], hl: [12, 11, 2.5], hr: [-6, 11, 3], draw: 1, head: [1.1, 0, 0] }], [.25, { yaw: -1.3, lean: -.2, hip: [0, 18, -4], hl: [12, 13, 2.5], hr: [-11, 13, -2], draw: 0, head: [1.2, 0, 0], wind: -.6 }, 'out'], [.6, { yaw: -1.2, lean: -.1, hip: [0, 17, -2.4], hl: [12, 11, 2.5], hr: [-10, 9, 0], head: [1.1, 0, 0] }], [1, { yaw: -.3 }]] },
    hurt: { n: 3, fps: 13, keys: [[0, { lean: -.2 }], [.5, { hip: [0, 18, -5], lean: -.6, roll: .2, hr: [-10, 12, 2], hl: [11, 12, 2], head: [.2, -.3, .2], wind: -.7 }, 'out'], [1, { hip: [0, 17, -2] }]] },
    stagger: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b, 9 + b * .6, 0], lean: .55, roll: b * .08, head: [b * .2, .4, 0], hr: [-7, -1, 5], hl: [7, -1, 5], glow: .5 }; } },
    die: { n: 9, fps: 13, keys: [[0, { lean: -.4, hip: [0, 18, -2], hr: [-10, 14, 0], hl: [10, 14, 0], head: [0, -.4, 0], glow: 1.5 }], [.35, { hip: [0, 14, -2], lean: -.2, hr: [-9, 10, 3], hl: [9, 10, 3], glow: .6, fall: .3 }], [.75, { hip: [0, 6, 0], lean: .5, hr: [-9, 0, 4], hl: [9, 0, 4], head: [0, .7, .2], glow: 0, fall: .8 }, 'in'], [1, { hip: [0, 1.5, 0], lean: .8, hr: [-10, -1, 4], hl: [10, -1, 4], head: [.2, .9, .4], glow: 0, fall: 1 }]] }
  },
  sim(cl, p) { const b = biped(ARCH, p); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, sx = S(a), sz = C(a), an = at(b.hipF, sx * 4.4, 0, sz * 3.6); cl.step('r' + i, an, [5, 5, 3.6 + (i * 5 % 4)], dirOf(b.hipF, sx * .5, -1, sz * .45), [sx * .16 + S((p.t + i * .21) * TAU) * .12, 0, sz * .14 - p.wind * .8], { grav: .32, damp: .8, stiff: .1, push: q => [q[0], Math.max(q[1], .4), q[2]] }); } },
  draw(R, p, cl, M) {
    const b = biped(ARCH, p), ch = b.chest, H = b.neck;
    if (cl.r0) { const idx = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]; R.sheet([0, 1, 2, 3].map(k => idx.map(i => cl['r' + i][k])), M.robe, 0, M.line); }
    if (p.glow > .2 && p.fall < .5) flame(R, ident([p.hip[0], Math.max(2, p.hip[1] - 13), p.hip[2]]), [0, 0, 0], .55 * Math.min(1, p.glow), M.fire, p.t);
    R.ell(ch, [0, 5.6, 0], [5.4, 7.6, 4.2], M.robe, 0, (x, y, z) => z > .3 && Math.abs(x) < .16 ? [M.line, 1] : Math.abs(y + .72) < .12 ? [M.gold, 0] : 0);
    for (const L of [b.hr, b.hl]) { R.chain([L.a, L.mid, V.mix(L.mid, L.end, .8)], [2.3, 2.1, 3], M.robe); R.chain([V.mix(L.mid, L.end, .72), V.mix(L.mid, L.end, .84)], [3.1], M.line, 1); R.ball(L.end, 1.5, p.glow > .2 ? M.fire : M.void, 1, .4); }
    R.ell(ch, [0, 11.4, 0], [6.4, 2.9, 5], M.line, 0, (x, y) => y < -.2 ? [0, -1] : 0);
    // hood with a flame for a face
    R.ell(H, [0, 5.8, .4], [5.2, 5.6, 5], M.void); if (p.glow > .2) { R.part++; const F2 = sub(H, [0, 3.6, 5.2]); flame(R, F2, [0, 0, 0], .84, M.fire, p.t + .3, 6); for (const s of [-1, 1]) if (R.dir(V.norm(dirOf(H, s * .4, 0, .9)))[2] > .1) R.ell(H, [s * 1.7, 5.2, 8], [.7, 1.2, .8], M.void, 0, null, 1.5); }
    R.ell(H, [0, 6.6, -.8], [7.2, 7.6, 7.2], M.robe, 0, (x, y, z) => { const q = x * x * 1.5 + (y + .1) * (y + .1) * 1.15; if (z > .1 && q < .56) return null; return z > 0 && q < .76 ? [M.line, 1] : 0; }); R.chain([at(H, 0, 12.6, -2.4), at(H, 0, 15.4, -5.6), at(H, S(p.t * TAU) * 1.2, 14.6, -9.4)], [3.4, 2.1, .7], M.robe);
    // bow of light, held in the left hand
    { const g = b.hl.end, aim = p.draw > .05 || p.yaw < -.9 ? [0, 0, 1] : V.norm(dirOf(ch, .4, -.3, .8)), up = V.norm(p.yaw < -.9 ? [.15, 1, 0] : dirOf(ch, .5, .8, .2)), tip = s => V.add(V.add(g, V.mul(up, s * 11)), V.mul(aim, -4.5 - p.draw * 2)); if (p.glow > .2) { for (const s of [1, -1]) R.chain([g, V.add(V.add(g, V.mul(up, s * 6)), V.mul(aim, .8)), tip(s)], [1.1, 1, .4], M.bowm, 0, .5); const m = p.draw > .15 ? b.hr.end : V.mix(tip(1), tip(-1), .5); R.chain([tip(1), m, tip(-1)], [.3], M.fire, 1); if (p.draw > .15) { const n = V.add(m, V.mul(aim, 17)); R.chain([m, n], [.5, .6], M.fire, 1, .8); R.ball(n, 1.5, M.fire, 2, 1); } } }
  }
};

// ---------------------------------------------------------------- shell brute
const BRU = { hipW: 7, leg: [8, 7.5], ank: 3, shW: 13, shY: 15, arm: [11, 11], neck: 15, neckZ: 9, bow: .5 };
const bruBase = { ...B0, hip: [0, 16, 0], lean: .35, hr: [-17, -1, 9], hl: [17, -1, 9], fr: [-8, 0, 1], fl: [8, 0, -1] };
export const brute = {
  mats: { hide: ['#1c1f16', '#363a22', '#52562f', '#757a43', '#9ea362', '#c9cc8e'], belly: ['#3e3223', '#6e5b3a', '#988256', '#c0ab78', '#dccb9c', '#f0e6c4'], shell: ['#1e1822', '#3a2e3b', '#5a4650', '#816668', '#ab8b82', '#d6b9a5'], ridge: ['#3b1f1a', '#6b3527', '#9a5235', '#c4774b', '#e2a271', '#f6cda2'], moss: ['#142a18', '#24481f', '#3b6a28', '#5c9138', '#8ab956', '#bddd86'], rock: ['#1a2028', '#333d47', '#515e68', '#76858d', '#a1b0b3', '#d0dbd8'], eye: { e: 1, c: ['#e8641e', '#ff8a2c', '#ffae48', '#ffd06d', '#ffe9a6', '#fffbe0'] }, mouth: ['#150c0c', '#150c0c', '#241313', '#341b1a', '#341b1a', '#341b1a'], tusk: ['#4d3f2c', '#8e7b58', '#bfae85', '#e2d6b2', '#f7f0d8', '#ffffff'] },
  base: bruBase, cell: [156, 132, 78, 96], view: .42, line: 2.8,
  anims: {
    idle: { n: 6, fps: 5, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 15.6 + b * .6, 0], hr: [-17, -1 + b * .8, 9], hl: [17, -1 + b * .8, 9], head: [S(t * TAU + 1) * .14, b * .05, 0] }; } },
    run: { n: 8, fps: 10, loop: 1, fn: gait({ len: 8, lift: 6, hip: 15.4, bob: 2, w: 7.6, lean: .5, sway: 2, rock: .1, twist: .24, more: (s, c) => ({ hr: [-17, 1 + Math.max(0, c) * 4, 8 - c * 6], hl: [17, 1 + Math.max(0, -c) * 4, 8 + c * 6], head: [0, -.2, 0] }) }) },
    tell: { n: 6, fps: 8, keys: [[0, {}], [.7, { hip: [0, 17, -4], lean: -.2, hr: [-9, 32, 2], hl: [9, 32, 2], head: [0, -.2, 0], fr: [-9, 0, 3], fl: [9, 0, -5], jaw: 1 }, 'out'], [1, { hip: [0, 17.6, -5], lean: -.3, hr: [-8, 33, 0], hl: [8, 33, 0], head: [0, -.2, 0], fr: [-9, 0, 3], fl: [9, 0, -5], jaw: 1 }]] },
    atk: { n: 7, fps: 13, hit: .32, keys: [[0, { hip: [0, 17.6, -5], lean: -.3, hr: [-8, 33, 0], hl: [8, 33, 0], fr: [-9, 0, 3], fl: [9, 0, -5], jaw: 1 }], [.32, { hip: [0, 11, 6], lean: .85, hr: [-6, 1, 20], hl: [6, 1, 20], fr: [-9, 0, 6], fl: [9, 0, -5], head: [0, -.4, 0], jaw: 1 }, 'in'], [.45, { hip: [0, 12, 6], lean: .8, hr: [-6, 2, 20], hl: [6, 2, 20], fr: [-9, 0, 6], fl: [9, 0, -5], head: [0, -.4, 0], jaw: 1 }], [.75, { hip: [0, 11, 6], lean: .85, hr: [-6, 1, 20], hl: [6, 1, 20], fr: [-9, 0, 6], fl: [9, 0, -5], head: [0, -.35, 0] }], [1, { hip: [0, 14.6, 2], lean: .45 }]] },
    hurt: { n: 3, fps: 12, keys: [[0, {}], [.5, { hip: [0, 15.4, -3], lean: .1, yaw: .25, hr: [-18, 6, 8], hl: [18, 6, 8], head: [.2, -.2, .15], jaw: 1 }, 'out'], [1, { hip: [0, 15.6, -1], lean: .3 }]] },
    stagger: { n: 6, fps: 7, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b * 1.2, 10, 0], lean: .7 + b * .04, roll: b * .05, hr: [-15, 0, 12], hl: [15, 0, 12], head: [b * .25, .35, b * .1], fr: [-9, 0, -7], fl: [9, 0, 4], tr: 1, jaw: 1, glow: .4 }; } },
    die: { n: 9, fps: 11, keys: [[0, { lean: -.1, hr: [-18, 10, 6], hl: [18, 10, 6], jaw: 1, head: [0, -.5, 0] }], [.35, { hip: [2, 16, -2], lean: -.3, roll: .25, hr: [-18, 14, 2], hl: [17, 10, 4], jaw: 1, head: [0, -.5, .2] }], [.75, { hip: [0, 9, -4], lean: 1.1, roll: 0, hr: [-18, 4, 6], hl: [18, 4, 6], head: [.2, .2, .2], fr: [-10, 0, -10], fl: [10, 0, -8], tr: 1.4, tl: 1.4, glow: 0 }, 'in'], [1, { hip: [0, 6, -4], lean: 1.35, hr: [-19, 1, 5], hl: [19, 1, 5], head: [.3, -.1, .2], fr: [-10, 0, -11], fl: [10, 0, -9], tr: 1.5, tl: 1.5, glow: 0 }]] }
  },
  draw(R, p, cl, M) {
    const b = biped(BRU, p), ch = b.chest, H = b.neck;
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [5.6, 4.8, 4.2], M.hide); const f = frame(L.end, L.s * .3, L.tip); R.ell(f, [0, -1.4, 1.6], [4.6, 2.6, 5.4], M.hide, 0); for (const k of [-1, 0, 1]) R.ball(at(f, k * 2.8, -2.4, 6), 1.3, M.tusk, 0, .2); }
    R.ell(b.hipF, [0, 2, 0], [10, 7.5, 8.4], M.hide, -1); R.ell(ch, [0, 9, 1.5], [12.4, 11, 9.6], M.hide, 0, (x, y, z) => z > .42 && Math.abs(x) < .6 && y < .45 ? [M.belly, S(y * 11) > .55 ? -1 : 0] : 0);
    // spiral shell on the back, with moss
    const sh = sub(ch, [0, 11, -7], 0, -.25); R.ell(sh, [0, 0, 0], [15, 14.6, 11.5], M.shell, 0, (x, y, z) => { if (z > .55) return null; const r = Math.hypot(x, y), a = Math.atan2(y, x), q = ((r * 3.1 - a / TAU) % 1 + 1) % 1; if (y > .5 && S(x * 11) + S(x * 23) * .5 > y * -1.6 + .7) return [M.moss, q < .2 ? -1 : 0]; return q < .16 ? [0, -2] : q > .82 ? [M.ridge, 1] : 0; });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; R.chain([at(sh, S(a) * 13.6, C(a) * 13.2, 1), at(sh, S(a) * 18.4, C(a) * 18, -1)], [2.2, .6], M.ridge, 0); }
    // arms with stone fists
    for (const L of [b.hr, b.hl]) { R.ell(ident(L.a), [0, 0, 0], [6.6, 6, 6.4], M.hide, 0); R.chain([L.a, L.mid, L.end], [5, 4.6, 5], M.hide); const f = along(L.mid, L.end, ch.Z); const e = { ...f, o: L.end }; R.ell(e, [0, .6, 0], [6.4, 6, 6.2], M.rock, 0, (x, y, z) => S(x * 5 + y * 4) * S(z * 6 - y * 3) > .5 ? [0, -1] : 0); for (const [x, y, z] of [[-3, 5, 2], [2.4, 5.6, 2.4], [0, 5, -3], [4.4, 3, -1.4]]) R.ball(at(e, x, y, z), 1.9, M.rock, 1, .4); R.chain([at(e, -5, -3.4, 0), at(e, 0, -3.6, 5), at(e, 5, -3.4, 0)], [1.4], M.moss, 0, .4); }
    // low head, jutting jaw
    R.ell(H, [0, .6, 2], [7.4, 6.4, 7.4], M.hide, 0, (x, y, z) => y > .55 ? [0, 1] : 0); R.ell(sub(H, [0, -2.4, 4.4], 0, p.jaw * .35), [0, 0, 0], [6.8, 3.2, 6], M.belly, 0, (x, y, z) => y > .45 && z > 0 ? [M.mouth, 0] : 0, .4);
    for (const s of [-1, 1]) { if (R.dir(V.norm(dirOf(H, s * .5, 0, .85)))[2] > -.1) R.chain([at(H, s * 4.4, -1.8 - p.jaw, 9), at(H, s * 5.4, 2.6 - p.jaw, 10.6)], [1.3, .5], M.tusk, 1, .4); R.chain([at(H, s * 1.4, 4.4, 8), at(H, s * 5.6, 5.4, 6)], [1.5, 1.3], M.hide, 1, .6); }
    eyes(R, H, 3.4, 2.6, 8, [1.5, 1.1, 1.2], p.glow > .3 ? M.eye : M.mouth);
  }
};

// ---------------------------------------------------------------- the Cinder Warden: a walking lantern of iron with a stolen fire inside
const BOSS = { hipW: 10, leg: [18, 17], ank: 6, shW: 25, shY: 34, arm: [20, 20], neck: 43, bow: .25, waist: 2 };
const bossBase = { ...B0, hip: [0, 37, 0], lean: .12, hr: [-27, 4, 14], hl: [28, 6, 10], fr: [-14, 0, -4], fl: [13, 0, 4], w: [-.15, -.85, .5], two: 0 };
const HB = { hip: [0, 32, -6], fr: [-15, 0, -12], fl: [14, 0, 10] };
export const boss = {
  mats: {
    iron: ['#0d0d14', '#1f1f2b', '#343543', '#525566', '#7c8192', '#b9bfca'], black: ['#08080c', '#0f0f16', '#181822', '#23242f', '#31333f', '#434652'], brass: ['#33190c', '#633312', '#96551c', '#c8812c', '#eab04c', '#ffe08e'], cloak: ['#120d14', '#241921', '#3a272c', '#543739', '#714b48', '#8f665b'], hem: { e: .8, c: ['#5a1a10', '#a2300f', '#e0561a', '#ff8a2e', '#ffb951', '#ffe08e'] }, bone: ['#3a2f2a', '#6e5d50', '#a08c74', '#cdb999', '#ebdcc0', '#fff8e6'],
    core: { e: 1, c: ['#c92f10', '#ee5a18', '#ff8a28', '#ffba42', '#ffe27c', '#fffbe0'] }, crack: { e: .95, c: ['#a62a10', '#d8481a', '#ff7424', '#ffa43c', '#ffd268', '#fff2b8'] }, wax: ['#5b4a3a', '#a08b6c', '#cbb68f', '#ead9b4', '#fbf1d6', '#ffffff']
  },
  base: bossBase, cell: [270, 220, 135, 162], view: .42, line: 3.4, atlas: 2048,
  anims: {
    idle: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [0, 36.6 + b * .8, 0], yaw: -.12, hr: [-28, 4 + b, 12], hl: [28, 5 + b, 11], head: [.12 + S(t * TAU + 1) * .08, .08, b * .03], w: [-.12, -.9, .42] }; } },
    run: { n: 8, fps: 8, loop: 1, fn: gait({ len: 15, lift: 11, hip: 34.5, bob: 3, w: 12.5, lean: .3, sway: 2.4, rock: .05, twist: .2, wind: .55, more: (s, c) => ({ hr: [-28, 8 - c * 2, 4 - c * 6], hl: [28, 8 + c * 2, 8 + c * 9], w: [-.3, .1, -.95], head: [0, -.05, 0] }) }) },
    tell: { n: 5, fps: 8, keys: [[0, {}], [.75, { ...HB, yaw: -1.05, lean: .1, hr: [-30, 20, -10], hl: [6, 22, 22], w: [-.8, .3, -.6], head: [.8, 0, 0], glow: 1.3 }, 'out'], [1, { ...HB, hip: [0, 31, -7], yaw: -1.15, lean: .08, hr: [-31, 21, -12], hl: [6, 22, 22], w: [-.8, .3, -.65], head: [.9, 0, 0], glow: 1.4 }]] },
    atk: { n: 7, fps: 14, hit: .34, keys: [[0, { ...HB, yaw: -1.15, lean: .08, hr: [-31, 21, -12], hl: [6, 22, 22], w: [-.8, .3, -.65], head: [.9, 0, 0] }], [.34, { hip: [0, 31, 6], yaw: .1, lean: .4, hr: [-14, 9, 32], hl: [28, 14, -6], w: [-.1, -.3, 1], fr: [-15, 0, -14], fl: [14, 0, 17], tr: .4, wind: .6 }, 'in'], [.5, { hip: [0, 30.6, 7], yaw: 1, lean: .42, hr: [2, 8, 34], hl: [30, 16, -8], w: [.95, -.2, .3], fr: [-15, 0, -14], fl: [14, 0, 17], tr: .4, head: [-.6, 0, 0], wind: .4 }, 'out'], [.78, { hip: [0, 30.6, 7], yaw: 1.08, lean: .4, hr: [3, 7, 33], hl: [30, 14, -8], w: [.98, -.25, .15], fr: [-15, 0, -14], fl: [14, 0, 17], tr: .3, head: [-.65, 0, 0] }], [1, { hip: [0, 35, 2], yaw: .3, hr: [-18, 5, 24], w: [.2, -.8, .5] }]] },
    tell2: { n: 5, fps: 8, keys: [[0, {}], [.7, { hip: [0, 38, -7], lean: -.3, hr: [-9, 56, -4], hl: [9, 54, -2], w: [0, .4, -1], head: [0, -.05, 0], fr: [-15, 0, 4], fl: [15, 0, -10], glow: 1.4, two: 1 }, 'out'], [1, { hip: [0, 39, -8], lean: -.38, hr: [-8, 57, -7], hl: [8, 55, -5], w: [0, .25, -1], head: [0, 0, 0], fr: [-15, 0, 4], fl: [15, 0, -10], glow: 1.6, two: 1 }]] },
    atk2: { n: 8, fps: 14, hit: .3, keys: [[0, { hip: [0, 39, -8], lean: -.38, hr: [-8, 57, -7], hl: [8, 55, -5], w: [0, .25, -1], fr: [-15, 0, 4], fl: [15, 0, -10], two: 1 }], [.3, { hip: [0, 25, 10], lean: .78, hr: [-6, 14, 37], hl: [6, 15, 35], w: [0, -.35, 1], head: [0, -.45, 0], fr: [-16, 0, 14], fl: [16, 0, -13], tl: .6, two: 1, wind: .8 }, 'in'], [.42, { hip: [0, 27, 10], lean: .72, hr: [-6, 16, 37], hl: [6, 17, 35], w: [0, -.35, 1], head: [0, -.4, 0], fr: [-16, 0, 14], fl: [16, 0, -13], tl: .6, two: 1 }], [.78, { hip: [0, 25, 10], lean: .78, hr: [-6, 14, 37], hl: [6, 15, 35], w: [0, -.35, 1], head: [0, -.4, 0], fr: [-16, 0, 14], fl: [16, 0, -13], tl: .6, two: 1 }], [1, { hip: [0, 33, 4], lean: .3, hr: [-18, 6, 26], hl: [20, 8, 20], w: [0, -.6, .8] }]] },
    tell3: { n: 5, fps: 9, keys: [[0, {}], [.6, { hip: [0, 26, -8], lean: .62, hr: [-30, 12, -8], hl: [12, 8, 30], w: [-.3, .1, -1], head: [0, -.45, 0], fr: [-16, 0, -20], fl: [14, 0, 10], tr: .6, glow: 1.4 }, 'out'], [.8, { hip: [0, 25, -10], lean: .66, hr: [-30, 12, -8], hl: [12, 8, 30], w: [-.3, .1, -1], head: [0, -.5, 0], fr: [-16, 0, -24], fl: [14, 0, 10], tr: .8, glow: 1.5 }], [1, { hip: [0, 25, -11], lean: .66, hr: [-30, 13, -9], hl: [12, 8, 30], w: [-.3, .1, -1], head: [0, -.5, 0], fr: [-16, 0, -20], fl: [14, 0, 10], tr: .6, glow: 1.6 }]] },
    atk3: { n: 6, fps: 13, loop: 1, hit: .2, fn: gait({ len: 22, lift: 12, hip: 30, bob: 3, w: 13, lean: .62, twist: .16, wind: 1.1, more: (s, c) => ({ hr: [-30, 14 + c, -10], hl: [14, 10 - c, 30], w: [-.25, .05, -1], head: [0, -.45, 0], glow: 1.5 }) }) },
    roar: { n: 6, fps: 9, keys: [[0, { hip: [0, 32, -2], lean: .5, hr: [-14, 4, 24], hl: [14, 4, 24], head: [0, .3, 0] }], [.35, { hip: [0, 39, 0], lean: -.35, hr: [-38, 26, 2], hl: [38, 28, 2], w: [-.9, .4, 0], head: [0, -.35, 0], jaw: 1, glow: 1.8 }, 'out'], [.8, { hip: [0, 39.6, 0], lean: -.38, hr: [-39, 27, 1], hl: [39, 29, 1], w: [-.9, .45, 0], head: [.06, -.38, 0], jaw: 1, glow: 1.8 }], [1, {}]] },
    hurt: { n: 3, fps: 12, keys: [[0, {}], [.5, { hip: [0, 36, -4], lean: -.14, yaw: .22, hr: [-30, 10, 12], hl: [30, 14, 8], head: [.2, -.25, .12], jaw: 1 }, 'out'], [1, { hip: [0, 36.4, -1] }]] },
    stagger: { n: 6, fps: 6, loop: 1, fn: t => { const b = S(t * TAU); return { t, hip: [b, 21, 0], lean: .5 + b * .03, hr: [-22, 18, 24], hl: [22, 0, 24], w: [0, -1, .05], head: [b * .12, .4, .08], fr: [-15, 0, -18], fl: [14, 0, 14], tr: 1.2, glow: .6 + b * .15, jaw: 1 }; } },
    die: { n: 10, fps: 9, keys: [[0, { lean: -.3, hr: [-36, 24, 4], hl: [36, 24, 4], w: [-.8, .4, .2], head: [0, -.5, 0], jaw: 1, glow: 1.8 }], [.25, { hip: [2, 37, -2], lean: -.36, roll: .08, hr: [-37, 27, 2], hl: [36, 26, 2], w: [-.9, .4, 0], head: [.1, -.5, .1], jaw: 1, glow: 2 }], [.5, { hip: [0, 20, 0], lean: .3, hr: [-28, 6, 16], hl: [28, 4, 14], w: [-.6, -.5, .6], head: [0, .5, 0], fr: [-15, 0, -18], fl: [15, 0, -16], tr: 1.3, tl: 1.3, glow: 1, fall: .1 }, 'in'], [.65, { hip: [0, 20, 0], lean: .36, hr: [-28, 4, 16], hl: [28, 2, 14], w: [-.7, -.5, .5], head: [0, .6, .05], fr: [-15, 0, -18], fl: [15, 0, -16], tr: 1.3, tl: 1.3, glow: .7, fall: .2 }], [.9, { hip: [0, 10, 6], lean: 1.25, hr: [-36, 14, 6], hl: [36, 12, 6], w: [-.9, .1, .3], head: [.35, .1, .2], fr: [-16, 0, -22], fl: [16, 0, -20], tr: 1.5, tl: 1.5, glow: .25, fall: 1 }, 'in'], [1, { hip: [0, 9, 6], lean: 1.3, hr: [-37, 12, 5], hl: [37, 10, 5], w: [-.95, 0, .3], head: [.4, .1, .25], fr: [-16, 0, -22], fl: [16, 0, -20], tr: 1.5, tl: 1.5, glow: 0, fall: 1 }]] }
  },
  sim(cl, p) {
    const b = biped(BOSS, p), w = -(p.wind || 0) * 1.5; for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 6.4, a = at(b.chest, x, 35 - Math.abs(x) * .16, -13 + Math.abs(x) * .2); cl.step('k' + i, a, [15, 15, 13 + (i * 7 % 5) * 2.4], dirOf(b.chest, x * .012, -1, -.3), [S((p.t + i * .13) * TAU) * .25, 0, w], { grav: 1.3, damp: .8, push: q => [q[0], Math.max(q[1], .6), p.fall < .5 ? Math.min(q[2], a[2] - 1.5) : q[2]] }); }
    for (const s of [-1, 1]) { const a = at(b.hipF, s * 15, 3, 6); cl.step('ch' + s, a, [4, 4, 4, 4], [s * .1, -1, .1], [0, 0, w * .4], { grav: 1.4, damp: .88, push: q => [q[0], Math.max(q[1], .6), q[2]] }); }
  },
  draw(R, p, cl, M, t, name) {
    const b = biped(BOSS, p), ch = b.chest, H = b.neck, g = p.glow, hot = g > .15;
    const crackle = (x, y, z) => hot && Math.abs(S(x * 3.6 + y * 2 + z) + S(y * 4.4 - z * 3) * .8) < .13 * Math.min(g, 1.5) && S(x * 2.3 - y * 3.1 + 1) > -.2 ? [M.crack, 0] : 0;
    // cloak of ash with a burning hem
    if (cl.k0) R.sheet([0, 1, 2, 3].map(k => [0, 1, 2, 3, 4, 5, 6, 7].map(i => cl['k' + i][k])), M.cloak, 0); if (cl.k0 && hot) for (let i = 0; i < 7; i++) R.chain([cl['k' + i][3], cl['k' + (i + 1)][3]], [1.1, .8], M.hem, (i + Math.floor(p.t * 12)) % 3 - 1, .3);
    // legs: pillars with greaves
    for (const L of [b.fr, b.fl]) { R.chain([L.a, L.mid, L.end], [7.4, 6, 5.4], M.black); const f = along(L.mid, L.end, [0, 0, 1]); R.ell(f, [0, 9, 0], [7.4, 9.4, 7.2], M.iron, 0, crackle); R.ell(ident(L.mid), [0, 1, 2.4], [5.6, 5.6, 5], M.brass, 0, (x, y, z) => Math.abs(x) + Math.abs(y) < .35 && z > .5 && hot ? [M.crack, 1] : 0, .6); const ft = frame(L.end, L.s * .22, L.tip); R.box(ft, [0, -3, 3], [6.4, 3.2, 9.6], M.iron, 0, .8); R.box(ft, [0, -2.2, 10.6], [5, 2.6, 2.4], M.brass, 0, .7); }
    // skirt of hanging plates
    R.ell(b.hipF, [0, 1, 0], [15, 6, 12], M.black); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .1, f = sub(b.hipF, [S(a) * 14.4, 3, C(a) * 11.4], a, -.2); R.box(f, [0, -8, 0], [4.8, 8.6 + (i % 2) * 1.8, .9], M.iron, i % 2 ? -1 : 0, .9); R.box(f, [0, -15.4 - (i % 2) * 1.8, .2], [4.9, 1.3, 1.1], M.brass, 0); }
    for (const s of [-1, 1]) if (cl['ch' + s]) { const c = cl['ch' + s]; R.part++; for (let k = 0; k < 4; k++) for (const q of [.2, .7]) R.ball(V.mix(c[k], c[k + 1], q), 1.3, M.brass, q > .5 ? 1 : -1, .4); R.ball(c[4], 2.2, M.iron, 1, .4); }
    // the cage: fire, bars, rings
    const cage = y => 17.4 * Math.sqrt(Math.max(0, 1 - ((y - 18) / 24) ** 2)); if (hot) {
      R.ell(ch, [0, 17, 0], [13.6, 15.4, 11.6], M.core, 0, (x, y, z) => { const n = S(x * 5 + p.t * TAU) + S(y * 6 - p.t * TAU * 2 + x * 3) + S(z * 4 + y * 3), v = n * .55 - y * 1.3 + (g - 1) * 1.6; return [v > 1.1 ? 0 : v > -.3 ? 0 : 0, v > 1.2 ? 2 : v > .2 ? 1 : v > -.7 ? 0 : -1]; });
      for (const [x, k, q] of [[-5, 1, 0], [4, 1.2, .3], [0, 1.4, .6], [8, .7, .8], [-9, .7, .5]]) flame(R, ch, [x, 24, 2], k * 1.1, M.core, p.t + q, 6);
    } else R.ell(ch, [0, 17, 0], [12.6, 14, 10.6], M.black);
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, pts = []; for (let k = 0; k <= 6; k++) { const y = 1 + k * 5.6, r = Math.max(cage(y), 6); pts.push(at(ch, S(a) * r, y, C(a) * r * .84)); } R.chain(pts, [1.5], M.iron, 1); }
    for (const [y, r, m, th] of [[2, 15, M.brass, 2.4], [17, 18.2, M.iron, 1.9], [32, 16, M.brass, 2.6]]) { const pts = []; for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU; pts.push(at(ch, S(a) * r, y, C(a) * r * .84)); } R.chain(pts, [th], m, 0); }
    R.ell(ch, [0, 35, -1], [21, 6.4, 14], M.iron, 0, (x, y, z) => crackle(x * 2, y, z * 2) || (y < -.3 ? [0, -1] : 0));
    // arms
    for (const [k, L] of [['hr', b.hr], ['hl', b.hl]]) {
      R.chain([L.a, L.mid, L.end], [6, 5.4, 4.8], M.black); const f = along(L.mid, L.end, ch.Z); R.ell(f, [0, 10, 0], [7.4, 10, 7.4], M.iron, 0, crackle); R.chain([at(f, 0, 17.4, 0), at(f, 0, 19, 0)], [6.4], M.brass, 0, .2);
      const pd = sub(ch, [L.s * 25, 37, 0], 0, 0, -L.s * .4); R.ell(pd, [0, 0, 0], [12, 9, 12.4], M.iron, 0, (x, y, z) => y < -.4 ? [M.black, 0] : Math.abs(y + .28) < .12 ? [M.brass, 0] : crackle(x, y, z)); for (const [x, z, h] of k === 'hr' ? [[-3, 0, 12], [-8, 3, 8], [-7, -5, 9]] : [[3, 0, 9], [8, 2, 6]]) R.chain([at(pd, x, 6.5, z), at(pd, x * 1.7, 6.5 + h, z * 1.3)], [2.9, .6], M.bone, 0);
      const e = { ...f, o: L.end }; R.ell(e, [0, 1, 0], [5.8, 6, 5.6], M.iron, 1); if (k === 'hl' && !p.two) for (const q of [-1.2, -.4, .4, 1.2]) R.chain([at(e, q * 3.6, 4, 1), at(e, q * 4.4, 9, 2), at(e, q * 3.4, 12, 5)], [2, 1.7, .8], M.black, 2, .3);
    }
    // hammer: a cracked bell on a pole
    { const gp = b.hr.end, d = V.norm(dirOf(ch, ...p.w)), f = along(gp, V.add(gp, d), ch.X), e = y => at(f, 0, y, 0), q = sub(f, [0, 33, 0], 0, 0, PI / 2); R.chain([e(-14), e(36)], [1.9], M.black, 2); for (const y of [-14, 4, 22]) R.ball(e(y), 2.7, M.brass, 0, .2); R.ell(q, [0, -1, 0], [10.5, 9.4, 10.5], M.brass, 0, (x, y, z) => y < -.62 ? null : crackle(x * 1.4, y * 1.4, z * 1.4) || (Math.abs(y - .3) < .08 ? [0, -2] : 0)); { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; pts.push(at(q, S(a) * 11.6, -7, C(a) * 11.6)); } R.chain(pts, [2.2], M.brass, 1); } R.ell(q, [0, -6.6, 0], [10, 2, 10], hot ? M.core : M.black, 0); R.box(q, [0, 11, 0], [7, 5, 7], M.iron, 0, .8); R.box(q, [0, 17, 0], [5, 2, 5], M.brass, 0, .7); }
    // head: skull of iron under a crown of candles
    R.chain([at(ch, 0, 38, 0), at(H, 0, 3, 1)], [6, 5], M.black); R.ell(H, [0, 8, 2], [9, 9.6, 9.6], M.iron, 0, (x, y, z) => { if (z > .3 && y > -.3 && y < .22 && Math.abs(Math.abs(x) - .42) < .25 - Math.max(0, y) * .5) return hot ? [M.core, 2] : [M.black, -1]; if (z > .55 && Math.abs(x) < .1 && y < .1) return [0, -1]; return y > .3 ? [M.brass, Math.abs(S(Math.atan2(x, z) * 5)) < .2 ? -1 : 0] : 0; });
    const jw = sub(H, [0, .6, 3.4], 0, p.jaw * .45); R.ell(jw, [0, 0, 1], [7, 4, 8], M.iron, 0, (x, y, z) => y > .3 ? (hot ? [M.crack, 0] : [M.black, 0]) : z > .3 && Math.abs(S(x * 9)) < .3 ? [M.black, 0] : 0, .3);
    for (const s of [-1, 1]) R.chain([at(H, s * 8, 11, 0), at(H, s * 17, 13, -2), at(H, s * 21, 21, -1), at(H, s * 18, 28, 2)], [3.4, 3, 2, .7], M.bone, 0);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, h = 6 + (i * 5 % 4) * 1.5, c = [S(a) * 7.4, 15 - (C(a) > 0 ? .5 : 0), C(a) * 7 + 1]; R.chain([at(H, ...c), at(H, c[0] * 1.06, c[1] + h, c[2])], [1.8, 1.6], M.wax, 0); if (hot) flame(R, H, [c[0] * 1.06, c[1] + h + 1.4, c[2]], .5, M.core, p.t + i * .3, 5); }
    R.chain([at(H, -8, 14.4, 5), at(H, 0, 14, 11), at(H, 8, 14.4, 5)], [1.7], M.brass, 1, .3);
  }
};
