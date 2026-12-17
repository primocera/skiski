// The town at the bottom of the mountain: a street of chalets with balconies and smoking chimneys,
// down to a square with a big Christmas tree, a market and an ice rink, a church closing the street,
// and the chairlift's bottom station up a lane on the left. Christmas lights everywhere: along the roofs
// and balconies, icicles off the eaves, across the street, round the trees, the rink and the entrance arch.
// Draw calls: the solid town (one mesh, coloured per vertex), the small things and the warm windows, the
// trodden paths and the ice (they take the snow's night glow), the lights (one cloud of points that twinkle
// and chase) and the chimney smoke.
import * as THREE from 'three';
import { FINISH_S, baseHeight } from './terrain';
import { CHURCH, CHURCH_TOWER_S, HOUSES, LIFT_BASE, LIFT_X, RINK, SQUARE, STREET, TOWN_TREE, seeded, type House } from './course';
import {
  CHASE, DARK, GREEN, MULTI, PLASTER, RED, SHUTTERS, SNOW, STEADY, STEEL, STONE, TWINKLE, V, WARM, WINDOW, WOOD,
  asRect, attic, dress, floorOf, ground, litTree, newKit, overlaps, scheme, slope, windowAt, wreath,
  type Kit, type Mats, type Rect, type Round,
} from './chalet';
import type { Block, Post } from './rider';

const ARCH_HALF = 13;                    // the finish arch's posts (world.ts)
const LAMP_X = STREET + 0.35, LAMP_H = 4.4;
const RING_R = 10, RING_N = 16, RING_H = 2.4;
const STALL_X = 20.6;

// ---- where everything stands (shared by the look and the colliders) ----
interface Path { x0: number; s0: number; x1: number; s1: number; w: number }
interface Layout {
  lamps: Round[];
  stalls: (Rect & { side: number })[];
  benches: (Rect & { rot: number })[];
  snowmen: Round[];
  sleds: Rect[];
  piles: Round[];
  fences: Rect[];
  trees: Round[];        // small lit trees by the doors, in the market and by the church
  ring: Round[];         // the low posts round the big tree
  rinkBoards: Rect[];
  rinkPosts: Round[];
  church: Rect[];        // the nave and the tower
  hut: Rect;             // the lift attendant's hut
  liftPosts: Round[];    // the station's canopy posts and the wheel's pylon
  paths: Path[];
}

function layout(): Layout {
  const rnd = seeded(4242);
  const L: Layout = {
    lamps: [], stalls: [], benches: [], snowmen: [], sleds: [], piles: [], fences: [], trees: [], ring: [],
    rinkBoards: [], rinkPosts: [], church: [], hut: { x: LIFT_X, s: LIFT_BASE.s + 4.4, hx: 1.7, hs: 1.0, h: 2.9 }, liftPosts: [], paths: [],
  };
  const taken: Rect[] = HOUSES.map((h) => ({ x: h.x, s: h.s, hx: h.hx, hs: h.hs, h: 0 }));
  // open ground: the street, the lane to the lift, and the lanes either side of the square
  const laneEnd = LIFT_X + LIFT_BASE.hx;
  const open: Rect[] = [
    { x: 0, s: (1866 + CHURCH_TOWER_S) / 2, hx: STREET - 1, hs: (CHURCH_TOWER_S - 1866) / 2, h: 0 },
    { x: (laneEnd - STREET) / 2, s: LIFT_BASE.s, hx: (-laneEnd - STREET) / 2, hs: LIFT_BASE.lane, h: 0 },
    ...[-1, 1].map((sd) => ({ x: sd * 14.5, s: (SQUARE.s0 + SQUARE.s1) / 2, hx: 4, hs: (SQUARE.s1 - SQUARE.s0) / 2, h: 0 })),
  ];
  const fits = (r: Rect, m = 0.3) => !taken.some((t) => overlaps(r, t, m)) && !open.some((o) => overlaps(r, o));
  const take = <T extends Rect | Round>(list: T[], item: T, check = false): boolean => {
    const r: Rect = 'r' in item ? asRect(item as Round) : (item as Rect);
    if (check && !fits(r)) return false;
    list.push(item);
    taken.push(r);
    return true;
  };

  // the church and the lift station
  L.church.push({ x: CHURCH.x, s: CHURCH.s, hx: CHURCH.hx, hs: CHURCH.hs, h: CHURCH.wall + CHURCH.roof });
  L.church.push({ x: CHURCH.x, s: CHURCH_TOWER_S, hx: CHURCH.tower, hs: CHURCH.tower, h: CHURCH.towerH + 4.5 });
  for (const r of L.church) taken.push(r);
  taken.push(L.hut);
  for (const sx of [-1, 1]) for (const ss of [-1, 1]) take(L.liftPosts, { x: LIFT_X + sx * 2.9, s: LIFT_BASE.s + ss * 3.8, r: 0.15, h: 4.7 });
  take(L.liftPosts, { x: LIFT_X, s: LIFT_BASE.s, r: 0.4, h: LIFT_BASE.wheel });

  // the square: posts round the tree, the rink, market stalls down both sides, benches by the ice
  const t = TOWN_TREE;
  taken.push(asRect(t));
  for (let i = 0; i < RING_N; i++) {
    const a = (i / RING_N) * Math.PI * 2;
    take(L.ring, { x: t.x + Math.cos(a) * RING_R, s: t.s + Math.sin(a) * RING_R, r: 0.06, h: RING_H });
  }
  const R = RINK;
  for (const sx of [-1, 1]) {
    take(L.rinkBoards, { x: R.x + sx * R.hx, s: R.s, hx: 0.08, hs: R.hs, h: 1 });
    for (const ss of [-1, 1]) {
      take(L.rinkBoards, { x: R.x + sx * (R.gap + R.hx) / 2, s: R.s + ss * R.hs, hx: (R.hx - R.gap) / 2, hs: 0.08, h: 1 });
      L.rinkPosts.push({ x: R.x + sx * R.hx, s: R.s + ss * R.hs, r: 0.08, h: 2.6 }, { x: R.x + sx * R.gap, s: R.s + ss * R.hs, r: 0.08, h: 2.6 });
    }
    L.rinkPosts.push({ x: R.x + sx * R.hx, s: R.s, r: 0.08, h: 2.6 });
    for (const ss of [-1, 1]) take(L.benches, { x: R.x + sx * (R.hx + 1.7), s: R.s + ss * 2.6, hx: 0.35, hs: 0.95, h: 0.9, rot: -sx * Math.PI / 2 });
  }
  for (const side of [-1, 1]) for (let i = 0, s = SQUARE.s0 + 6; s < SQUARE.s1 - 4; s += 6.4, i++) {
    if (i === 4) take(L.trees, { x: side * STALL_X, s, r: 0.8, h: 3.4 }); // a gap to the houses behind, with a tree
    else take(L.stalls, { x: side * STALL_X, s, hx: 1.1, hs: 1.45, h: 3.2, side });
  }

  // street lanterns in pairs, from below the arch to the square, and from the square to the church
  const lampRow = (from: number, to: number) => {
    for (let s = from; s < to; s += 11) for (const sd of [-1, 1]) take(L.lamps, { x: sd * LAMP_X, s, r: 0.12, h: LAMP_H });
  };
  lampRow(1885, SQUARE.s0 - 3);
  lampRow(SQUARE.s1 + 5, CHURCH_TOWER_S - 4);

  // lit trees flanking the church door, benches by the nave, the churchyard fence
  for (const sd of [-1, 1]) {
    take(L.trees, { x: sd * 4.4, s: CHURCH_TOWER_S - 1.1, r: 0.9, h: 3.8 });
    take(L.benches, { x: sd * 7.2, s: CHURCH.s - 2, hx: 0.35, hs: 0.95, h: 0.9, rot: sd * Math.PI / 2 }, true);
    const fx = sd * (CHURCH.hx + 2.2), back = CHURCH.s + CHURCH.hs + 2.2;
    take(L.fences, { x: fx, s: (CHURCH.s + back) / 2, hx: 0.06, hs: (back - CHURCH.s) / 2, h: 0.9 }, true);
  }
  take(L.fences, { x: CHURCH.x, s: CHURCH.s + CHURCH.hs + 2.2, hx: CHURCH.hx + 2.2, hs: 0.06, h: 0.9 }, true);

  // snowmen, each with a sled beside him
  for (const [x, s] of [[-22.5, 1947.6], [22.5, 1947.6], [-43.5, 1898], [9.2, 2068], [-21.6, 2006.4], [-58, 1888]]) {
    if (!take(L.snowmen, { x, s, r: 0.6, h: 1.9 }, true)) continue;
    take(L.sleds, { x: x + (x < 0 ? 1.2 : -1.2), s: s + 0.4, hx: 0.3, hs: 0.6, h: 0.45 }, true);
  }

  // by the houses: a lit tree by the door, piles of shovelled snow, front gardens and paths behind
  for (const h of HOUSES) {
    const out = -h.side, fx = h.x + out * h.hx, door = h.s - 0.5 * h.hs;
    if (rnd() < 0.7) take(L.trees, { x: fx + out * 0.85, s: door - 1.15, r: 0.45, h: rnd(1.5, 2.1) }, true);
    if (rnd() < 0.45) take(L.piles, { x: h.x + h.side * h.hx * 0.4, s: h.s - h.hs - 1.1, r: rnd(0.6, 0.9), h: rnd(0.5, 0.8) }, true);
    if (h.row === 1) {
      const gx = fx + out * 3.5, ends = [h.s - h.hs, door - 0.8, door + 0.8, h.s + h.hs];
      const path: Path = { x0: fx, s0: door, x1: out * (STREET - 0.5), s1: door, w: 1.3 };
      const pr: Rect = { x: (path.x0 + path.x1) / 2, s: door, hx: Math.abs(path.x1 - path.x0) / 2, hs: 0.65, h: 0 };
      if (!HOUSES.some((o) => o !== h && overlaps(pr, { x: o.x, s: o.s, hx: o.hx, hs: o.hs, h: 0 }))) L.paths.push(path);
      for (const [a, b] of [[ends[0], ends[1]], [ends[2], ends[3]]]) take(L.fences, { x: gx, s: (a + b) / 2, hx: 0.06, hs: (b - a) / 2, h: 0.9 }, true);
      for (const ss of [-1, 1]) take(L.fences, { x: (fx + gx) / 2, s: h.s + ss * h.hs, hx: 1.75, hs: 0.06, h: 0.9 }, true);
    }
  }

  // trodden paths: up the lane to the lift, and along the market stalls
  L.paths.push({ x0: -STREET, s0: LIFT_BASE.s, x1: laneEnd, s1: LIFT_BASE.s, w: 2.4 });
  for (const sd of [-1, 1]) L.paths.push({ x0: sd * 17.9, s0: SQUARE.s0 + 1, x1: sd * 17.9, s1: SQUARE.s1 - 1, w: 2.2 });
  return L;
}
const LAYOUT = layout();

/** Everything solid in town: houses, the church, stalls, benches, fences and sleds as blocks; lamps, trees and the rest as posts. */
export function townColliders(): { blocks: Block[]; posts: Post[] } {
  const L = LAYOUT;
  const blocks: Block[] = HOUSES.map((h) => ({ x: h.x, z: -h.s, hx: h.hx, hz: h.hs, top: floorOf(h) + h.wall + h.roof }));
  for (const r of [...L.church, L.hut, ...L.stalls, ...L.benches, ...L.fences, ...L.sleds, ...L.rinkBoards]) {
    blocks.push({ x: r.x, z: -r.s, hx: r.hx, hz: r.hs, top: floorOf(r) + r.h });
  }
  const t = TOWN_TREE;
  const posts: Post[] = [{ x: t.x, z: -t.s, r: t.r, top: ground(t.x, t.s) + t.h }];
  for (const c of [...L.lamps, ...L.ring, ...L.rinkPosts, ...L.liftPosts, ...L.trees, ...L.snowmen, ...L.piles]) {
    posts.push({ x: c.x, z: -c.s, r: c.r, top: ground(c.x, c.s) + c.h });
  }
  return { blocks, posts };
}

// ---- the town's parts ----
function house(K: Kit, h: House): void {
  const { solid, bulbs, rnd } = K;
  const y0 = floorOf(h), z = -h.s, out = -h.side, two = h.wall > 4.6;
  const fx = h.x + out * h.hx, rotOut = out > 0 ? Math.PI / 2 : -Math.PI / 2;
  const split = two ? 2.7 : h.wall, top = y0 + h.wall;
  const wood = WOOD[h.color % WOOD.length], shut = rnd() < 0.75 ? SHUTTERS[(h.color + h.row) % SHUTTERS.length] : null;
  // plaster below, wood above on the tall ones, dark corner boards; sunk a little into the snow
  solid.box(h.hx * 2, split + 1, h.hs * 2, PLASTER[h.color], h.x, y0 + (split - 1) / 2, z);
  if (two) {
    solid.box(h.hx * 2, h.wall - split, h.hs * 2, wood, h.x, y0 + (split + h.wall) / 2, z);
    solid.box(h.hx * 2 + 0.14, 0.2, h.hs * 2 + 0.14, DARK, h.x, y0 + split, z);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.fine.box(0.24, h.wall + 0.2, 0.24, DARK, h.x + sx * h.hx, y0 + h.wall / 2 - 0.1, z + sz * h.hs);
  // the roof: a wooden attic under two snowy slopes, the ridge across, the gable end to the street
  const over = 0.7, w = h.hs + over, L = h.hx * 2 + over * 2, eave = (h.roof * over) / w;
  attic(solid, wood, h.x, top, z, h.hs, eave, h.roof, h.hx * 2);
  for (const sd of [-1, 1]) {
    slope(solid, SNOW, h.x, top, z, w, h.roof, L, 0.34, sd, 0.17);
    slope(solid, DARK, h.x, top, z, w, h.roof, L + 0.02, 0.12, sd, -0.05);
    for (const gx of [-1, 1]) slope(solid, DARK, h.x + gx * (L / 2 - 0.04), top, z, w, h.roof, 0.14, 0.36, sd, 0.02);
  }
  solid.box(L, 0.3, 0.55, SNOW, h.x, top + h.roof + 0.2, z);
  // a chimney, with smoke
  if (h.chimney) {
    const cx = h.x + h.side * h.hx * 0.4, cz = z + h.chimney * w * 0.45, roofY = top + h.roof * 0.55, ct = top + h.roof + 0.9;
    solid.box(0.75, ct - roofY + 0.5, 0.75, STONE, cx, (ct + roofY - 0.5) / 2, cz);
    solid.box(0.95, 0.2, 0.95, SNOW, cx, ct + 0.1, cz);
    K.smoke.push(cx, ct + 0.3, cz);
  }
  // windows on the end facing the street and on both long sides, a door with a wreath and a lamp
  const floors = two ? [1.45, 3.75] : [1.6];
  const door = z + 0.5 * h.hs;
  for (const fl of floors) for (const ws of [-0.5, 0.5]) {
    if (fl === floors[0] && ws > 0) continue;
    windowAt(K, fx, y0 + fl, z + ws * h.hs, rotOut, 0.95, 0.9, shut);
  }
  for (const sz of [-1, 1]) for (const fl of floors) for (const wx of [-0.45, 0.45]) {
    windowAt(K, h.x + wx * h.hx, y0 + fl, z + sz * h.hs, sz > 0 ? 0 : Math.PI, 0.95, 0.9, shut);
  }
  if (h.roof > 2.6) windowAt(K, fx, top + eave + (h.roof - eave) * 0.3, z, rotOut, 0.55, 0.55);
  K.fine.box(0.1, 2.25, 1.35, DARK, fx + out * 0.03, y0 + 1.05, door);
  K.fine.box(0.12, 2.0, 1.1, '#5b2b24', fx + out * 0.06, y0 + 0.95, door);
  K.fine.box(0.75, 0.12, 1.7, SNOW, fx + out * 0.37, y0 + 2.35, door);
  wreath(K, fx + out * 0.06, y0 + 1.4, door, rotOut);
  bulbs.add(fx + out * 0.3, y0 + 2.1, door - 0.95, WARM, STEADY, rnd() * 6, 1.8);
  // a balcony on the upper floor, its rail strung with lights
  if (h.balcony) {
    const by = y0 + split, bw = h.hs * 0.86, bx = fx + out * 0.65;
    K.fine.box(1.3, 0.16, bw * 2, wood, bx, by, z);
    K.fine.box(1.3, 0.08, bw * 2, SNOW, bx, by + 0.12, z);
    K.fine.box(0.1, 0.1, bw * 2, wood, fx + out * 1.27, by + 1.0, z);
    for (const sz of [-1, 1]) K.fine.box(1.3, 0.1, 0.1, wood, bx, by + 1.0, z + sz * bw);
    for (let k = -bw; k <= bw + 1e-3; k += 0.42) K.fine.box(0.07, 0.95, 0.12, wood, fx + out * 1.27, by + 0.5, z + k);
    bulbs.line(V(fx + out * 1.32, by + 1.08, z - bw), V(fx + out * 1.32, by + 1.08, z + bw), 0.32, { colors: MULTI, kind: CHASE });
  }
  // Christmas lights up the gable facing the street, and icicles off the eaves
  const sc = scheme(rnd);
  const gx = h.x + out * (h.hx + over + 0.08);
  const peak = V(gx, top + h.roof + 0.05, z);
  bulbs.line(V(gx, top + 0.02, z - w), peak, 0.42, sc);
  bulbs.line(peak, V(gx, top + 0.02, z + w), 0.42, sc);
  const x0 = h.x - h.hx - over, x1 = h.x + h.hx + over;
  if (h.row === 0) {
    for (const sz of [-1, 1]) bulbs.icicles(V(x0, top - 0.08, z + sz * (w + 0.04)), V(x1, top - 0.08, z + sz * (w + 0.04)), 0.34);
  } else {
    bulbs.line(V(x0, top - 0.06, z + w + 0.04), V(x1, top - 0.06, z + w + 0.04), 0.5, sc);
  }
}

function church(K: Kit): void {
  const { solid, glow, bulbs } = K;
  const C = CHURCH, nave = LAYOUT.church[0], tower = LAYOUT.church[1];
  const y0 = floorOf(nave), z = -C.s, top = y0 + C.wall, wall = '#f1ead9';
  // the nave: white walls, a steep snowy roof with its ridge down the street
  solid.box(C.hx * 2, C.wall + 1, C.hs * 2, wall, C.x, y0 + (C.wall - 1) / 2, z);
  const over = 0.6, w = C.hx + over, eave = (C.roof * over) / w, L = C.hs * 2 + over * 2;
  attic(solid, wall, C.x, top, z, C.hx, eave, C.roof, C.hs * 2, true);
  for (const sd of [-1, 1]) {
    slope(solid, SNOW, C.x, top, z, w, C.roof, L, 0.36, sd, 0.18, true);
    slope(solid, DARK, C.x, top, z, w, C.roof, L + 0.02, 0.12, sd, -0.05, true);
  }
  solid.box(0.55, 0.3, L, SNOW, C.x, top + C.roof + 0.2, z);
  // tall coloured windows down both sides, a round one at the back
  const STAINED = ['#ffcf6a', '#ff7a5a', '#6ab0ff', '#ffe9a8'];
  for (const sx of [-1, 1]) for (let k = 0, s = -C.hs + 2.6; s < C.hs - 1.5; s += 3.3, k++) {
    const rot = sx > 0 ? Math.PI / 2 : -Math.PI / 2, wx = C.x + sx * C.hx;
    solid.plane(1.2, 2.6, STONE, wx, y0 + 3.2, z + s, rot, 0.02);
    glow.plane(0.9, 2.3, STAINED[k % STAINED.length], wx, y0 + 3.2, z + s, rot, 0.04);
  }
  const rose = new THREE.CircleGeometry(1.0, 14);
  rose.translate(0, 0, 0.04);
  glow.put(rose, '#ff9a6a', C.x, top + 1.4, z - C.hs, Math.PI);
  // the tower: belfry openings lit warm, a clock on each face, an onion dome and a cross
  const ty = floorOf(tower), tz = -CHURCH_TOWER_S, T = C.tower, H = C.towerH;
  solid.box(T * 2, H + 1, T * 2, wall, C.x, ty + (H - 1) / 2, tz);
  solid.box(T * 2 + 0.3, 0.3, T * 2 + 0.3, DARK, C.x, ty + H, tz);
  solid.box(T * 2 + 0.2, 0.25, T * 2 + 0.2, STONE, C.x, ty + H - 4.6, tz);
  for (let f = 0; f < 4; f++) {
    const rot = (f * Math.PI) / 2, nx = Math.sin(rot), nz = Math.cos(rot);
    glow.plane(0.8, 1.5, '#ffb45a', C.x + nx * T, ty + H - 1.6, tz + nz * T, rot, 0.03);
    const clock = new THREE.CircleGeometry(0.72, 16);
    clock.translate(0, 0, 0.04);
    glow.put(clock, '#fff4d6', C.x + nx * T, ty + H - 3.6, tz + nz * T, rot);
    K.fine.plane(0.07, 0.55, DARK, C.x + nx * T, ty + H - 3.4, tz + nz * T, rot, 0.06);
    K.fine.plane(0.4, 0.07, DARK, C.x + nx * T, ty + H - 3.6, tz + nz * T, rot, 0.06);
  }
  const prof = [[T * 0.95, 0], [T * 1.08, 0.6], [T * 0.95, 1.5], [0.55, 2.3], [0.18, 2.8], [0.1, 3.4], [0, 3.5]].map(([r, y]) => new THREE.Vector2(r, y));
  solid.put(new THREE.LatheGeometry(prof, 10), '#3f7a6a', C.x, ty + H + 0.15, tz);
  solid.box(0.12, 1.0, 0.12, '#e8c25a', C.x, ty + H + 4.1, tz);
  solid.box(0.6, 0.12, 0.12, '#e8c25a', C.x, ty + H + 4.25, tz);
  // the door, under a big wreath
  solid.box(1.7, 2.7, 0.14, '#5b2b24', C.x, ty + 1.35, tz + T + 0.04);
  solid.box(2.1, 0.2, 0.9, SNOW, C.x, ty + 2.85, tz + T + 0.35);
  wreath(K, C.x, ty + 3.8, tz + T, 0, 0.55);
  // lights: up the tower's corners, round the dome, icicles off the nave, up its front gable
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = C.x + sx * (T + 0.06), cz = tz + sz * (T + 0.06);
    bulbs.line(V(cx, ty + 0.6, cz), V(cx, ty + H - 0.2, cz), 0.4, { colors: [WARM], kind: TWINKLE });
  }
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    bulbs.add(C.x + Math.cos(a) * (T * 1.1), ty + H + 0.8, tz + Math.sin(a) * (T * 1.1), WARM, CHASE, -i * 0.6);
  }
  for (const sx of [-1, 1]) bulbs.icicles(V(C.x + sx * (w + 0.04), top - 0.08, z + L / 2), V(C.x + sx * (w + 0.04), top - 0.08, z - L / 2), 0.36);
  const fz = z + C.hs + over + 0.08, peak = V(C.x, top + C.roof + 0.05, fz);
  bulbs.line(V(C.x - w, top + 0.02, fz), peak, 0.4, { colors: [WARM], kind: STEADY });
  bulbs.line(peak, V(C.x + w, top + 0.02, fz), 0.4, { colors: [WARM], kind: STEADY });
}

function liftStation(K: Kit): void {
  const { solid, glow, bulbs } = K;
  const B = LIFT_BASE, x = LIFT_X, z = -B.s, y = floorOf({ x, s: B.s, hx: 3.5, hs: 5 });
  // a wooden deck under a canopy, the cable's wheel on its pylon
  solid.box(7, 0.4, 10.5, WOOD[0], x, y - 0.1, z);
  solid.box(0.7, B.wheel, 0.7, STEEL, x, y + B.wheel / 2, z);
  solid.put(new THREE.CylinderGeometry(2.3, 2.3, 0.25, 18), STEEL, x, y + B.wheel + 0.3, z);
  for (const p of LAYOUT.liftPosts) if (p.r < 0.3) solid.put(new THREE.CylinderGeometry(0.15, 0.15, p.h, 6), STEEL, p.x, y + p.h / 2, -p.s);
  solid.box(6.6, 0.3, 9.6, STEEL, x, y + 4.75, z);
  solid.box(6.8, 0.25, 9.8, SNOW, x, y + 5.0, z);
  const cx = [x - 3.45, x + 3.45, x + 3.45, x - 3.45], cz = [z - 4.95, z - 4.95, z + 4.95, z + 4.95];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    bulbs.line(V(cx[i], y + 4.55, cz[i]), V(cx[j], y + 4.55, cz[j]), 0.4, i % 2 ? { colors: MULTI, kind: CHASE } : { colors: [WARM], kind: STEADY });
  }
  // the attendant's hut, its windows lit, a lantern by the door
  const hut = LAYOUT.hut, hz = -hut.s;
  solid.box(hut.hx * 2, hut.h + 0.5, hut.hs * 2, WOOD[2], hut.x, y + (hut.h - 0.5) / 2, hz);
  solid.box(hut.hx * 2 + 0.5, 0.3, hut.hs * 2 + 0.5, SNOW, hut.x, y + hut.h + 0.15, hz);
  windowAt(K, hut.x + hut.hx, y + 1.6, hz, Math.PI / 2, 1.1, 0.8, SHUTTERS[1]);
  windowAt(K, hut.x, y + 1.6, hz + hut.hs, 0, 1.4, 0.8);
  glow.box(0.3, 0.4, 0.3, WINDOW, hut.x + hut.hx + 0.2, y + 2.4, hz + hut.hs + 0.2);
  bulbs.add(hut.x + hut.hx + 0.2, y + 2.4, hz + hut.hs + 0.2, WARM, STEADY, 0, 2.2);
}

function square(K: Kit): void {
  const { solid, glow, flat, bulbs, rnd } = K;
  // the big tree: stacked cones, lights spiralling round, a star on top, strings down to the ring of posts
  const t = TOWN_TREE, ty = ground(t.x, t.s), tz = -t.s;
  for (let i = 0; i < 4; i++) {
    const r = t.r * 1.5 * (1 - i * 0.2), hh = t.h * 0.42;
    solid.put(new THREE.ConeGeometry(r, hh, 9), GREEN, t.x, ty + 1 + i * t.h * 0.2 + hh / 2, tz);
  }
  solid.put(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 7), DARK, t.x, ty + 0.8, tz);
  for (let i = 0; i < 300; i++) {
    const f = i / 300, a = f * Math.PI * 2 * 10;
    const yy = 1.4 + f * (t.h - 1.6), rr = t.r * 1.55 * (1 - f * 0.92) + 0.1;
    bulbs.add(t.x + Math.cos(a) * rr, ty + yy, tz + Math.sin(a) * rr, MULTI[i % MULTI.length], i % 3 ? TWINKLE : CHASE, i % 3 ? rnd() * 6.28 : -i * 0.3);
  }
  const star = new THREE.OctahedronGeometry(0.7, 0);
  star.scale(1, 1.3, 0.4);
  glow.put(star, '#ffd34a', t.x, ty + t.h + 0.9, tz);
  bulbs.add(t.x, ty + t.h + 0.9, tz, '#ffe27a', STEADY, 0, 4);
  const crown = V(t.x, ty + t.h - 0.4, tz);
  for (const p of LAYOUT.ring) solid.put(new THREE.CylinderGeometry(0.05, 0.06, p.h + 0.1, 5), DARK, p.x, ground(p.x, p.s) + p.h / 2, -p.s);
  LAYOUT.ring.forEach((p, i) => {
    const q = LAYOUT.ring[(i + 1) % LAYOUT.ring.length];
    const a = V(p.x, ground(p.x, p.s) + p.h, -p.s), b = V(q.x, ground(q.x, q.s) + q.h, -q.s);
    bulbs.line(a, b, 0.5, { colors: [WARM], kind: TWINKLE }, 0.35);
    if (i % 2 === 0) bulbs.line(crown, a, 0.6, { colors: MULTI, kind: CHASE }, 0.6);
  });
  // the rink: ice, white boards with a red rail, lights strung round on posts
  const R = RINK, rz = -R.s;
  const ice = new THREE.PlaneGeometry(R.hx * 2, R.hs * 2, 8, 6);
  ice.rotateX(-Math.PI / 2);
  const ip = ice.getAttribute('position');
  for (let i = 0; i < ip.count; i++) ip.setY(i, baseHeight(R.x + ip.getX(i), rz + ip.getZ(i)) + 0.05);
  ice.computeVertexNormals();
  flat.put(ice, '#cfe6f5', R.x, 0, rz);
  for (const b of LAYOUT.rinkBoards) {
    const by = ground(b.x, b.s);
    solid.box(b.hx * 2, b.h, b.hs * 2, SNOW, b.x, by + b.h / 2 - 0.1, -b.s);
    solid.box(b.hx * 2 + 0.04, 0.12, b.hs * 2 + 0.04, RED, b.x, by + b.h - 0.05, -b.s);
  }
  for (const p of LAYOUT.rinkPosts) solid.put(new THREE.CylinderGeometry(0.06, 0.08, p.h, 5), DARK, p.x, ground(p.x, p.s) + p.h / 2, -p.s);
  const round = [...LAYOUT.rinkPosts].sort((a, b) => Math.atan2(a.s - R.s, a.x - R.x) - Math.atan2(b.s - R.s, b.x - R.x));
  round.forEach((p, i) => {
    const q = round[(i + 1) % round.length];
    bulbs.line(V(p.x, ground(p.x, p.s) + p.h, -p.s), V(q.x, ground(q.x, q.s) + q.h, -q.s), 0.4, { colors: MULTI, kind: CHASE }, 0.3);
  });
  // market stalls: wooden booths, snowy roofs, striped valances, warm light inside
  LAYOUT.stalls.forEach((st, i) => {
    const f = -st.side, y = floorOf(st), z = -st.s, hx = st.hx, hs = st.hs, wood = WOOD[i % WOOD.length];
    solid.box(0.12, 2.4, hs * 2, wood, st.x - f * (hx - 0.06), y + 1.1, z);
    for (const sz of [-1, 1]) solid.box(hx * 2, 2.4, 0.1, wood, st.x, y + 1.1, z + sz * (hs - 0.05));
    solid.box(0.55, 1.05, hs * 2 - 0.2, DARK, st.x + f * (hx - 0.3), y + 0.5, z);
    for (let k = 0; k < 3; k++) K.fine.box(0.3, 0.25, 0.4, MULTI[(i + k) % MULTI.length], st.x + f * (hx - 0.3), y + 1.17, z + (k - 1) * 0.75);
    for (const sd of [-1, 1]) slope(solid, SNOW, st.x, y + 2.3, z, hx + 0.4, 0.9, hs * 2 + 0.4, 0.22, sd, 0.1, true);
    solid.box(0.06, 0.35, hs * 2 + 0.3, i % 2 ? RED : '#2f7a4a', st.x + f * (hx + 0.4), y + 2.15, z);
    glow.plane(hs * 1.6, 1.0, '#ffb45a', st.x - f * (hx - 0.14), y + 1.75, z, f > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
    const front = st.x + f * (hx + 0.45);
    bulbs.line(V(front, y + 1.95, z - hs - 0.1), V(front, y + 1.95, z + hs + 0.1), 0.3, { colors: i % 3 ? [WARM] : MULTI, kind: TWINKLE }, 0.15);
  });
}

function street(K: Kit): void {
  const { solid, glow, bulbs } = K;
  // lanterns on posts; strings of lights across the street between each pair
  for (const l of LAYOUT.lamps) {
    const y = ground(l.x, l.s), z = -l.s, inX = -Math.sign(l.x);
    solid.put(new THREE.CylinderGeometry(0.07, 0.11, l.h, 6), STEEL, l.x, y + l.h / 2, z);
    K.fine.box(0.7, 0.07, 0.07, STEEL, l.x + inX * 0.3, y + l.h - 0.3, z);
    glow.box(0.3, 0.42, 0.3, WINDOW, l.x + inX * 0.55, y + l.h - 0.6, z);
    solid.box(0.42, 0.1, 0.42, STEEL, l.x + inX * 0.55, y + l.h - 0.35, z);
    bulbs.add(l.x + inX * 0.55, y + l.h - 0.6, z, '#ffcc80', STEADY, l.s, 2.6);
  }
  LAYOUT.lamps.filter((l) => l.x < 0).forEach((l, i) => {
    const z = -l.s, a = V(-LAMP_X, ground(-LAMP_X, l.s) + LAMP_H + 0.05, z), b = V(LAMP_X, ground(LAMP_X, l.s) + LAMP_H + 0.05, z);
    bulbs.line(a, b, 0.5, i % 2 ? { colors: [WARM], kind: TWINKLE } : { colors: MULTI, kind: CHASE }, 1.0);
  });
  // the finish arch at the way into town, lit along its banner and up its posts
  const az = -FINISH_S, ay = Math.max(ground(-ARCH_HALF, FINISH_S), ground(ARCH_HALF, FINISH_S)) + 7;
  for (const sz of [-1, 1]) for (const dy of [-0.68, 0.68]) {
    bulbs.line(V(-ARCH_HALF - 0.3, ay + dy, az + sz * 0.17), V(ARCH_HALF + 0.3, ay + dy, az + sz * 0.17), 0.36, { colors: MULTI, kind: CHASE });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (ARCH_HALF - 0.22), y = ground(x, FINISH_S);
    bulbs.line(V(x, y + 0.4, az + sz * 0.2), V(x, ay - 0.7, az + sz * 0.2), 0.36, { colors: [WARM], kind: TWINKLE });
  }
}

/** Benches, snowmen, sleds, fences, piles of snow, the small lit trees, the trodden paths. */
function bits(K: Kit): void {
  const { fine, flat, rnd } = K;
  for (const b of LAYOUT.benches) {
    const y = ground(b.x, b.s), z = -b.s, wood = WOOD[2];
    const seat = new THREE.BoxGeometry(1.8, 0.08, 0.45); seat.translate(0, 0.45, 0);
    const back = new THREE.BoxGeometry(1.8, 0.4, 0.07); back.translate(0, 0.8, -0.22);
    const snow = new THREE.BoxGeometry(1.7, 0.06, 0.4); snow.translate(0, 0.51, 0);
    fine.put(seat, wood, b.x, y, z, b.rot);
    fine.put(back, wood, b.x, y, z, b.rot);
    fine.put(snow, SNOW, b.x, y, z, b.rot);
    for (const sx of [-0.75, 0.75]) {
      const leg = new THREE.BoxGeometry(0.08, 0.9, 0.45); leg.translate(sx, 0.4, -0.02);
      fine.put(leg, DARK, b.x, y, z, b.rot);
    }
  }
  for (const m of LAYOUT.snowmen) {
    const y = ground(m.x, m.s), z = -m.s, face = m.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    fine.put(new THREE.SphereGeometry(0.58, 8, 6), '#fbfaff', m.x, y + 0.42, z);
    fine.put(new THREE.SphereGeometry(0.42, 8, 6), '#fbfaff', m.x, y + 1.1, z);
    fine.put(new THREE.SphereGeometry(0.29, 8, 6), '#fbfaff', m.x, y + 1.6, z);
    const nose = new THREE.ConeGeometry(0.06, 0.32, 6); nose.rotateX(Math.PI / 2); nose.translate(0, 1.6, 0.42);
    fine.put(nose, '#ff8a2a', m.x, y, z, face);
    const hat = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8); hat.translate(0, 1.95, 0);
    fine.put(hat, DARK, m.x, y, z);
    const brim = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 8); brim.translate(0, 1.8, 0);
    fine.put(brim, DARK, m.x, y, z);
    const scarf = new THREE.TorusGeometry(0.3, 0.07, 5, 10); scarf.rotateX(Math.PI / 2); scarf.translate(0, 1.38, 0);
    fine.put(scarf, RED, m.x, y, z);
    for (const ex of [-0.1, 0.1]) {
      const eye = new THREE.BoxGeometry(0.06, 0.06, 0.04); eye.translate(ex, 1.68, 0.27);
      fine.put(eye, DARK, m.x, y, z, face);
    }
  }
  for (const s of LAYOUT.sleds) {
    const y = ground(s.x, s.s), z = -s.s;
    fine.box(0.5, 0.06, 1.0, RED, s.x, y + 0.28, z);
    for (const sx of [-0.22, 0.22]) {
      fine.box(0.05, 0.08, 1.2, DARK, s.x + sx, y + 0.06, z);
      for (const sz of [-0.35, 0.35]) fine.box(0.05, 0.24, 0.05, DARK, s.x + sx, y + 0.16, z + sz);
    }
  }
  for (const f of LAYOUT.fences) {
    const along = f.hx > f.hs, len = (along ? f.hx : f.hs) * 2, y = ground(f.x, f.s), z = -f.s;
    for (const ry of [0.4, 0.75]) fine.box(along ? len : 0.06, 0.08, along ? 0.06 : len, WOOD[2], f.x, y + ry, z);
    fine.box(along ? len : 0.1, 0.06, along ? 0.1 : len, SNOW, f.x, y + 0.82, z);
    const n = Math.max(1, Math.round(len / 1.9));
    for (let i = 0; i <= n; i++) {
      const k = -len / 2 + (i * len) / n, px = f.x + (along ? k : 0), ps = f.s + (along ? 0 : k);
      fine.box(0.1, 0.95, 0.1, WOOD[1], px, ground(px, ps) + 0.4, -ps);
    }
  }
  for (const p of LAYOUT.piles) {
    const y = ground(p.x, p.s), z = -p.s;
    for (let i = 0; i < 2; i++) {
      const g = new THREE.SphereGeometry(1, 8, 6);
      g.scale(p.r * (1 - i * 0.35), p.h * (1 - i * 0.2), p.r * 0.85 * (1 - i * 0.35));
      fine.put(g, '#f7f5ff', p.x + i * p.r * 0.5, y - 0.1, z + i * p.r * 0.3);
    }
  }
  for (const t of LAYOUT.trees) litTree(K, t, scheme(rnd));
  // trodden paths: a strip just above the snow, following it
  for (const p of LAYOUT.paths) {
    const len = Math.hypot(p.x1 - p.x0, p.s1 - p.s0), n = Math.max(1, Math.ceil(len / 1.5));
    const nx = (-(p.s1 - p.s0) / len) * p.w / 2, ns = ((p.x1 - p.x0) / len) * p.w / 2;
    const at = (k: number, sd: number) => {
      const x = p.x0 + (p.x1 - p.x0) * k + sd * nx, s = p.s0 + (p.s1 - p.s0) * k + sd * ns;
      return [x, ground(x, s) + 0.04, -s];
    };
    const pos: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = at(i / n, -1), b = at(i / n, 1), c = at((i + 1) / n, -1), d = at((i + 1) / n, 1);
      pos.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    flat.put(g, '#d4d0e4', 0, 0, 0);
  }
}

export class Town {
  readonly group: THREE.Group;

  constructor(M: Mats) {
    const K = newKit(seeded(2512));
    for (const h of HOUSES) house(K, h);
    church(K);
    liftStation(K);
    square(K);
    street(K);
    bits(K);
    this.group = dress(K, M);
  }
}
