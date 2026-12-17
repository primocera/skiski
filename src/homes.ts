// Every house on the mountain: in the top village, the lone huts in the forest, the town at the bottom.
// They are laid out anew each time the game loads: loose clusters, every size, turned every way. Their roofs
// are real snow: you can land on any of them, and many have a snowdrift blown up against the uphill end,
// so you ride straight on, along the roof and off the far end. Plain numbers, no three.js: the physics, the
// builder (chalet.ts) and the tests all read the same shapes.
import { KICKERS, TOWN_S0, baseHeight, type Ground } from './terrain';
import { inHit } from './wild';
import type { Rider, StepEvents } from './rider';

export type Zone = 'village' | 'forest' | 'town';
/**
 * A house. Its own axes: v runs along the ridge (from the uphill end -hv to the downhill end +hv), u across
 * it; `yaw` turns them (0 = the ridge points straight down the hill). hu and hv reach to the edge of the roof.
 */
export interface Home {
  x: number; s: number; yaw: number; hu: number; hv: number;
  eave: number;    // height of the roof's side edges at the uphill end
  tilt: number;    // how much they rise per metre towards the downhill end (below 0: the roof leans downhill)
  rh: number;      // the ridge, this much above the edges
  drift: number;   // length of the snowdrift up onto the roof (0 = none)
  zone: Zone;
  look: number;    // 0..1, picks colours and lights
  chimney: boolean;
}
/** A turned rectangle on the snow. */
export interface Area { x: number; s: number; yaw: number; hu: number; hv: number }

const EAVES = 0.5;          // the roof reaches this far past the walls
export const wallsOf = (h: Home) => ({ wu: h.hu - EAVES, wv: h.hv - EAVES });
const DRIFT_W = 2.6;        // how far a drift falls away to each side
const BODY = 0.35, STEP_UP = 0.4;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const ground = (x: number, s: number) => baseHeight(x, -s);

// ---- shapes ----
/** A place in a house's own axes, and back. */
export const toLocal = (h: Area, x: number, s: number): [number, number] => {
  const c = Math.cos(h.yaw), n = Math.sin(h.yaw), dx = x - h.x, ds = s - h.s;
  return [dx * c - ds * n, dx * n + ds * c];
};
export const toWorld = (h: Area, u: number, v: number): [number, number] => {
  const c = Math.cos(h.yaw), n = Math.sin(h.yaw);
  return [h.x + u * c + v * n, h.s - u * n + v * c];
};

/** Height of the snow on the roof at (u, v): two slopes with a rounded ridge. */
export function roofY(h: Home, u: number, v: number): number {
  const q = Math.min(1, Math.abs(u) / h.hu), ridge = (Math.sqrt(q * q + 0.03) - 0.1732) / (Math.sqrt(1.03) - 0.1732);
  return h.eave + h.tilt * (v + h.hv) + h.rh * (1 - ridge);
}

/** How far down the sides of the house its drift runs. */
const alongside = (h: Home) => Math.min(5, h.hv * 1.4);

/** The house's snow at (x, s) over ground at height g: the roof, the drift, or just g. */
export function homeSurface(h: Home, x: number, s: number, g: number): number {
  const [u, v] = toLocal(h, x, s), au = Math.abs(u);
  if (au <= h.hu && Math.abs(v) <= h.hv) return Math.max(g, roofY(h, u, v));
  if (!h.drift || v < -h.hv - h.drift || v > -h.hv + alongside(h) || au > h.hu + DRIFT_W) return g;
  const a = v < -h.hv ? smooth(1 - (-h.hv - v) / h.drift) : 1 - smooth((v + h.hv) / alongside(h));
  const b = 1 - smooth((au - h.hu * 0.9) / (DRIFT_W + h.hu * 0.1));
  return g + Math.max(0, roofY(h, clamp(u, -h.hu, h.hu), Math.max(v, -h.hv)) - g) * a * b;
}

// ---- finding the few near you ----
const BAND = 16;
export class HomeMap {
  private bands = new Map<number, Home[]>();
  constructor(readonly homes: readonly Home[]) {
    for (const h of homes) {
      const R = Math.hypot(h.hu + DRIFT_W, h.hv + h.drift) + 1;
      for (let k = Math.floor((h.s - R) / BAND); k <= Math.floor((h.s + R) / BAND); k++) {
        const b = this.bands.get(k);
        if (b) b.push(h); else this.bands.set(k, [h]);
      }
    }
  }
  near(s: number): readonly Home[] { return this.bands.get(Math.floor(s / BAND)) ?? []; }

  /** Ground height g at (x, z) with the roofs and drifts on it. */
  over(x: number, z: number, g: number): number {
    let y = g;
    for (const h of this.near(-z)) if (Math.abs(x - h.x) < 24) y = Math.max(y, homeSurface(h, x, -z, g));
    return y;
  }

  /** The house whose roof this is on or just over, if any. */
  roofAt(x: number, y: number, z: number): Home | null {
    for (const h of this.near(-z)) {
      const [u, v] = toLocal(h, x, -z);
      if (Math.abs(u) <= h.hu && Math.abs(v) <= h.hv && Math.abs(y - roofY(h, u, v)) < 0.35) return h;
    }
    return null;
  }

  /** Bump off the walls: pushed out of the nearest side, most of the speed into it lost. Up on the roof nothing happens. */
  collide(r: Rider, ev: StepEvents): void {
    for (const h of this.near(-r.z)) {
      const [u, v] = toLocal(h, r.x, -r.z);
      const ou = h.hu + BODY - Math.abs(u), ov = h.hv + BODY - Math.abs(v);
      if (ou <= 0 || ov <= 0) continue;
      if (r.y > roofY(h, clamp(u, -h.hu, h.hu), clamp(v, -h.hv, h.hv)) - STEP_UP) continue;
      const side = ou < ov, sg = Math.sign(side ? u : v) || 1;
      const [px, ps] = side ? toWorld(h, sg * (h.hu + BODY), v) : toWorld(h, u, sg * (h.hv + BODY));
      const c = Math.cos(h.yaw), n = Math.sin(h.yaw);
      const nx = side ? sg * c : sg * n, nz = side ? sg * n : -sg * c;
      r.x = px; r.z = -ps;
      if (r.air) {
        const vn = r.vx * nx + r.vz * nz;
        if (vn < 0) { r.vx -= 1.5 * vn * nx; r.vz -= 1.5 * vn * nz; r.vx *= 0.6; r.vz *= 0.6; ev.hit = Math.max(ev.hit, -vn); }
        continue;
      }
      let fx = Math.sin(r.yaw) * r.v, fz = -Math.cos(r.yaw) * r.v;
      const vn = fx * nx + fz * nz;
      if (vn >= 0) continue;
      fx -= vn * nx; fz -= vn * nz; // slide along the wall
      r.v = Math.hypot(fx, fz) * 0.75;
      if (Math.hypot(fx, fz) > 0.3) r.yaw = Math.atan2(fx, -fz);
      r.yawRate = 0;
      ev.hit = Math.max(ev.hit, -vn);
    }
  }
}

/** Ground `g` with the roofs and drifts on it. */
export function withHomes(g: Ground, map: HomeMap): Ground {
  const height = (x: number, z: number) => map.over(x, z, g.height(x, z));
  return {
    height,
    normal(x, z) {
      const e = 0.3;
      const hx = (height(x + e, z) - height(x - e, z)) / (2 * e), hz = (height(x, z + e) - height(x, z - e)) / (2 * e);
      const l = Math.hypot(hx, 1, hz);
      return [-hx / l, 1 / l, -hz / l];
    },
  };
}

// ---- where they stand ----
/** Do two turned rectangles come within m of each other? */
export function touch(a: Area, b: Area, m = 0): boolean {
  if (Math.abs(a.s - b.s) > a.hu + a.hv + b.hu + b.hv + m) return false;
  const ax = (o: Area) => [[Math.cos(o.yaw), -Math.sin(o.yaw)], [Math.sin(o.yaw), Math.cos(o.yaw)]];
  const A = ax(a), B = ax(b), dx = b.x - a.x, ds = b.s - a.s;
  for (const [nx, ns] of [...A, ...B]) {
    const ra = a.hu * Math.abs(A[0][0] * nx + A[0][1] * ns) + a.hv * Math.abs(A[1][0] * nx + A[1][1] * ns);
    const rb = b.hu * Math.abs(B[0][0] * nx + B[0][1] * ns) + b.hv * Math.abs(B[1][0] * nx + B[1][1] * ns);
    if (Math.abs(dx * nx + ds * ns) > ra + rb + m) return false;
  }
  return true;
}
/** How far (x, s) is from a turned rectangle (0 inside). */
export function areaDist(a: Area, x: number, s: number): number {
  const [u, v] = toLocal(a, x, s);
  return Math.hypot(Math.max(0, Math.abs(u) - a.hu), Math.max(0, Math.abs(v) - a.hv));
}
/** A piece of the house's own ground from v0 to v1, `w` wider each side. */
const strip = (h: Home, v0: number, v1: number, w: number): Area => {
  const [x, s] = toWorld(h, 0, (v0 + v1) / 2);
  return { x, s, yaw: h.yaw, hu: h.hu + w, hv: (v1 - v0) / 2 };
};
/** The house with its drift. */
export const footprint = (h: Home): Area => (h.drift ? strip(h, -h.hv - h.drift, h.hv, DRIFT_W * 0.6) : h);
/** For a house you can ride over: the way on, and where you come down (near: nothing at all; far: only another drift). */
export const wayOn = (h: Home) => strip(h, -h.hv - h.drift - 9, -h.hv, 0.4);
const landing = (h: Home) => strip(h, h.hv, h.hv + (h.zone === 'town' ? 11 : 17), 0.8);
const landingFar = (h: Home) => strip(h, h.hv + (h.zone === 'town' ? 11 : 17), h.hv + (h.zone === 'town' ? 16 : 32), 0.8);
/** Is this spot in the way of somebody riding over a house (or inside one)? For trees, lamps, masts and the rest. */
export const inTheWay = (homes: readonly Home[], x: number, s: number, r: number) => homes.some((h) => Math.abs(h.s - s) < 60
  && (areaDist(footprint(h), x, s) < r || (h.drift > 0 && (areaDist(wayOn(h), x, s) < r || areaDist(landing(h), x, s) < r || areaDist(landingFar(h), x, s) < r))));

/** What the houses must leave alone; worked out in course.ts. */
export interface Plot {
  keep: Area[];                                                  // nothing here at all
  flakes: readonly { x: number; s: number; up: number }[];
  posts: readonly { x: number; s: number; r: number }[];         // trees, rocks
  line: (x: number, s: number) => number;                        // how far from the slalom line
  drops: readonly { x: number; s: number }[];
  rails: readonly { x: number; s0: number; s1: number }[];
}
export type Rnd = (lo?: number, hi?: number) => number;

/** How a house of this size would stand here: its heights worked out from the snow under it. */
function stand(rnd: Rnd, zone: Zone, x: number, s: number, yaw: number, ride: boolean): Home | null {
  const town = zone === 'town', big = rnd();
  const hu = ride ? rnd(2.4, 3.7) : 2.1 + 2.7 * big * big + rnd(0, 0.8), hv = ride ? rnd(3.4, town ? 4.8 : 6.6) : hu * rnd(0.95, 1.6);
  const h: Home = { x, s, yaw, hu, hv, eave: 0, tilt: 0, rh: ride ? hu * (town ? rnd(0.14, 0.24) : rnd(0.2, 0.34)) : hu * rnd(0.5, 0.85), drift: 0, zone, look: rnd(), chimney: !ride && rnd() < 0.6 };
  const at = (u: number, v: number) => ground(...toWorld(h, u, v));
  const up = at(0, -hv), down = at(0, hv), fall = (down - up) / (2 * hv);
  const all = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(a * hu, b * hv))), low = Math.min(...all), high = Math.max(...all);
  if (ride) {
    // the roof leans with the hill, less steeply: low where you ride on, high where you fly off
    h.tilt = clamp(fall * 0.5, -0.2, -0.09);
    h.drift = town ? rnd(13, 17) : rnd(8.5, 12);
    h.eave = Math.max(up + rnd(0.7, 1.2), down + (town ? rnd(1.6, 2) : rnd(2.3, 3)) - h.tilt * 2 * hv);
    const rise = h.eave + h.rh - up, off = h.eave + h.tilt * 2 * hv - down;
    if (rise > h.drift * 0.27 || off > 4.6 || h.eave < Math.max(at(-hu, -hv), at(hu, -hv)) + 0.3) return null;
  } else {
    // the lower side has a full wall, the upper one stands deeper in the snow
    h.eave = Math.max(low + rnd(2.6, town ? 5.4 : 4.2) , high + rnd(1.5, 2.2));
    if (h.eave - low > 6.6) return null;
  }
  return h;
}

/** Lay out all the houses from one seed. */
export function planHomes(rnd: Rnd, P: Plot): Home[] {
  const out: Home[] = [];
  const JUMP: Area = { x: 0, s: 150, yaw: 0, hu: 15.5, hv: 57 }; // the village's jump line and its landing
  const fits = (h: Home): boolean => {
    const ride = h.drift > 0, foot = footprint(h);
    const [bound, s0, s1] = h.zone === 'village' ? [45, -37, 252] : h.zone === 'forest' ? [40, 262, TOWN_S0 - 45] : [61, 1886, 2074];
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const [x, s] = toWorld(foot, a * foot.hu, b * foot.hv);
      if (Math.abs(x) > bound || s < s0 || s > s1 || inHit(x, s, 1.5)) return false;
    }
    if (P.keep.some((k) => touch(foot, k, 0.8)) || touch(foot, JUMP, 0)) return false;
    if (ride && P.keep.some((k) => touch(landing(h), k, 0.3))) return false;
    for (const o of out) {
      if (Math.abs(o.s - h.s) > 70) continue;
      if (touch(foot, footprint(o), 1.3)) return false;
      if (ride && (touch(wayOn(h), footprint(o)) || touch(landing(h), footprint(o)) || (!o.drift && touch(landingFar(h), o)))) return false;
      if (o.drift && (touch(wayOn(o), foot) || touch(landing(o), foot) || (!ride && touch(landingFar(o), foot)))) return false;
    }
    const near = Math.hypot(foot.hu, foot.hv) + 6;
    if (!ride && P.flakes.some((t) => Math.abs(t.s - h.s) < near + 20 && t.up < 7 && areaDist(foot, t.x, t.s) < 1.8)) return false;
    if (P.drops.some((d) => areaDist(foot, d.x, d.s) < 11)) return false;
    if (P.posts.some((o) => Math.abs(o.s - h.s) < near + 20 && (areaDist(foot, o.x, o.s) < o.r + 1.5 || (ride && (areaDist(wayOn(h), o.x, o.s) < o.r + 1 || areaDist(landing(h), o.x, o.s) < o.r + 1))))) return false;
    if (P.rails.some((j) => areaDist(foot, j.x, clamp(h.s, j.s0 - 13, j.s1 + 9)) < 2.6 || touch(foot, { x: j.x, s: (j.s0 + j.s1 - 4) / 2, yaw: 0, hu: 1.8, hv: (j.s1 - j.s0 + 22) / 2 }))) return false;
    // the jumps and where they land
    if (KICKERS.some((k) => touch(foot, { x: k.x, s: k.s0 + k.L / 2 + 14, yaw: 0, hu: k.w / 2 + 2.6, hv: k.L / 2 + 34 }))) return false;
    // the slalom goes past, never through
    if (h.s < TOWN_S0) for (let a = -1; a <= 1; a += 0.5) for (let b = -1; b <= 1; b += 0.25) {
      const [x, s] = toWorld(foot, a * foot.hu, b * foot.hv);
      if (P.line(x, s) < 3) return false;
    }
    return true;
  };
  const tryAt = (zone: Zone, x: number, s: number, yaw: number, ride: boolean): boolean => {
    const h = stand(rnd, zone, x, s, yaw, ride);
    if (!h || !fits(h)) return false;
    out.push(h);
    return true;
  };
  const some = (n: number, tries: number, one: () => boolean) => { for (let i = 0, k = 0; k < n && i < tries; i++) if (one()) k++; };
  const side = () => (rnd() < 0.5 ? -1 : 1);

  // the top village: first the ones you ride over, in and beside the run, then loose clusters round them
  some(6, 1800, () => { const sd = side(); return tryAt('village', sd * rnd(2, 14), rnd(22, 238), -sd * rnd(-0.3, 0.4), true); });
  some(6, 1200, () => { const sd = side(); return tryAt('village', sd * rnd(11, 28), rnd(22, 236), -sd * rnd(-0.25, 0.55), true); });
  some(13, 400, () => {
    const cx = side() * (13 + 27 * rnd() ** 1.5), cs = rnd(-32, 246), turn = rnd(-1.6, 1.6);
    let any = false;
    some(1 + Math.floor(rnd(0, 4.5)), 14, () => {
      const x = cx + rnd(-9, 9), s = cs + rnd(-10, 10);
      if (Math.abs(x) < 10) return false;
      const ok = tryAt('village', x, s, rnd() < 0.2 ? rnd(-0.5, 0.5) : turn + rnd(-0.4, 0.4), false);
      any ||= ok;
      return ok;
    });
    return any;
  });

  // huts in the forest, one now and then: most beside the run to ride over, some back among the trees
  for (let s = 285; s < TOWN_S0 - 60; s += rnd(45, 95)) {
    const ride = rnd() < 0.78;
    some(1, 140, () => { const sd = side(); return tryAt('forest', sd * (ride ? 3 + 18 * rnd() ** 1.4 : rnd(15, 32)), s + rnd(-26, 26), ride ? -sd * rnd(-0.2, 0.5) : rnd(-1.5, 1.5), ride); });
  }

  // the town: low houses to ride over along the street, then everything else crowding in round it
  some(8, 2500, () => { const sd = side(); return tryAt('town', sd * (10 + 22 * rnd() ** 1.6), rnd(1903, 2045), -sd * rnd(-0.1, 0.75), true); });
  some(34, 2600, () => {
    const a = 12 + 47 * rnd() ** 2, turn = rnd() < 0.5 ? Math.PI / 2 : 0;
    return tryAt('town', side() * a, rnd(1886, 2072), turn + rnd(-0.55, 0.55), false);
  });
  return out;
}

/** Flakes along the roofs you can ride over, and one in the air off the end. */
export function roofFlakes(homes: readonly Home[]): { x: number; s: number; up: number }[] {
  return homes.filter((h) => h.drift).flatMap((h) => [-0.45, 0.45].map((k) => [k * h.hv, 0.9]).concat([[h.hv + 4.5, 0.8]]).map(([v, up]) => {
    const [x, s] = toWorld(h, 0, v);
    return { x, s, up: roofY(h, 0, Math.min(v, h.hv)) + up - ground(x, s) };
  }));
}
