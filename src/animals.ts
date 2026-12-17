// The animals: red squirrels in town and among the trees, snow hares, deer, foxes, and ibex up on the ridges.
// Plain numbers, no three.js. They go about their day (stand, graze, hop a little way), look up when you come
// near, and run when you come too near: squirrels up the nearest tree, the rest off across the snow. Nothing to
// hit: they are always quicker than you are.
export type Kind = 'squirrel' | 'hare' | 'deer' | 'fox' | 'ibex';
export const KINDS: readonly Kind[] = ['squirrel', 'hare', 'deer', 'fox', 'ibex'];

interface Nature {
  look: number; run: number;   // how near you are when it looks up, and when it runs (standing still; more the faster you come)
  speed: number; walk: number; // m/s
  turn: number;                // rad/s at a run
  stride: number;              // metres for one full stride
  bound: number;               // how high it leaps at a run, m
  hops: boolean;               // it hops rather than walks
  roam: number;                // how far from home it wanders
  r: number;                   // room it needs
  see: number;                 // how far off it is worth drawing, m
}
export const NATURE: Record<Kind, Nature> = {
  squirrel: { look: 11, run: 5, speed: 6, walk: 1.5, turn: 12, stride: 0.75, bound: 0.16, hops: true, roam: 7, r: 0.15, see: 75 },
  hare: { look: 18, run: 10, speed: 13, walk: 1.4, turn: 8, stride: 1.9, bound: 0.4, hops: true, roam: 9, r: 0.25, see: 100 },
  deer: { look: 40, run: 17, speed: 14, walk: 1.1, turn: 4, stride: 3.4, bound: 0.55, hops: false, roam: 10, r: 0.5, see: 190 },
  fox: { look: 30, run: 13, speed: 11, walk: 1.9, turn: 6, stride: 1.7, bound: 0.14, hops: false, roam: 24, r: 0.3, see: 130 },
  ibex: { look: 32, run: 12, speed: 9, walk: 0.9, turn: 4, stride: 2.1, bound: 0.3, hops: false, roam: 8, r: 0.5, see: 190 },
};

/** A fir as a cone: how wide it is at the snow, and how tall. */
export interface Tree { x: number; s: number; r: number; h: number }
type Doing = 'calm' | 'watch' | 'flee' | 'up';
export interface Animal {
  kind: Kind; size: number; stag: boolean;
  homeX: number; homeS: number;
  x: number; s: number; yaw: number; v: number;
  doing: Doing; left: number;      // and how long it goes on with it, s
  goal: number;                    // the way it wants to go
  moving: boolean; eats: boolean;  // what it does while calm
  phase: number;                   // its stride, radians
  head: number;                    // 0 head up .. 1 down in the snow
  sit: number;                     // 0..1 sat up on its hind legs
  tree: Tree | null; climb: number; spin: number; // up a tree: how high (m), and where round the trunk
}

/** What they need to know of the world. */
export interface Land {
  /** Something stands here (or it is off the mountain), for a thing r wide. */
  blocked(x: number, s: number, r: number): boolean;
  /** The nearest tree to climb within d metres. */
  tree(x: number, s: number, d: number): Tree | null;
}
/** You: where, how fast, how loud (the ski jet is heard from further off); null when nobody is about. */
export interface You { x: number; s: number; v: number; loud: number }

type Rnd = (lo?: number, hi?: number) => number;
const wrap = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));

/** Where they live: each kind where you would look for it, in ones, twos or small herds, never in a row. */
export function settle(rnd: Rnd, land: Land, townTrees: readonly Tree[]): Animal[] {
  const out: Animal[] = [];
  const add = (kind: Kind, x: number, s: number, i = 0): boolean => {
    const N = NATURE[kind];
    if (land.blocked(x, s, N.r + 0.5) || out.some((a) => Math.hypot(a.x - x, a.s - s) < N.r * 3)) return false;
    out.push({
      kind, size: rnd(0.88, 1.12) * (kind === 'deer' && i > 1 ? 0.8 : 1), stag: kind === 'deer' && i === 0,
      homeX: x, homeS: s, x, s, yaw: rnd(-Math.PI, Math.PI), v: 0, doing: 'calm', left: rnd(0.5, 5), goal: 0, moving: false, eats: rnd() < 0.5,
      phase: rnd(0, 6.28), head: 0, sit: 0, tree: null, climb: 0, spin: 0,
    });
    return true;
  };
  /** A few together round one spot. */
  const herd = (kind: Kind, n: number, place: () => [number, number]) => {
    for (let k = 0; k < 60; k++) {
      const [x, s] = place();
      if (!add(kind, x, s)) continue;
      for (let i = 1, tries = 0; i < n && tries < 40; tries++) { const a = rnd(0, 6.28), d = rnd(2, 6.5); if (add(kind, x + Math.cos(a) * d, s + Math.sin(a) * d, i)) i++; }
      return;
    }
  };
  const side = () => (rnd() < 0.5 ? -1 : 1);
  // squirrels: by the trees in town, across the square, beside the street
  const trees = townTrees.filter((t) => t.s > 1870 && Math.abs(t.x) < 36);
  for (let i = 0; i < 12 && trees.length; i++) herd('squirrel', rnd() < 0.35 ? 2 : 1, () => { const t = trees[Math.floor(rnd(0, trees.length))], a = rnd(0, 6.28); return [t.x + Math.cos(a) * rnd(1.5, 4), t.s + Math.sin(a) * rnd(1.5, 4)]; });
  for (let i = 0; i < 9; i++) herd('squirrel', 1, () => [side() * rnd(4, 16), 1876 + i * 17 + rnd(0, 17)]);
  // a few in the old village, and at the edge of the forest
  for (let i = 0; i < 4; i++) herd('squirrel', 1, () => [side() * rnd(15, 30), rnd(0, 230)]);
  for (let i = 0; i < 12; i++) herd('squirrel', 1, () => [side() * rnd(17, 30), rnd(270, 1800)]);
  // deer at the edge of the run and just inside the forest, and down in the valleys on both sides
  for (let i = 0; i < 11; i++) herd('deer', Math.floor(rnd(2, 4.99)), () => [side() * (i % 2 ? rnd(26, 44) : rnd(17, 24)), 290 + i * 138 + rnd(0, 120)]);
  for (let i = 0; i < 7; i++) herd('deer', Math.floor(rnd(2, 4.99)), () => [side() * rnd(118, 148), rnd(150, 1750)]);
  for (let i = 0; i < 34; i++) herd('hare', rnd() < 0.25 ? 2 : 1, () => [side() * rnd(18, 150), rnd(-240, 1800)]);
  for (let i = 0; i < 14; i++) herd('fox', 1, () => [side() * rnd(20, 145), rnd(-200, 1810)]);
  // ibex up on the ridges, on the back side and under the walls
  for (let i = 0; i < 6; i++) herd('ibex', Math.floor(rnd(2, 4.99)), () => [side() * rnd(54, 66), rnd(260, 1700)]);
  for (let i = 0; i < 5; i++) herd('ibex', Math.floor(rnd(2, 4.99)), () => [side() * rnd(22, 120), rnd(-250, -60)]);
  return out;
}

export class Herd {
  readonly all: Animal[];
  constructor(private land: Land, private rnd: Rnd, townTrees: readonly Tree[]) { this.all = settle(rnd, land, townTrees); }

  /** Run everything on; only what is near (x, s) moves, and only while it does. `see` is called for each one near enough to draw. */
  update(dt: number, x: number, s: number, you: You | null, see?: (a: Animal) => void): void {
    for (const a of this.all) {
      const N = NATURE[a.kind], ds = Math.abs(a.s - s), dx = Math.abs(a.x - x);
      if (ds > N.see || dx > N.see) {
        // out of sight it is back home when you next come by
        if (a.doing !== 'calm' && ds + dx > N.see + 60) Object.assign(a, { x: a.homeX, s: a.homeS, v: 0, doing: 'calm', left: 1, moving: false, tree: null, climb: 0, sit: 0 });
        continue;
      }
      this.step(a, N, dt, you);
      see?.(a);
    }
  }

  private step(a: Animal, N: Nature, dt: number, you: You | null): void {
    const { rnd } = this;
    const dx = you ? a.x - you.x : 0, ds = you ? a.s - you.s : 0, d = you ? Math.hypot(dx, ds) : Infinity;
    // the faster you come, the sooner it goes
    const near = you ? (N.run + Math.min(22, Math.abs(you.v)) * 0.45) * you.loud : 0;
    a.left -= dt;
    if (a.doing === 'up') { this.upTree(a, dt, d, N); return; }
    if (d < near) {
      if (a.doing !== 'flee') { a.doing = 'flee'; a.tree = a.kind === 'squirrel' ? this.land.tree(a.x, a.s, 11) : null; a.goal = Math.atan2(dx, ds) + rnd(-0.5, 0.5); }
      a.left = rnd(1, 2.2);
    } else if (a.doing === 'flee') {
      if (a.left <= 0 && (!a.tree || d > near * 1.5)) { a.doing = 'watch'; a.left = rnd(1.5, 3.5); a.tree = null; }
    } else if (d < N.look * (you?.loud ?? 1)) {
      if (a.doing === 'calm') { a.doing = 'watch'; a.left = rnd(2, 6); }
      else if (a.left <= 0) { a.doing = 'calm'; a.left = rnd(1, 3); a.moving = false; } // you are no danger after all
    } else if (a.doing === 'watch' && a.left <= 0) { a.doing = 'calm'; a.left = 0; }

    let want = 0, turn = N.turn * 0.35, head = 0, sit = 0;
    if (a.doing === 'flee') {
      want = N.speed; turn = N.turn;
      if (a.tree) {
        a.goal = Math.atan2(a.tree.x - a.x, a.tree.s - a.s);
        if (Math.hypot(a.tree.x - a.x, a.tree.s - a.s) < a.tree.r + 0.4) {
          Object.assign(a, { doing: 'up', climb: 0, left: 3, v: 0, spin: Math.atan2(a.s - a.tree.s, a.x - a.tree.x) });
          return;
        }
      } else if (you) {
        // away from you, bending off to the side it is already on; hares and foxes jink
        const jink = a.kind === 'hare' ? 0.7 * Math.sin(a.phase * 0.31) : a.kind === 'fox' ? 0.25 * Math.sin(a.phase * 0.2) : 0;
        const away = Math.atan2(dx, ds);
        a.goal = d < near ? wrap(a.goal + wrap(away - a.goal) * Math.min(1, 2.5 * dt)) : a.goal;
        a.goal = wrap(a.goal + jink * dt * 3);
      }
    } else if (a.doing === 'watch') {
      // turns its head and then itself to you, ears up
      if (you && Math.abs(wrap(Math.atan2(-dx, -ds) - a.yaw)) > 0.7) a.yaw = wrap(a.yaw + wrap(Math.atan2(-dx, -ds) - a.yaw) * Math.min(1, 1.6 * dt));
      sit = a.kind === 'squirrel' || a.kind === 'hare' ? 1 : 0;
    } else {
      if (a.left <= 0) {
        a.moving = rnd() < (a.kind === 'fox' ? 0.75 : 0.45);
        a.eats = rnd() < 0.7;
        a.left = a.moving ? rnd(0.8, a.kind === 'fox' ? 6 : 2.5) : rnd(1.5, 6);
        const hx = a.homeX - a.x, hs = a.homeS - a.s;
        a.goal = Math.hypot(hx, hs) > N.roam ? Math.atan2(hx, hs) : a.yaw + rnd(-1.8, 1.8);
      }
      if (a.moving) want = N.walk;
      else if (a.kind === 'squirrel') sit = a.eats ? 1 : 0; // sat up with a nut
      else head = a.eats && a.kind !== 'fox' ? 1 : 0;
    }
    if (want > 0) this.steer(a, N, dt, turn);
    a.v += (want - a.v) * Math.min(1, (want > a.v ? 5 : 7) * dt);
    if (a.v < 0.05) a.v = 0;
    // hops: it goes forward in the air and stops a moment on the ground
    const pulse = N.hops && a.doing !== 'flee' ? Math.max(0, Math.sin(a.phase)) * 2.2 : 1;
    const nx = a.x + Math.sin(a.yaw) * a.v * pulse * dt, ns = a.s + Math.cos(a.yaw) * a.v * pulse * dt;
    if (!this.land.blocked(nx, ns, N.r)) { a.x = nx; a.s = ns; }
    else if (!a.tree) { a.goal = wrap(a.goal + rnd(1, 2.2) * (rnd() < 0.5 ? -1 : 1)); a.v *= 0.6; }
    a.phase += (N.hops && a.doing !== 'flee' ? (a.v > 0.1 || Math.sin(a.phase) > 0.1 ? 11 : 0) : (a.v / N.stride) * 2 * Math.PI) * dt;
    a.head += (head - a.head) * Math.min(1, 3 * dt);
    a.sit += (sit - a.sit) * Math.min(1, 7 * dt);
  }

  /** Turn towards where it wants to go, round anything in the way. */
  private steer(a: Animal, N: Nature, dt: number, turn: number): void {
    let goal = a.goal;
    const ahead = 0.8 + a.v * 0.28;
    if (!a.tree || Math.hypot(a.tree.x - a.x, a.tree.s - a.s) > ahead + a.tree.r) {
      for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.5, -1.5, 2.3]) {
        const g = goal + off;
        if (!this.land.blocked(a.x + Math.sin(g) * ahead, a.s + Math.cos(g) * ahead, N.r + 0.1) && !this.land.blocked(a.x + Math.sin(g) * ahead * 0.5, a.s + Math.cos(g) * ahead * 0.5, N.r + 0.1)) { goal = g; break; }
      }
    }
    a.yaw = wrap(a.yaw + Math.max(-turn * dt, Math.min(turn * dt, wrap(goal - a.yaw))));
  }

  /** Up the tree, round the far side of it, and down again once you have gone. */
  private upTree(a: Animal, dt: number, d: number, N: Nature): void {
    const t = a.tree!, top = t.h * 0.62, safe = d > N.run * 2.2 && a.left <= 0;
    const go = safe ? -1.4 : a.climb < top ? 3.4 : 0;
    a.climb = Math.min(top, a.climb + go * dt);
    a.spin += go * 0.9 * dt;
    a.phase += Math.abs(go) * 9 * dt;
    a.v = Math.abs(go);
    a.sit += ((go === 0 ? 1 : 0) - a.sit) * Math.min(1, 6 * dt);
    a.head = 0;
    if (!safe && d < N.run * 2.2) a.left = 3;
    // it sits where the tree has narrowed to
    a.x = t.x + Math.cos(a.spin) * onTree(t, a.climb); a.s = t.s + Math.sin(a.spin) * onTree(t, a.climb);
    a.yaw = Math.atan2(t.x - a.x, t.s - a.s);
    if (a.climb <= 0 && safe) { a.yaw = wrap(a.yaw + Math.PI); a.doing = 'calm'; a.left = 1; a.tree = null; a.moving = false; a.climb = 0; }
  }
}

/** How far from a fir's middle its branches reach at that height (all the firs are cones). */
export function onTree(t: Tree, up: number): number {
  return Math.max(0.12, t.r * (1 - up / t.h));
}
