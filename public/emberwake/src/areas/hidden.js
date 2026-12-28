// Ways nobody told her about. A land that is finished gets a few more steps of ground without anything old being touched: the shapes lie over the old ones, and what stood where one walks now is left out.
// zone: { ways: [[half width, [[x, z, height]...]]], glades: [[x, z, radius, height]], rise(x, z, side): how high a wall grows beside it (null: the ground stays as it was) }
import { Kit, noise, lerp, clamp, smooth, road } from './engine.js';
const { abs, hypot, max, min, sqrt, exp } = Math, INF = 1e9;
export function hidden(zones) {
  const Z = zones.map(z => { const ways = z.ways.map(([w, p]) => ({ w, p: road(w, p).p })), glades = z.glades || [], S = []; // S: places she can stand on; the ground south of them must not hide her from the camera
    for (const { w, p } of ways) for (const q of p) S.push([q[0], q[1], q[2], w + .4]); for (const [X, C, R, h] of glades) for (let o = -R; o <= R; o += .6) S.push([X + o, C + sqrt(R * R - o * o), h, .7]);
    return { ...z, ways, glades, S, bb: [min(...S.map(q => q[0])) - 14, max(...S.map(q => q[0])) + 14, min(...S.map(q => q[1])) - 22, max(...S.map(q => q[1])) + 24] }; });
  const inBox = (z, x, y) => x > z.bb[0] && x < z.bb[1] && y > z.bb[2] && y < z.bb[3];
  // how far outside the nearest of them, how high it runs there, on which side (above 0: to the left of somebody who walks on)
  const one = (q, x, z) => { let d = INF, y = 0, W = 0, side = 0; const put = (e, h, s) => { const w = 1 / (max(0, e + .6) + .25) ** 4; y += h * w; W += w; if (e < d) { d = e; side = s; } };
    for (const { w, p } of q.ways) { let a = INF, h = 0, s = 0; for (let i = 0; i < p.length - 1; i++) { const A = p[i], B = p[i + 1], X = B[0] - A[0], C = B[1] - A[1], u = x - A[0], v = z - A[1], t = clamp((u * X + v * C) / (X * X + C * C || 1)), m = u - X * t, n = v - C * t, e = m * m + n * n; if (e < a) { a = e; h = A[2] + (B[2] - A[2]) * t; s = X * v - C * u < 0 ? 1 : -1; } } put(sqrt(a) - w, h, s); }
    for (const [X, C, R, h] of q.glades) put(hypot(x - X, z - C) - R, h, 0); return [d, y / W, side]; };
  const near = (x, z) => { let b = null, k = null; for (const q of Z) if (inBox(q, x, z)) { const o = one(q, x, z); if (!b || o[0] < b[0]) { b = o; k = q; } } return b && [...b, k]; }, wob = (x, z) => (noise(x * 1.1 + 3, z * 1.1) - .5) * .4;
  const api = {
    d: (x, z) => { const n = near(x, z); return n ? n[0] + wob(x, z) : 99; }, // below 0: on one of these ways
    cap: (x, z) => { let c = INF; for (const q of Z) if (inBox(q, x, z)) for (const [X, C, h, w] of q.S) if (abs(X - x) < w && z > C) c = min(c, h + .3 + .95 * (z - C)); return c; },
    // the ground: old = how high it was, room = how far outside the old land the place lies
    ground(x, z, old, room) { const n = room > -.3 && near(x, z); if (!n) return old; let [d, h, side, q] = n; d += wob(x, z); const cap = api.cap(x, z), R = q.rise?.(x, z, side), reach = q.reach || 4; let y = old;
      if (d < reach + 5) { if (R != null) y = lerp(max(old, h + R * (1 - exp(-max(d, 0) * 1.2)) * (.75 + .5 * noise(x * .5, z * .5 + 7))), old, smooth(reach, reach + 5, d)); y = lerp(h + (noise(x * .6, z * .6) - .5) * .16, min(y, cap), smooth(0, .9, d)); } else y = min(y, cap); return lerp(old, y, smooth(-.3, .4, room)); },
    // while the old things of a land are put down they see the old ground; what would stand on a new way, or over ground that has gone, is not kept
    before(ctx, { G0, room, keep = () => false }) { const { kit, map } = ctx, was = (x, z) => map.sample(G0, x, z), gone = (x, z, m) => { if (keep(x, z)) return false; const n = near(x, z); return !!n && room(x, z) > -.3 && (n[0] + wob(x, z) < m || was(x, z) - map.ground(x, z) > .7); };
      ctx.kit = (z, x = 0, soft = '') => gone(x, z, .4) ? new Kit() : kit(z, x, soft); ctx.map = { ...map, ground: was };
      return () => { ctx.kit = kit; ctx.map = map; for (const l of [map.solids, ctx.trees]) for (let i = l.length - 1; i >= 0; i--) if (gone(l[i].x, l[i].z, .15)) l.splice(i, 1); }; },
  };
  return api;
}
