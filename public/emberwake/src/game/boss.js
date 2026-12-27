// The Cinder Warden. Each move is a small script; amber moves can be parried, red ones must be left.
import * as THREE from 'three';
import { BOSS } from '../data.js';
const V = new THREE.Vector3();
export function createBoss(G) {
  const { world, sprites, fx, tells, audio, scene } = G, C = world.spots.bossCentre;
  const b = { p: new THREE.Vector3(C.x, 0, C.z), a: null, on: false, hp: 0, max: 1, r: BOSS.r, h: BOSS.h, dx: 0, dz: 1, poise: 100, phase: 1, st: 'off', kind: 'boss', hurt };
  let run = null, dtNow = 0, extra = [], hard = false, last = '', wave = [];
  const ringGeo = new THREE.RingGeometry(.93, 1, 72).rotateX(-Math.PI / 2);
  function anim(n, loop = false, speed = 1) { const has = b.a.has ? b.a.has(n) : true; b.a.setAnim(has ? n : n.replace(/\d/, ''), { loop, speed }); b.an = n; }
  const T = t => t * (hard ? .74 : 1) * (b.phase === 3 ? .88 : 1), D = d => d * (hard ? 1.45 : 1);
  function* wait(t) { while (t > 0) { yield; t -= dtNow; } }
  const to = () => { const x = G.H.p.x - b.p.x, z = G.H.p.z - b.p.z, d = Math.hypot(x, z) || .01; return { x: x / d, z: z / d, d }; };
  function turn(k = 1) { const t = to(); b.dx += (t.x - b.dx) * k; b.dz += (t.z - b.dz) * k; const l = Math.hypot(b.dx, b.dz) || 1; b.dx /= l; b.dz /= l; }
  function move(x, z, sp) { b.p.x += x * sp * dtNow; b.p.z += z * sp * dtNow; }
  function* walkTo(dist, max) { let t = 0; while (to().d > dist && t < max) { t += dtNow; turn(.2); anim2('run'); move(b.dx, b.dz, b.phase === 1 ? 3 : 3.9); yield; } }
  const anim2 = n => { if (b.an !== n) anim(n, true); };

  function* sweep() {
    yield* walkTo(3.4, 2.4); const n = b.phase === 1 ? 1 : b.phase === 2 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      turn(1); const time = T(i ? .62 : .9), R = 4.9, c = tells.cone(b.p.x, b.p.z, b.dx, b.dz, R, 150, time); anim('tell', false, 1 / time); audio.sfx('bosstell'); b.now = { type: 'sweep', left: time, total: time };
      let t = 0; while (t < time) { yield; t += dtNow; b.now.left = time - t; if (t < time * .55) { turn(.12); } c.place(b.p.x, b.p.z, b.dx, b.dz); }
      anim('atk'); V.copy(b.p); V.y += 1.2; fx.slash(V, { x: b.dx, z: b.dz }, 'bossSweep'); audio.sfx('bossswing'); const h = to(); b.p.x += b.dx * .5; b.p.z += b.dz * .5;
      if (h.d < R + G.H.r && h.x * b.dx + h.z * b.dz > Math.cos(75 * Math.PI / 180 + .1)) if (G.strike(D(22), b) === 'perfect') { b.poise -= 26; b.now = null; if (b.poise > 0) { anim('hurt'); yield* wait(.55); } return; }
      yield* wait(.16);
    } b.now = null; yield* wait(.75);
  }
  function* slam() {
    yield* walkTo(4.2, 1.6); turn(1); const time = T(1.05), x = b.p.x + b.dx * 2.9, z = b.p.z + b.dz * 2.9; tells.circle(x, z, 3.5, time, { red: true }); anim('tell2', false, 1 / time); audio.sfx('bosstell', { pitch: .8 }); b.now = { type: 'red', x, z, r: 3.5 }; yield* wait(time);
    anim('atk2'); audio.sfx('slam'); G.shake(.7); V.set(x, world.heightAt(x, z), z); fx.dust(V); fx.ember(V); fx.ring(V, 3.5, .3); hitCircle(x, z, 3.5, D(30)); b.now = null; if (b.phase > 1) wavefront(x, z, 9, 7.5); yield* wait(1.15);
  }
  function* charge() {
    for (let i = 0; i < (b.phase === 3 ? 2 : 1); i++) {
      turn(1); const time = T(.95), L = 13, l = tells.line(b.p.x, b.p.z, b.dx, b.dz, L, 3, time, { red: true }); anim('tell3', false, 1 / time); audio.sfx('bosstell', { pitch: 1.2 }); b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: b.dx, dz: b.dz, w: 1.5, len: L };
      let t = 0; while (t < time) { yield; t += dtNow; if (t < time * .5) { turn(.15); l.place(b.p.x, b.p.z, b.dx, b.dz); b.now.dx = b.dx; b.now.dz = b.dz; } }
      anim('atk3', true); audio.sfx('charge'); let gone = 0, hit = false; while (gone < L - 1.4) { const s = 19 * dtNow, ox = b.p.x, oz = b.p.z; move(b.dx, b.dz, 19); world.collide(b.p, b.r); const m = Math.hypot(b.p.x - ox, b.p.z - oz); gone += s; const h = to(); if (!hit && h.d < b.r + .75) { hit = G.strike(D(27), b, null, true) !== 'evade'; } if (s > .05 && m < s * .3) { G.shake(.6); audio.sfx('slam'); break; } yield; }
      b.now = null; fx.dust(b.p); anim('idle', true); yield* wait(i === 0 && b.phase === 3 ? .35 : 1.2);
    }
  }
  function* volley() {
    turn(1); const time = T(.85); anim('tell', false, 1 / time); audio.sfx('bosstell', { pitch: 1.4 }); let t = 0; while (t < time) { yield; t += dtNow; turn(.15); }
    const n = b.phase === 3 ? 3 : 2; for (let k = 0; k < n; k++) { anim('atk'); audio.sfx('cinder'); const a0 = Math.atan2(b.dx, b.dz), m = b.phase === 3 ? 5 : 3; for (let i = 0; i < m; i++) { const a = a0 + (i - (m - 1) / 2) * .3, dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), from = b.p.clone().addScaledVector(dir, 1.6); from.y += 2; G.foes.shot({ pr: fx.projectile('cinder', from, dir), dir, sp: 8.5, t: 0, life: 2.4, dmg: D(14), src: b, y: G.H.p.y + 1 }); } yield* wait(.62); turn(1); } yield* wait(.7);
  }
  function* pillars() {
    turn(1); anim('tell2', false, 1); audio.sfx('bosstell', { pitch: .7 }); yield* wait(.35); const n = b.phase === 3 ? 8 : 5, time = T(.95);
    for (let i = 0; i < n; i++) { const h = G.H, x = h.p.x + (h.vx || 0) * .25, z = h.p.z + (h.vz || 0) * .25; tells.circle(x, z, 1.9, time, { red: true }); const e = { x, z, r: 1.9, t: time }; extra.push(e); yield* wait(T(.4)); } anim('atk2'); yield* wait(1.2);
  }
  function* nova() {
    const gx = C.x - b.p.x, gz = C.z - b.p.z; if (Math.hypot(gx, gz) > 2) { let t = 0; while (Math.hypot(C.x - b.p.x, C.z - b.p.z) > 1 && t < 2.2) { const x = C.x - b.p.x, z = C.z - b.p.z, d = Math.hypot(x, z); b.dx = x / d; b.dz = z / d; anim2('run'); move(b.dx, b.dz, 6); t += dtNow; yield; } }
    turn(1); anim('tell2', false, .8); audio.sfx('roarwarden'); yield* wait(T(1.2)); for (let i = 0; i < (hard ? 4 : 3); i++) { anim('atk2'); audio.sfx('slam', { vol: .7 }); G.shake(.4); wavefront(b.p.x, b.p.z, 13, 8); yield* wait(.95); } yield* wait(1.3);
  }
  function wavefront(x, z, R, sp) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .55, .16), transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, world.heightAt(x, z) + .22, z); m.renderOrder = 4; scene.add(m); wave.push({ m, x, z, R, sp, r: .8, hit: false }); }
  function hitCircle(x, z, r, dmg) { if (Math.hypot(G.H.p.x - x, G.H.p.z - z) < r + .1) G.strike(dmg, b, null, true); }

  function* phaseUp(n) {
    b.phase = n; b.inv = true; b.now = null; tells.clear(); extra = []; G.foes.clearShots(); anim('tell2', false, .7); audio.sfx('roarwarden'); G.shake(1); G.post.flash('#ff7a30', .5); G.ui.banner(n === 2 ? 'The kiln wakes' : 'White heat', ''); const t = to(); if (t.d < 6) { G.H.kx = t.x * 16; G.H.kz = t.z * 16; }
    yield* wait(1.5); if (n === 3 || hard) { for (const s of [-1, 1]) G.foes.spawn('imp', C.x + s * 7, C.z - 4, null).seen = 99; } anim('idle', true); yield* wait(.5); b.inv = false;
  }
  function* stunned() { b.stun = true; b.now = null; tells.clear(); anim('stagger', true); audio.sfx('bossdown'); G.ui.toast('It staggers. Strike now!'); G.slow(.35, .5); yield* wait(4); b.stun = false; b.poise = BOSS.poise; anim('idle', true); yield* wait(.4); yield* loopOnly(); }
  function* loopOnly() { while (true) { const want = b.hp / b.max < .33 ? 3 : b.hp / b.max < .67 ? 2 : 1; if (want > b.phase) yield* phaseUp(b.phase + 1); yield* act(); } }
  function* act() { const d = to().d, bag = b.phase === 1 ? [sweep, sweep, slam, d > 6 ? charge : slam] : b.phase === 2 ? [sweep, slam, charge, volley, pillars] : [sweep, slam, charge, volley, pillars, nova]; let m; do m = bag[Math.random() * bag.length | 0]; while (m.name === last && Math.random() < .8); last = m.name; yield* m(); b.now = null; anim('idle', true); let t = 0; const rest = b.phase === 1 ? .7 : .45; while (t < rest) { turn(.1); t += dtNow; yield; } }
  function* open() { anim('tell2', false, .6); audio.sfx('roarwarden'); G.shake(.8); b.inv = true; yield* wait(1.7); b.inv = false; b.st = 'fight'; yield* loopOnly(); }

  function hurt(dmg, dx, dz, o = {}) {
    if (!b.on || b.st === 'die') return false; if (b.inv) { fx.number(V.set(b.p.x, b.p.y + 4, b.p.z), 0, false); return false; }
    const crit = b.stun || o.crit; if (b.stun) dmg *= 1.6; dmg = Math.max(1, Math.round(dmg * (.93 + Math.random() * .14))); b.hp -= dmg; if (!b.stun) b.poise -= (o.poise || 8) * .22;
    b.a.flash('#ffffff'); V.set(b.p.x - dx * 1, b.p.y + 1.7, b.p.z - dz * 1); fx.hit(V, { x: dx, z: dz }, !!crit); V.y += 2.6; fx.number(V, dmg, !!crit); audio.blow({ arm: G.S.weapon, kind: 'boss', crit, skill: o.skill, big: 1 });
    if (b.hp <= 0) die(); else if (b.poise <= 0 && !b.stun) run = stunned(); return true;
  }
  function die() { b.hp = 0; b.st = 'die'; b.t = 0; b.now = null; run = null; tells.clear(); clearWaves(); G.foes.clearShots(); G.foes.removeSummons(); anim('die'); audio.sfx('roarwarden', { pitch: .85 }); G.slow(.18, 1.6); G.shake(1.2); G.post.flash('#ffe0b0', .8); G.bossDead(hard); }
  function clearWaves() { for (const w of wave) scene.remove(w.m); wave = []; extra = []; }
  function start(h) { stop(); hard = !!h; b.hard = hard; b.a = sprites.make('boss'); b.p.set(C.x, world.heightAt(C.x, C.z), C.z - 3); b.dx = 0; b.dz = 1; b.max = Math.round(BOSS.hp * (hard ? 1.35 : 1)); b.hp = b.max; b.poise = BOSS.poise; b.phase = 1; b.stun = false; b.on = true; b.st = 'intro'; run = open(); }
  function stop() { if (b.a) b.a.remove(); b.a = null; b.on = false; b.st = 'off'; run = null; clearWaves(); G.foes?.removeSummons(); }
  function update(dt) {
    if (!b.on) return; dtNow = dt; if (run) run.next(); if (b.st === 'die') { b.t += dt; if (Math.random() < dt * 14) { V.set(b.p.x + Math.random() * 2 - 1, b.p.y + Math.random() * 3, b.p.z); fx.ember(V); } if (b.t > 3.4) stop(); if (!b.a) return; }
    for (let i = extra.length; i--;) { const e = extra[i]; e.t -= dt; if (e.t <= 0) { extra.splice(i, 1); V.set(e.x, world.heightAt(e.x, e.z), e.z); fx.ember(V); fx.ring(V, e.r, .25); audio.sfx('pillar', { pan: G.pan(V) }); G.shake(.2); hitCircle(e.x, e.z, e.r, D(18)); } }
    for (let i = wave.length; i--;) { const w = wave[i], h = G.H, d = Math.hypot(h.p.x - w.x, h.p.z - w.z); w.r += w.sp * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = Math.min(1, (w.R - w.r) * .8); if (!w.hit && Math.abs(d - w.r) < .42) { w.hit = true; G.strike(D(16), b, null, true); } if (w.r > w.R) { scene.remove(w.m); w.m.material.dispose(); wave.splice(i, 1); } }
    world.collide(b.p, b.r); const h = G.H, ox = h.p.x - b.p.x, oz = h.p.z - b.p.z, od = Math.hypot(ox, oz) || .01, m = b.r + h.r; if (od < m && b.an !== 'atk3') { h.p.x = b.p.x + ox / od * m; h.p.z = b.p.z + oz / od * m; }
    b.p.y = world.heightAt(b.p.x, b.p.z); b.a.group.position.copy(b.p); b.a.face(b.dx, b.dz);
  }
  return Object.assign(b, { start, stop, update, get extra() { return extra; }, get waves() { return wave; } });
}
