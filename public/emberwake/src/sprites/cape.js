// What she wears over the dress: the crow cloak of black feathers, the fog cloak of pale cloth. It hangs from her shoulders like cloth and is drawn into every picture of her.
import { V, at, dirOf, frame } from './raster.js';
import { rig, headOf } from './hero.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, N = 9;
const MATS = {
  crow: { cape: ['#07060f', '#141026', '#251d44', '#3b2f6c', '#5c4ea4', '#9a90ec'], plume: ['#0b0918', '#1c1634', '#33285c', '#52448e', '#7f72cc', '#c4beff'], clasp: { e: .5, c: ['#5a2208', '#a84a10', '#e8801c', '#ffb43c', '#ffdc78', '#fff6cc'] } },
  void: { cape: ['#010104', '#04050b', '#090c18', '#10172a', '#1c2a48', '#3c6890'], plume: ['#020308', '#070a14', '#0e1626', '#1a2c48', '#2c7c9c', '#90f4fc'], clasp: { e: .8, c: ['#0a5c7c', '#1698bc', '#3cd8ec', '#90f4fc', '#d4ffff', '#ffffff'] } },
  ember: { cape: ['#0c0303', '#240806', '#480f08', '#7c1c0a', '#b8380e', '#f47c24'], plume: ['#140403', '#340a06', '#6c160a', '#ac300c', '#ec6c18', '#ffd060'], clasp: { e: .8, c: ['#8a2c04', '#d86010', '#ff9a24', '#ffc850', '#ffe898', '#fffbe0'] } },
  ghost: { cape: ['#24384e', '#3c5a76', '#5c84a0', '#88b0c4', '#b8dce6', '#f0ffff'], plume: ['#2c4a64', '#4c7490', '#78a4bc', '#a8d0dc', '#d4f0f4', '#ffffff'], clasp: { e: .8, c: ['#2c86a8', '#4cb4d0', '#84dcec', '#b8f4fc', '#e4ffff', '#ffffff'] } },
  sands: { cape: ['#2c160a', '#5c3216', '#925a2a', '#c48c4c', '#e8bf80', '#fff0c8'], plume: ['#3a2210', '#7c4c22', '#b8803e', '#dfb06a', '#f6d8a0', '#fff8e0'], clasp: { e: .5, c: ['#5a3408', '#a06c18', '#d8a438', '#f4cc68', '#ffe8a8', '#fffbe4'] } },
  fog: { cape: ['#27323e', '#465666', '#6c8090', '#93a8b4', '#bcced4', '#e8f4f4'], plume: ['#3a4854', '#5c6f7c', '#8499a4', '#adc0c6', '#d2e2e4', '#ffffff'], clasp: { e: .5, c: ['#1c5a66', '#2c8a94', '#4cc0c4', '#86e4e0', '#c0fff6', '#ffffff'] } } };
const spot = i => { const a = Math.PI + (i / (N - 1) - .5) * TAU * .66; return [S(a), C(a)]; };
export function caped(def, kind) {
  if (!MATS[kind]) return def; const crow = kind !== 'fog' && kind !== 'sands', sands = kind === 'sands'; /* all but the fog cloak and the sands are the feathered one in another colour */
  return { ...def, mats: { ...def.mats, ...MATS[kind] },
    sim(cl, p, an) { def.sim(cl, p, an); const { chest } = rig(p), w = p.wind || 0, gx = (p.gust || 0) * .35, back = at(chest, 0, 6, -4.6), B = chest.Z;
      const off = a => { if (p.tuck) return a; const d = V.sub(a, back), z = d[0] * B[0] + d[1] * B[1] + d[2] * B[2]; return z > 5.2 ? V.sub(a, V.mul(B, z - 5.2)) : a; };
      for (let i = 0; i < N; i++) { const [x, z] = spot(i); cl.step('k' + i, at(chest, x * 8, 10.6 - Math.abs(x) * .7, z * 4.8 - .4), [5, 5.2, 5.2, 4.8].map(l => l * (p.tuck ? .6 : p.wide ? .8 : 1)), dirOf(chest, x * .8, -1, z * .5), [gx + x * .17, w * .16, -w * 1.05 + z * .05], { grav: .5, damp: .76, stiff: .2, push: off }); } },
    draw(R, p, cl, M, t, name, dir) { def.draw(R, p, cl, M, t, name, dir); if (!cl.k0) return; const { chest } = rig(p), H = headOf(p, chest), K = Array.from({ length: N }, (_, i) => cl['k' + i]), rows = [0, 1, 2, 3, 4].map(k => K.map(c => c[k])), out = q => { const d = V.sub(q, at(chest, 0, 0, 0)); return V.norm([d[0], 0, d[2]]); };
      R.sheet(rows, M.cape);
      const hem = rows[4]; if (crow) { // feathers in rows, the lowest ones hang over the edge
        for (let k = 1; k < 5; k++) for (let i = 0; i < N - (k & 1 ? 1 : 0); i++) { const a = k & 1 ? V.mix(rows[k][i], rows[k][i + 1], .5) : rows[k][i], u = k & 1 ? V.mix(rows[k - 1][i], rows[k - 1][i + 1], .5) : rows[k - 1][i], d = V.norm(V.sub(a, u)), o = V.mul(out(a), .55), l = k === 4 ? 4.6 + (i * 7 % 5) * .55 : 2.6; R.chain([V.add(V.add(a, V.mul(d, -2.2)), o), V.add(V.add(a, V.mul(d, l * .5)), o), V.add(a, V.mul(d, l))], [1.15, 1.25, .3], M.plume, (i + k) % 3 - 1, .5); } }
      else { for (let i = 0; i < N - 1; i++) R.chain([hem[i], hem[i + 1]], [.6], M.plume, 1, .5); for (let i = 1; i < N - 1; i += 2) R.chain(rows.slice(1).map(r => V.add(r[i], V.mul(out(r[i]), .3))), [.4], M.plume, 0, .4); }
      if (sands) { // two shorter layers over the long one, each bleached by another summer, and threads that hang from every hem
        for (const [to, lift, o] of [[3, .7, 0], [2, 1.5, 1]]) { const L = rows.slice(0, to + 1).map((r, k) => r.map((q, i) => { const e = k === to ? V.mix(q, rows[k - 1][i], .1 + (i * 5 % 4) * .13) : q; return V.add(e, V.mul(out(e), lift + k * .25)); })); R.sheet(L, M.plume, o - 1); for (let i = 0; i < N; i++) { const e = L[to][i], d = V.norm(V.sub(e, L[to - 1][i])); R.chain([e, V.add(e, V.mul(d, 1.6 + (i * 7 % 3) * .7))], [.75, .25], M.plume, i % 2, .5); } for (let i = 0; i < N - 1; i++) R.chain([L[to][i], L[to][i + 1]], [.45], M.cape, -1, .5); }
        for (let i = 0; i < N * 2 - 1; i++) { const j = i >> 1, a = i & 1 ? V.mix(hem[j], hem[j + 1], .5) : hem[j], u = i & 1 ? V.mix(rows[3][j], rows[3][j + 1], .5) : rows[3][j], d = V.norm(V.sub(a, u)); R.chain([V.add(a, V.mul(d, -1)), V.add(a, V.mul(d, 1.8 + (i * 5 % 4) * .9))], [1, .25], i % 3 ? M.cape : M.plume, 1, .4); } }
      // the collar: it lies on her shoulders, so the cloak is seen from the front as well
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = at(chest, s * (3.4 + i * 1.1), 11.8 - i * .3, 4 - i * 1.5), b = at(chest, s * (6.8 + i * 1.2), crow ? 11.2 - i * .2 : 10.2 - i * .3, 5.4 - i * 2), e = at(chest, s * (9.6 + i * .9), crow ? 7.4 + i * .5 : 7.6, 5.8 - i * 2.1); R.chain([a, b, e], crow ? [1.9, 2, .4] : [2.2, 2.4, 1.8], M.plume, crow ? i % 2 : 1, .7); }
      if (crow) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) R.chain([at(chest, s * (6 + i * .9), 11.6, 1.5 - i * 1.6), at(chest, s * (11 + i * .7), 14.6 - i * 1.1, .6 - i * 2)], [1.7, .35], M.plume, 1, .5);
      R.ball(at(chest, 0, 10.4, 4.1), 1.25, M.clasp, 1, 1.4); } };
}
// what the saved game says she wears: the one she chose, else crow over fog
const KINDS = { crowcloak: 'crow', voidcape: 'void', embercape: 'ember', ghostcape: 'ghost', sandcape: 'sands', cloak: 'fog' };
export const wornIn = (own, cape) => KINDS[own?.[cape] ? cape : Object.keys(KINDS).find(k => own?.[k])] || '';
// The hood of Old Wick: charcoal cloth with a teal lining, sewn from pieces, a point that hangs down behind. It goes on over everything else, with or without a cape; the long hair is under it, the locks beside her face stay out.
const HOOD = { hood: ['#07090c', '#12181d', '#1e282e', '#2d3b42', '#43565d', '#6d868b'], lining: ['#062023', '#0c3a3f', '#13565a', '#1f7a7b', '#3aa39f', '#7cd4c8'] };
export function hooded(def) {
  return { ...def, mats: { ...def.mats, ...HOOD },
    sim(cl, p, an) { def.sim(cl, p, an); const { chest } = rig(p), H = headOf(p, chest), w = p.wind || 0, back = at(chest, 0, 6, -6.4), B = chest.Z, off = a => { const d = V.sub(a, back), z = d[0] * B[0] + d[1] * B[1] + d[2] * B[2]; return p.tuck || z < 0 ? a : V.sub(a, V.mul(B, z)); };
      cl.step('hood', at(H, 0, 13.6, -9.4), [3.2, 3, 2.8].map(l => l * (p.tuck ? .6 : 1)), dirOf(H, .1, -.8, -.7), [(p.gust || 0) * .3, w * .35, -w * .95], { grav: .42, damp: .8, push: off }); },
    draw(R, p, cl, M, t, name, dir) {
      const under = { ...cl }; for (let i = 0; i < 5; i++) under['h' + i] = null; def.draw(R, { ...p, hood: 1 }, under, M, t, name, dir); const { chest } = rig(p), H = headOf(p, chest), q = (x, y, z) => at(H, x, y, z);
      // the cloth over her head, open in front: an oval a little pointed at the top
      const O = [0, 8.3, -1.2], Q = [9.7, 9.5, 9.2], ring = a => { const u = S(a) * .69, v = -.13 + C(a) * (C(a) > 0 ? .76 + .09 * Math.max(0, C(a) - .8) * 5 : .84); return [u, v]; }, on = (a, k, out) => { const [u, v] = ring(a), x = u * k, y = v * k, z = Math.sqrt(Math.max(.05, 1 - x * x - y * y)); return q(O[0] + x * Q[0], O[1] + y * Q[1], O[2] + z * Q[2] + out); };
      R.ell(H, O, Q, M.hood, 0, (x, y, z) => { const v = (y + .13) / (y > -.13 ? .82 : .84), u = x / .69; if (z > 0 && u * u + v * v < 1) return null; return Math.abs(x) < .04 && z < .6 ? [M.hood, -1] : S(Math.atan2(x, z) * 5 + y * 3) > .93 && z < .5 ? [M.hood, -1] : 0; });
      R.ell(H, [0, 3.4, -4.4], [7.4, 6.8, 5.6], M.hood, 0, (x, y) => S(x * 8) > .85 && y < .2 ? [M.hood, -1] : 0);
      R.chain([q(0, 13.4, -4), q(0, 13.6, -8), q(0, 11.6, -11)], [4.6, 3.9, 2.5], M.hood, 0, .1); if (cl.hood) R.chain(cl.hood, [2.6, 2, 1.4, .5], M.hood, 0, .2);
      // its edge, a soft roll of cloth with the lining showing inside
      const N2 = 22, edge = (k, out) => Array.from({ length: N2 + 1 }, (_, i) => on(i / N2 * TAU, k, out)); R.chain(edge(.9, .1), [.95], M.lining, -1, 0); R.chain(edge(1.03, .5), [1.15], M.hood, 1, .3);
      // round her neck and over the shoulders
      R.ell(chest, [0, 10.4, -.5], [7.3, 4.8, 5.8], M.hood, 0, (x, y, z) => y < -.5 - .14 * C(Math.atan2(x, z) * 7) ? null : S(Math.atan2(x, z) * 7 + 1) > .8 ? [M.hood, -1] : 0, .3);
      R.ball(at(chest, 0, 9.6, 5), 1, M.lining, 2, 1.6); } };
}
