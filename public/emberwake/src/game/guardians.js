// The two guardians of the east. They rest in their place, wake when the hero comes near and calm down when the hero runs.
// Amber moves can be parried, red ones must be left. The game treats a waking guardian as its boss for as long as the fight lasts.
import * as THREE from 'three';
import { GLADE, spots } from '../east/map.js'; import { createRootRing } from './rootring.js';
const V = new THREE.Vector3(), S = Math.sin, rnd = (a, b) => a + Math.random() * (b - a);
export const GUARDS = {
  rootback: { title: 'Rootback', sub: 'The hill was sleeping', x: GLADE.x, z: GLADE.z, face: [.35, .94], wake: 6, arena: 8.6, leash: 60, ring: 12.6, night: 1, r: 1.5, h: 4.2, hp: 1500, sleep: 'sleep', speed: 2.6, tint: [.7, 1.9, .35], slash: 'root', shot: null, cry: ['roar', .6], embers: 90, again: 'Wake the hill again', rest: 'The forest sleeps', win: 'You feel sturdier' },
  gravewarden: { title: 'The Gravewarden', sub: 'An empty suit that still keeps watch', x: 12, z: -62, face: [0, 1], wake: 6, arena: 8.5, leash: 15, r: 1.1, h: 4.2, hp: 1350, sleep: 'stun', speed: 3.1, tint: [.35, .95, 2.6], slash: 'soul', shot: 'wisp', cry: ['roar', .85], embers: 130, again: 'Call the soul back', rest: 'The watch is over', win: 'You feel sturdier' },
};
export function createGuardian(G, id) {
  const D = GUARDS[id], { world, sprites, fx, tells, audio, scene } = G, col = new THREE.Color(...D.tint);
  const b = { id, wild: true, title: D.title, p: new THREE.Vector3(D.x, 0, D.z), a: null, on: false, hp: 0, max: D.hp, r: D.r, h: D.h, dx: D.face[0], dz: D.face[1], poise: 100, phase: 1, st: 'rest', kind: 'boss', now: null, stun: false, inv: false, hurt };
  const OWN = id === 'rootback' ? { bossswing: 'rbswing', slam: 'rbslam', pillar: 'rbroots', charge: 'rbcharge' } : {}, snd = (n, o) => audio.sfx(OWN[n] || n, o); // Rootback has his own sounds
  let run = null, dtNow = 0, extra = [], wave = [], last = '', away = 0, woken = 0; const done = () => (G.S.guards ||= {})[id] > 0;
  const ringGeo = new THREE.RingGeometry(.93, 1, 72).rotateX(-Math.PI / 2);
  const anim = (n, loop = false, time = 0) => { b.a.setAnim(n, { loop, speed: time ? b.a.len(n) / time : 1 }); b.an = n; }, keep = n => { if (b.an !== n) anim(n, true); };
  const T = t => t * (b.phase > 1 ? .88 : 1), to = () => { const x = G.H.p.x - b.p.x, z = G.H.p.z - b.p.z, d = Math.hypot(x, z) || .01; return { x: x / d, z: z / d, d }; };
  function turn(k = 1) { const t = to(); b.dx += (t.x - b.dx) * k; b.dz += (t.z - b.dz) * k; const l = Math.hypot(b.dx, b.dz) || 1; b.dx /= l; b.dz /= l; }
  const move = (x, z, sp) => { b.p.x += x * sp * dtNow; b.p.z += z * sp * dtNow; };
  function* wait(t) { while (t > 0) { yield; t -= dtNow; } }
  function* near(dist, max) { let t = 0; while (to().d > dist && t < max) { t += dtNow; turn(.2); keep('walk'); move(b.dx, b.dz, D.speed * (b.phase > 1 ? 1.25 : 1)); yield; } }
  const circle = (x, z, r, dmg) => { if (Math.hypot(G.H.p.x - x, G.H.p.z - z) < r + .1) G.strike(dmg, b, null, true); };
  function ring(x, z, R, sp) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, world.heightAt(x, z) + .22, z); m.renderOrder = 4; scene.add(m); wave.push({ m, x, z, R, sp, r: .8, hit: false }); }
  function burst(x, z, r, time) { tells.circle(x, z, r, time, { red: true }); extra.push({ x, z, r, t: time }); }

  // a wide or narrow swing that can be parried
  function* swing(pre, blow, R, arc, dmg, time) {
    turn(1); time = T(time); const c = tells.cone(b.p.x, b.p.z, b.dx, b.dz, R, arc, time); anim(pre, false, time * .85); audio.sfx('bosstell', { pitch: id === 'rootback' ? .8 : 1.1 }); b.now = { type: 'sweep', left: time, total: time };
    let t = 0, hitting = false; while (t < time) { yield; t += dtNow; b.now.left = time - t; if (t < time * .55) turn(.12); c.place(b.p.x, b.p.z, b.dx, b.dz); if (!hitting && t > time - .1) { hitting = true; anim(blow); } }
    V.copy(b.p); V.y += 1.2; fx.slash(V, { x: b.dx, z: b.dz }, D.slash); snd('bossswing'); G.shake(.25); const h = to();
    if (h.d < R + G.H.r && h.x * b.dx + h.z * b.dz > Math.cos(arc * Math.PI / 360 + .1)) if (G.strike(dmg, b) === 'perfect') { b.poise -= 28; b.now = null; if (b.poise > 0) { anim('hurt'); yield* wait(.55); } return true; } b.now = null; yield* wait(.3); return false;
  }
  // a heavy blow on the ground in front, or all around
  function* pound(pre, blow, ahead, r, dmg, time, after) {
    turn(1); time = T(time); const x = b.p.x + b.dx * ahead, z = b.p.z + b.dz * ahead; tells.circle(x, z, r, time, { red: true }); anim(pre, false, time * .85); audio.sfx('bosstell', { pitch: .7 }); b.now = { type: 'red', x, z, r };
    yield* wait(time - .1); anim(blow); yield* wait(.1); snd('slam'); G.shake(.65); V.set(x, world.heightAt(x, z), z); fx.dust(V); fx.dust(V); circle(x, z, r, dmg); b.now = null; after?.(x, z); yield* wait(1.05);
  }
  // ---- Rootback's trees: they shiver, they fly, they wake up
  const loose = () => G.lands.of('east').loose, treants = () => G.foes.list.filter(f => f.kind === 'treant' && f.st !== 'die'), shiver = t => { for (const o of loose().list) if (o.mode === 'stand') o.shake = t; };
  function rise(o) { if (b.st !== 'fight' || o.a) return; const x = D.x - o.p.x, z = D.z - o.p.z, l = Math.hypot(x, z) || 1, k = l > 8 ? 1.2 : 0; o.goal = 0; V.set(o.p.x + x / l * k, 0, o.p.z + z / l * k); const f = G.foes.spawn('treant', V.x, V.z, null, loose().actor(o)); f.seen = 6; f.cool = rnd(.6, 1.8); audio.sfx('rbroots', { pan: G.pan(o.p) }); }
  function* wakeTrees(n) { const l = loose().standing().sort((p, q) => G.H.p.distanceTo(p.p) - G.H.p.distanceTo(q.p)).filter((_, i) => i % 2 === 0).slice(0, n); for (const o of l) { o.shake = .9; o.wake = 1; o.dx = 0; o.dz = 1; fx.dust(o.p); fx.roots(o.p, 1.4); snd('pillar', { pan: G.pan(o.p) }); G.shake(.35); yield* wait(.35); } yield* wait(.5); for (const o of l) rise(o); }
  const MOVES = {
    rootback: {
      *swipe() { yield* near(3.2, 1.8); if (yield* swing('swipe_w', 'swipe', 4.6, 150, 22, .8)) return; if (to().d < 6) yield* swing('swipe_w', 'swipe', 4.6, 150, 20, .5); if (b.phase > 1 && to().d < 6) yield* pound('windup', 'slam', 2.2, 3.3, 28, .7); yield* wait(.3); },
      *slam() { yield* near(4, 1.4); yield* pound('windup', 'slam', 2.6, 3.4, 28, .95, (x, z) => { for (let i = 1; i < (b.phase > 1 ? 5 : 3); i++) burst(x + b.dx * i * 2.2, z + b.dz * i * 2.2, 1.6, .3 + i * .2); }); },
      // up he goes, and the ring on the ground follows the hero until just before he lands
      *leap(n = b.phase > 1 ? 3 : 1) {
        for (let i = 0; i < n; i++) {
          const R = 3.2, crouch = T(i ? .3 : .55), fly = T(.95), c = tells.circle(b.p.x, b.p.z, R, crouch + fly, { red: true }); turn(1); anim('windup', false, crouch); audio.sfx('bosstell', { pitch: .6 }); b.now = { type: 'red', x: G.H.p.x, z: G.H.p.z, r: R };
          const aim = () => { const x = G.H.p.x - D.x, z = G.H.p.z - D.z, d = Math.hypot(x, z) || 1, k = Math.min(1, D.arena / d); b.now.x = D.x + x * k; b.now.z = D.z + z * k; c.place(b.now.x, b.now.z); };
          let t = 0; while (t < crouch) { aim(); turn(.2); yield; t += dtNow; } audio.sfx('roar' + id, { pitch: .9 }); V.copy(b.p); fx.dust(V); fx.roots(V, 2); G.shake(.4); const x0 = b.p.x, z0 = b.p.z; t = 0;
          while (t < fly) { const k = t / fly; if (k < .5) aim(); b.p.x = x0 + (b.now.x - x0) * Math.min(1, k * 1.15); b.p.z = z0 + (b.now.z - z0) * Math.min(1, k * 1.15); b.air = 19 * k * (1 - k); if (k > .86 && b.an !== 'slam') anim('slam'); yield; t += dtNow; }
          b.air = 0; b.p.x = b.now.x; b.p.z = b.now.z; b.now = null; snd('slam', { pitch: .85 }); G.shake(1); V.set(b.p.x, world.heightAt(b.p.x, b.p.z), b.p.z); for (let j = 0; j < 4; j++) fx.dust(V); fx.roots(V, R); circle(b.p.x, b.p.z, R, 30); ring(b.p.x, b.p.z, 7.5, 7.5); shiver(.5); yield* wait(i < n - 1 ? .35 : 1.1);
        }
      },
      // the nearest oak comes out of the ground and flies
      *hurl(n = b.phase > 1 ? 3 : 1) {
        for (let i = 0; i < n; i++) {
          const o = loose().standing().sort((p, q) => Math.hypot(p.p.x - b.p.x, p.p.z - b.p.z) - Math.hypot(q.p.x - b.p.x, q.p.z - b.p.z))[0]; if (!o) { yield* MOVES.leap(1); return; }
          const up = T(i ? .5 : .75), fly = T(.8), R = 2.7, from = o.p.clone(); turn(1); anim('windup', false, up); snd('pillar', { pan: G.pan(o.p) }); fx.dust(from); fx.roots(from, 1.6); o.mode = 'fly'; o.t = 0; o.dx = b.dx; o.dz = b.dz; let t = 0;
          while (t < up) { const k = Math.min(1, t / up * 1.25), e = k * k * (3 - 2 * k); turn(.2); o.p.set(from.x + (b.p.x - from.x) * e, from.y + (b.p.y + 3.4 - from.y) * e + S(k * 3.14) * 1.4, from.z + (b.p.z - from.z) * e); o.spin = -1.5 * e; yield; t += dtNow; }
          const h = G.H, x = h.p.x + (h.vx || 0) * .3, z = h.p.z + (h.vz || 0) * .3; tells.circle(x, z, R, fly + .15, { red: true }); b.now = { type: 'red', x, z, r: R }; yield* wait(.15); anim('slam'); snd('bossswing', { pitch: .8 }); const a = o.p.clone(), y1 = world.heightAt(x, z), l = Math.hypot(x - a.x, z - a.z) || 1; o.dx = (x - a.x) / l; o.dz = (z - a.z) / l;
          t = 0; while (t < fly) { const k = t / fly; o.p.set(a.x + (x - a.x) * k, a.y + (y1 - a.y) * k + 11 * k * (1 - k), a.z + (z - a.z) * k); o.spin = -1.5 + k * 9.3; yield; t += dtNow; }
          o.p.set(x, y1, z); o.t = 0; o.tilt = 1.45; b.now = null; snd('slam'); G.shake(.7); fx.dust(o.p); fx.dust(o.p); fx.roots(o.p, R); circle(x, z, R, 26); if (b.phase > 1 && i === n - 1 && treants().length < 3) { o.mode = 'land'; o.goal = 0; o.rate = 4; o.wake = 1; later.push({ t: .7, fn: () => rise(o) }); } else o.mode = 'lie'; anim('idle', true); yield* wait(i < n - 1 ? .15 : .8);
        }
      },
      *charge() {
        turn(1); const time = T(.9), L = 13, l = tells.line(b.p.x, b.p.z, b.dx, b.dz, L, 3, time, { red: true }); anim('charge_w', false, time * .9); audio.sfx('bosstell', { pitch: .9 }); b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: b.dx, dz: b.dz, w: 1.5, len: L };
        let t = 0; while (t < time) { yield; t += dtNow; if (t < time * .6) { turn(.18); l.place(b.p.x, b.p.z, b.dx, b.dz); b.now.dx = b.dx; b.now.dz = b.dz; } } anim('charge', true); snd('charge');
        let gone = 0, hit = false, crash = false; while (gone < L - 1.2) { const s = 16 * dtNow, ox = b.p.x, oz = b.p.z; move(b.dx, b.dz, 16); hold(); const m = Math.hypot(b.p.x - ox, b.p.z - oz); gone += s; const h = to(); if (!hit && h.d < b.r + .7) hit = G.strike(26, b, null, true) !== 'evade'; if (s > .05 && m < s * .3) { crash = true; break; } yield; }
        b.now = null; fx.dust(b.p); if (crash) { G.shake(.8); snd('slam'); shiver(.9); b.poise -= 36; if (!G.once.crash) { G.once.crash = 1; G.ui.toast('It ran into the trees. That hurt it.'); } if (b.poise <= 0) { run = stunned(); yield; return; } } anim('idle', true); yield* wait(crash ? 1.4 : .7);
      },
      *call() { turn(1); anim('call_w', false, .6); audio.sfx('roar' + id, { pitch: .7 }); yield* wait(.6); anim('call'); for (let i = 0; i < (b.phase > 1 ? 8 : 5); i++) { const h = G.H; burst(h.p.x + (h.vx || 0) * .25, h.p.z + (h.vz || 0) * .25, 1.75, T(.85)); yield* wait(T(.36)); } anim('idle', true); yield* wait(.8); },
    },
    gravewarden: {
      *cut() { yield* near(3.6, 2.4); for (let i = 0; i < b.phase; i++) if (yield* swing('windup', 'cut', 5.2, 64, 24, i ? .62 : .95)) return; yield* wait(.6); },
      *sweep() { yield* near(3.2, 2.2); if (yield* swing('sweep_w', 'sweep', 4.7, 170, 18, .8)) return; if (b.phase > 1) yield* swing('sweep_w', 'sweep', 4.7, 170, 18, .58); yield* wait(.5); },
      *plant() { yield* near(3.8, 1.4); yield* pound('plant_w', 'plant', 0, 3.4, 22, 1.05, (x, z) => { ring(x, z, 9, 7); if (b.phase > 1) later.push({ t: .7, fn: () => ring(x, z, 9, 7) }); }); },
      *souls() { turn(1); anim('windup', false, T(.7)); audio.sfx('bosstell', { pitch: 1.4 }); let t = 0; while (t < T(.7)) { yield; t += dtNow; turn(.15); } anim('cut'); audio.sfx('cinder'); const a0 = Math.atan2(b.dx, b.dz), n = b.phase > 1 ? 5 : 3; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .32, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), from = b.p.clone().addScaledVector(dir, 1.4); from.y += 1.8; G.foes.shot({ pr: fx.projectile(D.shot, from, dir), dir, sp: 7.5, t: 0, life: 2.4, dmg: 13, src: b, y: G.H.p.y + 1 }); } yield* wait(1.1); },
    },
  }[id];
  let later = [];
  function* act() {

    const d = to().d, bag = id === 'rootback' ? [MOVES.swipe, d > 5 ? MOVES.hurl : MOVES.swipe, MOVES.slam, MOVES.leap, MOVES.leap, MOVES.hurl, MOVES.charge, MOVES.call] : [MOVES.cut, MOVES.cut, MOVES.sweep, MOVES.plant, d > 5 ? MOVES.souls : MOVES.sweep]; let m; do m = bag[Math.random() * bag.length | 0]; while (m === last && (id === 'rootback' || Math.random() < .8)); last = m;
    yield* m(); b.now = null; anim('idle', true); let t = 0; const rest = id === 'rootback' ? (b.phase > 1 ? .3 + Math.min(2, treants().length) * .35 : .5) : b.phase > 1 ? .5 : .8; while (t < rest) { turn(.1); t += dtNow; yield; }
  }
  function* rage() { b.phase = 2; b.inv = true; b.now = null; tells.clear(); extra = []; G.foes.clearShots(); anim(id === 'rootback' ? 'call' : 'plant'); audio.sfx('roar' + id); G.shake(.9); G.ui.banner(id === 'rootback' ? 'The trees wake up' : 'The soul burns brighter', ''); ring(b.p.x, b.p.z, 5, 9); if (id === 'rootback') yield* wakeTrees(3); else yield* wait(1.3); b.inv = false; anim('idle', true); }
  function* fight() { while (true) { if (b.phase === 1 && b.hp < b.max * .5) yield* rage(); if (id === 'rootback' && !woken && b.hp < b.max * .22) { woken = 1; anim('call'); audio.sfx('roar' + id, { pitch: .6 }); yield* wakeTrees(3 - treants().length); anim('idle', true); } yield* act(); } }
  function* open() { const t = b.a.len('wake'); anim('wake', false, Math.max(1.4, t)); audio.sfx('roar' + id); G.shake(.6); if (id === 'rootback') shiver(1.6); G.ui.banner(D.title, D.sub); b.inv = true; yield* wait(Math.max(1.4, t)); b.inv = false; b.st = 'fight'; anim('idle', true); yield* wait(.4); yield* fight(); }
  const dropTrees = () => { for (const o of loose().list) if (o.mode === 'fly') { o.mode = 'lie'; o.t = 0; o.tilt = o.spin % 6.2832; o.wake = 0; } }; // a tree he had in the air comes down
  function* stunned() { if (id === 'rootback') dropTrees(); b.stun = true; b.air = 0; b.now = null; tells.clear(); anim('stun', true); audio.sfx('bossdown'); G.ui.toast('It staggers. Strike now!'); G.slow(.35, .5); yield* wait(3.6); b.stun = false; b.poise = 100; anim('idle', true); yield* wait(.4); yield* fight(); }

  function hurt(dmg, dx, dz, o = {}) {
    if (!b.on || b.st === 'die') return false; if (b.inv) { fx.number(V.set(b.p.x, b.p.y + 4, b.p.z), 0, false); return false; }
    const crit = b.stun || o.crit; if (b.stun) dmg *= 1.6; dmg = Math.max(1, Math.round(dmg * rnd(.93, 1.07))); b.hp -= dmg; if (!b.stun) b.poise -= (o.poise || 8) * .26;
    b.a.flash('#ffffff'); V.set(b.p.x - dx, b.p.y + 1.6, b.p.z - dz); fx.hit(V, { x: dx, z: dz }, !!crit); V.y += 2.4; fx.number(V, dmg, !!crit); audio.blow({ arm: G.S.weapon, kind: b.id, n: id === 'rootback' ? b.blows = (b.blows || 0) + 1 : 0, crit, skill: o.skill, big: 1 }); if (b.hp <= 0) die(); else if (b.poise <= 0 && !b.stun) run = stunned(); return true;
  }
  function die() { ring_?.set(false); b.hp = 0; b.air = 0; b.st = 'die'; if (id === 'rootback') { for (const f of treants()) f.hurt(9999, f.dx, f.dz); dropTrees(); for (const o of loose().list) if (o.mode === 'land') { o.mode = 'lie'; o.t = 0; o.wake = 0; } else if (!o.a) o.wake = 0; } b.t = 0; b.now = null; b.stun = false; run = null; tells.clear(); clear(); G.foes.clearShots(); anim('die'); audio.sfx('roar' + id, { pitch: .85 }); G.slow(.18, 1.4); G.shake(1); G.guardDead(b, D); }
  function clear() { for (const w of wave) { scene.remove(w.m); w.m.material.dispose(); } wave = []; extra = []; later = []; }
  const hold = () => { world.collide(b.p, b.r * .8); const x = b.p.x - D.x, z = b.p.z - D.z, d = Math.hypot(x, z); if (d > D.arena) { b.p.x = D.x + x / d * D.arena; b.p.z = D.z + z / d * D.arena; } };
  let dark = false; const night = on => { if (on !== dark && D.night) { dark = on; world.pin = on ? 1 : null; } }; // the whole fight is at night, wherever she runs
  let ring_ = null; const wall = on => { if (!D.ring) return; ring_ ||= createRootRing(G.lands.stageOf('east'), G.lands.of('east'), D.x, D.z, D.ring, spots.beacons); ring_.set(on); }; // nobody leaves the glade until it is over
  function rest() { night(false); ring_?.set(false); run = null; clear(); b.air = 0; if (id === 'rootback' && b.on) G.foes.removeSummons(); if (id === 'rootback') loose().reset(); b.on = false; b.now = null; b.stun = b.inv = false; b.st = 'rest'; b.p.set(D.x, 0, D.z); b.dx = D.face[0]; b.dz = D.face[1]; if (b.a) { if (done()) { anim('die', false, .01); } else anim(D.sleep, true); } if (G.boss === b) G.setBoss(null); }
  function start() { if (b.on || !b.a) return; G.H.mount && G.on.mount?.(); clear(); b.max = b.hp = D.hp; b.poise = 100; b.phase = 1; woken = 0; if (id === 'rootback') loose().reset(); b.on = true; night(true); wall(true); b.st = 'intro'; away = 0; G.setBoss(b); run = open(); }
  function update(dt, here) {
    if (!here) { if (b.a) b.a.group.visible = false; return; }
    if (!b.a) { if (!sprites.ready(id)) return; b.a = sprites.make(id); b.a.glow = .75; rest(); } b.a.group.visible = true; dtNow = dt; ring_?.update(dt); const h = G.H, d0 = Math.hypot(h.p.x - D.x, h.p.z - D.z);
    if (b.st === 'rest') { if (!done() && d0 < D.wake && G.started && !G.calm && !G.fight && h.st !== 'dead' && h.st !== 'fish' && !G.guards.some(g => g.on)) start(); }
    else {
      if (run) run.next(); if (b.st === 'die') { b.t += dt; if (b.t > 3.2) { night(false); b.on = false; b.st = 'rest'; G.setBoss(null); } }
      for (let i = later.length; i--;) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].fn();
      for (let i = extra.length; i--;) { const e = extra[i]; e.t -= dt; if (e.t <= 0) { extra.splice(i, 1); V.set(e.x, world.heightAt(e.x, e.z), e.z); fx.dust(V); fx.roots?.(V, e.r); snd('pillar', { pan: G.pan(V) }); G.shake(.18); circle(e.x, e.z, e.r, 15); } }
      for (let i = wave.length; i--;) { const w = wave[i], d = Math.hypot(h.p.x - w.x, h.p.z - w.z); w.r += w.sp * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = Math.max(0, Math.min(1, (w.R - w.r) * .8)); if (!w.hit && Math.abs(d - w.r) < .42) { w.hit = true; if (b.st === 'fight') G.strike(13, b, null, true); } if (w.r > w.R) { scene.remove(w.m); w.m.material.dispose(); wave.splice(i, 1); } }
      if (b.st !== 'die') hold(); if (b.on && b.st === 'fight' && h.st !== 'dead') { away = d0 > D.leash ? away + dt : 0; if (away > 1.2) { tells.clear(); G.foes.clearShots(); G.ui.toast(`${D.title} lets you go`); rest(); } }
    }
    if (ring_ && b.on && b.st !== 'die' && h.st !== 'dead') { const x = h.p.x - D.x, z = h.p.z - D.z, d = Math.hypot(x, z), m = D.ring - 1; if (d > m) { h.p.x = D.x + x / d * m; h.p.z = D.z + z / d * m; } }
    const low = b.st === 'rest' && done() || b.st === 'die', ox = h.p.x - b.p.x, oz = h.p.z - b.p.z, od = Math.hypot(ox, oz) || .01, m = b.r + h.r; if (!low && od < m && b.an !== 'charge' && !(b.air > .9)) { h.p.x = b.p.x + ox / od * m; h.p.z = b.p.z + oz / od * m; }
    if (id === 'rootback') for (const o of loose().list) if (o.mode === 'stand') { const x = h.p.x - o.p.x, z = h.p.z - o.p.z, l = Math.hypot(x, z) || .01; if (l < .45 + h.r) { h.p.x = o.p.x + x / l * (.45 + h.r); h.p.z = o.p.z + z / l * (.45 + h.r); } }
    b.p.y = world.heightAt(b.p.x, b.p.z) + (b.air || 0); b.a.group.position.copy(b.p); b.a.face(b.dx, b.dz);
  }
  return Object.assign(b, { D, start, stop: rest, update, done, get extra() { return extra; }, get waves() { return wave; } });
}
