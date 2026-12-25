// How the creatures of chapters 2 and 3 fight. `G` is the game's own toolbox (see game.js); think() returns the wanted walking speed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT, heightAt, clamp, damp, dist2d, angleDelta, U } from './shared.js';

import { stoneBall } from './creatures/foes3.js'; import { createShade } from './creatures/enemies.js'; import { wheelGeo } from './creatures/guardians.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = Math.PI * 2;
export function createBrains(G) {
  const { pos, H, fx, audio, after, hurt, hostile, strikeZone, face, foes, shake, pan, ui } = G, R = fx.R;
  const toward = e => Math.atan2(pos.x - e.p.x, pos.z - e.p.z);
  /** a danger lane that hits once when it is full */
  function strikeLane(x, z, yaw, len, w, wait, dmg, col, src, done) {
    fx.lane(x, z, yaw, len, w, col, wait); after(wait, () => { if (src && (src.dead || src.frozen > 0)) return; const dx = pos.x - x, dz = pos.z - z, f = dx * Math.sin(yaw) + dz * Math.cos(yaw), s = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); if (f > -0.4 && f < len + 0.4 && s < w + 0.35) hurt(dmg, { x: x + Math.sin(yaw) * f, z: z + Math.cos(yaw) * f }, 7); done && done(); });
  }
  /** a ring of sound: it grows at a steady speed, only the edge hurts, a dash slips through */
  const rings = []; function soundRing(x, z, r, d, dmg, col) { fx.decal(x, z, r, 4, col, d); rings.push({ x, z, r, d, t: 0, dmg }); }
  function updateRings(dt) { for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; if (q.t >= q.d) { rings.splice(i, 1); continue; } const e = q.r * q.t / q.d, d = dist2d(pos.x, pos.z, q.x, q.z); if (Math.abs(d - e) < 0.55 && H.inv <= 0) { if (hurt(q.dmg, q, 6)) rings.splice(i, 1); } } }
  // sleepy dust left on the ground: small damage and slow feet
  const dust = []; function dustCloud(x, z, r, d, dmg, col = '#ffb8ec') { if (dust.length > 14) return; dust.push({ x, z, r, t: d, dmg, tick: 0.35, col }); fx.decal(x, z, r, 3, col, d); }
  function updateDust(dt) { let slow = 1; for (let i = dust.length - 1; i >= 0; i--) { const q = dust[i]; q.t -= dt; if (Math.random() < dt * 14) { const a = R(0, T), k = q.r * Math.sqrt(Math.random()); fx.spark(q.x + Math.cos(a) * k, heightAt(q.x, q.z) + R(0.1, 0.8), q.z + Math.sin(a) * k, R(0.4), R(0.3, 1), R(0.4), q.col, 1.1, 1.3, 0.34, 0.1); } if (dist2d(pos.x, pos.z, q.x, q.z) < q.r) { slow = 0.62; if ((q.tick -= dt) < 0) { q.tick = 1; hurt(q.dmg, null); } } if (q.t <= 0) dust.splice(i, 1); } H.slow = slow; }

  const rest = (e, t) => { e.state = 'rest'; e.t = t; };
  const brains = {
    croaker(e, d, dt, f) {
      if (e.state === 'chase') { face(e, pos.x, pos.z, dt); if (d < f.reach && e.t < 0) { if (d > 5 && Math.random() < 0.3) { e.state = 'spit'; e.t = 0.5; e.body.play('spit', 0.6); } else { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); audio.sfx('croak', { pan: pan(e.p), pitch: R(0.9, 1.15) }); } return 0; } return f.speed; }
      if (e.state === 'spit') { if (e.t < 0.22 && !e.shot) { e.shot = 1; const y = toward(e); hostile(fx.orb(V(e.p.x, e.p.y + 0.7, e.p.z), Math.sin(y) * 9, 1.2, Math.cos(y) * 9, 0.22, '#c8ff6a', 1.4, -1.6), e.atk * 0.7); audio.sfx('slime', { pan: pan(e.p), pitch: 1.4 }); } if (e.t < 0) { e.shot = 0; rest(e, 0.9); } return 0; }
      if (e.state === 'wind') { face(e, pos.x, pos.z, dt, 5); if (e.t < 0) leap(e, clamp(pos.x + H.vel.x * 0.25, e.p.x - 9, e.p.x + 9), clamp(pos.z + H.vel.z * 0.25, e.p.z - 9, e.p.z + 9), 0.72, 2.3, 2.1, e.atk, '#ff6a5a'); return 0; }
      if (e.state === 'leap') { fly(e, dt); return 0; }
      return null;
    },
    wisp(e, d, dt, f) {
      if (e.state === 'chase') {
        face(e, pos.x, pos.z, dt, 5); e.orbit ??= Math.random() < 0.5 ? 1 : -1; e.move = 0; const y = toward(e), want = d > 7.5 ? 1 : d < 5.5 ? -1 : 0, sp = f.speed * dt; G.step(e, (Math.sin(y) * want + Math.cos(y) * e.orbit * 0.8) * sp, (Math.cos(y) * want - Math.sin(y) * e.orbit * 0.8) * sp);
        if (d < f.reach && e.t < 0) { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); fx.decal(e.p.x, e.p.z, 1.4, 2, '#a99bff', f.wind); } return 0;
      }
      if (e.state === 'wind') { face(e, pos.x, pos.z, dt, 6); if (Math.random() < dt * 40) { const a = R(0, T); fx.spark(e.p.x + Math.cos(a) * 1.1, e.p.y + 2 + R(0.6), e.p.z + Math.sin(a) * 1.1, -Math.cos(a) * 2.4, 0, -Math.sin(a) * 2.4, '#b9a6ff', 1.7, 0.4, 0.35); }
        if (e.t < 0) { e.body.play('attack', 0.45); audio.sfx('chime', { pan: pan(e.p) }); const y = toward(e), o = fx.orb(V(e.p.x, e.p.y + 1.5, e.p.z), Math.sin(y) * 5, 0, Math.cos(y) * 5, 0.32, e.moon ? '#ff9ae0' : '#a99bff', 4.2); homing(o, e.atk, 5.4, 2.1); rest(e, f.rest); e.orbit *= -1; } return 0; }
      return null;
    },
    pincer(e, d, dt, f) {
      e.guard = e.state !== 'open' && e.state !== 'slam' && e.stag <= 0;
      if (e.state === 'chase') { face(e, pos.x, pos.z, dt, 2.1); if (d < f.reach && e.t < 0) { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); audio.sfx('clack', { pan: pan(e.p) }); e.dir = toward(e); } return d > 2 ? f.speed : 0; }
      if (e.state === 'wind') { if (e.t > 0.45) { e.dir += angleDelta(e.dir, toward(e)) * Math.min(1, dt * 6); e.lane = 0; } else if (!e.lane) { e.lane = 1; strikeZone(e.p.x + Math.sin(e.dir) * 2.1, e.p.z + Math.cos(e.dir) * 2.1, 2.2, 0.5, e.atk, '#ff7a4a', e, () => { const x = e.p.x + Math.sin(e.dir) * 2.1, z = e.p.z + Math.cos(e.dir) * 2.1; audio.sfx('slam', { vol: 0.6, pitch: 1.5, pan: pan(e.p) }); shake(0.25); fx.burst(V(x, heightAt(x, z) + 0.2, z), 16, '#e8cf9a', { speed: 6, up: 3, gain: 0.8, size: 0.5 }); fx.decal(x, z, 3, 0, '#ffd8a0', 0.4); }); } e.yaw = e.dir; if (e.t < 0) { e.state = 'open'; e.t = f.rest + 0.2; e.body.play('attack', f.rest + 0.2); e.lane = 0; } return 0; }
      if (e.state === 'open') { if (e.t < 0) { e.state = 'chase'; e.t = 0.6; } return 0; }
      return null;
    },
    fox(e, d, dt, f) {
      if (e.state === 'chase') { // circle at a distance; only one of the pack may jump
        e.orbit ??= Math.random() < 0.5 ? 1 : -1; const y = toward(e); if (d > 8) { face(e, pos.x, pos.z, dt); return f.speed; }
        const side = y + Math.PI / 2 * e.orbit, push = d < 4.6 ? -0.8 : d > 6 ? 0.6 : 0, dx = Math.sin(side) + Math.sin(y) * push, dz = Math.cos(side) + Math.cos(y) * push; e.yaw += angleDelta(e.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt)); if (Math.random() < dt * 0.25) e.orbit *= -1;
        if (e.t < 0) { let busy = 0; for (const o of foes) if (o !== e && !o.dead && o.kind === 'fox' && (o.state === 'wind' || o.state === 'leap')) busy++; if (busy) e.t = R(0.3, 0.7); else { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); e.dir = y; audio.sfx('yip', { pan: pan(e.p) }); } } return f.speed * 0.62;
      }
      if (e.state === 'wind') { if (e.t > 0.32) e.dir += angleDelta(e.dir, toward(e)) * Math.min(1, dt * 9); else if (!e.lane) { e.lane = 1; fx.lane(e.p.x, e.p.z, e.dir, 8, 0.8, '#ff7ab8', 0.36); } e.yaw = e.dir; if (e.t < 0) { e.lane = 0; e.state = 'leap'; e.t = 0.46; e.hit = 0; e.fl = null; e.body.play('leap', 0.5); audio.sfx('dash', { pan: pan(e.p), pitch: 1.4, vol: 0.6 }); } return 0; }
      if (e.state === 'leap') { e.move = 0; G.step(e, Math.sin(e.dir) * 17 * dt, Math.cos(e.dir) * 17 * dt); if (Math.random() < dt * 50) fx.spark(e.p.x + R(0.3), e.p.y + 0.6, e.p.z + R(0.3), 0, 0.4, 0, '#a99bff', 1.4, 0.4, 0.4); if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 1.25) { e.hit = 1; hurt(e.atk, e.p, 6); } if (e.t < 0) { rest(e, f.rest); e.body.play('attack', 0.5); } return 0; }
      return null;
    },
    sentinel(e, d, dt, f) {
      if (e.state === 'chase') {
        face(e, pos.x, pos.z, dt, 2.6); if (e.t < 0) {
          if (d < f.reach) { e.state = 'act'; e.t = f.wind + f.rest; e.body.play('windup', f.wind); const y = toward(e), x = e.p.x + Math.sin(y) * 2.4, z = e.p.z + Math.cos(y) * 2.4; e.dir = y; strikeZone(x, z, 3.1, f.wind, e.atk, '#c78aff', e, () => { e.body.play('attack', 1.2); audio.sfx('slam', { vol: 0.8, pitch: 1.1, pan: pan(e.p) }); shake(0.45); fx.decal(x, z, 5, 0, '#e0c0ff', 0.5); fx.burst(V(x, heightAt(x, z) + 0.2, z), 22, '#b9a8d8', { speed: 7, up: 4, gain: 0.8, size: 0.5 }); }); }
          else if (d < 13) { e.state = 'act'; e.t = 1.3 + f.rest * 0.8; e.body.play('windup', 0.95); const y = e.dir = toward(e); for (const a of e.lv > 13 ? [-0.32, 0, 0.32] : [0]) strikeLane(e.p.x + Math.sin(y + a) * 1.2, e.p.z + Math.cos(y + a) * 1.2, y + a, 12, 0.85, 0.95, e.atk * 0.85, '#c78aff', e, a ? null : () => { e.body.play('attack', 1); audio.sfx('slam', { vol: 0.7, pitch: 1.3, pan: pan(e.p) }); shake(0.35); }); after(0.95, () => { if (!e.dead) for (let i = 1; i < 9; i++) after(i * 0.02, () => fx.burst(V(e.p.x + Math.sin(y) * i * 1.4, heightAt(e.p.x + Math.sin(y) * i * 1.4, e.p.z + Math.cos(y) * i * 1.4) + 0.2, e.p.z + Math.cos(y) * i * 1.4), 5, '#d0b0ff', { speed: 3, up: 5, size: 0.4 })); }); }
        } return d > 2.6 ? f.speed : 0;
      }
      if (e.state === 'act') { e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 8); if (e.t < 0) { e.state = 'chase'; e.t = 0.4; } return 0; }
      return null;
    },
    cairnling(e, d, dt, f) {
      if (e.state === 'chase') { face(e, pos.x, pos.z, dt, 4); if (d < f.reach && e.t < 0) { e.state = 'wind'; e.t = f.wind; e.dir = toward(e); e.body.play('windup', f.wind); strikeLane(e.p.x, e.p.z, e.dir, 3.2, 0.8, f.wind, e.atk, '#ffb04a', e); return 0; } return d > 1.8 ? f.speed : 0; }
      if (e.state === 'wind') { e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 9); if (e.t < 0) { e.state = 'open'; e.t = f.rest; e.body.play('attack', f.rest); audio.sfx('clack', { pan: pan(e.p), pitch: 1.2 }); shake(0.12); fx.burst(V(e.p.x + Math.sin(e.dir) * 1.8, e.p.y + 0.2, e.p.z + Math.cos(e.dir) * 1.8), 10, '#cfc6b4', { speed: 3, up: 2, gain: 0.7, size: 0.45 }); } return 0; }
      if (e.state === 'open') { if (e.t < 0) { e.state = 'chase'; e.t = 0.5; } return 0; }
      return null;
    },
    mothling(e, d, dt, f) {
      const T0 = e.goalAt ? e.goalAt : pos, gd = dist2d(e.p.x, e.p.z, T0.x, T0.z);
      if (e.state === 'chase') { face(e, T0.x, T0.z, dt, 4); if (gd < (e.goalAt ? 3 : f.reach) && e.t < 0) { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); audio.sfx('flutter', { pan: pan(e.p) }); } return gd > (e.goalAt ? 1.6 : 4) ? f.speed : 0; }
      if (e.state === 'wind') { const y = Math.atan2(T0.x - e.p.x, T0.z - e.p.z); if (e.t > 0.3) e.dir = y; else if (!e.lane) { e.lane = 1; fx.lane(e.p.x, e.p.z, e.dir, 9.5, 0.8, e.kind === 'book' ? '#ffb46a' : '#ff8ad8', 0.32); } e.yaw += angleDelta(e.yaw, y) * Math.min(1, dt * 8); if (e.t < 0) { e.lane = 0; e.state = 'charge'; e.t = 0.6; e.hit = 0; e.trail = 0; e.body.play('charge', 0.75); } return 0; }
      if (e.state === 'charge') { e.move = 0; e.yaw = e.dir; G.step(e, Math.sin(e.dir) * 15 * dt, Math.cos(e.dir) * 15 * dt); if ((e.trail -= dt) < 0) { e.trail = 0.2; if (!e.goalAt && e.kind !== 'book') dustCloud(e.p.x, e.p.z, 1.3, 2.6, e.atk * 0.35, '#a8649a'); } if (e.goalAt && !e.hit && gd < 1.9) { e.hit = 1; e.goalAt.bite(e.atk); } if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 1.2) { e.hit = 1; hurt(e.atk, e.p, 6); } if (e.t < 0) rest(e, f.rest); return 0; }
      return null;
    },
  };
  brains.book = brains.mothling;
  // ---------- flight ----------
  function leap(e, x, z, time, high, r, dmg, col, done) { const c = G.reachable(e.p.x, e.p.z, x, z); e.state = 'leap'; e.fl = { x0: e.p.x, z0: e.p.z, x: c.x, z: c.z, t: 0, d: time, h: high, done }; e.yaw = Math.atan2(c.x - e.p.x, c.z - e.p.z); e.body.play('leap', time); e.move = 0; audio.sfx('dash', { pan: pan(e.p), pitch: 0.8, vol: 0.5 });
    strikeZone(c.x, c.z, r, time, dmg, col, e, () => { fx.decal(c.x, c.z, r * 1.5, 0, '#fff0c0', 0.45); fx.burst(V(c.x, heightAt(c.x, c.z) + 0.2, c.z), r > 3 ? 40 : 14, '#bfe8a0', { speed: r > 3 ? 9 : 5, up: 3, gain: 0.8, size: 0.45 }); audio.sfx('slam', { vol: r > 3 ? 0.9 : 0.35, pitch: r > 3 ? 0.9 : 1.6, pan: pan(e.p) }); shake(r > 3 ? 0.6 : 0.12); }); }
  function fly(e, dt) { const q = e.fl; if (!q) { rest(e, 1); return; } q.t += dt; const k = Math.min(1, q.t / q.d); e.p.x = q.x0 + (q.x - q.x0) * k; e.p.z = q.z0 + (q.z - q.z0) * k; e.air = Math.sin(k * Math.PI) * q.h; if (k >= 1) { e.air = 0; e.fl = null; e.body.play('attack', 0.5); if (q.done) q.done(); else rest(e, e.f.rest); } }
  function homing(o, dmg, speed, turn) { let a = Math.atan2(o.vel.x, o.vel.z); hostile(o, dmg); const hit = o.tick; o.tick = (q, k, dt) => { const p = q.mesh.position; a += clamp(angleDelta(a, Math.atan2(pos.x - p.x, pos.z - p.z)), -turn * dt, turn * dt); q.vel.set(Math.sin(a) * speed, (pos.y + 1 - p.y) * 1.6, Math.cos(a) * speed); hit(q, k, dt); }; }

  // the shadows and the thrown blades of Kess
  const shades = [], wheels = []; let turn = 0;
  function wake(e) { if (e.kind !== 'mirrored') return; if (!shades.length) { for (let i = 0; i < 3; i++) { const s = createShade(); shades.push(s); G.scene.add(s.group); } const g = mergeGeometries(wheelGeo()), m = new THREE.MeshBasicMaterial({ color: '#cbbcff' }); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(g, m); o.visible = false; o.scale.setScalar(1.5); o.t = 9; wheels.push(o); G.scene.add(o); } } }
  function shadeAt(e) { const s = shades.find(s => !s.on) || shades[turn++ % shades.length]; s.set(e.p.x, 0, e.p.z, e.yaw); s.play('cross', 0.8); fx.burst(V(e.p.x, 1, e.p.z), 14, '#7d62e8', { speed: 3, g: 0 }); }
  function dispel(s) { if (!s.on) return; s.off(); fx.burst(V(s.group.position.x, 1.2, s.group.position.z), 20, '#b9a6ff', { speed: 3, g: 0, up: 2 }); }
  function throwAlong(e, x, z, a, w, dmg, done) { strikeLane(x, z, a, 15, 0.75, w, dmg, '#a78bff', e, () => { done && done(); const o = wheels.find(o => o.t >= 1); if (!o) return; audio.sfx('slash1', { pitch: 1.6, vol: 0.4 }); o.t = 0; o.from = [x, z, a]; o.visible = true; }); }
  function updateKess(dt) { for (const o of wheels) if (o.t < 1) { o.t += dt / 0.5; const r = 15 * o.t; o.position.set(o.from[0] + Math.sin(o.from[2]) * r, 1, o.from[1] + Math.cos(o.from[2]) * r); o.rotation.y += dt * 15; o.rotation.x = 0.35; if (o.t >= 1) o.visible = false; } for (const s of shades) s.update(dt, G.camera.position); }

  // ---------- bosses ----------
  const pick = (e, list) => { if (e.want) { e.last = e.want; e.want = 0; return e.last; } let t = 0; /* want: only the tests set it */ for (const [n, w] of list) if (n !== e.last) t += w; let r = Math.random() * t; for (const [n, w] of list) if (n !== e.last && (r -= w) <= 0) return e.last = n; return e.last = list[0][0]; };
  const arena = e => e.at, inArena = (e, x, z, m) => { const a = arena(e), d = dist2d(x, z, a.x, a.z), k = d > m ? m / d : 1; return { x: a.x + (x - a.x) * k, z: a.z + (z - a.z) * k }; };
  function add(e, kind, n, lv, r = 9) { for (let i = 0; i < n; i++) { const a = R(0, T); after(0.4 + i * 0.2, () => { if (e.dead || !G.boss) return; const c = inArena(e, e.at.x + Math.cos(a) * r, e.at.z + Math.sin(a) * r, e.at.r - 2), s = G.spawn(kind, c.x, c.z, lv); s.aggro = true; s.seen = 99; s.add = true; fx.decal(s.p.x, s.p.z, 2.2, 3, '#b58cff', 0.8); }); } }
  const adds = () => foes.reduce((n, o) => n + (o.add && !o.dead ? 1 : 0), 0);
  const say = (e, t) => ui.toast(t, 'boss');
  function phase(e, n, line, act = 'roar') { e.phase = n; e.state = 'act'; e.t = 2; e.immune = true; e.dash = 0; e.body.play(act, 1.8); audio.sfx('roar', { pitch: 1.1 }); shake(0.9); say(e, line); fx.decal(e.p.x, e.p.z, 15, 0, '#ffd8ff', 1.2); after(1.9, () => { e.immune = false; }); }

  // ---------- the Great Cairnling's own stones: they roll out, turn round and come home, and hurt both ways ----------
  const balls = [], rolls = []; function roll(e, a, far, side) {
    let m = balls.find(b => !b.visible); if (!m) { m = stoneBall(); m.rotation.order = 'YXZ'; G.scene.add(m); balls.push(m); } m.visible = true; rolls.push({ m, e, a, t: 0, far, hit: 0, back: 0, x: e.p.x + Math.sin(a) * 1.6 + Math.cos(a) * side * 0.9, z: e.p.z + Math.cos(a) * 1.6 - Math.sin(a) * side * 0.9, spin: 0 }); }
  function updateRolls(dt) { for (let i = rolls.length - 1; i >= 0; i--) { const q = rolls[i], e = q.e; q.t += dt; let v = q.back ? 11 : 15; if (!q.back && q.t > q.far) { q.back = 1; q.hit = 0; q.wait = 0.35; } if (q.wait > 0) { q.wait -= dt; v = 0; } if (q.back) q.a = Math.atan2(e.p.x - q.x, e.p.z - q.z);
    q.x += Math.sin(q.a) * v * dt; q.z += Math.cos(q.a) * v * dt; q.spin += v * dt * 1.15; const y = heightAt(q.x, q.z); q.m.position.set(q.x, y + 0.75 + (v ? Math.abs(Math.sin(q.t * 9)) * 0.16 : 0), q.z); q.m.rotation.set(q.spin, q.a, 0);
    if (v && Math.random() < dt * 40) fx.spark(q.x + R(0.4), y + 0.2, q.z + R(0.4), R(1), R(0.6, 2), R(1), '#cfc6b4', 0.6, 0.6, 0.9, 1.4); if (!q.hit && v && dist2d(q.x, q.z, pos.x, pos.z) < 1.25 && H.inv <= 0) { q.hit = 1; hurt(e.atk * 0.75, { x: q.x, z: q.z }, 9); }
    if (e.dead || (q.back && dist2d(q.x, q.z, e.p.x, e.p.z) < 1.9)) { q.m.visible = false; rolls.splice(i, 1); if (!e.dead) { audio.sfx('clack', { pitch: 0.7, pan: pan(e.p) }); if (!rolls.some(o => o.e === e)) { e.body.play('catch', 0.5); e.state = 'act'; e.t = 0.7; } } } } }
  const dustLine = (x, z, a, from, to, n) => { for (let i = 0; i < n; i++) { const k = from + (to - from) * i / (n - 1), px = x + Math.sin(a) * k, pz = z + Math.cos(a) * k, y = heightAt(px, pz); for (const s of [-1, 1]) fx.burst(V(px + Math.cos(a) * s * 1.3, y + 0.25, pz - Math.sin(a) * s * 1.3), 5, '#d8cdb8', { speed: 5, up: 3, gain: 0.75, size: 0.75, life: 0.9 }); } };

  // ---------- the Moon Dragon: a beam of moonlight from its mouth, and little moons that fall out of the sky ----------
  let ray = null, moons = null; const falling = [], M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), MAXM = 14;
  function skyLight() { // made the first time the dragon comes, kept afterwards: one beam and one batch of crescents
    if (ray) return; const g = new THREE.CylinderGeometry(1, 0.4, 1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    ray = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uK: { value: 0 }, uT: U.uTime },
      vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vF=abs(dot(normalize(normalMatrix*vec3(normal.xy,0.)),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform float uK,uT; varying vec2 vUv; varying float vF; void main(){ float z=1.-vUv.y, w=.75+.25*sin(z*26.-uT*34.+sin(vUv.x*12.5664+uT*5.)*1.4); float core=smoothstep(.5,.95,vF); vec3 c=mix(vec3(.24,.5,1.),vec3(1.,.97,.86),core)*(pow(vF,1.6)*w*2.2+core*1.5)*uK*smoothstep(0.,.05,vUv.y)*smoothstep(1.,.7,vUv.y); gl_FragColor=vec4(c,min(.6,max(c.r,c.b)*.55)); }' }));
    ray.frustumCulled = false; ray.renderOrder = 5; ray.visible = false; ray.k = 0; G.scene.add(ray);
    const h = new THREE.Shape(); h.absarc(0, 0, 1, 0.75, T - 0.75, false); h.absarc(0.52, 0, 0.72, T - 1.25, 1.25, true); const cg = new THREE.ExtrudeGeometry(h, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.08);
    moons = new THREE.InstancedMesh(cg, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe6a4').multiplyScalar(1.7) }), MAXM); moons.frustumCulled = false; moons.count = 0; G.scene.add(moons);
  }
  function fallMoon(e, x, z, t, r = 2.1) { if (falling.length < MAXM) falling.push({ x, z, t: 0, d: t, r, s: R(0, T) }); strikeZone(x, z, r, t, e.atk * 0.7, '#9fc4ff', e, () => { const y = heightAt(x, z); fx.burst(V(x, y + 0.5, z), 12, '#fff1c0', { speed: 6, up: 4, shape: 1, size: 0.4 }); fx.decal(x, z, r * 1.4, 0, '#fff1c0', 0.4); audio.sfx('chime', { vol: 0.5, pitch: R(0.8, 1.3), pan: pan({ x, z }) }); }); }
  function breathe(e, yaw, len, d, turn = 0) { ray.e = e; ray.a = yaw; ray.len = len; ray.t = 0; ray.d = d; ray.turn = turn; }
  function updateSky(dt) {
    if (!ray) return; const e = ray.e; ray.t += dt; const on = e && !e.dead && ray.t < ray.d; ray.k = damp(ray.k, on ? 1 : 0, on ? 16 : 11, dt); ray.visible = ray.k > 0.02; if (!on) { ray.e = null; ray.t = 9; }
    if (on) { // from the open mouth to the end of the lane
      const a = ray.a + ray.turn * (ray.t / ray.d - 0.5), p = ray.position, tip = V(0, -0.1, 1.05); e.body.group.updateMatrixWorld(true); e.body.bones.head.localToWorld(tip); p.copy(tip); const x = e.p.x + Math.sin(a) * ray.len, z = e.p.z + Math.cos(a) * ray.len, y = heightAt(x, z) + 0.3; ray.lookAt(x, y, z); ray.scale.set(1.15, 1.15, p.distanceTo(V(x, y, z)));
      if (Math.random() < dt * 40) { const k = R(4, ray.len), sx = e.p.x + Math.sin(a) * k, sz = e.p.z + Math.cos(a) * k; fx.spark(sx + R(0.8), heightAt(sx, sz) + R(0.2, 1), sz + R(0.8), R(2), R(1, 4), R(2), Math.random() < 0.5 ? '#bfe0ff' : '#fff1c0', 1.6, 0.6, 0.4, 0.2, { shape: 1 }); }
    } ray.material.uniforms.uK.value = ray.k;
    let n = 0; for (let i = falling.length - 1; i >= 0; i--) { const q = falling[i]; q.t += dt; if (q.t >= q.d) { falling.splice(i, 1); continue; } const k = q.t / q.d, s = q.r * 0.5; M4.compose(V(q.x, heightAt(q.x, q.z) + 0.7 + (1 - k * k) * 17, q.z), Q4.setFromEuler(E4.set(0.3, q.s + q.t * 5, 0.5)), V(s, s, s)); moons.setMatrixAt(n++, M4); }
    moons.count = n; moons.visible = n > 0; if (n) moons.instanceMatrix.needsUpdate = true;
  }

  const boss = {
    /** Moves come in chains with a warning before each; after a chain it is out of breath and the moon goes dim: that is the moment to hit. */
    moondragon(e, d, dt) {
      const f = e.f, rage = e.phase > 0, col = '#9fc4ff', live = () => !e.dead && G.boss === e; skyLight();
      const act = (n, dur, t) => { e.state = 'act'; e.t = t; e.body.play(n, dur); }; if (e.state === 'intro') { if (e.t < 0) { e.immune = false; e.state = 'chase'; e.t = 0.8; e.chain = 2; } return 0; }
      if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 14) { const a = G.time * 5; fx.spark(e.p.x + Math.cos(a) * 1.4, e.p.y + 6.6, e.p.z + Math.sin(a) * 1.4, 0, 0, 0, '#ffe27a', 2, 0.5, 0.5, 0.2, { shape: 1 }); } }
      if (e.state === 'act') { if (e.hop) { const q = e.hop; q.t += dt; const k = clamp(q.t / q.d), s = k * k * (3 - 2 * k); e.p.x = q.x0 + (q.x - q.x0) * s; e.p.z = q.z0 + (q.z - q.z0) * s; e.move = 0; } if (e.dir !== undefined) e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 7); if (e.t < 0) { e.dir = undefined;
        if (!(e.open > 0) && --e.chain <= 0) { e.chain = rage ? 4 : 2; e.open = e.t = rage ? 3.2 : 3.4; act('dizzy', e.t, e.t); audio.sfx('howl', { pitch: 0.6, vol: 0.5 }); if (!e.told) { e.told = 1; say(e, 'The moon goes dim. Now!'); } return 0; }
        e.state = 'chase'; e.t = rage ? 0.25 : 0.7; } return 0; }
      if (e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'The moon burns brighter'); e.t = 2.2; e.chain = 4; soundRing(e.p.x, e.p.z, 16, 2.4, e.atk * 0.5, '#fff1c0'); for (let i = 0; i < 6; i++) { const a = i * T / 6; after(0.8 + i * 0.12, () => live() && fallMoon(e, e.at.x + Math.cos(a) * 10, e.at.z + Math.sin(a) * 10, 1.2)); } return 0; }
      e.lost ??= e.hp; if (e.lost - e.hp > e.max * 0.07) { e.lost = e.hp; e.body.play('hit', 0.4); }
      face(e, pos.x, pos.z, dt, 3); if (e.t < 0) {
        const m = pick(e, [['breath', d > 5 ? 4 : 2], ['fan', d > 5 ? 2.6 : 1], ['sweep', d < 7 ? 4 : 0], ['rain', 2.6], ['slam', d < 10 ? 2.6 : 1.6]]);
        if (m === 'breath') { // one straight lane; in the second half two more follow at once
          const shot = (y, w) => { e.dir = y; strikeLane(e.p.x + Math.sin(y) * 2, e.p.z + Math.cos(y) * 2, y, 15, 1.35, w, e.atk, col, e, () => { if (!live()) return; breathe(e, y, 16.5, 0.62); audio.sfx('gust', { pitch: 1.4 }); audio.sfx('chime', { pitch: 0.5 }); shake(0.45); }); };
          act('breath', 2, 1.95); audio.sfx('howl', { pitch: 1.5, vol: 0.4 }); shot(toward(e), 0.95); if (rage) { e.t = 3.7; after(1.6, () => { if (!live()) return; e.body.play('breath', 1.8); shot(toward(e), 0.86); }); } }
        else if (m === 'fan') { // the beam wanders from one side to the other: lanes fill one after the other
          const y = toward(e), s = Math.random() < 0.5 ? 1 : -1, n = 5; act('fan', 3, 3.1); audio.sfx('howl', { pitch: 1.2, vol: 0.5 }); e.dir = y; for (let i = 0; i < n; i++) { const a = y + (i / (n - 1) - 0.5) * 1.15; strikeLane(e.p.x + Math.sin(a) * 3.4, e.p.z + Math.cos(a) * 3.4, a, 13, 1.05, 0.95 + i * 0.36, e.atk * 0.85, col, e); }
          after(0.92, () => { if (live()) { breathe(e, y, 16, 1.6, 1.15); audio.sfx('gust', { pitch: 1.1 }); shake(0.4); } }); }
        else if (m === 'sweep') { act('sweep', 1.7, rage ? 1.75 : 1.9); audio.sfx('dash', { pitch: 0.45 }); strikeZone(e.p.x, e.p.z, 6.8, 0.92, e.atk * 0.95, col, e, () => { if (!live()) return; audio.sfx('gust', { pitch: 0.7 }); shake(0.6); for (let i = 0; i < 26; i++) { const a = i / 26 * T, k = R(4, 6.6), x = e.p.x + Math.cos(a) * k, z = e.p.z + Math.sin(a) * k; fx.spark(x, heightAt(x, z) + R(0.2, 1.2), z, -Math.sin(a) * 7, R(0.5, 2), Math.cos(a) * 7, i % 3 ? '#cfe0ff' : '#fff1c0', 1.3, 0.6, 0.6, 0.4); } if (rage) soundRing(e.p.x, e.p.z, 13, 1.4, e.atk * 0.5, col); }); }
        else if (m === 'rain') { act('rain', 2, rage ? 2.5 : 2.4); audio.sfx('chime', { pitch: 0.6 }); const n = rage ? 11 : 7; for (let i = 0; i < n; i++) after(0.5 + i * (rage ? 0.15 : 0.2), () => { if (!live()) return; const near = i % 2 === 0, a = R(0, T), k = R(3, 12); fallMoon(e, near ? pos.x + H.vel.x * 0.45 + R(0.8) : e.at.x + Math.cos(a) * k, near ? pos.z + H.vel.z * 0.45 + R(0.8) : e.at.z + Math.sin(a) * k, 1.15); }); }
        else { // up with the moon, and down on the hero
          const c = inArena(e, pos.x, pos.z, e.at.r - 5), w = 1.05, x0 = e.p.x, z0 = e.p.z, dd = dist2d(c.x, c.z, x0, z0), k = Math.min(1, 9 / (dd || 1)), x = x0 + (c.x - x0) * k, z = z0 + (c.z - z0) * k; act('slam', 1.9, rage ? 1.95 : 2.2); e.dir = toward(e); e.hop = { t: 0, d: w, x0, z0, x, z }; audio.sfx('dash', { pitch: 0.5 });
          strikeZone(x, z, 5, w, e.atk * 1.2, '#ffe08a', e, () => { if (!live()) return; e.hop = null; audio.sfx('slam', { pitch: 0.8 }); audio.sfx('bell', { pitch: 0.7, vol: 0.4 }); shake(1); fx.decal(x, z, 7, 0, '#fff1c0', 0.5); fx.flashLight(e.p, '#fff1c0', 160); fx.burst(V(x, heightAt(x, z) + 0.4, z), 40, '#fff1c0', { speed: 9, up: 5, shape: 1, size: 0.5 }); soundRing(x, z, rage ? 14 : 11, 1.5, e.atk * 0.5, '#ffe08a'); if (rage) for (let i = 0; i < 5; i++) { const a = i * T / 5 + R(1); fallMoon(e, x + Math.cos(a) * 8, z + Math.sin(a) * 8, 1.1); } }); }
      } return d > 6 ? f.speed * (rage ? 1.3 : 1) : 0;
    },
    cairnboss(e, d, dt) {
      const f = e.f, rage = e.phase > 0, act = (n, t) => { e.state = 'act'; e.t = t; e.body.play(n, t); }; if (e.state === 'intro') { if (e.t < 0) { e.immune = false; e.state = 'chase'; e.t = 0.7; } return 0; }
      if (e.solid !== undefined && !e.down) { e.solid += dt * 2; if (e.solid >= e.body.radius) e.solid = undefined; }
      if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 14) { const a = G.time * 5, k = e.down ? 1.9 : 0; fx.spark(e.p.x + Math.sin(e.yaw) * k + Math.cos(a) * 1.1, e.p.y + (e.down ? 2.5 : 6.6), e.p.z + Math.cos(e.yaw) * k + Math.sin(a) * 1.1, 0, 0, 0, '#ffe27a', 2, 0.5, 0.5, 0.2, { shape: 1 }); } }
      if (e.state === 'act') {
        if (e.dir !== undefined && !e.down) e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 8);
        if (e.t < 0) {
          if (e.down === 1) { e.down = 2; act('rebuild', 1.2); audio.sfx('clack', { pitch: 0.8 }); after(0.45, () => audio.sfx('clack')); after(0.8, () => audio.sfx('clack', { pitch: 1.2 })); fx.decal(e.p.x, e.p.z, 5, 2, '#ffb45a', 1.1); }
          else if (e.down === 2) { e.down = 0; e.body.radius = e.wide; e.open = 0; shake(0.3); if (e.was - e.hp > e.max * 0.2) { act('dizzy', 1.8); e.open = 1.8; say(e, 'It wobbles. Keep going!'); } else { e.state = 'chase'; e.t = rage ? 0.3 : 0.7; } }
          else { e.dir = undefined; e.state = 'chase'; e.t = rage ? 0.4 : 0.9; }
        } return 0; }
      if (e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'It calls the little ones'); e.t = 2.2; add(e, 'cairnling', 2, 5, 7); return 0; }
      e.lost ??= e.hp; if (e.lost - e.hp > e.max * 0.07) { e.lost = e.hp; e.body.play('hit', 0.36); }
      if (e.move > 1 && Math.sin(e.body.phase) < -0.2 !== !!e.foot) { e.foot = !e.foot; if (e.foot) { audio.sfx('slam', { vol: 0.28, pitch: 1.5, pan: pan(e.p) }); shake(0.12); fx.burst(V(e.p.x, e.p.y + 0.2, e.p.z), 8, '#d8cdb8', { speed: 4, up: 1.5, gain: 0.7, size: 0.6 }); } }
      face(e, pos.x, pos.z, dt, 3); if (e.t < 0) {
        const m = pick(e, [['topple', d < 11 ? 4 : 1], ['slam', d < 5.5 ? 3 : 0], ['throw', d > 5 ? 3.4 : 1.2]]), col = '#ffb04a';
        if (m === 'topple') { const y = e.dir = toward(e), x = e.p.x, z = e.p.z, w = rage ? 0.9 : 1.1; act('topple', w); e.t = 9; audio.sfx('roar', { pitch: 1.5, vol: 0.5 }); strikeLane(x + Math.sin(y) * 1.2, z + Math.cos(y) * 1.2, y, 8.2, 1.9, w, e.atk * 1.3, col, e);
          after(w, () => { if (e.dead || G.boss !== e) return; audio.sfx('slam', { pitch: 0.8 }); audio.sfx('clack', { pitch: 0.5 }); shake(1); dustLine(x, z, y, 1, 9, 7); fx.decal(x + Math.sin(y) * 5, z + Math.cos(y) * 5, 6, 0, '#ffd8a0', 0.6); if (rage) soundRing(x + Math.sin(y) * 7, z + Math.cos(y) * 7, 9, 1.1, e.atk * 0.55, col);
            e.yaw = y; e.p.x = x + Math.sin(y) * 3.68; e.p.z = z + Math.cos(y) * 3.68; e.wide = e.body.radius; e.body.radius = 3.4; e.solid = 0.6; e.down = 1; e.was = e.hp; e.open = e.t = rage ? 2.5 : 3; e.body.play('fallen', 4); if (!e.told) { e.told = 1; say(e, 'The stones lie still. Now!'); } }); }
        else if (m === 'slam') { const y = e.dir = toward(e), x = e.p.x + Math.sin(y) * 2.6, z = e.p.z + Math.cos(y) * 2.6; act('slam', 1.5); e.t = 1.7; strikeZone(x, z, 3.9, 0.86, e.atk, col, e, () => { audio.sfx('slam'); shake(0.7); if (rage) soundRing(x, z, 8, 1, e.atk * 0.5, col); fx.decal(x, z, 6, 0, '#ffd8a0', 0.5); fx.burst(V(x, heightAt(x, z) + 0.3, z), 34, '#d8cdb8', { speed: 8, up: 5, gain: 0.8, size: 0.7 }); }); }
        else { const y = e.dir = toward(e), l = rage ? [-0.34, 0.34, 0] : [-0.15, 0.15], w = 0.8; act('throw', 1.05); e.t = 9; audio.sfx('boar', { pitch: 0.5 }); l.forEach((a, i) => { const o = i > 1 ? 0.55 : 0; after(o, () => { if (e.dead || G.boss !== e) return; const yy = o ? toward(e) : y + a, s = i > 1 ? 0 : a < 0 ? -1 : 1; fx.lane(e.p.x + Math.sin(yy) * 1.4 + Math.cos(yy) * s * 0.9, e.p.z + Math.cos(yy) * 1.4 - Math.sin(yy) * s * 0.9, yy, 15, 1, col, w); after(w, () => { if (e.dead || G.boss !== e) return; roll(e, yy, 1, s); audio.sfx('dash', { pitch: 0.5 }); }); }, 0); }); }
      } return d > 4.6 ? f.speed * (rage ? 1.35 : 1) : 0;
    },
    mirrored(e, d, dt) { // Kess. He throws blades along marked lines, leaves shadows that do everything after him from where they stand, changes places with them, and comes out behind her. The column of light holds him and burns his shadows away
      const col = '#a78bff', pale = '#ffd9a0', rage = e.phase > 0, act = (n, t, w) => { e.state = 'act'; e.t = w; e.body.play(n, t); }, ok = () => !e.dead && G.boss === e && !(e.frozen > 0) && !(e.open > 0), live = shades.filter(s => s.on);
      if (!e.hid && e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'One more shadow gets up'); e.run = 0; e.dir = undefined; return 0; }
      const open = line => { e.n = 0; e.run = 0; e.dir = undefined; e.open = 3.6; act('open', 3.7, 3.7); audio.sfx('chime', { pitch: 0.6 }); fx.decal(e.p.x, e.p.z, 3, 0, '#dfe8ff', 0.8); live.forEach(dispel); say(e, line); return 0; };
      e.cool = (e.cool || 0) - dt; if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 18) fx.spark(e.p.x + R(0.8), e.p.y + R(0.2, 2), e.p.z + R(0.8), 0, R(0.8, 1.8), 0, '#dfe8ff', 1.8, 0.9, 0.3, 0); } else if (e.light && e.cool < 0 && !e.immune && !e.hid && dist2d(e.p.x, e.p.z, e.light.x, e.light.z) < 1.7) { e.cool = 9; return open('The light holds him. Now!'); }
      if (e.run > 0) { e.run -= dt; const sp = 19 * dt; e.yaw = e.dir; G.step(e, Math.sin(e.dir) * sp, Math.cos(e.dir) * sp); fx.spark(e.p.x, e.p.y + 0.8, e.p.z, R(1), R(1), R(1), col, 1.6, 0.4, 0.4, 0); return 0; }
      if (e.state === 'act') { if (e.dir !== undefined) e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 9); if (e.t < 0) { e.dir = undefined; e.state = 'chase'; e.t = rage ? 0.35 : 0.75; if (live.length < (rage ? 3 : 2) && ok()) { shadeAt(e); e.dir = toward(e) + (Math.random() < 0.5 ? 1 : -1) * R(1.2, 1.7); e.run = 0.27; e.body.play('dash', 0.45); audio.sfx('dash', { pitch: 1.3, vol: 0.5 }); } } return 0; } // a step aside, and a shadow stays where he stood
      face(e, pos.x, pos.z, dt, 6); for (const s of live) s.group.rotation.y += angleDelta(s.group.rotation.y, Math.atan2(pos.x - s.group.position.x, pos.z - s.group.position.z)) * Math.min(1, dt * 4);
      if (e.t < 0) {
        if ((e.n = (e.n || 0) + 1) > 5) return open('He is out of breath. Now!');
        const y = e.dir = toward(e), m = pick(e, [['slash', d < 4 ? 5 : 0.2], ['blades', d > 3 ? 4 : 1.5], ['swap', live.length ? 2.6 : 0], ['behind', 2.4]]), dmg = e.atk;
        const each = (wait, f) => live.forEach((s, i) => after(wait + i * 0.18, () => { if (ok() && s.on) f(s, s.group.position); }));
        if (m === 'slash') { act('windup', 0.5, rage ? 1.9 : 1.6); for (let i = 0; i < (rage ? 3 : 2); i++) { const x = e.p.x + Math.sin(y) * (1.6 + i * 0.8), z = e.p.z + Math.cos(y) * (1.6 + i * 0.8); after(i * 0.4, () => ok() && strikeZone(x, z, 2.3, 0.62, dmg * 0.8, col, e, () => { if (!ok()) return; e.body.play(i % 2 ? 'attack2' : 'attack', 0.42); audio.sfx('slash1', { pitch: 1.2 }); fx.arc(e.p, y, { r: 2.8, color: '#e8e0ff', roll: i % 2 ? -0.4 : 0.4, dir: i % 2 ? -1 : 1, d: 0.22 }); })); } each(0.55, (s, p) => { s.play('windup', 0.6); strikeZone(p.x, p.z, 2.4, 0.7, dmg * 0.6, col, e, () => { s.play('attack', 0.42); fx.arc(p, s.group.rotation.y, { r: 2.6, color: col, roll: 0.3, dir: 1, d: 0.22 }); }); }); }
        else if (m === 'blades') { const w = 0.9; act('windup', w, rage ? 2.1 : 1.8); audio.sfx('dash', { pitch: 0.6 }); for (const a of rage ? [-0.55, -0.27, 0, 0.27, 0.55] : [-0.34, 0, 0.34]) throwAlong(e, e.p.x, e.p.z, y + a, w, dmg * 0.75, a ? 0 : () => ok() && e.body.play('attack', 0.45)); each(0.5, (s, p) => { s.play('windup', 0.85); throwAlong(e, p.x, p.z, Math.atan2(pos.x - p.x, pos.z - p.z), 0.9, dmg * 0.6, () => s.play('attack', 0.45)); }); }
        else if (m === 'swap') { const s = live.reduce((a, b) => dist2d(b.group.position.x, b.group.position.z, pos.x, pos.z) < dist2d(a.group.position.x, a.group.position.z, pos.x, pos.z) ? b : a), a = { x: e.p.x, z: e.p.z }, b = { x: s.group.position.x, z: s.group.position.z }, w = 1.15, q = Math.atan2(b.x - a.x, b.z - a.z); e.dir = undefined; act('cross', 1, 1.9); s.play('cross', 1); audio.sfx('chime', { pitch: 0.45 }); fx.lane(a.x, a.z, q, dist2d(a.x, a.z, b.x, b.z), 0.14, pale, w - 0.15); // a thin line ties the two together, and both places are marked
          for (const c of [a, b]) { fx.decal(c.x, c.z, 1.3, 2, pale, w - 0.1); strikeZone(c.x, c.z, 2.7, w, dmg * 0.8, col, e, () => { const n = V(c.x, 0, c.z); fx.arc(n, 0, { r: 2.9, color: '#e8e0ff', roll: 0, dir: 1, d: 0.25 }); fx.arc(n, Math.PI, { r: 2.9, color: col, roll: 0, dir: 1, d: 0.25 }); audio.sfx('slash2', { pitch: 1.1, vol: 0.7 }); }); }
          after(w - 0.18, () => { if (!ok() || !s.on) return; for (const c of [a, b]) fx.burst(V(c.x, 1, c.z), 16, col, { speed: 5, g: 0 }); e.p.x = b.x; e.p.z = b.z; s.set(a.x, 0, a.z, toward({ p: a })); e.yaw = toward(e); e.body.play('attack', 0.45); s.play('attack', 0.45); audio.sfx('dash', { pitch: 1.5 }); }); }
        else { act('vanish', 0.45, 3.1); e.dir = undefined; e.hid = 1; e.immune = true; audio.sfx('dash', { pitch: 0.4 }); fx.burst(V(e.p.x, 0.8, e.p.z), 26, '#6f5bd0', { speed: 4, g: 0, up: 1 }); shadeAt(e); if ((e.told = (e.told || 0) + 1) < 3) say(e, 'He has marked you. Look behind you'); for (let i = 0; i < 5; i++) after(0.3 + i * 0.2, () => { if (G.boss === e && !e.dead) fx.decal(pos.x, pos.z, 1.5 - i * 0.12, 2, pale, 0.3); });
          after(1.3, () => { if (G.boss !== e || e.dead) return; const c = inArena(e, pos.x - Math.sin(H.yaw) * 1.6, pos.z - Math.cos(H.yaw) * 1.6, e.at.r - 1), w = rage ? 0.75 : 0.9; e.p.x = c.x; e.p.z = c.z; strikeZone(c.x, c.z, 2.9, w, dmg, col, e, () => { if (e.dead) return; e.body.play('attack', 0.5); audio.sfx('slash3', { pitch: 1 }); shake(0.4); fx.arc(e.p, e.yaw, { r: 3.3, color: '#e8e0ff', roll: 0.2, dir: 1, d: 0.26 }); if (rage) for (let i = 0; i < 4; i++) throwAlong(e, c.x, c.z, e.yaw + 0.785 + i * 1.571, 0.8, dmg * 0.6); }); after(w - 0.3, () => { if (e.dead) return; e.hid = 0; e.immune = false; e.yaw = toward(e); e.body.play('appear', 0.35); fx.burst(V(c.x, 0.6, c.z), 20, col, { speed: 4, g: 0, up: 2 }); }); }); }
      } return d > 3 ? e.f.speed * (rage ? 1.25 : 1) : 0;
    },
    keeper(e, d, dt) { // Ilvane, the hardest of the three: crescents along the floor, a ring of small moons that fall one after the other like the hand of a clock, a leap onto a marked place, a pull into her blade. The bell of the tower holds her still
      const col = '#ffb46a', pale = '#cfdcff', rage = e.phase, act = (n, t, w) => { e.state = 'act'; e.t = w; e.body.play(n, t); }, ok = () => !e.dead && G.boss === e && !(e.frozen > 0) && !(e.open > 0);
      if (e.state === 'leap') { fly(e, dt); return 0; }
      if (e.hp < e.max * 0.62 && !e.phase) { phase(e, 1, 'The clock runs faster, and so does she'); e.toll?.(0.25, 0.5); e.n = 0; e.dir = undefined; e.open = e.pull = 0; return 0; } if (e.hp < e.max * 0.3 && e.phase === 1) { phase(e, 2, 'It strikes the last hour'); e.toll?.(0.35, 0.42); e.n = 0; e.dir = undefined; e.open = e.pull = 0; return 0; }
      const open = (line, t) => { e.n = 0; e.rung = 0; e.dir = undefined; e.pull = 0; e.open = t; act('open', t + 0.1, t + 0.1); audio.sfx('chime', { pitch: 0.6 }); fx.decal(e.p.x, e.p.z, 3.4, 0, '#dfe8ff', 0.8); say(e, line); return 0; };
      if (e.rung && !e.immune) return open('The bell holds her. Now!', 4.6);
      if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 18) fx.spark(e.p.x + R(1), e.p.y + R(0.4, 2.6), e.p.z + R(1), 0, R(0.8, 1.8), 0, '#dfe8ff', 1.8, 0.9, 0.3, 0); }
      if (e.pull > 0) { e.pull -= dt; const y = toward(e) + Math.PI; if (d > 2 && !(H.dashT > 0) && !H.dead) { const c = G.confine(pos.x + Math.sin(y) * 3.3 * dt, pos.z + Math.cos(y) * 3.3 * dt, 0.45, pos.x, pos.z); pos.x = c.x; pos.z = c.z; } for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const a = R(0, T), r = R(4, 9); fx.spark(e.p.x + Math.cos(a) * r, R(0.2, 1.6), e.p.z + Math.sin(a) * r, -Math.cos(a) * r * 1.6, 0, -Math.sin(a) * r * 1.6, pale, 1.8, 0.55, 0.5, 0); } }
      if (e.state === 'act') { if (e.dir !== undefined) e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 9); if (e.t < 0) { e.dir = undefined; e.state = 'chase'; e.t = rage > 1 ? 0.3 : rage ? 0.5 : 0.8; } return 0; }
      face(e, pos.x, pos.z, dt, 5); if (e.t < 0) {
        if ((e.n = (e.n || 0) + 1) > (rage > 1 ? 6 : 5)) return open('She leans on her blade. Now!', 3.2);
        const y = e.dir = toward(e), m = pick(e, [['sweep', d < 5.5 ? 4 : 0], ['moons', 2.2], ['crescents', d > 3.5 ? 3.4 : 1.6], ['leap', d > 3 ? 2.8 : 1], ['pull', 1.8]]);
        if (m === 'sweep') { const n = rage > 1 ? 2 : 1; act('windup', 0.85, 1.6 + (n - 1) * 0.6); for (let i = 0; i < n; i++) { const x = e.p.x + Math.sin(y) * 2.3, z = e.p.z + Math.cos(y) * 2.3; after(i * 0.62, () => ok() && strikeZone(x, z, 3.7, 0.9, e.atk, col, e, () => { if (!ok()) return; e.body.play(i ? 'slash2' : 'slash1', 0.6); audio.sfx('slash2', { pitch: 0.6 }); shake(0.5); fx.arc(V(e.p.x, 0.4, e.p.z), y, { r: 5.4, color: pale, roll: i ? -0.15 : 0.15, dir: i ? -1 : 1, d: 0.32 }); fx.decal(x, z, 5, 0, pale, 0.4); if (rage) soundRing(x, z, 10, 1.25, e.atk * 0.5, pale); })); } }
        else if (m === 'moons') { const n = 12, gap = rage ? 0.13 : 0.17, w = 1.05, cx = e.p.x, cz = e.p.z, s = Math.random() < 0.5 ? 1 : -1, a0 = y + s * 1.2, far = rage > 1 ? 7.4 : 0; act('cast', w + n * gap, w + n * gap + 0.2); audio.sfx('chime', { pitch: 0.5 });
          for (let i = 0; i < n; i++) after(i * gap, () => { if (!ok()) return; audio.sfx('clack', { pitch: 0.7 + i * 0.03, vol: 0.4 }); for (const [k, l] of [[0, 4.5], ...(rage ? [[Math.PI, 4.5]] : []), ...(far ? [[Math.PI / 2, far]] : [])]) { if (k === Math.PI && i > 7) continue; const a = a0 + k + s * i * T / n, x = cx + Math.sin(a) * l, z = cz + Math.cos(a) * l; fx.orb(V(x, 4.2, z), 0, -0.6, 0, 0.3, '#7f97cc', w, -5.9); strikeZone(x, z, 1.55, w, e.atk * 0.7, col, e, () => { fx.decal(x, z, 2.4, 0, pale, 0.35); fx.burst(V(x, 0.2, z), 8, pale, { speed: 5, up: 3, shape: 1 }); }); } }); }
        else if (m === 'crescents') { const n = 2 + rage, gap = rage ? 0.62 : 0.75, w = 0.92; act('windup', w, w + n * gap + 0.3); for (let i = 0; i < n; i++) after(i * gap, () => { if (!ok()) return; const a = e.dir = toward(e); for (const b of i & 1 ? [-0.3, 0.3] : [0]) { const x = e.p.x + Math.sin(a) * 0.8, z = e.p.z + Math.cos(a) * 0.8; strikeLane(x, z, a + b, 17, 1.15, w, e.atk * 0.8, col, e, () => { if (!ok()) return; if (b <= 0) { e.body.play(i & 1 ? 'slash2' : 'slash1', 0.5); audio.sfx('slash2', { pitch: 0.75 }); audio.sfx('dash', { pitch: 0.5, vol: 0.6 }); shake(0.25); } fx.crescent(V(x, -0.35, z), a + b, 1.5, 38, pale, 0.45); for (let j = 1; j < 17; j++) fx.spark(x + Math.sin(a + b) * j, 0.25, z + Math.cos(a + b) * j, R(1), R(0.5, 2), R(1), j % 3 ? pale : '#ffe2b8', 1.6, 0.4 + j * 0.02, 0.4, 0.5); }); } }); }
        else if (m === 'leap') { let left = rage > 1 ? 2 : rage ? 1 : 0; const jump = () => { if (e.dead || G.boss !== e) return; act('windup', 0.35, 9); e.dir = toward(e); after(0.35, () => { if (e.dead) return; if (e.frozen > 0 || e.open > 0) { e.t = Math.min(e.t, Math.max(1, e.open || 0)); return; } const c = inArena(e, pos.x + H.vel.x * 0.25, pos.z + H.vel.z * 0.25, e.at.r - 1); e.dir = undefined; leap(e, c.x, c.z, rage ? 0.85 : 1, 4.2, 3.3, e.atk, col, () => { if (rage) soundRing(e.p.x, e.p.z, 11, 1.3, e.atk * 0.5, pale); if (left-- > 0) { e.state = 'act'; e.t = 9; after(0.45, () => { if (ok()) jump(); else e.t = 1; }); } else { e.state = 'act'; e.t = 1; } }); }); }; jump(); }
        else { const w = 1.5; act('cast', w + 0.1, w + 0.75); e.pull = w; e.dir = undefined; audio.sfx('gust', { pitch: 0.6 }); fx.decal(e.p.x, e.p.z, 9, 2, pale, w); if ((e.told = (e.told || 0) + 1) < 4) say(e, 'She draws you in. Away!'); strikeZone(e.p.x, e.p.z, 4, w, e.atk, col, e, () => { if (!ok()) return; e.body.play('slash1', 0.6); audio.sfx('slash3', { pitch: 0.6 }); shake(0.7); for (const a of [0, 2.09, 4.19]) fx.arc(V(e.p.x, 0.5, e.p.z), e.yaw + a, { r: 4.6, color: pale, roll: 0, dir: 1, d: 0.35 }); fx.decal(e.p.x, e.p.z, 6, 0, pale, 0.5); }); }
      } return d > 3.2 ? e.f.speed * (1 + rage * 0.2) : 0;
    },
    warden(e, d, dt) { // Madam Vellum on her book: three blows, then she has to read on and is open; from half her health she calls loose books and does everything twice
      const col = '#ffb46a', rage = e.phase > 0, act = (n, t, w) => { e.state = 'act'; e.t = w; e.body.play(n, t); }, ok = () => !e.dead && G.boss === e && !(e.frozen > 0); if (e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'Her tail is a brush. She calls the loose books'); add(e, 'book', 2, 1, 6); e.n = e.run = 0; e.dir = undefined; return 0; }
      if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 16) fx.spark(e.p.x + R(1.2), e.p.y + R(1, 3), e.p.z + R(1.2), 0, R(0.6, 1.4), 0, '#cfe0ff', 1.8, 1, 0.3, 0); }
      if (e.run > 0) { e.run -= dt; const sp = 17 * dt; e.yaw = e.dir; G.step(e, Math.sin(e.dir) * sp, Math.cos(e.dir) * sp); for (let i = 0; i < 2; i++) if (Math.random() < dt * 45) fx.spark(e.p.x + R(1.2), 0.6 + R(0.5), e.p.z + R(1.2), R(1), R(0.4, 1.4), R(1), '#ffe9c0', 1.4, 0.7, 0.5, 0.4); return 0; }
      if (e.state === 'act') { if (e.dir !== undefined) e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 8); if (e.t < 0) { e.dir = undefined; e.state = 'chase'; e.t = rage ? 0.35 : 0.7; } return 0; }
      face(e, pos.x, pos.z, dt, 3); if (e.t < 0) {
        if ((e.n = (e.n || 0) + 1) > 3) { e.n = 0; act('open', 3.4, 3.4); e.open = 3.2; audio.sfx('flutter', { pitch: 0.6 }); if (!e.told) { e.told = 1; say(e, 'She has to know how it goes on. Now!'); } return 0; }
        const m = pick(e, [['slam', d < 5.5 ? 4 : 1], ['pages', 1.6], ['sparks', 1.4], ['swoop', d > 4 ? 3 : 1.6]]), y = e.dir = toward(e);
        if (m === 'slam') { const x = e.p.x + Math.sin(y) * 2.2, z = e.p.z + Math.cos(y) * 2.2; act('slam', 1.75, 1.9); strikeZone(x, z, 3.8, 0.98, e.atk, col, e, () => { audio.sfx('slam'); shake(0.7); fx.decal(x, z, 6, 0, '#ffe9c0', 0.5); fx.burst(V(x, 0.3, z), 26, '#d9ccb0', { speed: 7, up: 4, gain: 0.7, size: 0.5 }); if (rage) soundRing(x, z, 9, 1.1, e.atk * 0.5, '#cfdcff'); }); }
        else if (m === 'pages') { act('windup', 0.8, 1.9); audio.sfx('flutter', { pitch: 0.8 }); for (let w = 0; w < (rage ? 2 : 1); w++) after(0.8 + w * 0.55, () => { if (!ok()) return; e.body.play('attack', 0.5); audio.sfx('gust', { vol: 0.5 }); const b = toward(e); for (let i = -2; i <= 2; i++) { const a = b + (i + w * 0.5) * 0.3; hostile(fx.orb(V(e.p.x + Math.sin(a), e.p.y + 1.1, e.p.z + Math.cos(a)), Math.sin(a) * 7.5, 0, Math.cos(a) * 7.5, 0.24, '#fff0cc', 2), e.atk * 0.6); } }); }
        else if (m === 'sparks') { const n = rage ? 4 : 3; act('windup', 0.9, 2.2); audio.sfx('chime', { pitch: 0.9 }); for (let i = 0; i < n; i++) after(0.8 + i * 0.22, () => { if (!ok()) return; e.body.play('attack', 0.45); audio.sfx('chime', { pitch: 1.2 + i * 0.1, vol: 0.5 }); const a = toward(e) + (i - (n - 1) / 2) * 0.8; homing(fx.orb(V(e.p.x + Math.sin(a) * 1.2, e.p.y + 1.6, e.p.z + Math.cos(a) * 1.2), Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, 0.28, '#ffc56a', 2.7), e.atk * 0.55, 5.4, 1.7); }); }
        else { const n = rage ? 3 : 2, w = 0.9, gap = 1.45; act('windup', w, n * gap + 0.35); audio.sfx('flutter', { pitch: 0.7 }); for (let i = 0; i < n; i++) after(i * gap, () => { if (!ok()) return; const a = e.dir = toward(e); if (i) e.body.play('windup', w); strikeLane(e.p.x, e.p.z, a, 11, 1.35, w, e.atk * 0.8, col, e, () => { if (!ok()) return; e.dir = a; e.run = 0.5; e.body.play('swoop', 0.55); audio.sfx('gust', { pitch: 1.1 }); }); }); }
      } return d > 3.4 ? e.f.speed * (rage ? 1.3 : 1) : 0;
    },
    bristle(e, d, dt) {
      const f = e.f; if (e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'Old Bristle snorts. Now it gets loud', 'windup'); return 0; }
      if (e.state === 'charge') { e.yaw = e.dir; e.move = 12; const x = e.p.x, z = e.p.z, sp = 17 * dt; G.step(e, Math.sin(e.dir) * sp, Math.cos(e.dir) * sp); const wall = dist2d(x, z, e.p.x, e.p.z) < sp * 0.5; if (Math.random() < dt * 60) fx.spark(e.p.x + R(1), e.p.y + 0.4, e.p.z + R(1), R(1), R(1, 3), R(1), '#d2ab74', 0.6, 0.7, 1.2, 1.6); if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 2.6) { e.hit = 1; hurt(e.atk * 1.15, e.p, 14); }
        if (wall) { e.state = 'act'; e.t = 3.4; e.open = 3.4; e.body.play('hit', 1); e.left = 0; audio.sfx('slam'); shake(0.9); fx.burst(V(e.p.x, e.p.y + 1.6, e.p.z), 40, '#ffe9a0', { speed: 7, up: 4, shape: 1 }); say(e, 'He sees stars. Now!'); return 0; }
        if (e.t < 0) { if (e.left-- > 0) aimCharge(e, 0.6); else { e.state = 'act'; e.t = 1.3; } } return 12; }
      if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 12) fx.spark(e.p.x + Math.cos(G.time * 5) * 1.3, e.p.y + e.body.height + 0.2, e.p.z + Math.sin(G.time * 5) * 1.3, 0, 0, 0, '#ffe27a', 2, 0.5, 0.5, 0.2, { shape: 1 }); }
      if (e.state === 'act') { if (e.go && e.t < 0) { e.go = 0; e.state = 'charge'; e.t = 1.15; e.hit = 0; audio.sfx('boar', { pitch: 0.7 }); return 0; } if (e.go) { if (e.t > 0.3) { e.dir += angleDelta(e.dir, toward(e)) * Math.min(1, dt * 5); } e.yaw = e.dir; return 0; } if (e.t < 0) { e.state = 'chase'; e.t = R(0.3, 0.8); } return 0; }
      face(e, pos.x, pos.z, dt, 4); if (e.t < 0) { const m = pick(e, [['charge', d > 5 ? 4 : 2], ['stomp', d < 5.5 ? 4 : 0.6], ['thorns', 1.6]]);
        if (m === 'charge') { e.left = e.phase ? 2 : 0; aimCharge(e, 1); } else if (m === 'stomp') { e.state = 'act'; e.t = 1.9; e.body.play('windup', 0.8); strikeZone(e.p.x, e.p.z, 4.6, 0.85, e.atk, '#ffb04a', e, () => { e.body.play('attack', 0.6); audio.sfx('slam', { pitch: 1.1 }); shake(0.6); if (e.phase) soundRing(e.p.x, e.p.z, 13, 1.3, e.atk * 0.7, '#ffcf8a'); }); }
        else { e.state = 'act'; e.t = 2.1; e.body.play('windup', 0.7); audio.sfx('boar', { pitch: 0.8 }); after(0.7, () => { if (e.dead) return; e.body.play('attack', 0.5); const n = e.phase ? 16 : 10, o = R(0, 1); for (let i = 0; i < n; i++) { const a = (i + o) / n * T; hostile(fx.orb(V(e.p.x, e.p.y + 1.2, e.p.z), Math.sin(a) * 8.5, 0, Math.cos(a) * 8.5, 0.24, '#e8f0a0', 1.7), e.atk * 0.6); } }); } }
      return d > 4 ? f.speed : 0;
    },
    king(e, d, dt) {
      const f = e.f; if (e.hp < e.max * 0.5 && !e.phase) { phase(e, 1, 'BRRROOOP! The King calls his court', 'windup'); add(e, 'croaker', 2, 9); return 0; }
      if (e.state === 'leap') { fly(e, dt); return 0; }
      if (e.state === 'act') { if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 8) fx.spark(e.p.x + R(1), e.p.y + 2, e.p.z + R(1), 0, 1.4, 0, '#dff8ff', 1, 0.9, 0.5, 0.9); } if (e.t < 0) { e.state = 'chase'; e.t = R(0.3, 0.7); } return 0; }
      face(e, pos.x, pos.z, dt, 4); if (e.t < 0) { const m = pick(e, [['hops', 4], ['tongue', d < 10 ? 2.5 : 0.5], ['spit', 2]]);
        if (m === 'hops') { let n = e.phase ? 4 : 3; const hop = () => { if (e.dead) return; if (n-- <= 0) { e.state = 'act'; e.t = 2.8; e.open = 2.8; e.body.play('windup', 0.6); say(e, 'He is out of breath'); return; } e.state = 'act'; e.t = 9; e.body.play('windup', 0.42); after(0.42, () => { if (e.dead || e.frozen > 0) { e.t = 1; return; } const c = inArena(e, pos.x + H.vel.x * 0.3, pos.z + H.vel.z * 0.3, e.at.r + 1); leap(e, c.x, c.z, e.phase ? 0.62 : 0.75, 5, 3.9, e.atk, '#ffb04a', () => { if (e.phase) soundRing(e.p.x, e.p.z, 10, 1.1, e.atk * 0.55, '#b8ff9a'); hop(); }); }); }; hop(); audio.sfx('croak', { pitch: 0.5 }); }
        else if (m === 'tongue') { const y = e.dir = toward(e); e.state = 'act'; e.t = 1.9; e.body.play('windup', 0.7); strikeLane(e.p.x + Math.sin(y) * 1.5, e.p.z + Math.cos(y) * 1.5, y, 12, 1, 0.75, e.atk * 0.9, '#ff7a9a', e, () => { e.body.play('spit', 0.6); audio.sfx('slime', { pitch: 0.7 }); for (let i = 0; i < 26; i++) fx.spark(e.p.x + Math.sin(y) * i * 0.5, e.p.y + 1, e.p.z + Math.cos(y) * i * 0.5, 0, 0, 0, '#ff8aa8', 1.8, 0.28, 0.9, 0.2); }); }
        else { e.state = 'act'; e.t = 2.3; e.body.play('windup', 0.6); for (let i = 0; i < (e.phase ? 7 : 5); i++) after(0.6 + i * 0.16, () => { if (e.dead) return; if (i === 0) e.body.play('spit', 0.9); const x = pos.x + H.vel.x * 0.5 + R(i ? 3.4 : 0.2), z = pos.z + H.vel.z * 0.5 + R(i ? 3.4 : 0.2); lob(e, x, z, 0.95, 2, '#b8f06a'); }); } }
      return d > 5 ? f.speed : 0;
    },
    tolla(e, d, dt) {
      const f = e.f, h = e.hp / e.max; if (e.state === 'intro') { if (e.t < 0) { e.immune = false; e.state = 'chase'; e.t = 0.6; } return 0; }
      if (h < 0.68 && !e.phase && !e.spin) { phase(e, 1, 'Tolla draws in her head. Watch out'); e.next = 'spin'; return 0; } if (h < 0.34 && e.phase === 1 && !e.spin) { phase(e, 2, 'The whole lake is ringing'); add(e, 'wisp', 2, 10); e.next = 'bell'; return 0; }
      if (e.spin) return spin(e, dt);
      if (e.state === 'act') { if (e.open > 0) { e.open -= dt; if (Math.random() < dt * 12) fx.spark(e.p.x + Math.sin(e.yaw) * 2.6 + Math.cos(G.time * 5) * 0.9, e.p.y + 3, e.p.z + Math.cos(e.yaw) * 2.6 + Math.sin(G.time * 5) * 0.9, 0, 0, 0, '#ffe27a', 2, 0.5, 0.6, 0.2, { shape: 1 }); } if (e.t < 0) { e.state = 'chase'; e.t = e.phase === 2 ? 0.35 : 0.8; } return 0; }
      face(e, pos.x, pos.z, dt, 1.9); if (e.t < 0) {
        const m = e.next || pick(e, [['stomp', d < 8 ? 4 : 1], ['bell', 2.6], ['spout', d > 5 ? 3 : 1.4], ['snap', d < 5.4 ? 3 : 0], ['spin', e.phase ? 2.2 : 0]]); e.next = null; e.last = m;
        if (m === 'stomp') { e.state = 'act'; e.t = 2.2; e.body.play('stomp', 1.9); const x = e.p.x + Math.sin(e.yaw) * 2.2, z = e.p.z + Math.cos(e.yaw) * 2.2; strikeZone(x, z, 5.2, 1.08, e.atk, '#ffb04a', e, () => { audio.sfx('slam', { pitch: 0.8 }); audio.sfx('bell', { pitch: 1.2, vol: 0.6 }); shake(0.9); fx.decal(x, z, 9, 0, '#a8f4ff', 0.7); fx.burst(V(x, heightAt(x, z) + 0.3, z), 40, '#bfeef8', { speed: 9, up: 6, gain: 0.9, size: 0.6 }); if (e.phase) soundRing(x, z, 17, 1.8, e.atk * 0.6, '#ffe08a'); }); }
        else if (m === 'bell') { const n = e.phase === 2 ? 5 : e.phase ? 4 : 3, gap = e.phase === 2 ? 0.62 : 0.78; e.state = 'act'; e.t = 0.9 + n * gap + 0.7; e.body.play('ring', e.t); fx.decal(e.p.x, e.p.z, 4, 2, '#ffe08a', 0.9); for (let i = 0; i < n; i++) after(0.7 + i * gap, () => { if (e.dead) return; audio.sfx('bell', { pitch: 1 - i * 0.05 }); shake(0.25); fx.burst(V(e.p.x, e.p.y + 4.4, e.p.z), 14, '#ffe08a', { speed: 5, up: 1, shape: 1 }); soundRing(e.p.x, e.p.z, 19, 2.3, e.atk * 0.62, i % 2 ? '#8ff3ff' : '#ffe08a'); }); }
        else if (m === 'spout') { e.state = 'act'; e.t = 2.7; e.body.play('spout', 2); audio.sfx('splash'); for (let i = 0; i < (e.phase ? 9 : 6); i++) after(0.6 + i * 0.2, () => { if (e.dead) return; const x = pos.x + H.vel.x * 0.45 + R(i % 3 ? 3.6 : 0.3), z = pos.z + H.vel.z * 0.45 + R(i % 3 ? 3.6 : 0.3); geyser(e, x, z, 0.95); }); }
        else if (m === 'snap') { e.state = 'act'; e.t = 1.5; const y = e.dir = toward(e); e.body.play('windup', 0.6); strikeLane(e.p.x + Math.sin(y) * 1.5, e.p.z + Math.cos(y) * 1.5, y, 6, 1.5, 0.6, e.atk * 0.9, '#ff9a6a', e, () => { e.body.play('attack', 0.7); audio.sfx('clack', { pitch: 0.6 }); }); }
        else { e.state = 'act'; e.spin = { t: 0, wait: 1.25, n: e.phase === 2 ? 6 : 4, dir: toward(e), yaw: e.yaw, v: 0 }; e.body.play('tuck', 0.8); audio.sfx('roar', { pitch: 1.3, vol: 0.6 }); say(e, 'Spinning! Keep out of the way'); }
      } return d > 5 ? f.speed * (e.phase ? 1.35 : 1) : 0;
    },
    vesper(e, d, dt) {
      const f = e.f, h = e.hp / e.max; if (e.state === 'intro') { if (e.t < 0) { e.immune = false; e.state = 'chase'; e.t = 0.6; } return 0; }
      if (e.dark) return dark(e, dt); if (h < 0.7 && !e.phase) { e.phase = 1; startDark(e, 'She folds her wings. The light is gone'); return 0; } if (h < 0.35 && e.phase === 1) { e.phase = 2; startDark(e, 'Dark again. Wake the lenses!'); return 0; }
      if (e.rays) { e.rays.t += dt; const q = e.rays, k = q.t; q.a += dt * q.v * clamp((k - 1) * 0.8); for (const m of q.m) m.t = Math.min(m.t, m.d - 0.05); drawRays(e, k > 1); if (k > 1 && H.inv <= 0) { const dd = dist2d(pos.x, pos.z, e.p.x, e.p.z), a = Math.atan2(pos.x - e.p.x, pos.z - e.p.z); for (let i = 0; i < q.n; i++) if (dd > 1.5 && dd < 17 && Math.abs(Math.sin(a - q.a - i * T / q.n)) * dd < 0.75 && Math.cos(a - q.a - i * T / q.n) > 0) { hurt(e.atk * 0.6, e.p, 4); break; } } if (k > q.d) { e.rays = null; e.state = 'act'; e.t = 0.8; e.body.play('gust', 0.9); } return 0; }
      if (e.state === 'dive') { e.yaw = e.dir; const q = 19 * dt; const c = inArena(e, e.p.x + Math.sin(e.dir) * q, e.p.z + Math.cos(e.dir) * q, e.at.r - 1); e.p.x = c.x; e.p.z = c.z; if ((e.trail -= dt) < 0) { e.trail = 0.13; dustCloud(e.p.x, e.p.z, 1.6, 3.4, e.atk * 0.3, '#cbb0ff'); } if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 2.3) { e.hit = 1; hurt(e.atk, e.p, 12); } if (e.t < 0) { if (e.left-- > 0) aimDive(e, 0.62); else { e.state = 'act'; e.t = e.phase === 2 ? 0.6 : 1; } } return 0; }
      if (e.state === 'act') { if (e.open > 0) e.open -= dt; if (e.go) { if (e.t > 0.28) e.dir = toward(e); else if (!e.lane) { e.lane = 1; fx.lane(e.p.x, e.p.z, e.dir, 19, 1.7, '#ff8ad8', 0.3); } e.yaw += angleDelta(e.yaw, e.dir) * Math.min(1, dt * 9); if (e.t < 0) { e.go = 0; e.lane = 0; e.state = 'dive'; e.t = 0.85; e.hit = 0; e.trail = 0; e.body.play('charge', 0.9); audio.sfx('dash', { pitch: 0.55 }); } return 0; } if (e.t < 0) { e.state = 'chase'; e.t = e.phase === 2 ? 0.3 : 0.75; } return 0; }
      face(e, pos.x, pos.z, dt, 3); if (e.t < 0) {
        const m = pick(e, [['gust', 3], ['dive', d > 4 ? 3.2 : 1.5], ['rain', 2.2], ['nova', d < 6 ? 2.6 : 0.8], ['rays', e.phase ? 2.6 : 0], ['call', e.phase && adds() < 2 ? 1.6 : 0]]);
        if (m === 'gust') { e.state = 'act'; e.t = 2.1; e.body.play('gust', 1.6); audio.sfx('flutter', { pitch: 0.6 }); const n = e.phase ? 9 : 7, y = toward(e); after(0.88, () => { if (e.dead) return; audio.sfx('gust'); const yy = y + angleDelta(y, toward(e)) * 0.6; for (let i = 0; i < n; i++) { const a = yy + (i - (n - 1) / 2) * 0.23; hostile(fx.orb(V(e.p.x, e.p.y + 1.4, e.p.z), Math.sin(a) * 10, 0, Math.cos(a) * 10, 0.3, i % 2 ? '#fff1b0' : '#b8a0ff', 2), e.atk * 0.62); } if (e.phase === 2) after(0.4, () => { if (!e.dead) for (let i = 0; i < n - 1; i++) { const a = yy + (i - (n - 2) / 2) * 0.23; hostile(fx.orb(V(e.p.x, e.p.y + 1.4, e.p.z), Math.sin(a) * 10, 0, Math.cos(a) * 10, 0.3, '#ff9ae0', 2), e.atk * 0.62); } }); }); }
        else if (m === 'dive') { e.left = e.phase === 2 ? 2 : 1; aimDive(e, 0.95); }
        else if (m === 'rain') { e.state = 'act'; e.t = 3; e.body.play('rain', 2.6); audio.sfx('chime', { pitch: 0.6 }); for (let i = 0; i < (e.phase ? 13 : 9); i++) after(0.55 + i * 0.16, () => { if (e.dead) return; const near = i % 2 === 0, x = near ? pos.x + H.vel.x * 0.5 + R(1) : e.at.x + R(13), z = near ? pos.z + H.vel.z * 0.5 + R(1) : e.at.z + R(13), y = heightAt(x, z); fx.orb(V(x, y + 13, z), 0, -13 / 0.95, 0, 0.36, '#fff1b0', 0.95); strikeZone(x, z, 2, 0.95, e.atk * 0.75, '#d9b0ff', e, () => { fx.decal(x, z, 3, 0, '#fff1b0', 0.4); fx.burst(V(x, y + 0.2, z), 12, '#fff1b0', { speed: 5, shape: 1 }); audio.sfx('meteor', { vol: 0.45, pitch: 1.4, pan: pan({ x, y: 0, z }) }); }); }); }
        else if (m === 'nova') { e.state = 'act'; e.t = 2; e.body.play('windup', 0.9); fx.decal(e.p.x, e.p.z, 6.5, 1, '#ff8ad8', 0.95); after(0.95, () => { if (e.dead) return; e.body.play('gust', 0.8); if (dist2d(pos.x, pos.z, e.p.x, e.p.z) < 6.7) hurt(e.atk * 0.9, e.p, 14); audio.sfx('gust', { pitch: 0.8 }); shake(0.5); soundRing(e.p.x, e.p.z, 18, 1.9, e.atk * 0.55, '#d9b0ff'); }); }
        else if (m === 'rays') { e.state = 'act'; e.t = 9; e.body.play('rays', 1); audio.sfx('chime', { pitch: 0.5 }); e.rays = { t: 0, d: e.phase === 2 ? 6 : 5, a: toward(e) + 0.7, v: (Math.random() < 0.5 ? -1 : 1) * (e.phase === 2 ? 0.75 : 0.6), n: e.phase === 2 ? 4 : 3, m: [] }; say(e, 'Rays of stolen light. Walk with them'); }
        else { e.state = 'act'; e.t = 1.4; e.body.play('gust', 1.4); audio.sfx('howl', { pitch: 1.5 }); add(e, 'mothling', 2, 13); }
      } return d > 6 ? f.speed : d < 3 ? -1.5 : 0;
    },
  };
  function aimCharge(e, t) { e.state = 'act'; e.go = 1; e.t = t; e.dir = toward(e); e.body.play('windup', t); fx.lane(e.p.x, e.p.z, e.dir, 19, 1.5, '#ffb04a', t); audio.sfx('boar', { pitch: 0.55 }); }
  function aimDive(e, t) { e.state = 'act'; e.go = 1; e.t = t; e.dir = toward(e); e.body.play('windup', t); audio.sfx('flutter', { pitch: 0.7 }); }
  function lob(e, x, z, t, r, col) { const y = heightAt(x, z), g = -16, sx = e.p.x + Math.sin(e.yaw) * 1.4, sz = e.p.z + Math.cos(e.yaw) * 1.4, sy = e.p.y + 2; fx.orb(V(sx, sy, sz), (x - sx) / t, (y - sy - 0.5 * g * t * t) / t, (z - sz) / t, 0.36, col, t, g); strikeZone(x, z, r, t, e.atk * 0.7, col, e, () => { fx.burst(V(x, y + 0.2, z), 14, col, { speed: 5, up: 3 }); fx.decal(x, z, r * 1.4, 0, col, 0.4); audio.sfx('slime', { pan: pan({ x, y: 0, z }) }); }); }
  function geyser(e, x, z, t) { strikeZone(x, z, 2, t, e.atk * 0.75, '#6fdcff', e, () => { const y = heightAt(x, z); for (let i = 0; i < 26; i++) fx.spark(x + R(0.7), y + R(0, 0.5), z + R(0.7), R(1.6), R(7, 13), R(1.6), i % 3 ? '#9fe8ff' : '#ffffff', 1.3, R(0.5, 1), 0.6, 0.15, { g: -16, drag: 0.5 }); fx.decal(x, z, 3, 0, '#9fe8ff', 0.4); audio.sfx('splash', { vol: 0.6, pan: pan({ x, y: 0, z }) }); }); }
  function spin(e, dt) { // she slides from wall to wall inside her shell, then sits there dizzy
    const q = e.spin; q.t += dt; q.v = damp(q.v, q.t > q.wait ? 16 : 7, 2, dt); q.yaw += q.v * dt; e.yaw = q.yaw; e.move = 0; if (q.t < q.wait) { if (!q.l && q.t > 0.35) { q.l = 1; q.dir = toward(e); fx.lane(e.p.x, e.p.z, q.dir, 20, 2.4, '#ffb04a', q.wait - q.t); } return 0; }
    const sp = 12.5 * dt, x = e.p.x + Math.sin(q.dir) * sp, z = e.p.z + Math.cos(q.dir) * sp, m = e.at.r - 3.4; if (Math.random() < dt * 60) fx.spark(e.p.x + R(2), e.p.y + 0.3, e.p.z + R(2), R(3), R(1, 4), R(3), '#bfeef8', 0.9, 0.6, 0.8, 0.2);
    if (dist2d(pos.x, pos.z, e.p.x, e.p.z) < 3.1 && H.inv <= 0) hurt(e.atk * 0.9, e.p, 16);
    if (dist2d(x, z, e.at.x, e.at.z) > m) { audio.sfx('bell', { pitch: 1.3, vol: 0.7 }); shake(0.5); fx.decal(e.p.x, e.p.z, 6, 0, '#ffe08a', 0.5); if (--q.n <= 0) { e.spin = null; e.state = 'act'; e.t = 4.6; e.open = 4.6; e.body.play('dizzy', 4.6); say(e, 'She is dizzy. Go!'); return 0; } q.dir = toward(e) + R(0.25); if (e.phase === 2) soundRing(e.p.x, e.p.z, 14, 1.7, e.atk * 0.5, '#8ff3ff'); fx.lane(e.p.x, e.p.z, q.dir, 20, 2.4, '#ffb04a', 0.5); q.t = q.wait - 0.45; q.l = 1; return 0; }
    e.p.x = x; e.p.z = z; return 0;
  }
  // Vesper in the dark: untouchable until the three lenses shine on her
  function startDark(e, line) { e.dark = { t: 0, orb: 1 }; e.immune = true; e.state = 'act'; e.rays = null; e.go = 0; e.body.play('drink', 1.1); audio.sfx('eclipse', { vol: 0.6 }); say(e, line); G.dim(1); G.lenses(true); shake(0.6); }
  function dark(e, dt) {
    const q = e.dark; q.t += dt; e.yaw += dt * 0.8; const c = e.at; e.p.x = damp(e.p.x, c.x, 1.5, dt); e.p.z = damp(e.p.z, c.z, 1.5, dt); e.move = 0;
    if (q.t > 1.5 && (q.orb -= dt) < 0) { q.orb = e.phase === 2 ? 1.9 : 2.5; const a = toward(e) + R(0.5), o = fx.orb(V(e.p.x, e.p.y + 1.6, e.p.z), Math.sin(a) * 5, 0, Math.cos(a) * 5, 0.34, '#b8a0ff', 4); homing(o, e.atk * 0.55, 5.2, 1.5); audio.sfx('chime', { vol: 0.7 }); }
    if (G.lensesLit() >= 3) { e.dark = null; e.immune = false; G.dim(0); G.lenses(false); e.state = 'act'; e.t = 5.2; e.open = 5.2; e.body.play('fall', 5.2); audio.sfx('levelup', { pitch: 0.9 }); shake(1); fx.beam(e.p, 4, 20, '#fff1b0', 1.6); fx.flashLight(e.p, '#fff1b0', 200); say(e, 'The light finds her. Now!'); }
    return 0;
  }
  function drawRays(e, on) { const q = e.rays; if ((q.next = (q.next || 0) - 1) > 0) return; q.next = 1; for (let i = 0; i < q.n; i++) { const a = q.a + i * T / q.n, sx = Math.sin(a), sz = Math.cos(a); for (let k = 0; k < (on ? 5 : 2); k++) { const r = R(1.5, 17), x = e.p.x + sx * r, z = e.p.z + sz * r; fx.spark(x + R(0.25), heightAt(x, z) + R(0.2, 1.3), z + R(0.25), 0, 0.3, 0, on ? '#fff1b0' : '#b8a0ff', on ? 2 : 1, on ? 0.16 : 0.25, on ? 0.95 : 0.4, 0.3); } } G.rays(e, q, on); }

  return {
    has: k => !!brains[k], think: (e, d, dt) => brains[e.kind](e, d, dt, e.f), boss: (e, d, dt) => boss[e.kind](e, d, dt), isBoss: k => !!boss[k], soundRing,
    /** wisps slip away when they are hit */
    wasHit(e) { if (e.kind === 'wisp' && !(e.blink > G.time) && !e.dead && e.frozen <= 0) { e.blink = G.time + 4.2; e.body.play('blink', 0.25); after(0.26, () => { if (e.dead || e.frozen > 0) return; const a = Math.atan2(e.p.x - pos.x, e.p.z - pos.z) + R(1.4), c = G.reachable(e.p.x, e.p.z, pos.x + Math.sin(a) * 6.5, pos.z + Math.cos(a) * 6.5); fx.burst(V(e.p.x, e.p.y + 1.2, e.p.z), 14, '#a99bff', { speed: 3, g: 0 }); e.p.x = c.x; e.p.z = c.z; e.stag = 0; e.body.play('appear', 0.3); fx.decal(c.x, c.z, 1.6, 3, '#a99bff', 0.5); }); } },
    clear() { rings.length = dust.length = rolls.length = falling.length = 0; if (ray) ray.e = null; for (const m of balls) m.visible = false; H.slow = 1; shades.forEach(dispel); }, wake, update(dt) { updateKess(dt); updateRings(dt); updateDust(dt); updateRolls(dt); updateSky(dt); },
  };
}
