// The race itself: 60 fixed steps a second, no rendering, no DOM. Same result at any frame rate, and runs in node for tests.
import { clamp, lerp, smooth, mulberry, angleDelta } from './math.js';
import { RIDES, RIVALS, YOU, ITEMS } from './roster.js';

export const DT = 1 / 60;
const G = 25, R = 1.05, LEVEL = [0.62, 1.45, 2.5], BOOST = [0, 0.6, 1.05, 1.65], POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export { POINTS, LEVEL };

export class Race {
  /** opts: laps, seed, rivals (0-7), player {ride,color}, level 0-2, auto (player driven by the autopilot) */
  constructor(track, opts = {}) {
    this.track = track; this.o = opts = { laps: 3, seed: 1, rivals: 7, level: 1, items: true, ...opts }; this.r = mulberry(opts.seed * 7919 + 13); this.t = 0; this.clock = -3.6; this.go = false; this.events = []; this.trails = []; this.gusts = []; this.done = 0;
    const n = opts.rivals + 1; this.cars = []; const grid = RIVALS.slice(0, opts.rivals);
    for (let i = 0; i < n; i++) {
      const you = i === n - 1, who = you ? YOU : grid[i], ride = RIDES[you ? opts.player?.ride || 'acorn' : who.ride], p = track.slot(you && opts.rivals ? 5 : i < 5 || !opts.rivals ? i : i + 1);
      const c = { n: i, who, ride, you, color: you ? opts.player?.color : who.color, x: p.x, z: p.z, y: 0, yaw: p.yaw, vx: 0, vz: 0, vy: 0, w: 0, g: 0, air: 0, big: false, q: { path: null, i: -1 }, dist: 0, lost: 0, lap: 0, best: 0, last: 0, laps: [], lapAt: 0, time: 0, fin: 0, place: i + 1,
        steer: 0, brake: 0, drift: false, was: false, dd: 0, ch: 0, lv: 0, snap: 9, slip: 0, boost: 0, bk: 1, hop: 0, trick: null, tricks: 0, pitch: 0, roll: 0, item: null, itemT: 0, puff: 0, sticky: 0, spin: 0, safe: 0, rescue: 0, from: null, tether: null, ts: 0, wrong: 0, draft: 0, stuck: 0, rev: false, hold: 0, land: 0, inp: { steer: 0, brake: false, drift: false, use: false },
        ai: you && !opts.auto ? null : this.mind(you ? { skill: 0.985, off: 0, slide: 0.03, push: 0.3, wait: 1.5, cut: opts.autoCut ?? 0.3 } : who.ways) };
      track.locate(c.x, c.z, c.q, null); c.y = c.g = track.groundAt(c.x, c.z, c.q); c.dist = c.q.s > track.L / 2 ? c.q.s - track.L : c.q.s; c.last = c.q.s; c.good = c.dist; this.cars.push(c);
    }
    this.you = this.cars[n - 1]; this.pods = track.podSpots.map(p => ({ ...p, off: 0 })); this.balls = track.balls.map((b, i) => ({ ...b, u: 0, x: b.x, z: b.z, y: 0, ph: i * 3.1, r: 1.7 })); for (const c of track.caps) c.sq = 0;
    this.order = [...this.cars]; this.rank();
  }
  mind(ways) { return { ...ways, path: null, wob: this.r() * 9, dodge: 0, wait: 0, react: 0.05 + this.r() * 0.35, cutLap: -1, slot: 0 }; }
  emit(t, c, d) { if (this.events.length < 400) this.events.push({ t, c, ...d }); }

  step() {
    const cars = this.cars, dt = DT; this.t += dt; const was = this.clock; this.clock += dt;
    for (const k of [-3, -2, -1]) if (was < k && this.clock >= k) this.emit('count', null, { n: -k });
    if (!this.go && this.clock >= 0) { this.go = true; this.emit('go'); for (const c of cars) { const h = c.ai ? (this.r() < 0.45 ? 0.4 : 0) : c.hold; if (h > 0.05 && h < 1.05) { this.kick(c, 0.9, 1); this.emit('start', c); } } }
    for (const c of this.track.caps) c.sq = Math.max(0, c.sq - dt * 2.2);
    this.moveBalls(dt);
    for (const c of cars) { if (c.ai) this.think(c, dt); this.drive(c, dt); }
    this.bump(); this.things(dt); this.rank();
  }
  kick(c, t, lv = 1) { c.boost = Math.max(c.boost, t); c.bk = 1 + 0.07 * lv; }

  drive(c, dt) {
    const T = this.track, I = c.inp, r = c.ride, q = c.q; c.steer = lerp(c.steer, c.spin > 0 ? 0 : clamp(I.steer, -1, 1), 1 - Math.exp(-(Math.abs(I.steer) > 0.05 ? 11 : 16) * dt));
    for (const k of ['boost', 'puff', 'sticky', 'spin', 'safe', 'itemT', 'hop', 'land']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); c.snap += dt;
    const press = I.drift && !c.was; c.was = I.drift;
    if (!this.go) { c.hold = I.drift ? c.hold + dt : 0; this.settle(c, dt); return; }
    if (!c.fin) c.time += dt;
    if (c.rescue > 0) { this.carry(c, dt); return; }
    let sx = Math.sin(c.yaw), cz = Math.cos(c.yaw), vf = c.vx * sx + c.vz * cz, sp = Math.hypot(c.vx, c.vz); const ground = c.air === 0;

    // ---- drift: press while steering; the slide direction is locked, steering widens or tightens it
    if (press && ground && !c.dd && c.spin <= 0 && vf > 9) { c.hop = 0.2; c.vy = 3.1; c.air = 0.001; c.big = false; this.emit('hop', c); }
    if (press && c.air > 0.08 && c.big && !c.trick) { const s = c.steer; c.trick = { t: 0, d: 0.5 / Math.sqrt(r.air), kind: Math.abs(s) > 0.3 ? (s > 0 ? 'right' : 'left') : c.tricks % 2 ? 'front' : 'back' }; this.emit('trick', c, { kind: c.trick.kind }); }
    if (c.trick && (c.trick.t += dt) >= c.trick.d) { c.trick = null; c.tricks++; }
    if (I.drift && !c.dd && c.air === 0 && c.hop <= 0 && Math.abs(c.steer) > 0.22 && vf > 10 && c.spin <= 0) { c.dd = Math.sign(c.steer); c.ch = 0; c.lv = 0; c.snap = 9; this.emit('drift', c); }
    if (c.dd) {
      if (!I.drift || vf < 7 || c.spin > 0) this.release(c, I.drift === false && vf >= 7 && c.spin <= 0);
      else if (c.air < 0.35) { const into = c.steer * c.dd, slide = Math.abs(Math.atan2(c.vx * cz - c.vz * sx, vf)); c.ch += dt * r.charge * (0.62 + 0.42 * Math.max(0, into) + Math.min(0.35, slide * 0.7)); const lv = c.ch > LEVEL[2] ? 3 : c.ch > LEVEL[1] ? 2 : c.ch > LEVEL[0] ? 1 : 0; if (lv > c.lv) { c.lv = lv; c.snap = 0; this.emit('charge', c, { lv }); } }
    }

    // ---- turning
    const fast = clamp(Math.abs(vf) / 8), grip = c.dd ? r.slide : (q.path?.ice ? 2.4 : c.sticky > 0 ? 5 : r.grip) * (c.slide_ > 0 ? 0.6 : 1); c.slide_ = Math.max(0, (c.slide_ || 0) - dt);
    let want = c.dd ? -c.dd * (0.98 + c.steer * c.dd * 0.84) * r.turn * (0.75 + 0.25 * clamp(vf / 26)) * 1.12 : -c.steer * r.turn * 1.55 * fast * (1 - 0.22 * smooth(20, 40, vf)) * (vf < -0.5 ? -1 : 1);
    if (!ground) want *= c.big ? 0.6 : 0.9; if (c.assist && !c.dd && Math.abs(I.steer) < 0.12 && q.path && vf > 8) want += clamp(angleDelta(c.yaw, Math.atan2(q.tx, q.tz)) * 1.6 + q.lat / q.half * 0.32 * smooth(0.45, 1, Math.abs(q.lat) / q.half), -0.8, 0.8) * c.assist;
    c.w = lerp(c.w, want, 1 - Math.exp(-(c.dd ? 9 : 12) * dt)); c.yaw += c.w * dt; sx = Math.sin(c.yaw); cz = Math.cos(c.yaw);

    // ---- engine
    vf = c.vx * sx + c.vz * cz; let vl = -c.vx * cz + c.vz * sx; // + is to the right
    let top = r.top * (c.ai && !c.you ? c.ai.pace || 1 : 1); if (c.draft > 0.55) top *= 1.05; if (c.sticky > 0) top *= 0.62; if (c.tether) top *= 1.16; if (c.slow > 0) { top *= 0.86; c.slow -= dt; }
    const offroad = q.edge > 0.4 && !(q.path && T.caps.length && T.inGap(q)), boosting = c.boost > 0; if (offroad && !boosting && ground) top *= lerp(0.8, r.off, smooth(0.4, 3, q.edge)); if (q.path && q.path !== T.main && !q.path.ice && !boosting) top *= 0.93;
    if (boosting) top *= 1.24 * c.bk; if (c.dd) top *= 0.985; if (c.fin) top *= 0.8;
    if (c.spin > 0) { vf *= Math.exp(-1.9 * dt); vl *= Math.exp(-3 * dt); }
    else if (I.brake && !c.dd) { if (vf > 0.6) { vf -= 30 * dt; c.rev = false; } else if (c.rev || (c.hold += dt) > 0.18) { c.rev = true; vf = Math.max(-8, vf - 14 * dt); } }
    else { c.rev = false; if (!c.dd) c.hold = 0; if (ground || boosting) { if (vf < top) vf += (boosting ? 46 : r.accel * (1.05 - 0.86 * clamp(vf / top) ** 1.6)) * dt; else vf = Math.max(top, vf - (vf - top) * (boosting ? 3 : c.sticky > 0 ? 6 : offroad && ground ? 2.6 : 1.15) * dt - 2.2 * dt); } }
    if (I.brake && c.dd) vf -= 9 * dt;
    if (ground) { // grip bends the travel direction towards the nose; most of the speed survives, that is what makes it feel quick
      const s0 = Math.hypot(vf, vl), l2 = vl * Math.exp(-grip * dt), keep = c.spin > 0 ? 0 : c.dd ? 0.985 : 0.9, s1 = Math.hypot(vf, l2); vl = l2; if (vf > 3 && s1 > 0) { const k = 1 + (s0 / s1 - 1) * keep; vf *= k; vl *= k; }
      const sl = T.heightAt(c.x + sx, c.z + cz) - T.heightAt(c.x - sx, c.z - cz); vf -= sl * 0.5 * 5.5 * dt;
    }
    else if (c.big) { const s0 = Math.hypot(vf, vl); vl *= Math.exp(-2.2 * dt); const s1 = Math.hypot(vf, vl) || 1; if (vf > 3) { vf *= s0 / s1; vl *= s0 / s1; } } // a little steering in the air
    c.vx = vf * sx - vl * cz; c.vz = vf * cz + vl * sx; c.vl = vl; c.vf = vf;

    // ---- move and meet the ground
    c.x += c.vx * dt; c.z += c.vz * dt; T.locate(c.x, c.z, q); const g = T.groundAt(c.x, c.z, q), slope = clamp((g - c.g) / dt, -14, 16), gap = T.inGap(q);
    for (const l of T.lift) if (q.path === l.path && q.m > l.s0 && q.m < l.s1 + 10 && c.y > g + 0.4) { c.vy = Math.min(8, c.vy + (l.up + G) * dt); if (!c.lifted) { c.lifted = true; this.emit('lift', c); } }
    if (gap && T.caps.length) for (const k of T.caps) if (Math.hypot(c.x - k.x, c.z - k.z) < k.r + 0.6 && c.vy <= 0.5 && c.y < k.y + 0.7 && c.y > k.y - 2.6) { c.y = k.y; c.vy = 12; c.air = Math.max(c.air, 0.01); c.big = true; c.g = g; k.sq = 1; const s = clamp(Math.hypot(c.vx, c.vz), 23, 30), tx = q.tx, tz = q.tz, a = 0.3; let vx = lerp(c.vx, tx * s, a), vz = lerp(c.vz, tz * s, a); const m = Math.hypot(vx, vz) || 1; c.vx = vx / m * s; c.vz = vz / m * s; this.emit('cap', c); }
    if (c.air === 0) {
      if (c.y - g > 0.26 + 0.012 * Math.abs(vf) && (c.vy > slope + 1 || c.y - g > 0.8)) { c.air = 0.001; c.big = c.vy > 2.4 || c.y - g > 1; if (c.big) { c.tricks = 0; this.emit('jump', c); } c.y += c.vy * dt; }
      else { c.y = g; c.vy = lerp(c.vy, slope, 0.35); if (slope > c.vy + 0.1) c.vy = lerp(c.vy, slope, 0.5); }
    } else {
      c.air += dt; c.vy -= G * dt * (c.big ? 1 / Math.sqrt(r.air) : 1.25); c.y += c.vy * dt;
      if (c.y <= g) { const hit = slope - c.vy; c.y = g; const airT = c.air, big = c.big; c.air = 0; c.big = false; c.lifted = false; c.vy = slope;
        if (big) { c.land = 0.3; this.emit('land', c, { hit }); if (c.trick) { c.trick = null; c.slide_ = 0.5; c.vx *= 0.86; c.vz *= 0.86; this.emit('fluff', c); } else if (c.tricks) { this.kick(c, 0.55 + 0.35 * c.tricks, 1 + c.tricks * 0.5); this.emit('boost', c, { lv: Math.min(3, c.tricks), why: 'trick' }); } } c.tricks = 0; }
    }
    c.g = g;
    const wy = T.waterAt(c.x, c.z); if (c.air === 0 && wy > g + 0.45 && c.y < wy) this.save(c, 'splash'); else if (gap && c.y < gap.y - 3.4) this.save(c, 'fall'); else if (gap && c.air === 0 && c.y < gap.y - 1.2) this.save(c, 'fall');
    if (q.edge > 17 || !q.path) this.save(c, 'far');

    // trees, posts, rolling snow
    for (const o of T.colliders) { const dx = c.x - o.x, dz = c.z - o.z, d2 = dx * dx + dz * dz, m = o.r + 0.85; if (d2 < m * m && c.y < (o.y ?? 1e9)) this.wall(c, dx, dz, Math.sqrt(d2) || 0.01, m); }
    if (c.safe <= 0 && c.spin <= 0) for (const b of this.balls) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz); if (d < b.r + 0.8 && c.y < b.y + b.r) this.hurt(c, 'ball'); }
    this.progress(c, dt);
    sp = Math.hypot(c.vx, c.vz); if (!c.fin || c.ai) { if (sp < 2.2 && !I.brake && c.spin <= 0) { if ((c.stuck += dt) > 2.2) this.save(c, 'stuck'); } else c.stuck = 0; }
    c.pitch = lerp(c.pitch, c.air ? clamp(Math.atan2(c.vy, 24), -0.5, 0.5) : Math.atan2(slope, Math.max(8, sp)) * (sp > 3 ? 1 : 0), 1 - Math.exp(-(c.air ? 5 : 14) * dt)); c.roll = lerp(c.roll, clamp(-(q.path && c.air === 0 ? (q.path.B[q.i] || 0) : 0), -0.2, 0.2), 1 - Math.exp(-8 * dt));
  }
  settle(c, dt) { c.y = c.g = this.track.groundAt(c.x, c.z, c.q); }
  release(c, ok) { const lv = c.lv, sweet = c.snap < 0.24; c.dd = 0; if (ok && lv) { this.kick(c, BOOST[lv] * (sweet ? 1.35 : 1), lv + (sweet ? 0.6 : 0)); this.emit('boost', c, { lv, why: 'drift', sweet }); } c.ch = 0; c.lv = 0; }
  wall(c, dx, dz, d, m) { const nx = dx / d, nz = dz / d; c.x += nx * (m - d); c.z += nz * (m - d); const v = c.vx * nx + c.vz * nz; if (v < 0) { c.vx -= nx * v * 1.45; c.vz -= nz * v * 1.45; if (v < -7) { this.emit('thud', c, { v: -v }); if (c.dd) this.release(c, false); } } }
  hurt(c, why, by) {
    if (c.safe > 0 || c.rescue > 0 || c.fin) return false;
    if (c.puff > 0) { c.puff = 0; c.safe = 0.8; this.emit('puffpop', c, { by }); return false; }
    c.spin = 0.85; c.safe = 2.3; c.boost = 0; c.trick = null; if (c.dd) this.release(c, false); this.emit('hurt', c, { why, by }); return true;
  }
  save(c, why) { // a soft bubble carries you back to the last good bit of road
    if (c.rescue > 0) return; if (c.dd) this.release(c, false); const M = this.track.main; let m = ((c.good % this.track.L) + this.track.L) % this.track.L; for (const g of this.track.gaps) if (m > g.s0 - 34 && m < g.s1 + 1) m = (g.s0 - 40 + this.track.L) % this.track.L;
    const i = Math.round(m / M.st) % M.n; c.rescue = 1.15; c.from = [c.x, c.y, c.z, c.yaw]; const o = clamp(M.off[i], -2, 2) + (c.n % 3 - 1) * 1.3; c.to = this.track.place(M, i, o, 0); c.vx = c.vz = c.vy = 0; c.w = 0; c.boost = 0; c.trick = null; c.air = 0; c.big = false; c.spin = 0; c.stuck = 0; c.tether = null; this.emit('save', c, { why });
  }
  carry(c, dt) {
    c.rescue -= dt; const k = smooth(0, 1, 1 - c.rescue / 1.15), a = c.from, b = c.to; c.x = lerp(a[0], b.x, k); c.z = lerp(a[2], b.z, k); const gy = this.track.main.Y[b.i]; c.y = lerp(a[1], gy, k) + Math.sin(k * Math.PI) * 4 + (1 - k) * 0.5; c.yaw = a[3] + angleDelta(a[3], b.yaw) * k;
    if (c.rescue <= 0) { c.rescue = 0; this.track.locate(c.x, c.z, c.q, null); c.q.path = this.track.main; this.track.locate(c.x, c.z, c.q); c.y = c.g = this.track.groundAt(c.x, c.z, c.q); c.vx = Math.sin(c.yaw) * 13; c.vz = Math.cos(c.yaw) * 13; c.safe = 1.6; c.lost = 0;
      const L = this.track.L; let d = c.q.s - ((c.dist % L) + L) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; if (d < 30) c.dist += d; c.last = c.q.s; c.good = c.dist; this.emit('back', c); }
  }
  /** Laps come from distance really travelled along the road: reversing subtracts, and leaps across the land do not count. */
  progress(c, dt) {
    const L = this.track.L, q = c.q; if (!q.path) return; let d = q.s - c.last; if (d > L / 2) d -= L; if (d < -L / 2) d += L;
    const tol = q.path !== c.lp ? 30 : 9; if (Math.abs(d) > tol) { c.lost += dt; if (c.lost > 1.1) this.save(c, 'cut'); return; }
    c.lost = 0; c.lp = q.path; c.last = q.s; c.dist += d; if (q.edge < 0.5 && c.air === 0 && !this.track.inGap(q)) c.good = c.dist;
    const along = c.vx * q.tx + c.vz * q.tz; c.wrong = along < -2.5 ? c.wrong + dt : 0;
    const lap = Math.floor(c.dist / L); if (lap > c.lap || (lap === 0 && c.lap === 0 && !c.begun && c.dist >= 0)) { c.begun = true; if (lap > c.lap) { c.lap = lap; const t = c.time - c.lapAt; c.lapAt = c.time; c.laps.push(t); if (lap >= this.o.laps && !c.fin) { c.fin = c.time; c.place = ++this.done; this.emit('finish', c, { place: c.place }); if (!c.ai) { c.ai = this.mind({ skill: 0.9, off: 0, slide: 1, push: 0, wait: 99, cut: 0 }); } } else if (!c.fin) this.emit('lap', c, { lap, time: t }); } }
  }
  rank() { this.order.sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.dist - a.dist)); this.order.forEach((c, i) => { if (!c.fin) c.place = i + 1; }); }

  bump() {
    const C = this.cars; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
      const a = C[i], b = C[j]; if (a.rescue > 0 || b.rescue > 0) continue; let dx = b.x - a.x, dz = b.z - a.z; const d2 = dx * dx + dz * dz, m = R * 2; if (d2 > m * m || Math.abs(a.y - b.y) > 1.4) continue;
      const d = Math.sqrt(d2) || 0.01; dx /= d; dz /= d; const ma = a.ride.mass * (a.puff > 0 ? 2.5 : 1), mb = b.ride.mass * (b.puff > 0 ? 2.5 : 1), s = ma + mb, o = m - d; a.x -= dx * o * mb / s; a.z -= dz * o * mb / s; b.x += dx * o * ma / s; b.z += dz * o * ma / s;
      const v = (b.vx - a.vx) * dx + (b.vz - a.vz) * dz; if (v < 0) { const J = -v * 1.35 / (1 / ma + 1 / mb); a.vx -= dx * J / ma; a.vz -= dz * J / ma; b.vx += dx * J / mb; b.vz += dz * J / mb; if (v < -2.5) this.emit('bump', a, { b, v: -v }); }
    }
  }
  moveBalls(dt) { for (const b of this.balls) { const T = this.track, p = Math.sin((this.t + b.ph) * 0.62), l = p * 9.5; b.u = l; b.spin = -l / b.r; const y = T.main.Y[b.i]; b.x = T.main.X[b.i] - b.tz * l; b.z = T.main.Z[b.i] + b.tx * l; b.y = T.heightAt(b.x, b.z) + b.r * 0.92; } }

  things(dt) {
    const C = this.cars, L = this.track.L;
    for (const p of this.pods) { if (p.off > 0) { p.off -= dt; continue; } if (!this.o.items) continue; for (const c of C) if (Math.hypot(c.x - p.x, c.z - p.z) < 1.75 && Math.abs(c.y - p.y + 1) < 2.2 && c.rescue <= 0) { p.off = 3.5; this.emit('pod', c, { p }); if (!c.item && !c.fin) { c.item = this.draw(c); c.itemT = 0.7; if (c.ai) c.ai.wait = c.ai.waitBase = 0.8 + this.r() * (c.ai.wait0 ??= c.you ? 1.5 : c.who.ways.wait); } break; } }
    for (const p of this.track.pads) for (const c of C) if (c.air === 0 && c.rescue <= 0 && Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 6) { const dx = c.x - p.x, dz = c.z - p.z, a = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), l = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw); if (Math.abs(a) < 2.4 && Math.abs(l) < 1.9 && c.boost < 0.75) { this.kick(c, 0.85, 1); this.emit('boost', c, { lv: 1, why: 'pad' }); } }
    // slipstream: sit in the wake long enough and swing out
    for (const c of C) { let in_ = false; if (c.rescue <= 0 && c.air === 0 && c.vf > 17) for (const o of C) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw); if (a > 2.4 && a < 13 && Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) < 1.5 && o.vf > 15 && Math.abs(o.y - c.y) < 2) in_ = true; }
      const b = c.draft; c.draft = clamp(b + (in_ ? dt * 0.95 : -dt * 1.6), 0, 1.2); if (c.draft >= 1.2) { c.draft = 0; this.kick(c, 0.95, 0.6); this.emit('boost', c, { lv: 1, why: 'draft' }); } }
    for (const c of C) { if (c.inp.use && !c.used && c.item && c.itemT <= 0 && c.rescue <= 0 && c.spin <= 0) this.use(c); c.used = c.inp.use;
      if (c.pour > 0) { c.pour -= dt; if ((c.pd = (c.pd || 0) - dt) <= 0 && c.air === 0) { c.pd = 0.13; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); this.trails.push({ x: c.x - s * 2, z: c.z - k * 2, r: 1.5, life: 9, max: 9, by: c, id: ++this.tid || (this.tid = 1) }); } }
      if (c.tether) { const o = c.tether, d = Math.hypot(o.x - c.x, o.z - c.z); c.ts -= dt; if (c.ts <= 0 || d > 75 || o.rescue > 0 || o.fin) { c.tether = null; this.emit('untie', c); } else if (d < 3.2) { c.tether = null; this.kick(c, 0.8, 1); this.emit('boost', c, { lv: 2, why: 'tether' }); } else { c.boost = Math.max(c.boost, 0.06); c.bk = 1.02; o.slow = 0.1; const a = angleDelta(c.yaw, Math.atan2(o.x - c.x, o.z - c.z)); if (d < 22 && Math.abs(a) < 0.6) c.yaw += a * dt * 0.8; } } }
    for (let i = this.trails.length - 1; i >= 0; i--) { const h = this.trails[i]; h.life -= dt; if (h.life <= 0) { this.trails.splice(i, 1); continue; } if (h.life > h.max - 0.35) continue; for (const c of C) if (c.air === 0 && c.rescue <= 0 && Math.abs(c.x - h.x) < h.r && Math.abs(c.z - h.z) < h.r) { if (c.puff > 0 || c.safe > 0) continue; if (c.sticky <= 0) this.emit('sticky', c); c.sticky = 0.5; c.boost = Math.min(c.boost, 0.1); } }
    for (let i = this.gusts.length - 1; i >= 0; i--) { const g = this.gusts[i], b = g.d; g.d += 62 * dt; for (const c of C) if (c !== g.by && !g.hit.has(c)) { const a = c.dist - g.from; if (a > b - 1 && a <= g.d) { g.hit.add(c); if (c.puff > 0) { c.puff = 0; this.emit('puffpop', c, { by: g.by }); } else if (c.safe <= 0 && c.rescue <= 0 && !c.fin) { c.vy = 6.5; c.air = Math.max(c.air, 0.001); c.big = false; c.slow = 1.5; c.slide_ = 1.1; c.boost = 0; if (c.dd) this.release(c, false); this.emit('gusted', c, { by: g.by }); } } } if (g.d > 95) this.gusts.splice(i, 1); }
  }
  draw(c) { const u = this.r(), k = (c.place - 1) / Math.max(1, this.cars.length - 1), alone = this.cars.length < 2; if (alone) return 'comet'; const w = [0.8 + k * 1.6, 1.1 - k * 0.5, 0.35 + k * 0.9, 1.35 - k * 1.1, c.place === 1 ? 0 : 0.5 + k]; let s = u * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 5; i++) if ((s -= w[i]) <= 0) return ITEMS[i]; return 'comet'; }
  use(c) {
    const it = c.item; c.item = null; this.emit('use', c, { it });
    if (it === 'comet') this.kick(c, 1.9, 2); else if (it === 'puff') c.puff = 9; else if (it === 'honey') { c.pour = 1.5; c.pd = 0; }
    else if (it === 'bell') { this.gusts.push({ by: c, from: c.dist, d: 2, hit: new Set() }); this.kick(c, 0.6, 1); }
    else if (it === 'tether') { let o = null; for (const k of this.cars) if (k !== c && !k.fin && k.dist > c.dist + 2 && (!o || k.dist < o.dist) && Math.hypot(k.x - c.x, k.z - c.z) < 75) o = k; if (o) { c.tether = o; c.ts = 3.2; if (o.puff > 0) { o.puff = 0; c.tether = null; this.emit('puffpop', o, { by: c }); this.kick(c, 0.8, 1); } } else this.kick(c, 1.2, 1); }
  }

  // ---- rivals drive with the same controls as you
  think(c, dt) {
    const T = this.track, a = c.ai, q = c.q, I = c.inp, M = T.main; I.use = false; I.brake = false; if (!this.go) { I.steer = 0; I.drift = false; return; } if (!q.path || c.rescue > 0) { I.steer = 0; I.drift = false; return; }
    const v = Math.max(6, Math.hypot(c.vx, c.vz)), L = T.L; a.wob += dt;
    // pace: gentle elastic so the race stays a race; level sets how strong they are
    if (!c.you) { const you = this.you, gap = c.dist - you.dist, lv = this.o.level; let p = a.skill + (lv ? (lv - 1) * 0.035 : -0.055); if (this.cars.length > 1) p *= gap > 0 ? 1 - (lv === 2 ? 0.05 : lv ? 0.085 : 0.13) * smooth(6, 65, gap) : 1 + (lv ? 0.075 : 0.04) * smooth(8, 90, -gap); if (a.late && c.lap === this.o.laps - 1) p += a.late; a.pace = p; }
    // choose a shortcut once per lap, commit near its mouth
    if (a.cutLap !== c.lap) { a.cutLap = c.lap; a.take = T.paths.length > 1 && this.r() < a.cut * (this.o.level * 0.35 + 0.4) ? 1 : 0; }
    let p = q.path, m = q.m; const cut = T.paths[1]; if (p === M && a.take && cut && c.air === 0) { const d = cut.s0 - q.s; if (d > -7 && d < 9) { const n = T.onPath(cut, c.x, c.z, -1, Q); if (n.i >= 0 && n.d < 8) { p = cut; m = n.i * cut.st; } } }
    const look = 5 + v * 0.36, at = (path, mm, out) => { if (path !== M && mm > path.L) { mm = path.s1 + (mm - path.L); path = M; } const i = path === M ? ((Math.round(mm / M.st) % M.n) + M.n) % M.n : clamp(Math.round(mm / path.st), 0, path.n - 1); out.p = path; out.i = i; return out; };
    // room for others
    let dodge = 0; for (const o of this.cars) if (o !== c && o.rescue <= 0) { let d = o.dist - c.dist; if (d > -1 && d < 11 && Math.abs(o.q.lat - q.lat) < 2.5 && (v > o.vf - 0.5 || d < 4)) { const side = q.lat - o.q.lat || (c.n % 2 ? 0.1 : -0.1); dodge += Math.sign(side) * (2.6 - Math.abs(side)) * (1 - d / 14) * (o.you ? 1.15 : 1) * (1.25 - a.push * 0.5); } }
    for (const h of this.trails) if (h.by !== c || h.life < h.max - 1) { const dx = h.x - c.x, dz = h.z - c.z, f = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), s = -dx * Math.cos(c.yaw) + dz * Math.sin(c.yaw); if (f > 1 && f < 16 && Math.abs(s) < 2.4) dodge += -Math.sign(s || 1) * 1.2; }
    for (const b of this.balls) { const dx = b.x - c.x, dz = b.z - c.z, f = dx * q.tx + dz * q.tz, s = -dx * q.tz + dz * q.tx; if (f > 0 && f < 30 && Math.abs(s) < 4.5) dodge += -Math.sign(b.u || 1) * (4 - Math.abs(s) * 0.5); }
    a.dodge = lerp(a.dodge, clamp(dodge, -4, 4), 1 - Math.exp(-5 * dt));
    const P = at(p, m + look, A), n = P.p, lim = n.half - 1.5, gapNear = T.gaps.some(g => { const d = g.s0 - q.s; return d > -40 && d < 40; });
    let off = n.off[P.i] + a.off * 0.55 + Math.sin(a.wob * 0.7) * 0.35 + a.dodge; if (n !== M) off = a.dodge * 0.3; if (gapNear) off *= 0.35; off = clamp(off, -lim, lim);
    const tx = n.X[P.i] - n.TZ[P.i] * off, tz = n.Z[P.i] + n.TX[P.i] * off, head = v > 5 && c.vf > 0 ? lerp(0, angleDelta(c.yaw, Math.atan2(c.vx, c.vz)), c.dd ? 0.75 : 0.25) + c.yaw : c.yaw, d = Math.hypot(tx - c.x, tz - c.z), e = angleDelta(head, Math.atan2(tx - c.x, tz - c.z)), need = 2 * v * Math.sin(clamp(e, -1.5, 1.5)) / d; // + is left
    // corner ahead: speed and slide
    let k = 0, kk = 0; for (let s = 2; s <= 5 + v * 0.75; s += 2) { const b = at(p, m + s, B); k += b.p.LK[b.i]; kk++; } k /= kk; const far = at(p, m + v * 0.55, B), vmax = far.p.V[far.i] * (0.9 + a.skill * 0.08), vg = c.ride.turn * 1.75 / Math.max(0.01, Math.abs(far.p.LK[far.i]));
    const side = -Math.sign(k), tight = Math.abs(k);
    if (c.dd) { const base = 0.98, unit = c.ride.turn * (0.75 + 0.25 * clamp(v / 26)) * 1.12; I.steer = clamp(((-need / unit) * c.dd - base) / 0.84, -1, 1) * c.dd; const straight = tight < 0.012 || side !== c.dd, over = -need * c.dd < 0.12; if ((straight && c.ch > 0.3) || over && c.ch > 0.35 || c.lv === 3 && tight < 0.02) I.drift = false; else I.drift = true; if (c.lv && c.lv < 3 && c.snap < 0.1 && tight < 0.016) I.drift = false; }
    else { const max = c.ride.turn * 1.55 * clamp(v / 8) * (1 - 0.22 * smooth(20, 40, v)); I.steer = clamp(-need / max, -1, 1); const want = tight > a.slide && v > 14 && c.air === 0 && !gapNear && !(n.ice) && n.half > 4 && Math.abs(c.yaw - head) < 0.5; if (I.drift) { if (!want && c.hop <= 0) I.drift = false; else I.steer = side * Math.max(0.5, Math.abs(I.steer)); } else if (want && Math.sign(I.steer) === side && Math.abs(I.steer) > 0.3 && !c.was) I.drift = true; if (v > Math.min(vmax, vg) + 2 && !gapNear && c.air === 0) I.brake = true; }
    if (c.dd && (q.lat * -c.dd > n.half - 0.6 || v > vmax + 3) && n === M && !gapNear) I.brake = true;
    if (c.air > 0.12 && c.big && !c.trick && c.vy > (c.tricks ? 2.5 : -1) && a.skill > 0.95) I.drift = !I.drift;
    if (q.edge > 5 && c.dd) I.drift = false;
    // items
    if (c.item && c.itemT <= 0 && !c.fin) { a.wait -= dt; const straight = tight < 0.012; let go = a.wait <= 0; if (c.item === 'comet') go = go && straight && !gapNear; if (c.item === 'honey') go = go && this.cars.some(o => o !== c && c.dist - o.dist > 2 && c.dist - o.dist < 22); if (c.item === 'bell' || c.item === 'tether') go = go && this.cars.some(o => o.dist - c.dist > 5 && o.dist - c.dist < 60); if (go || a.wait < -9) I.use = true; }
  }
}
const Q = {}, A = {}, B = {};
