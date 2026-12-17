// The old village at the top: the run starts in its square and goes down between its houses. Smaller,
// older and woodier than the town at the bottom: log houses on stone foundations, a chapel with a clock
// tower, the chairlift's top station, tall lantern masts with strings of lights high over the run, and two
// snowed-in barns you can ride up and jump off. Where it all stands is in villagemap.ts.
// Built in three blocks down the hill, so the ones past the fog are skipped.
import * as THREE from 'three';
import { HILL_W, START_S, baseHeight } from './terrain';
import { LIFT_X, seeded } from './course';
import { CHAPEL, LIFT_TOP, ROOFS, VMAP, VTREE, roofAdd, roofEnd, type Roof } from './villagemap';
import { tileOf, tileV } from './tracks';
import {
  CHASE, DARK, GREEN, MULTI, RED, SNOW, STEADY, STEEL, STONE, TWINKLE, V, WARM, WINDOW, WOOD,
  archLights, attic, dress, floorOf, ground, litTree, newKit, oldHouse, slope, smokeOver, stall, windowAt, wreath,
  type Kit, type Mats,
} from './chalet';

const CUTS = [60, 155]; // where the blocks meet

function chapel(K: Kit): void {
  const { solid, fine, glow, bulbs } = K;
  const C = CHAPEL, z = -C.s, nave = VMAP.chapel, wall = '#e9e2d4';
  const y = ground(C.x - C.hx, C.s - C.hs * 0.5), low = floorOf(nave) - 0.7, top = y + C.wall;
  // whitewashed walls on stone, a steep shingled roof, its ridge across
  solid.box(C.hx * 2 + 0.24, y + 0.5 - low, C.hs * 2 + 0.24, STONE, C.x, (y + 0.5 + low) / 2, z);
  solid.box(C.hx * 2, C.wall - 0.5, C.hs * 2, wall, C.x, y + 0.5 + (C.wall - 0.5) / 2, z);
  const over = 0.5, w = C.hs + over, L = C.hx * 2 + over * 2;
  attic(solid, wall, C.x, top, z, C.hs, (C.roof * over) / w, C.roof, C.hx * 2);
  for (const sd of [-1, 1]) {
    slope(solid, SNOW, C.x, top, z, w, C.roof, L, 0.4, sd, 0.2);
    slope(fine, DARK, C.x, top, z, w, C.roof, L + 0.04, 0.12, sd, -0.05);
  }
  for (const sz of [-1, 1]) for (const wx of [-0.1, 0.6]) {
    const rot = sz > 0 ? 0 : Math.PI, x = C.x + wx * C.hx;
    fine.plane(0.95, 2.0, STONE, x, y + 2.3, z + sz * C.hs, rot, 0.02);
    glow.plane(0.65, 1.7, wx < 0 ? '#ffcf6a' : '#ff8a5a', x, y + 2.3, z + sz * C.hs, rot, 0.04);
  }
  // the clock tower on the street: stone below, white above, a tall pointed spire
  const T = C.tower, H = C.towerH, tx = C.towerX, tl = floorOf(VMAP.tower) - 0.7;
  solid.box(T * 2 + 0.3, y + 1.4 - tl, T * 2 + 0.3, STONE, tx, (y + 1.4 + tl) / 2, z);
  solid.box(T * 2, H - 1.4, T * 2, wall, tx, y + 1.4 + (H - 1.4) / 2, z);
  fine.box(T * 2 + 0.3, 0.22, T * 2 + 0.3, DARK, tx, y + H - 2.4, z);
  solid.box(T * 2 + 0.5, 0.25, T * 2 + 0.5, DARK, tx, y + H, z);
  const spire = new THREE.ConeGeometry(T * 1.5, 4.6, 4);
  spire.rotateY(Math.PI / 4);
  solid.put(spire, '#4a3a4e', tx, y + H + 2.4, z);
  fine.box(0.1, 0.9, 0.1, '#e8c25a', tx, y + H + 5, z);
  fine.box(0.5, 0.1, 0.1, '#e8c25a', tx, y + H + 5.1, z);
  for (let f = 0; f < 4; f++) {
    const rot = (f * Math.PI) / 2, nx = Math.sin(rot), nz = Math.cos(rot), px = tx + nx * T, pz = z + nz * T;
    glow.plane(0.7, 1.2, '#ffb45a', px, y + H - 1.2, pz, rot, 0.03);
    const clock = new THREE.CircleGeometry(0.75, 14);
    clock.translate(0, 0, 0.04);
    glow.put(clock, '#fff4d6', px, y + H - 3.4, pz, rot);
    fine.plane(0.08, 0.6, DARK, px, y + H - 3.2, pz, rot, 0.06);
    fine.plane(0.42, 0.08, DARK, px + nz * 0.15, y + H - 3.4, pz - nx * 0.15, rot, 0.06);
  }
  fine.box(0.14, 2.2, 1.2, '#5b2b24', tx - T - 0.16, y + 1.1, z);
  wreath(K, tx - T, y + 3.0, z, -Math.PI / 2, 0.45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = tx + sx * (T + 0.08), cz = z + sz * (T + 0.08);
    bulbs.line(V(cx, y + 1.6, cz), V(cx, y + H - 0.2, cz), 0.55, { colors: [WARM], kind: TWINKLE });
    bulbs.line(V(tx + sx * (T + 0.3), y + H + 0.3, z + sz * (T + 0.3)), V(tx, y + H + 4.6, z), 0.5, { colors: [WARM], kind: CHASE });
  }
  bulbs.line(V(C.x - L / 2, top - 0.06, z + w + 0.04), V(C.x + L / 2, top - 0.06, z + w + 0.04), 0.45, { colors: [WARM], kind: STEADY });
}

/** The chairlift's top station: the cable's wheel under a canopy, and a lit hut wall at the back. */
function topStation(K: Kit): void {
  const { solid, fine, bulbs } = K;
  const T = LIFT_TOP, x = LIFT_X, z = -T.s, rect = { x, s: T.s, hx: T.hx, hs: T.hs }, low = floorOf(rect) - 0.5, y = ground(x, T.s);
  solid.box(T.hx * 2, Math.max(0.4, y + 0.12 - low), T.hs * 2, STONE, x, (y + 0.12 + low) / 2, z);
  solid.box(0.7, T.wheel, 0.7, STEEL, x, y + T.wheel / 2, z);
  solid.put(new THREE.CylinderGeometry(2.3, 2.3, 0.25, 14), STEEL, x, y + T.wheel + 0.3, z);
  for (const p of VMAP.liftPosts) if (p.r < 0.3) solid.put(new THREE.CylinderGeometry(0.15, 0.15, p.h + 0.8, 6), STEEL, p.x, y + p.h / 2 - 0.4, -p.s);
  solid.box(7, 0.3, 9, WOOD[1], x, y + 5.7, z);
  solid.box(7.2, 0.45, 9.2, SNOW, x, y + 6.05, z);
  fine.box(0.16, 2.4, 6, WOOD[0], x - 2.9, y + 1.2, z);
  windowAt(K, x - 2.8, y + 1.6, z, Math.PI / 2, 1.6, 0.8, RED);
  const cx = [x - 3.6, x + 3.6, x + 3.6, x - 3.6], cz = [z - 4.7, z - 4.7, z + 4.7, z + 4.7];
  for (let i = 0; i < 4; i++) bulbs.line(V(cx[i], y + 5.5, cz[i]), V(cx[(i + 1) % 4], y + 5.5, cz[(i + 1) % 4]), 0.55, { colors: i % 2 ? MULTI : [WARM], kind: i % 2 ? CHASE : STEADY });
}

/** The little square round the start: the lit tree and a stone well. (The stalls and houses come with the rest.) */
function startSquare(K: Kit): void {
  const { solid, fine, glow, bulbs } = K;
  const t = VTREE, y = ground(t.x, t.s), z = -t.s;
  solid.put(new THREE.CylinderGeometry(0.28, 0.35, 1.4, 6), DARK, t.x, y + 0.5, z);
  for (let i = 0; i < 3; i++) {
    const hh = t.h * 0.48;
    solid.put(new THREE.ConeGeometry(t.r * 1.35 * (1 - i * 0.24), hh, 8), GREEN, t.x, y + 0.9 + i * t.h * 0.235 + hh / 2, z);
  }
  bulbs.spiral(t.x, y + 1.2, z, t.r * 1.42, t.h - 1.2, 130, 8, { colors: MULTI, kind: TWINKLE });
  const star = new THREE.OctahedronGeometry(0.5, 0);
  star.scale(1, 1.3, 0.4);
  glow.put(star, '#ffd34a', t.x, y + t.h + 0.6, z);
  bulbs.add(t.x, y + t.h + 0.6, z, '#ffe27a', STEADY, 0, 3.2);
  const w = VMAP.well, wy = ground(w.x, w.s), wz = -w.s;
  solid.put(new THREE.CylinderGeometry(w.r, w.r * 1.05, 1.5, 9), STONE, w.x, wy + 0.2, wz);
  fine.put(new THREE.CylinderGeometry(w.r * 0.85, w.r * 0.85, 0.1, 9), SNOW, w.x, wy + 0.97, wz);
  for (const sx of [-1, 1]) solid.box(0.14, 2.2, 0.14, WOOD[0], w.x + sx * 0.9, wy + 1.5, wz);
  for (const sd of [-1, 1]) slope(solid, SNOW, w.x, wy + 2.4, wz, 0.95, 0.6, 2.4, 0.2, sd, 0.1);
}

function masts(kit: (s: number) => Kit): void {
  for (const m of VMAP.masts) {
    const { solid, fine, glow, bulbs } = kit(m.s), y = ground(m.x, m.s), z = -m.s, inX = -Math.sign(m.x);
    solid.put(new THREE.CylinderGeometry(0.09, 0.15, m.h + 0.6, 5), WOOD[1], m.x, y + m.h / 2 - 0.3, z);
    fine.box(0.6, 0.08, 0.08, DARK, m.x + inX * 0.3, y + 3.7, z);
    glow.box(0.32, 0.44, 0.32, WINDOW, m.x + inX * 0.5, y + 3.35, z);
    fine.box(0.46, 0.12, 0.46, SNOW, m.x + inX * 0.5, y + 3.63, z);
    bulbs.add(m.x + inX * 0.5, y + 3.35, z, '#ffcc80', STEADY, m.s, 2.8);
  }
  VMAP.strings.forEach((l, i) => {
    const sc = l.across ? { colors: i % 2 ? [WARM] : MULTI, kind: i % 2 ? TWINKLE : CHASE } : { colors: [WARM], kind: TWINKLE };
    kit((l.a[2] + l.b[2]) / 2).bulbs.line(V(l.a[0], l.a[1], -l.a[2]), V(l.b[0], l.b[1], -l.b[2]), l.across ? 0.65 : 0.9, sc, l.sag);
  });
}

/** Firewood, shovelled snow, the small lit firs. */
function bits(kit: (s: number) => Kit): void {
  for (const l of VMAP.logs) {
    const { fine } = kit(l.s), y = ground(l.x, l.s), z = -l.s;
    fine.box(l.hx * 2, l.h + 0.8, l.hs * 2, '#8a6242', l.x, y + l.h / 2 - 0.4, z);
    fine.box(l.hx * 2 + 0.2, 0.22, l.hs * 2 + 0.25, SNOW, l.x, y + l.h + 0.1, z);
    for (const sx of [-0.5, 0, 0.5]) fine.box(0.05, l.h, l.hs * 2 + 0.04, DARK, l.x + sx * l.hx, y + l.h / 2, z);
  }
  for (const p of VMAP.piles) {
    const g = new THREE.SphereGeometry(1, 7, 5);
    g.scale(p.r * 1.1, p.h, p.r);
    kit(p.s).fine.put(g, '#f7f5ff', p.x, ground(p.x, p.s) - 0.1, -p.s);
  }
  VMAP.trees.forEach((t, i) => litTree(kit(t.s), t, { colors: i % 3 ? [WARM] : MULTI, kind: TWINKLE }));
}

/** The snow on a barn roof and the bank up to it, in the snow's own material (so tracks show on it). */
function roofSnow(r: Roof, snow: THREE.Material[]): THREE.Mesh {
  const e = roofEnd(r) - 1e-3, tile = tileOf((r.s0 + e) / 2), nx = 8, ns = 32, hw = r.w / 2 - 1e-3;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const put = (x: number, y: number, s: number) => { pos.push(x, y, -s); uv.push((x + HILL_W / 2) / HILL_W, tileV(tile, s)); return pos.length / 3 - 1; };
  const S = (k: number) => r.s0 + ((e - r.s0) * k) / ns, X = (i: number) => r.x - hw + (2 * hw * i) / nx;
  const y = (x: number, s: number) => baseHeight(x, -s) + roofAdd(x, s) + 0.015;
  // how far the snow reaches down at the edge: to the ground along the bank, a thick layer on the roof
  const down = (x: number, s: number) => (s < r.s0 + r.ramp ? baseHeight(x, -s) - 0.15 : y(x, s) - 0.55);
  for (let k = 0; k <= ns; k++) for (let i = 0; i <= nx; i++) put(X(i), y(X(i), S(k)), S(k));
  for (let k = 0; k < ns; k++) for (let i = 0; i < nx; i++) {
    const a = k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  // the two sides and the lower end, with their own corners so the edges stay crisp
  for (const sx of [-1, 1]) for (let k = 0; k < ns; k++) {
    const x = r.x + sx * hw, s0 = S(k), s1 = S(k + 1);
    const a = put(x, y(x, s0), s0), b = put(x, y(x, s1), s1), c = put(x, down(x, s0), s0), d = put(x, down(x, s1 - 1e-3), s1);
    if (sx > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  for (let i = 0; i < nx; i++) {
    const a = put(X(i), y(X(i), e), e), b = put(X(i + 1), y(X(i + 1), e), e), c = put(X(i), y(X(i), e) - 0.55, e), d = put(X(i + 1), y(X(i + 1), e) - 0.55, e);
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, snow[tile]);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** The barn under a ride-up roof: log walls that follow the slope, a lit door at the lower end, lights along the edges. */
function barn(K: Kit, r: Roof): void {
  const { solid, fine, glow, bulbs } = K;
  const s0 = r.s0 + r.ramp, e = roofEnd(r), hw = r.w / 2 - 0.2, n = 6;
  const top = (x: number, s: number) => baseHeight(x, -s) + roofAdd(x, s) - 0.45;
  const v: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const sx of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = r.x + sx * hw, a = s0 + ((e - 0.2 - s0) * i) / n, b = s0 + ((e - 0.2 - s0) * (i + 1)) / n;
    const ta = [x, top(x, a), -a], tb = [x, top(x, b), -b], la = [x, baseHeight(x, -a) - 0.3, -a], lb = [x, baseHeight(x, -b) - 0.3, -b];
    if (sx > 0) quad(la, lb, tb, ta); else quad(lb, la, ta, tb);
  }
  const ez = -(e - 0.2), xl = r.x - hw, xr = r.x + hw, s = e - 0.2;
  quad([xr, baseHeight(xr, ez) - 0.3, ez], [xl, baseHeight(xl, ez) - 0.3, ez], [xl, top(xl, s), ez], [xr, top(xr, s), ez]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  solid.put(g, '#54382a', 0, 0, 0);
  const y = baseHeight(r.x, ez);
  fine.box(2.0, 1.9, 0.1, '#6b2f25', r.x, y + 0.85, ez - 0.03);
  glow.plane(1.4, 0.5, WINDOW, r.x, y + 1.45, ez - 0.08, Math.PI, 0.02);
  // the edges lit, so you see the way up; red and gold at the end where you fly
  const H = (x: number, q: number) => baseHeight(x, -q) + roofAdd(x, q) + 0.05;
  for (const sx of [-1, 1]) {
    const x = r.x + sx * (r.w / 2 + 0.06), xi = r.x + sx * (r.w / 2 - 0.02);
    for (let q = r.s0 + 5, i = 0; q < e; q += 0.6, i++) bulbs.add(x, H(xi, q) - 0.06, -q, WARM, CHASE, -i * 0.5, 1.1);
  }
  for (let i = 0; i <= 12; i++) {
    const x = r.x + r.w * (i / 12 - 0.5) * 0.99;
    bulbs.add(x, H(x, e - 0.01) - 0.2, -(e + 0.08), i % 2 ? '#ff3b4e' : '#ffcf3a', STEADY, i, 1.1);
  }
}

export class Village {
  readonly group = new THREE.Group();

  constructor(M: Mats, snow: THREE.Material[]) {
    const rnd = seeded(1899);
    const kits = [newKit(rnd), newKit(rnd), newKit(rnd)];
    const kit = (s: number) => kits[CUTS.filter((c) => s > c).length];
    for (const h of VMAP.houses) oldHouse(kit(h.s), h, h.row === 0);
    chapel(kit(CHAPEL.s));
    topStation(kit(LIFT_TOP.s));
    startSquare(kit(0));
    VMAP.stalls.forEach((s, i) => stall(kit(s.s), s, i));
    archLights(kit(START_S), START_S, 9, 0.5);
    masts(kit);
    bits(kit);
    for (const r of ROOFS) {
      barn(kit(r.s0 + r.ramp), r);
      this.group.add(roofSnow(r, snow));
    }
    // the smoke of the whole village is one draw call
    const tops = kits.flatMap((k) => k.smoke.splice(0));
    for (const k of kits) this.group.add(dress(k, M));
    const smoke = smokeOver(tops, M, rnd);
    if (smoke) this.group.add(smoke);
  }
}
