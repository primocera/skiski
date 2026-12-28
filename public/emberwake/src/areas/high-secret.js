// What nobody shows her in the Highlands: a goat path along the wall past the first bridges, a rope down to the bridges that fell long ago, and griffin feathers up to a nest over the cloud.
// Only ledges beside the old way; nothing old is touched, nothing of it is on the map (mapD in high.js).
import { THREE, noise, lerp, clamp, smooth, mulberry, L } from './wood-kit.js';
import { road, segD } from './engine.js';
const { sin, cos, abs, hypot, max, min, sqrt } = Math, W1 = '#6b4d38', W2 = '#7d5b41', DK = '#3f2d24', ROPE = '#8b7760', ROCK = ['#7d848e', '#878e98', '#727983'];
export const chests = [{ x: 19.3, z: -113.2, y: 12.1, secret: 1 }, { x: -12, z: -130.7, y: 3.6, secret: 1 }, { x: 24.3, z: -161.4, y: 25.6, secret: 1 }];
export const climbs = [
  { from: { x: 23, z: -105 }, to: { x: 23, z: -109.8 }, leap: 1 },
  { from: { x: -20.8, z: -114.4, rope: 1 }, to: { x: -21, z: -107.7, rope: 1 } }, { from: { x: -21.6, z: -140.6, rope: 1 }, to: { x: -19.4, z: -145, rope: 1 } },
  { from: { x: 15.1, z: -171.6 }, to: { x: 18.2, z: -171.6 } }];
export function ledges(ground, wall) { // ground(x, z), wall(side, z, y) -> x of the rock
  const g0 = ground(22.5, -76.5) + .05, w = (z, y, o = .7, s = 1) => [wall(s, z, y) - s * o, z, y];
  const rockWays = [ // half width, how deep the rock under it goes, points
    [.95, 5, [[22.5, -76.5, g0], [23.4, -79.5, g0 - .1], [25, -85, lerp(g0, 9, .25)], [24.8, -91, lerp(g0, 9, .6)], [23.8, -96, 8.6], w(-99.5, 9, .8), w(-102.5, 9.5), [23, -104.9, 9.9]]],
    [.95, 3, [[23, -110, 11.2], w(-112.2, 11.6), [21.2, -114.8, 12.1], w(-117.2, 13, .6), [15.4, -119.4, 13.9], [15, -121.4, 14.3]]],
    [1, 7, [[-20.8, -114.4, 4.2], [-20.4, -118, 4.5], [-22.2, -121.4, 4.8], [-25, -124.4, 5.2], [-26.4, -128, 5.8], [-26.6, -131.5, 6.8], [-26, -135.4, 8.2], [-24.4, -138.6, 9.4], [-21.6, -140.6, 10]]],
    [.95, 3, [[18.2, -171.6, 27.5], [18.8, -168, 27], [19.9, -164.6, 26.6], [22, -162.4, 26.1], [23.6, -161, 25.7]]],
  ].map(([hw, deep, p]) => ({ ...road(hw, p), deep }));
  const plank = [{ ...road(.85, [[-25.6, -126.2, 5.4], [-22.8, -127.1, 4.5], [-19.6, -128.5, 3.7], [-16, -129.6, 3.5], [-13.2, -130.2, 3.6]]), deep: 0 }];
  const tops = [[20.2, -113.9, 2, 12.1, 4], [-12, -130.3, 1.9, 3.6, 9], [24.2, -160.9, 2.15, 25.6, 6], [-20.8, -114.5, 1.5, 4.2, 9], [-21.8, -140.4, 1.5, 10, 5]]; // x, z, radius, height, depth
  const ways = [...rockWays, ...plank], box = q => q.bb;
  const near = (x, z) => { let d = 99, y = 0, W = 0; const put = (e, h) => { const k = 1 / (max(0, e + .5) + .2) ** 4; y += h * k; W += k; if (e < d) d = e; };
    for (const q of ways) { const b = box(q); if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; let a = 99, h = 0; for (let i = 0; i < q.p.length - 1; i++) { const [e, t] = segD(x, z, q.p[i], q.p[i + 1]); if (e < a) { a = e; h = lerp(q.p[i][2], q.p[i + 1][2], t); } } put(a - q.w, h); }
    for (const [X, Z, r, h] of tops) { const e = hypot(x - X, z - Z) - r; if (e < 9) put(e, h); } return [d, W ? y / W : 0]; };
  const out = (x, z) => x < -11 && x > -37 && z < -108 && z > -146 || x > 12 && x < 36 && z < -70 && z > -123 || x > 12 && x < 32 && z < -154 && z > -177;
  return { d: (x, z) => out(x, z) ? near(x, z)[0] : 99, heightAt(x, z, base) { if (!out(x, z)) return base; const [d, y] = near(x, z); return d < .3 ? max(base, y) : base; }, rockWays, plank, tops, y: (x, z) => near(x, z)[1] };
}
export function build(ctx, S, kit) { const r = mulberry(4128); let id = 0; const n = (a, b) => noise(a + 40, b + 40) - .5, col = () => ROCK[++id % 3];
  const skin = (k, rings) => { const P = [], I = [], m = rings[0].length; for (const q of rings) for (const v of q) P.push(...v); for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); k.add(f, ROCK[0], L.rock, { shade: .25 }); };
  // the ledges: a flat top, a broken belly
  for (const q of S.rockWays) { const p = q.p, N = p.length, rings = []; for (let i = 0; i < N; i++) { const a = p[max(0, i - 1)], b = p[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, px = -dz, pz = dx, [x, z, y] = p[i], w = q.w + .22, D = q.deep * (.75 + n(x * .5, z * .5)), v = (o, h, s) => { const e = n(z * .9 + s * 3, x * .9 + s) * (h ? .7 : .28); return [x + px * (o + e), y + h + (h ? n(x + s, z) * .9 : 0), z + pz * (o + e)]; };
      rings.push([v(w, 0, 1), v(w + .25, -.55, 2), v(w * .7, -D * .55, 3), v(0, -D, 4), v(-w * .7, -D * .55, 5), v(-w - .25, -.55, 6), v(-w, 0, 7), v(0, 0, 8)].map((o, j) => j === 7 || j === 0 || j === 6 ? [o[0], y + (j === 7 ? .02 : 0), o[2]] : o)); if (!i || i === N - 1) { const s = i ? 1 : -1, e = [x + dx * s * q.w * .9, y - .5, z + dz * s * q.w * .9], c = rings.at(-1).map(() => e); i ? rings.push(c) : rings.unshift(c); } }
    for (let i = 0; i < rings.length - 1; i += 12) skin(kit(p[min(N - 1, i)][0], p[min(N - 1, i)][1]), rings.slice(i, i + 13));
    for (let i = 2; i < N - 2; i += 2) for (const s of [-1, 1]) if (r() < .42) { const a = p[i - 1], b = p[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, o = s * (q.w + .28), z = .16 + r() * .26; kit(p[i][0], p[i][1]).rock(p[i][0] - (b[1] - a[1]) / l * o, p[i][2] + .02, p[i][1] + (b[0] - a[0]) / l * o, z, .8, ++id * 1.7, col()); } }
  for (const [X, Z, R, Y, D] of S.tops) { const A = 14, rings = [[0, 0], [1.06, 0], [1.14, -.5], [.9, -D * .4], [.5, -D * .8], [.05, -D]].map(([k, h], j) => Array.from({ length: A }, (_, i) => { const a = -i / A * 6.283, q = R * k * (1 + (j ? n(cos(a) * 1.4 + X, sin(a) * 1.4 + j * .6) * (j > 1 ? .5 : .16) : 0)); return [X + cos(a) * q, Y + h, Z + sin(a) * q]; })); skin(kit(X, Z), rings.reverse()); }
  // ---- 1: tufts of wool on a bush without leaves where the goats leave the grass, and little heaps of stone nobody needs up here
  const wool = (x, y, z) => { const k = kit(x, z); for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, X = x + sin(a) * .34, Z = z + cos(a) * .3, H = y + .55 + r() * .3; k.rod([x, y - .1, z], [X, H, Z], .022, DK, L.bark); k.rock(X, H, Z, .09 + r() * .05, .7, ++id, '#e4e2dc'); } };
  for (const [x, z] of [[21.2, -77.2], [24.7, -81.4], [21.9, -111.7]]) wool(x, S.y(x, z), z); for (const [x, z] of [[24, -104.4], [22, -110.7]]) { const y = S.y(x, z); kit(x, z).rock(x, y + .1, z, .26, .6, 3, ROCK[0]).rock(x + .03, y + .32, z, .18, .6, 5, ROCK[1]).rock(x, y + .48, z, .11, .7, 8, ROCK[2]); }
  // ---- 2: what is left of the bridges of before
  const boards = (p, W, miss) => { let last = null; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = max(1, Math.round(l / .44)), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), rx = -Math.atan2(b[2] - a[2], hypot(b[0] - a[0], b[1] - a[1])); for (let j = 0; j < m; j++) { const t = (j + .5) / m, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), y = lerp(a[2], b[2], t); if (r() < miss) continue; const w = r() < .2 ? W * .6 : W, o = (W - w) * (r() < .5 ? -1 : 1); kit(x, z).at(x, y, z, ry + (r() - .5) * .10, rx, (r() - .5) * .07).box(o, -.10, 0, 2 * w, .1, .33, r() < .4 ? W1 : W2, L.plank, { turn: 1 }).end(); }
      for (const s of [-1, 1]) { const q = (c, h) => { const X = cos(ry) * s * (W + .03), Z = -sin(ry) * s * (W + .03); return [c[0] + X, c[2] + h, c[1] + Z]; }; kit(a[0], a[1]).rod(q(a, -.05), q(b, -.05), .05, ROPE, L.bark); } } };
  for (const q of S.plank) boards(q.p, .95, .08);
  const hang = c => { const a = c.to, b = c.from, A = ctx.top(a.x, a.z), B = S.y(b.x, b.z), ez = -Math.sign(b.z - a.z) * -1; const e = a.z < b.z ? 1 : -1, P = [[a.x, a.z + e * .75, A], [lerp(a.x, b.x, .22), lerp(a.z, b.z, .3), A - (A - B) * .32], [lerp(a.x, b.x, .6), lerp(a.z, b.z, .62), A - (A - B) * .72], [b.x, b.z - e * .2, B + .1]]; boards(P, .7, .34); for (const s of [-.75, .75]) kit(a.x, a.z).rod([a.x + s, A - .5, a.z + e * .7], [a.x + s, A + 1.2, a.z + e * .7], .1, DK, L.bark); };
  hang(climbs[1]); hang(climbs[2]);
  for (const [x, z, y] of [[-28.8, -121, 8.4], [-26.3, -136.8, 13]]) { const k = kit(x, z); for (const s of [0, 1.5]) k.rod([x - 1.2, y, z + s], [x + .9, y - 3.6 + s * .4, z + s + .3], .05, ROPE, L.bark); for (let i = 0; i < 6; i++) if (i !== 3) k.at(x - 1 + i * .34, y - .3 - i * .58, z + .8, 0, 0, -1.05 + (r() - .5) * .3).box(0, 0, 0, .3, .08, 1.7, i % 2 ? W1 : W2, L.plank).end(); } // two more, still hanging on the wall
  // ---- 3: feathers, and the nest
  const feather = (x, y, z, a, s = .5, up = .06) => { const g = new THREE.BufferGeometry(), w = .15; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -w, .05, .45, 0, .09, 1, 0, 0, 0, 0, .09, 1, w, .05, .5, 0, 0, 0, 0, .09, 1, -w, .05, .45, 0, 0, 0, w, .05, .5, 0, .09, 1], 3)); g.scale(s, s, s); g.computeVertexNormals(); kit(x, z).at(x, y + .05, z, a, -up).add(g, id++ % 3 ? '#e3cfa4' : '#c79a5c', L.soft, { shade: 0 }).rod([0, 0, -.12 * s], [0, .09 * s, s], .012, '#f1e7cf', L.soft).end(); };
  for (const [x, z, a] of [[11.4, -170.2, .6], [13.2, -172.6, 2], [14.4, -170.7, 1.1]]) feather(x, ctx.top(x, z), z, a, .62); for (const [y, z] of [[24.6, -171.9], [25.9, -171.2]]) feather(15.8, y, z, 1.3, .6, .9);
  for (const [x, z, a] of [[18.6, -169.5, .4], [19, -166.6, 2.4], [20.9, -163.7, 1]]) feather(x, S.y(x, z), z, a, .6);
  { const [X, Z, R, Y] = S.tops[2], k = kit(X, Z); for (let i = 0; i < 120; i++) { const a = i / 120 * 12.566 + r() * .3, open = abs(((a % 6.283) - 3.85)) < .48; if (open) continue; const q = R - .15 + (r() - .5) * .5, h = Y + r() * .5, t = a + 1.57 + (r() - .5) * .7, l = .5 + r() * .5; k.rod([X + cos(a) * q - cos(t) * l, h + r() * .16, Z + sin(a) * q - sin(t) * l], [X + cos(a) * q + cos(t) * l, h + r() * .22, Z + sin(a) * q + sin(t) * l], .035 + r() * .025, r() < .5 ? '#75604a' : '#8f7757', L.bark); } for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = r() * 1.3; feather(X + cos(a) * q, Y + .02, Z + sin(a) * q, r() * 6, .5); } }
}
