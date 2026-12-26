// What she wears over the dress: the crow cloak of black feathers, the fog cloak of pale cloth. It hangs from her shoulders like cloth and is drawn into every picture of her.
import { V, at, dirOf, frame } from './raster.js';
import { rig, headOf } from './hero.js';
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, N = 9;
const MATS = {
  crow: { cape: ['#07060f', '#141026', '#251d44', '#3b2f6c', '#5c4ea4', '#9a90ec'], plume: ['#0b0918', '#1c1634', '#33285c', '#52448e', '#7f72cc', '#c4beff'], clasp: { e: .5, c: ['#5a2208', '#a84a10', '#e8801c', '#ffb43c', '#ffdc78', '#fff6cc'] } },
  void: { cape: ['#010104', '#04050b', '#090c18', '#10172a', '#1c2a48', '#3c6890'], plume: ['#020308', '#070a14', '#0e1626', '#1a2c48', '#2c7c9c', '#90f4fc'], clasp: { e: .8, c: ['#0a5c7c', '#1698bc', '#3cd8ec', '#90f4fc', '#d4ffff', '#ffffff'] } },
  ember: { cape: ['#0c0303', '#240806', '#480f08', '#7c1c0a', '#b8380e', '#f47c24'], plume: ['#140403', '#340a06', '#6c160a', '#ac300c', '#ec6c18', '#ffd060'], clasp: { e: .8, c: ['#8a2c04', '#d86010', '#ff9a24', '#ffc850', '#ffe898', '#fffbe0'] } },
  ghost: { cape: ['#24384e', '#3c5a76', '#5c84a0', '#88b0c4', '#b8dce6', '#f0ffff'], plume: ['#2c4a64', '#4c7490', '#78a4bc', '#a8d0dc', '#d4f0f4', '#ffffff'], clasp: { e: .8, c: ['#2c86a8', '#4cb4d0', '#84dcec', '#b8f4fc', '#e4ffff', '#ffffff'] } },
  fog: { cape: ['#27323e', '#465666', '#6c8090', '#93a8b4', '#bcced4', '#e8f4f4'], plume: ['#3a4854', '#5c6f7c', '#8499a4', '#adc0c6', '#d2e2e4', '#ffffff'], clasp: { e: .5, c: ['#1c5a66', '#2c8a94', '#4cc0c4', '#86e4e0', '#c0fff6', '#ffffff'] } } };
const spot = i => { const a = Math.PI + (i / (N - 1) - .5) * TAU * .66; return [S(a), C(a)]; };
export function caped(def, kind) {
  if (!MATS[kind]) return def; const crow = kind !== 'fog'; /* all but the fog cloak are the feathered one in another colour */
  return { ...def, mats: { ...def.mats, ...MATS[kind] },
    sim(cl, p, an) { def.sim(cl, p, an); const { chest } = rig(p), w = p.wind || 0, gx = (p.gust || 0) * .35, back = at(chest, 0, 6, -4.6), B = chest.Z;
      const off = a => { if (p.tuck) return a; const d = V.sub(a, back), z = d[0] * B[0] + d[1] * B[1] + d[2] * B[2]; return z > 5.2 ? V.sub(a, V.mul(B, z - 5.2)) : a; };
      for (let i = 0; i < N; i++) { const [x, z] = spot(i); cl.step('k' + i, at(chest, x * 8, 10.6 - Math.abs(x) * .7, z * 4.8 - .4), [5, 5.2, 5.2, 4.8].map(l => l * (p.tuck ? .6 : p.wide ? .8 : 1)), dirOf(chest, x * .8, -1, z * .5), [gx + x * .17, w * .16, -w * 1.05 + z * .05], { grav: .5, damp: .76, stiff: .2, push: off }); } },
    draw(R, p, cl, M, t, name, dir) { def.draw(R, p, cl, M, t, name, dir); if (!cl.k0) return; const { chest } = rig(p), H = headOf(p, chest), K = Array.from({ length: N }, (_, i) => cl['k' + i]), rows = [0, 1, 2, 3, 4].map(k => K.map(c => c[k])), out = q => { const d = V.sub(q, at(chest, 0, 0, 0)); return V.norm([d[0], 0, d[2]]); };
      R.sheet(rows, M.cape);
      const hem = rows[4]; if (crow) { // feathers in rows, the lowest ones hang over the edge
        for (let k = 1; k < 5; k++) for (let i = 0; i < N - (k & 1 ? 1 : 0); i++) { const a = k & 1 ? V.mix(rows[k][i], rows[k][i + 1], .5) : rows[k][i], u = k & 1 ? V.mix(rows[k - 1][i], rows[k - 1][i + 1], .5) : rows[k - 1][i], d = V.norm(V.sub(a, u)), o = V.mul(out(a), .55), l = k === 4 ? 4.6 + (i * 7 % 5) * .55 : 2.6; R.chain([V.add(V.add(a, V.mul(d, -2.2)), o), V.add(V.add(a, V.mul(d, l * .5)), o), V.add(a, V.mul(d, l))], [1.15, 1.25, .3], M.plume, (i + k) % 3 - 1, .5); } }
      else { for (let i = 0; i < N - 1; i++) R.chain([hem[i], hem[i + 1]], [.6], M.plume, 1, .5); for (let i = 1; i < N - 1; i += 2) R.chain(rows.slice(1).map(r => V.add(r[i], V.mul(out(r[i]), .3))), [.4], M.plume, 0, .4); }
      // the collar: it lies on her shoulders, so the cloak is seen from the front as well
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = at(chest, s * (3.4 + i * 1.1), 11.8 - i * .3, 4 - i * 1.5), b = at(chest, s * (6.8 + i * 1.2), crow ? 11.2 - i * .2 : 10.2 - i * .3, 5.4 - i * 2), e = at(chest, s * (9.6 + i * .9), crow ? 7.4 + i * .5 : 7.6, 5.8 - i * 2.1); R.chain([a, b, e], crow ? [1.9, 2, .4] : [2.2, 2.4, 1.8], M.plume, crow ? i % 2 : 1, .7); }
      if (crow) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) R.chain([at(chest, s * (6 + i * .9), 11.6, 1.5 - i * 1.6), at(chest, s * (11 + i * .7), 14.6 - i * 1.1, .6 - i * 2)], [1.7, .35], M.plume, 1, .5);
      R.ball(at(chest, 0, 10.4, 4.1), 1.25, M.clasp, 1, 1.4); } };
}
// what the saved game says she wears: the one she chose, else crow over fog
const KINDS = { crowcloak: 'crow', voidcape: 'void', embercape: 'ember', ghostcape: 'ghost', cloak: 'fog' };
export const wornIn = (own, cape) => KINDS[own?.[cape] ? cape : Object.keys(KINDS).find(k => own?.[k])] || '';
