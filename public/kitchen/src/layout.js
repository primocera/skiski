// The restaurant as a grid: what stands where, what is allowed, who can walk where, and how good it is.
import { ITEMS } from './items.js';

export const FY = 0.14, Z0 = -5, SIZES = [[8, 8], [10, 9], [12, 10]], TD = 4, WALL_H = 2.5;
const I0 = -9, J0 = -8, NI = 18, NJ = 26, idx = (i, j) => (j - J0) * NI + (i - I0), inside = (i, j) => i >= I0 && j >= J0 && i < I0 + NI && j < J0 + NJ;
export const EXIT = { i: 0, j: 16 };
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // first four follow item rotation r
let uid = 1;

export class Layout {
  constructor(d) { this.load(d); }
  load(d) { this.d = d; for (const t of d.items) { t.u = uid++; } this.refresh(); }
  save() { return JSON.parse(JSON.stringify({ ...this.d, items: this.d.items.map(({ id, i, j, r, s }) => s === undefined ? { id, i, j, r } : { id, i, r: 0, j: 0, s }) })); }
  get W() { return SIZES[this.d.size][0]; } get D() { return SIZES[this.d.size][1]; } get zf() { return Z0 + this.D; } get z1() { return this.zf + (this.d.terrace ? TD : 0); }
  /** 2 room, 1 terrace, 0 garden */
  zone(i, j) { const h = this.W / 2; if (i < -h || i >= h || j < Z0 || j >= this.z1) return 0; return j < this.zf ? 2 : 1; }
  dims(t) { const it = ITEMS[t.id]; return t.r & 1 ? [it.d, it.w] : [it.w, it.d]; }
  center(t) { // world position and turn of any item
    const it = ITEMS[t.id];
    if (it.layer === 'wall') { const h = this.W / 2, a = t.i + it.w / 2; return t.s === 0 ? { x: a, z: Z0, ry: 0 } : t.s === 3 ? { x: a, z: this.zf, ry: Math.PI } : t.s === 1 ? { x: -h, z: a, ry: Math.PI / 2 } : { x: h, z: a, ry: -Math.PI / 2 }; }
    const [w, d] = this.dims(t); return { x: t.i + w / 2, z: t.j + d / 2, ry: t.r * Math.PI / 2 };
  }
  reserved(i, j) { return (i === -1 || i === 0) && (j === this.zf - 1 || (this.d.terrace && (j === this.zf || j === this.z1 - 1))); } // doorways always stay open
  at(layer, i, j, not) { return this.d.items.find(t => t !== not && ITEMS[t.id].layer === layer && (() => { const [w, d] = this.dims(t); return i >= t.i && i < t.i + w && j >= t.j && j < t.j + d; })()); }
  /** '' when the spot is fine, otherwise a short reason. */
  why(t, not = t) {
    const it = ITEMS[t.id];
    if (it.layer === 'wall') {
      const n0 = t.s === 0 || t.s === 3 ? -this.W / 2 : Z0, n1 = t.s === 0 || t.s === 3 ? this.W / 2 : this.zf;
      if (t.i < n0 || t.i + it.w > n1) return 'No wall here'; if (t.s === 3 && t.i <= 0 && t.i + it.w > -1) return 'The door is here';
      return this.d.items.some(o => o !== not && ITEMS[o.id].layer === 'wall' && o.s === t.s && t.i < o.i + ITEMS[o.id].w && o.i < t.i + it.w) ? 'Something hangs here' : '';
    }
    const [w, d] = this.dims(t); let z = -1;
    for (let j = t.j; j < t.j + d; j++) for (let i = t.i; i < t.i + w; i++) {
      const q = this.zone(i, j); if (!q) return 'Outside the house'; if (z >= 0 && q !== z) return 'A wall is in the way'; z = q;
      if (it.out && q === 2) return 'Only on the terrace'; if ((it.station || it.layer === 'hang' || it.fire) && q === 1) return 'Only inside';
      if (it.layer === 'floor' && this.reserved(i, j)) return 'Keep the door free';
      if (this.at(it.layer, i, j, not)) return 'Something is here';
      if (it.layer === 'top') { const b = this.at('floor', i, j); if (!b || !(ITEMS[b.id].table || ITEMS[b.id].station === 'worktop')) return 'Needs a table'; }
    }
    return '';
  }
  refresh() {
    const b = this.block = new Uint8Array(NI * NJ);
    for (const t of this.d.items) if (ITEMS[t.id].layer === 'floor') { const [w, d] = this.dims(t); for (let j = t.j; j < t.j + d; j++) for (let i = t.i; i < t.i + w; i++) if (inside(i, j)) b[idx(i, j)] = 1; }
    this.flood(); this.findSeats(); this.stations = this.d.items.filter(t => ITEMS[t.id].station).map(t => { const c = this.center(t), at = this.access(t); return { t, kind: ITEMS[t.id].station, x: c.x, z: c.z, ry: c.ry, at, slot: null }; });
    this.score();
  }
  blocked(i, j) { return !inside(i, j) || this.block[idx(i, j)] === 1; }
  canStep(i, j, a, b, soft) { // one step, straight or diagonal, never through walls or corners
    if (!inside(a, b) || (!soft && this.block[idx(a, b)])) return false;
    if (i !== a && j !== b) return this.canStep(i, j, a, j, soft) && this.canStep(i, j, i, b, soft) && this.canStep(a, j, a, b, soft) && this.canStep(i, b, a, b, soft);
    const p = this.zone(i, j), q = this.zone(a, b); if (p === q) return true;
    if (i !== a || i < -1 || i > 0) return false; // walls and the terrace fence only open at the door columns
    const hi = Math.max(j, b); return hi === this.zf || (this.d.terrace && hi === this.z1);
  }
  flood() {
    const r = this.reach = new Uint8Array(NI * NJ), q = [[EXIT.i, EXIT.j]]; r[idx(EXIT.i, EXIT.j)] = 1;
    while (q.length) { const [i, j] = q.pop(); for (let k = 0; k < 4; k++) { const a = i + DIR[k][0], b = j + DIR[k][1]; if (inside(a, b) && !r[idx(a, b)] && this.canStep(i, j, a, b)) { r[idx(a, b)] = 1; q.push([a, b]); } } }
  }
  reachable(i, j) { return inside(i, j) && this.reach[idx(i, j)] === 1; }
  /** Free reachable cell next to an item, its front side first. */
  access(t) {
    const [w, d] = this.dims(t), c = [];
    for (let a = 0; a < w; a++) c.push([t.i + a, t.j + d, 0, t.i + a, t.j + d - 1], [t.i + a, t.j - 1, 2, t.i + a, t.j]);
    for (let b = 0; b < d; b++) c.push([t.i + w, t.j + b, 1, t.i + w - 1, t.j + b], [t.i - 1, t.j + b, 3, t.i, t.j + b]);
    const rank = q => Math.min((q - t.r + 4) % 4, (t.r - q + 4) % 4);
    return c.filter(e => this.reachable(e[0], e[1]) && this.zone(e[0], e[1]) === this.zone(e[3], e[4])).sort((x, y) => rank(x[2]) - rank(y[2]))[0] || null;
  }
  findSeats() {
    this.seats = []; this.badSeats = [];
    for (const t of this.d.items) { const it = ITEMS[t.id]; if (!it.seats) continue; const c = this.center(t), f = DIR[t.r];
      for (const sx of it.seats) {
        const x = c.x + Math.cos(c.ry) * sx, z = c.z - Math.sin(c.ry) * sx, i = Math.floor(x), j = Math.floor(z), T = this.at('floor', i + f[0], j + f[1]), okT = T && ITEMS[T.id].table && this.zone(i, j) === this.zone(i + f[0], j + f[1]);
        let best = null; for (const k of [1, 3, 2, 0]) { const g = DIR[(t.r + k) % 4], a = i + g[0], b = j + g[1]; if (this.reachable(a, b) && this.zone(a, b) === this.zone(i, j)) { best = [a, b]; break; } }
        const s = { t, x, z, i, j, ry: c.ry, dx: f[0], dz: f[1], table: okT ? T : null, at: best, by: null }; if (okT && best) this.seats.push(s); else this.badSeats.push({ ...s, why: okT ? 'blocked' : 'table' });
      } }
  }
  /** Turn a seat towards the table beside it, if there is one. */
  face(t) { if (!ITEMS[t.id].seats || ITEMS[t.id].w > 1) return; for (const k of [0, 1, 3, 2]) { const r = (t.r + k) % 4, T = this.at('floor', t.i + DIR[r][0], t.j + DIR[r][1], t); if (T && ITEMS[T.id].table) { t.r = r; return; } } }
  /** A* over the grid. soft lets the cook squeeze through furniture when there is no other way. */
  path(x0, z0, i1, j1, soft) {
    let i0 = Math.max(I0, Math.min(I0 + NI - 1, Math.floor(x0))), j0 = Math.max(J0, Math.min(J0 + NJ - 1, Math.floor(z0)));
    const g = new Float32Array(NI * NJ).fill(1e9), from = new Int16Array(NI * NJ).fill(-1), done = new Uint8Array(NI * NJ), open = [idx(i0, j0)], h = n => { const a = Math.abs(n % NI + I0 - i1), b = Math.abs(Math.floor(n / NI) + J0 - j1); return Math.max(a, b) + 0.414 * Math.min(a, b); }, goal = idx(i1, j1), start = open[0]; g[start] = 0;
    while (open.length) {
      let m = 0; for (let k = 1; k < open.length; k++) if (g[open[k]] + h(open[k]) < g[open[m]] + h(open[m])) m = k; const n = open.splice(m, 1)[0]; if (done[n]) continue; done[n] = 1;
      if (n === goal) { const p = []; for (let c = n; c >= 0; c = from[c]) p.push([c % NI + I0 + 0.5, Math.floor(c / NI) + J0 + 0.5]); p.reverse(); return this.pull(p, soft); }
      const i = n % NI + I0, j = Math.floor(n / NI) + J0;
      for (const [a, b] of DIR) { const x = i + a, y = j + b; if (!this.canStep(i, j, x, y, soft) && !(n === start && !soft && inside(x, y) && !this.block[idx(x, y)] && this.canStep(i, j, x, y, true))) continue; const m2 = idx(x, y), c = g[n] + (a && b ? 1.414 : 1) + (this.block[m2] ? 9 : 0); if (c < g[m2] - 1e-6) { g[m2] = c; from[m2] = n; open.push(m2); } }
    }
    return null;
  }
  pull(p, soft) { // straighten: skip points that can be reached directly
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5); let pi = Math.floor(a[0]), pj = Math.floor(a[1]); const nx = -(b[1] - a[1]), nz = b[0] - a[0], l = Math.hypot(nx, nz) || 1; for (const o of [-0.26, 0.26]) { let ci = Math.floor(a[0] + nx / l * o), cj = Math.floor(a[1] + nz / l * o); if (this.blocked(ci, cj)) return false; for (let k = 1; k <= n; k++) { const x = Math.floor(a[0] + (b[0] - a[0]) * k / n + nx / l * o), z = Math.floor(a[1] + (b[1] - a[1]) * k / n + nz / l * o); if (x === ci && z === cj) continue; if (!this.canStep(ci, cj, x, z)) return false; ci = x; cj = z; } } return pi === pi && pj === pj; };
    if (soft || p.length < 3) return p; const out = [p[0]]; let a = 0; while (a < p.length - 1) { let b = Math.min(p.length - 1, a + 9); while (b > a + 1 && !clear(p[a], p[b])) b--; out.push(p[b]); a = b; } return out;
  }
  score() {
    const n = {}, st = {}; let c = 0, plants = 0, lamps = 0, win = 0;
    for (const t of this.d.items) { const it = ITEMS[t.id]; n[t.id] = (n[t.id] || 0) + 1; if (it.station && it.station !== 'oven') continue; c += it.cosy * Math.pow(0.72, n[t.id] - 1); st[it.style] = (st[it.style] || 0) + 1; if (it.plant) plants++; if (it.lamp) lamps++; if (it.hole) win++; }
    let cells = 0, free = 0; for (let j = Z0; j < this.z1; j++) for (let i = -this.W / 2; i < this.W / 2; i++) { cells++; if (this.reachable(i, j)) free++; }
    this.room = Math.min(1, free / cells / 0.5); const tot = Object.values(st).reduce((a, b) => a + b, 0) || 1, match = Math.max(0, ...Object.values(st)) / tot;
    c += Math.min(plants, 5) * 1.5 + Math.min(lamps, 6) * 1.5 + Math.min(win, 5) + (match > 0.6 && tot > 7 ? 10 : 0) + (this.d.wall ? 5 : 0) + (this.d.floor ? 5 : 0);
    c *= 0.55 + 0.45 * this.room; this.raw = c; this.cosy = Math.round(100 * (1 - Math.exp(-c / 95)));
  }
  /** What stops the restaurant from opening, if anything. */
  problem(kinds) {
    if (!this.seats.length) return 'Put a chair at a table'; for (const k of kinds) if (!this.stations.some(s => s.kind === k && s.at)) return 'Make room at the ' + ITEMS[k].name.toLowerCase(); return '';
  }
  findSpot(t, px = 0, pz = 0, need) { // nearest valid place, keeping stations and seats reachable when asked
    const it = ITEMS[t.id], c = [];
    if (it.layer === 'wall') { for (const s of [0, 1, 2, 3]) for (let i = -8; i < 8; i++) c.push({ ...t, s, i, j: 0, r: 0 }); c.sort((a, b) => { const A = this.center(a), B = this.center(b); return Math.hypot(A.x - px, A.z - pz) + a.s * 0.01 - Math.hypot(B.x - px, B.z - pz) - b.s * 0.01; }); }
    else { for (let j = Z0; j < this.z1; j++) for (let i = -this.W / 2; i < this.W / 2; i++) for (const r of it.station ? [0] : [t.r]) c.push({ ...t, i, j, r }); c.sort((a, b) => Math.hypot(a.i + it.w / 2 - px, a.j + it.d / 2 - pz) - Math.hypot(b.i + it.w / 2 - px, b.j + it.d / 2 - pz)); if (it.station) c.sort((a, b) => a.j - b.j); }
    for (const q of c) if (!this.why(q, null)) { if (need) { const s0 = this.seats.length, n0 = this.stations.filter(s => s.at).length; this.d.items.push(q); this.refresh(); const ok = this.access(q) && this.seats.length >= s0 && this.stations.filter(s => s.at).length > n0 - (it.station ? 0 : 1); this.d.items.pop(); this.refresh(); if (!ok) continue; } return q; }
    return null;
  }
}
const START = [['pantry', -4, -5], ['board', -3, -5], ['stove', -2, -5], ['plate', -1, -5], ['t_oak', -3, 0], ['t_oak', 2, 0], ['c_oak', -4, 0, 1], ['c_oak', -2, 0, 3], ['c_oak', 1, 0, 1], ['c_oak', 3, 0, 3], ['l_lantern', 3, -4], ['p_fern', -4, 2], ['p_fern', 3, 2], ['p_vase', -3, 0], ['r_round', -1, -1]];
const START_W = [['n_square', 0, 1], ['n_square', 0, -3], ['n_square', 1, -1], ['n_square', 2, -1], ['n_curt', 3, -3], ['n_curt', 3, 2], ['w_lark', 0, -1], ['w_lamp', 1, 1], ['w_lamp', 2, 1], ['w_lamp', 3, -4], ['w_lamp', 3, 3]];
export const newLayout = () => ({ size: 0, terrace: false, wall: 0, floor: 0, papers: [0], floors: [0], inv: {}, items: [...START.map(([id, i, j, r = 0]) => ({ id, i, j, r })), ...START_W.map(([id, s, i]) => ({ id, s, i, j: 0, r: 0 }))] });
