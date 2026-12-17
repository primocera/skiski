// Builds the houses of homes.ts: stone and log or plaster walls that follow the slope down, windows where
// there is wall enough, a door at the low end, lights along the roof, and the thick snow on top with its
// drift. The snow is exactly the surface you ride on, in the snow's own material, so your tracks show on it.
import * as THREE from 'three';
import { HILL_W, baseHeight } from './terrain';
import { DARK, DRIP, MULTI, PLASTER, RED, SHUTTERS, SNOW, STEADY, STONE, TWINKLE, CHASE, V, WARM, WOOD, windowAt, wreath, type Batch, type Kit, type Scheme } from './chalet';
import { homeSurface, roofY, toWorld, wallsOf, type Home } from './homes';
import { tileOf, tileV } from './tracks';

const OLD_WOOD = ['#4a3226', '#5a3d2a', '#3f2c27', '#6a4a30', '#553a2c'];
const SLAB = 0.34; // how thick the snow on a roof looks at its edge

/** Quads into a batch, flat shaded, each turned to face away from (cx, cz), or down. */
function quads(b: Batch, color: string, list: number[][][], cx: number, cz: number, down = false): void {
  const pos: number[] = [];
  for (const q of list) {
    const [p0, p1, p2, p3] = q, a = p1.map((v, i) => v - p0[i]), c = p2.map((v, i) => v - p0[i]), d = p3.map((v, i) => v - p0[i]);
    const n = [0, 1, 2].map((i) => { const j = (i + 1) % 3, k = (i + 2) % 3; return a[j] * c[k] - a[k] * c[j] + c[j] * d[k] - c[k] * d[j]; });
    const good = down ? n[1] < 0 : n[0] * ((p0[0] + p2[0]) / 2 - cx) + n[2] * ((p0[2] + p2[2]) / 2 - cz) > 0;
    if (good) pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); else pos.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.put(g, color, 0, 0, 0);
}

export function buildHome(K: Kit, h: Home): void {
  const { solid, fine, bulbs, rnd } = K, { wu, wv } = wallsOf(h), rot = -h.yaw;
  const old = h.zone !== 'town' || h.look > 0.72, pick = Math.floor(h.look * 997);
  const wood = old ? OLD_WOOD[pick % OLD_WOOD.length] : WOOD[pick % WOOD.length];
  const wall = old ? wood : PLASTER[pick % PLASTER.length], shut = pick % 4 ? SHUTTERS[pick % SHUTTERS.length] : null;
  const at = (u: number, v: number): [number, number] => { const [x, s] = toWorld(h, u, v); return [x, -s]; };
  const g = (u: number, v: number) => { const [x, z] = at(u, v); return baseHeight(x, z); };
  const p = (u: number, y: number, v: number) => { const [x, z] = at(u, v); return [x, y, z]; };
  const under = (u: number, v: number) => roofY(h, u, v) - SLAB; // the wood right under the snow

  // ---- the walls: a stone foot along the snow, then the wall up to the roof ----
  const stone: number[][][] = [], walls: number[][][] = [], upper: number[][][] = [];
  /** One side: from (u0, v0) to (u1, v1), left to right as seen from outside. */
  const side = (u0: number, v0: number, u1: number, v1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, ua = u0 + (u1 - u0) * a, va = v0 + (v1 - v0) * a, ub = u0 + (u1 - u0) * b, vb = v0 + (v1 - v0) * b;
      const ga = g(ua, va), gb = g(ub, vb), ta = Math.max(under(ua, va), ga - 0.2), tb = Math.max(under(ub, vb), gb - 0.2);
      const sa = Math.min(ta, ga + 0.55), sb = Math.min(tb, gb + 0.55);
      stone.push([p(ua, ga - 0.8, va), p(ub, gb - 0.8, vb), p(ub, sb, vb), p(ua, sa, va)]);
      // tall plaster houses have their top floor in wood
      const split = !old && h.look < 0.5 && ta - ga > 4.4 ? 2.2 : 0, ma = ta - split, mb = tb - split;
      walls.push([p(ua, sa, va), p(ub, sb, vb), p(ub, mb, vb), p(ua, ma, va)]);
      if (split) upper.push([p(ua, ma, va), p(ub, mb, vb), p(ub, tb, vb), p(ua, ta, va)]);
    }
  };
  side(-wu, wv, -wu, -wv, 2); side(wu, -wv, wu, wv, 2);
  side(wu, wv, -wu, wv, 4); side(-wu, -wv, wu, -wv, 4);
  quads(solid, STONE, stone, h.x, -h.s);
  quads(solid, wall, walls, h.x, -h.s);
  if (upper.length) quads(solid, wood, upper, h.x, -h.s);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const gy = g(a * wu, b * wv), t = under(a * wu, b * wv);
    if (t - gy > 0.6) { const [x, z] = at(a * wu, b * wv); fine.box(0.26, t - gy + 0.3, 0.26, DARK, x, (t + gy) / 2, z, rot); }
  }

  // ---- the roof's wooden underside and its edge ----
  const roof: number[][][] = [], edge: number[][][] = [], T = 0.02, B = 0.2;
  for (const sg of [-1, 1]) {
    const E = sg * (h.hu + 0.01), y = (v: number) => under(h.hu, v);
    roof.push([p(0, under(0, -h.hv) - T, -h.hv), p(0, under(0, h.hv) - T, h.hv), p(sg * h.hu, y(h.hv) - T, h.hv), p(sg * h.hu, y(-h.hv) - T, -h.hv)]);
    for (const e of [-1, 1]) { // the gable boards
      const l = (yy: number, u: number) => p(u, yy, e * (h.hv + 0.01)), y0 = under(0, e * h.hv), y1 = y(e * h.hv);
      edge.push([l(y1 - B, sg * h.hu), l(y0 - B, 0), l(y0 + 0.03, 0), l(y1 + 0.03, sg * h.hu)]);
    }
    edge.push([p(E, y(h.hv) - B, h.hv), p(E, y(-h.hv) - B, -h.hv), p(E, y(-h.hv) + 0.03, -h.hv), p(E, y(h.hv) + 0.03, h.hv)]);
  }
  quads(fine, DARK, roof, 0, 0, true);
  quads(fine, wood, edge, h.x, -h.s);

  // ---- windows where the wall is high enough, and a door at the low end ----
  const dv = wu > 1.5 ? -0.42 * wu : 0, gd = g(dv, wv + 0.3), doorFits = under(dv, wv) - gd > 2.35;
  const faces: [number, number, number, number, number][] = [ // along (u or v), half width, the fixed one, outward angle
    [0, wu, wv, 1, 0], [1, wv, wu, 1, 0], [1, wv, -wu, -1, 0], ...(h.drift ? [] : [[0, wu, -wv, -1, 0] as [number, number, number, number, number]]),
  ];
  const nrm = (along: number, sg: number): number => { // the way a wall faces, as an angle round y
    const [x0, z0] = at(0, 0), [x1, z1] = along ? at(sg, 0) : at(0, sg);
    return Math.atan2(x1 - x0, z1 - z0);
  };
  for (const [along, half, fix, sg] of faces) {
    const n = Math.max(1, Math.round((half * 2) / 2.7)), r = nrm(along, sg);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5) * 2 * half, u = along ? fix : t, v = along ? t : fix, eave = roofY(h, h.hu, v) - SLAB, gy = g(u, v);
      for (let y = eave - 0.75, k = 0; y - gy > 1.15 && k < 3; y -= 2.35, k++) {
        if (!along && sg > 0 && doorFits && Math.abs(t - dv) < 1.35 && y < gd + 3.1) continue;
        if (rnd() < 0.1) continue;
        const [x, z] = at(u, v);
        windowAt(K, x, y, z, r, old ? 0.75 : 0.9, old ? 0.75 : 0.9, k === 0 || old ? shut : null);
      }
    }
    if (!along && h.rh > 1.5) { const [x, z] = at(0, fix); windowAt(K, x, roofY(h, 0, fix) - SLAB - h.rh * 0.55, z, r, 0.6, 0.6); }
  }
  if (doorFits) {
    const r = nrm(0, 1), out = (d: number, u = dv) => at(u, wv + d);
    const bx = (w: number, hh: number, d: number, c: string, o: number, y: number, u = dv) => { const [x, z] = out(o, u); fine.box(w, hh, d, c, x, y, z, rot); };
    bx(1.35, 2.2, 0.12, DARK, 0.03, gd + 1.05); bx(1.1, 1.95, 0.14, old ? '#6b2f25' : '#5b2b24', 0.06, gd + 0.95);
    bx(1.8, 0.14, 0.8, SNOW, 0.38, gd + 2.3); bx(1.5, 0.5, 1.0, STONE, 0.5, gd - 0.18);
    if (h.look > 0.4) { const [x, z] = out(0.08); wreath(K, x, gd + 1.4, z, r); }
    const [x, z] = out(0.3, dv + 0.9);
    bulbs.add(x, gd + 2.0, z, WARM, STEADY, h.look * 6, 1.8);
    // a tall house has a balcony over the door, its rail strung with lights
    const by = under(0, wv) - h.rh - 2.15;
    if (!h.drift && by - gd > 2.5 && pick % 3) {
      const w = wu * 0.85, b2 = (sx: number, sy: number, sz: number, c: string, u: number, y: number, d: number) => { const [bx0, bz0] = at(u, wv + d); fine.box(sx, sy, sz, c, bx0, y, bz0, rot); };
      b2(w * 2, 0.16, 1.2, wood, 0, by, 0.6); b2(w * 2, 0.08, 1.2, SNOW, 0, by + 0.12, 0.6); b2(w * 2, 0.1, 0.1, wood, 0, by + 1.0, 1.18);
      for (let k = -w; k <= w + 1e-3; k += (2 * w) / 7) b2(0.1, 0.95, 0.07, wood, k, by + 0.5, 1.18);
      const [ax, az] = at(-w, wv + 1.24), [cx, cz] = at(w, wv + 1.24);
      bulbs.line(V(ax, by + 1.08, az), V(cx, by + 1.08, cz), 0.5, { colors: MULTI, kind: CHASE });
    }
  }
  if (h.chimney) {
    const u = h.hu * 0.42, v = h.hv * (h.look - 0.5), [x, z] = at(u, v), top = roofY(h, 0, v) + 0.9, low = roofY(h, u, v) - 0.6;
    solid.box(0.8, top - low, 0.8, STONE, x, (top + low) / 2, z, rot);
    fine.box(0.96, 0.2, 0.96, SNOW, x, top + 0.1, z, rot);
    K.smoke.push(x, top + 0.3, z);
  }

  // ---- Christmas lights along the edges of the roof ----
  const P3 = (u: number, v: number, dy = -0.16) => { const [x, z] = at(u, v); return V(x, roofY(h, u, v) + dy, z); };
  const c = rnd(), far = h.zone === 'village' ? 0.75 : 0.62;
  const sc: Scheme = c < 0.55 ? { colors: [WARM], kind: TWINKLE } : c < 0.8 ? { colors: MULTI, kind: rnd() < 0.5 ? CHASE : TWINKLE } : { colors: ['#ff3b4e', WARM], kind: STEADY };
  for (const sg of [-1, 1]) {
    const a = P3(sg * (h.hu + 0.05), -h.hv), b = P3(sg * (h.hu + 0.05), h.hv);
    if (h.drift) bulbs.line(a, b, 0.6, { colors: [WARM], kind: CHASE }); // the way over it, lit
    else if (c > 0.86) bulbs.icicles(a, b, 0.6);
    else bulbs.line(a, b, far, sc);
    for (const e of h.drift ? [1] : rnd() < 0.6 ? [-1, 1] : [1]) {
      const n = Math.max(2, Math.round(Math.hypot(h.hu, h.rh) / far)), sc2 = h.drift ? { colors: ['#ff3b4e', '#ffcf3a'], kind: STEADY } : sc;
      for (let i = sg > 0 ? 0 : 1; i <= n; i++) { const q = P3((sg * h.hu * i) / n, e * (h.hv + 0.05)); bulbs.add(q.x, q.y, q.z, sc2.colors[i % sc2.colors.length], sc2.kind === DRIP ? TWINKLE : sc2.kind, i * 0.55); }
    }
  }
  if (h.drift && h.look > 0.5) { const [x, z] = at(h.hu + 0.1, h.hv); fine.box(0.1, 0.9, 0.1, RED, x, roofY(h, h.hu, h.hv) + 0.4, z, rot); }
}

/** The snow on the roofs and the drifts up to them: one mesh for each tile of the track map they lie on. */
export function homeSnow(homes: readonly Home[], snow: THREE.Material[]): THREE.Group {
  interface Part { pos: number[]; uv: number[]; idx: number[]; nor: number[] }
  const parts = new Map<number, Part>(), out = new THREE.Group();
  for (const h of homes) {
    const tile = tileOf(h.s - h.drift * 0.4), key = tile * 4 + (h.zone === 'town' ? 1 + (h.s > 1975 ? 1 : 0) : h.s > 100 ? 1 : 0);
    let q = parts.get(key);
    if (!q) parts.set(key, (q = { pos: [], uv: [], idx: [], nor: [] }));
    const P = q;
    const put = (u: number, v: number, y: number, n: [number, number, number]) => {
      const [x, s] = toWorld(h, u, v);
      P.pos.push(x, y, -s); P.uv.push((x + HILL_W / 2) / HILL_W, tileV(tile, s)); P.nor.push(...n);
      return P.pos.length / 3 - 1;
    };
    /** A grid over us and vs, `y` its height; cells that `skip` are left out. */
    const sheet = (us: number[], vs: number[], y: (u: number, v: number) => number, skip?: (u: number, v: number) => boolean) => {
      const c = Math.cos(h.yaw), s = Math.sin(h.yaw), e = 0.25, base = P.pos.length / 3, W = us.length;
      for (const v of vs) for (const u of us) {
        const du = (y(u + e, v) - y(u - e, v)) / (2 * e), dv = (y(u, v + e) - y(u, v - e)) / (2 * e), l = Math.hypot(du, dv, 1);
        // slope along u and v, turned into world x and z
        put(u, v, y(u, v), [-(du * c + dv * s) / l, 1 / l, -(du * s - dv * c) / l]);
      }
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
        if (skip?.((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
        const a = base + j * W + i, b = a + 1, d = a + W, f = d + 1;
        P.idx.push(a, b, d, b, f, d);
      }
    };
    const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    // the roof (its normals read on past the edge, so the slope stays even there)
    const rs = (u: number, v: number) => roofY(h, u, v) + 0.015;
    const us = [-1, -0.72, -0.44, -0.2, 0, 0.2, 0.44, 0.72, 1].map((k) => k * h.hu), vs = span(-h.hv, h.hv, Math.max(2, Math.round(h.hv / 0.9)));
    sheet(us, vs, rs);
    // its thick edge all round
    const rim: [number, number][] = [...us.map((u): [number, number] => [u, h.hv]), ...[...vs].reverse().slice(1).map((v): [number, number] => [h.hu, v]), ...[...us].reverse().slice(1).map((u): [number, number] => [u, -h.hv]), ...vs.slice(1).map((v): [number, number] => [-h.hu, v])];
    for (let i = 0; i < rim.length - 1; i++) {
      const [u0, v0] = rim[i], [u1, v1] = rim[i + 1], [x0, s0] = toWorld(h, u0, v0), [x1, s1] = toWorld(h, u1, v1), [cx, cs] = [(x0 + x1) / 2 - h.x, (s0 + s1) / 2 - h.s];
      let nx = s1 - s0, nz = x1 - x0; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (nx * cx + nz * -cs < 0) { nx = -nx; nz = -nz; }
      const n: [number, number, number] = [nx, 0, nz];
      const a = put(u0, v0, rs(u0, v0), n), b = put(u1, v1, rs(u1, v1), n), c = put(u0, v0, rs(u0, v0) - SLAB, n), d = put(u1, v1, rs(u1, v1) - SLAB, n);
      // the winding that faces out
      const ax = x1 - x0, az = -(s1 - s0);
      if (az * nx - ax * nz > 0) P.idx.push(a, b, c, b, d, c); else P.idx.push(a, c, b, b, c, d);
    }
    if (!h.drift) continue;
    const W = h.hu + 2.6, V1 = -h.hv + Math.min(5, h.hv * 1.4);
    const ds = (u: number, v: number) => {
      const [x, s] = toWorld(h, u, v), g = baseHeight(x, -s);
      // right at the wall it is the snow beside the house, not the roof over it
      const inside = Math.abs(u) <= h.hu && v >= -h.hv, [x2, s2] = inside ? (v < -h.hv + 0.3 && Math.abs(u) < h.hu - 0.01 ? toWorld(h, u, -h.hv - 0.01) : toWorld(h, Math.sign(u) * (h.hu + 0.01), v)) : [x, s];
      const add = homeSurface(h, x2, s2, baseHeight(x2, -s2)) - baseHeight(x2, -s2);
      return g + (add > 0.03 ? add + 0.015 : add - 0.12);
    };
    const side = [h.hu + 2.6, h.hu + 1.9, h.hu + 1.2, h.hu + 0.5, h.hu], uu = [...side.map((u) => -u), ...[-0.72, -0.44, -0.2, 0, 0.2, 0.44, 0.72].map((k) => k * h.hu), ...[...side].reverse()].filter((u) => Math.abs(u) <= W + 1e-6);
    sheet(uu, [...span(-h.hv - h.drift, -h.hv, 10), ...span(-h.hv, V1, 4).slice(1)], ds, (u, v) => v > -h.hv && Math.abs(u) < h.hu);
  }
  for (const [key, q] of parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
    g.setIndex(q.idx);
    const m = new THREE.Mesh(g, snow[key >> 2]);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  }
  return out;
}
