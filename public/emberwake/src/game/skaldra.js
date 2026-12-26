// Skaldra, the storm on the mountain. Same interface as the guardians of the east: rests, wakes, three phases, lets go, falls.
// Amber blows can be parried, red ones must be left. Her great one: the spines on her back light up one by one, and when the last one is lit the ray comes and sweeps the ground.
import * as THREE from 'three';
import { makeStatus } from './foes2.js';
const V = new THREE.Vector3(), W = new THREE.Vector3(), R3 = new THREE.Vector3(), U3 = new THREE.Vector3(), S = Math.sin, C = Math.cos, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const SKALDRA = { title: 'Skaldra', sub: 'The storm sleeps in her spines', x: 0, z: -92, face: [.35, .94], wake: 8, arena: 11, leash: 22, r: 1.8, h: 5.2, hp: 2100, speed: 3, size: .8, tint: [.5, 1.3, 2.6], embers: 180, again: 'Call the storm back', rest: 'The sky is quiet', win: 'You feel sturdier' };
const MOUTH = [[-.7, 79.7], [60.1, 90.6], [85.7, 117.4], [61.1, 144.4], [.7, 155.8]]; // in pixels of the picture, one for each side: test/ch2/build-mouth.mjs

// lightning: jagged ribbons in one mesh, looking at the camera, new corners fifteen times a second
function makeBolts(G) {
  const N = 14, K = 12, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * K * 2 * 4 * 3), col = new Float32Array(pos.length), idx = []; for (let q = 0; q < N * K * 2; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx); geo.setDrawRange(0, 6);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); mesh.name = 'lightning'; mesh.frustumCulled = false; mesh.renderOrder = 7; G.scene.add(mesh); let q = 0, seed = 0, t = 0, warm = 3; const f = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), s = new THREE.Vector3();
  const hash = (i, k) => { const x = S(i * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return x - Math.floor(x) - .5; };
  const quad = (A, B, w, c, k) => { if (q >= N * K * 2) return; s.copy(B).sub(A); const l = w * .7 / (s.length() || 1), ex = s.x * l, ey = s.y * l, ez = s.z * l; s.cross(f).normalize().multiplyScalar(w); const o = q++ * 12; pos.set([A.x - s.x - ex, A.y - s.y - ey, A.z - s.z - ez, A.x + s.x - ex, A.y + s.y - ey, A.z + s.z - ez, B.x - s.x + ex, B.y - s.y + ey, B.z - s.z + ez, B.x + s.x + ex, B.y + s.y + ey, B.z + s.z + ez], o); for (let i = 0; i < 12; i++) col[o + i] = c[i % 3] * k; };
  const HALO = [.04, .2, .62], CORE = [1.6, 2.1, 2.5];
  return { mesh, begin(dt) { q = 0; if ((t += dt) > .066) { t = 0; seed = (seed + 1) % 997; } G.camera.getWorldDirection(f); },
    bolt(from, to, w = .12, jag = .5, id = 0, k = 1) { a.copy(from); const L = from.distanceTo(to), n = Math.max(3, Math.min(K, Math.round(L * 1.4))); for (let i = 1; i <= n; i++) { const u = i / n, e = i === n ? 0 : jag; b.lerpVectors(from, to, u); b.x += hash(i, id) * e; b.y += hash(i, id + 3) * e * .6; b.z += hash(i, id + 7) * e; quad(a, b, w * 2.6, HALO, k); quad(a, b, w, CORE, k); a.copy(b); } },
    end() { const n = q; if (!n && warm > 0) { warm--; pos.fill(0, 0, 12); geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, 6); mesh.visible = true; return; } mesh.visible = n > 0; if (!n) return; geo.setDrawRange(0, n * 6); for (const k of ['position', 'color']) { const A = geo.attributes[k]; A.clearUpdateRanges(); A.addUpdateRange(0, n * 12); A.needsUpdate = true; } } };
}

export function createSkaldra(G, place = {}) {
  const D = { ...SKALDRA, ...place }, { world, sprites, fx, tells, audio, scene } = G, col = new THREE.Color(...D.tint);
  const b = { id: 'skaldra', wild: true, title: D.title, p: new THREE.Vector3(D.x, 0, D.z), a: null, on: false, hp: 0, max: D.hp, r: D.r, h: D.h, dx: D.face[0], dz: D.face[1], poise: 100, phase: 1, st: 'rest', kind: 'boss', now: null, stun: false, inv: false, air: 0, ownStatus: true, frame: 1.3, hurt };
  b.status = makeStatus(G, b, true); let run = null, dtNow = 0, extra = [], wave = [], sky = [], ray = null, last = '', away = 0, count = 0, bolts = null; const done = () => (G.S.guards ||= {}).skaldra > 0;
  const ringGeo = new THREE.RingGeometry(.93, 1, 72).rotateX(-Math.PI / 2), T = t => t * [1, 1, .93, .86][b.phase];
  const anim = (n, loop = false, time = 0) => { b.a.rate = 1; b.a.setAnim(n, { loop, speed: time ? b.a.len(n) / time : 1 }); b.an = n; }, keep = n => { if (b.an !== n) anim(n, true); };
  const to = () => { const x = G.H.p.x - b.p.x, z = G.H.p.z - b.p.z, d = Math.hypot(x, z) || .01; return { x: x / d, z: z / d, d }; };
  function turn(k = 1) { const t = to(); b.dx += (t.x - b.dx) * k; b.dz += (t.z - b.dz) * k; const l = Math.hypot(b.dx, b.dz) || 1; b.dx /= l; b.dz /= l; }
  function* wait(t) { while (t > 0) { yield; t -= dtNow; } }
  function* breathe(t, k = .1) { while (t > 0) { yield; t -= dtNow * b.status.k; turn(k); } } // cold makes her slower between blows
  function* near(dist, max) { let t = 0; while (to().d > dist && t < max) { t += dtNow; turn(.12); keep('walk'); const s = D.speed * (1 + b.phase * .12) * b.status.k * dtNow; b.a.rate = b.status.k; b.p.x += b.dx * s; b.p.z += b.dz * s; yield; } b.a.rate = 1; }
  const circle = (x, z, r, dmg) => Math.hypot(G.H.p.x - x, G.H.p.z - z) < r + .1 && G.strike(dmg, b, null, true);
  function ring(x, z, R, sp) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, world.heightAt(x, z) + .22, z); m.renderOrder = 4; scene.add(m); wave.push({ m, x, z, R, sp, r: .8, hit: false }); }
  function strikeAt(x, z, time) { const r = 1.7; tells.circle(x, z, r, time, { red: true }); extra.push({ x, z, r, t: time }); }
  const cry = p => { audio.sfx('roar', { pitch: p }); G.shake(.7); };
  // where her mouth is in the world, read from the picture that is on the screen
  function mouth(out) { const e = G.camera.matrixWorld.elements, m = MOUTH[b.a.side], k = b.a.scale / 28.2; R3.set(e[0], e[1], e[2]); U3.set(e[4], e[5], e[6]); return out.copy(b.p).addScaledVector(R3, m[0] * k * b.a.mirror).addScaledVector(U3, m[1] * k); }

  // a claw from the side, amber. True when it was parried
  function* claw(time) {
    turn(1); time = T(time); const R = 5.4, arc = 120, c = tells.cone(b.p.x, b.p.z, b.dx, b.dz, R, arc, time); anim('claw_w', false, time * .8); audio.sfx('bosstell', { pitch: .95 }); b.now = { type: 'sweep', left: time, total: time };
    let t = 0, hit = false; while (t < time) { yield; t += dtNow; b.now.left = time - t; if (t < time * .55) turn(.12); c.place(b.p.x, b.p.z, b.dx, b.dz); if (!hit && t > time - .1) { hit = true; anim('claw'); } }
    V.copy(b.p); V.y += 1; fx.slash(V, { x: b.dx, z: b.dz }, 'soul'); audio.sfx('bossswing'); G.shake(.25); const h = to(); b.now = null;
    if (h.d < R + G.H.r && h.x * b.dx + h.z * b.dz > C(arc * Math.PI / 360 + .1) && G.strike(22, b) === 'perfect') { b.poise -= 28; if (b.poise > 0) { anim('hurt'); yield* wait(.6); } return true; }
    yield* wait(.35); return false;
  }
  // the claw goes into the ground: three lines of ice
  function* spikes() {
    turn(1); const time = T(.95), a0 = Math.atan2(b.dx, b.dz), L = 11, w = 1.7, dirs = [-.42, 0, .42].map(o => [S(a0 + o), C(a0 + o)]); for (const [x, z] of dirs) tells.line(b.p.x, b.p.z, x, z, L, w, time, { red: true }); anim('claw_w', false, time * .8); audio.sfx('bosstell', { pitch: 1.2 });
    const h = to(), best = dirs.reduce((p, q) => q[0] * h.x + q[1] * h.z > p[0] * h.x + p[1] * h.z ? q : p); b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: best[0], dz: best[1], w: w / 2, len: L }; yield* wait(time - .1); anim('claw'); yield* wait(.1); audio.sfx('slam', { pitch: 1.2 }); G.shake(.5);
    for (const [dx, dz] of dirs) G.ice.run({ x: b.p.x + dx, z: b.p.z + dz, dx, dz, len: L - 1, width: w, speed: 17, dmg: 20, src: b, red: true }); yield* wait(.55); b.now = null; yield* wait(.5); anim('idle', true);
  }
  const MOVES = {
    spikes,
    *claws() { yield* near(4.2, 2.2); if (yield* claw(.9)) return; if (b.phase > 1 && to().d < 6.5) yield* claw(.6); yield* wait(.25); },
    // both wings: snow, a push, and a gap to close again
    *gust() {
      yield* near(5, 1.2); turn(1); const time = T(1), R = 9, arc = 110, c = tells.cone(b.p.x, b.p.z, b.dx, b.dz, R, arc, time); anim('gust_w', false, time * .85); audio.sfx('bosstell', { pitch: .7 }); b.now = { type: 'sweep', left: time, total: time };
      let t = 0; while (t < time) { yield; t += dtNow; b.now.left = time - t; if (t < time * .5) { turn(.12); c.place(b.p.x, b.p.z, b.dx, b.dz); } } b.now = null; anim('fly', true); audio.sfx('charge', { pitch: .7 }); G.shake(.45);
      const h = to(); if (h.d < R && h.x * b.dx + h.z * b.dz > C(arc * Math.PI / 360 + .06)) { const r = G.strike(12, b); if (r === 'perfect') { b.poise -= 28; anim('hurt'); yield* wait(.6); return; } if (r !== 'evade') { G.H.kx += h.x * 26; G.H.kz += h.z * 26; } }
      const a0 = Math.atan2(b.dx, b.dz); for (let i = 0; i < 9; i++) { const a = a0 + rnd(-.9, .9), q = rnd(2, 7); fx.dust({ x: b.p.x + S(a) * q, z: b.p.z + C(a) * q }); if (i % 3 === 2) yield* wait(.1); }
      yield* wait(.35); anim('idle', true); if (b.phase > 1) yield* spikes(); else yield* wait(.5);
    },
    // the great one
    *beam() {
      turn(1); const n = b.phase > 2 ? 2 : 1, arc = 104, half = arc * Math.PI / 360, R = 12.5, load = T(2), a0 = Math.atan2(b.dx, b.dz), dir = Math.random() < .5 ? 1 : -1; tells.cone(b.p.x, b.p.z, b.dx, b.dz, R, arc, load, { red: true }); anim('beam_w', false, load); audio.sfx('bosstell', { pitch: .5 });
      if (!G.once.ray) { G.once.ray = 1; G.ui.toast('When the last spine is lit, the ray comes'); }
      b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: b.dx, dz: b.dz, w: 1, len: R, wide: half, left: load }; let t = 0, lit = 0; while (t < load) { yield; t += dtNow; b.now.left = load - t; const k = Math.floor(t / load * 6); if (k > lit) { lit = k; audio.sfx('tell', { pitch: .8 + k * .14, vol: .8 }); } }
      const x0 = b.dx, z0 = b.dz; anim('beam', true); audio.sfx('wave', { pitch: .7 }); G.shake(.8);
      for (let i = 0; i < n; i++) { const time = 1.7, d = i ? -dir : dir; t = 0; ray = { a: a0 - d * half, hit: false, len: 0 }; let snd = 0;
        while (t < time) { const a = a0 + d * half * (2 * t / time - 1); ray.a = a; ray.len = Math.min(R, ray.len + dtNow * 60); b.dx = S(a); b.dz = C(a); b.now.dx = b.dx; b.now.dz = b.dz; G.shake(.22); if ((snd += dtNow) > .28) { snd = 0; audio.sfx('wisp', { pitch: .6 + rnd(0, .3), vol: .7 }); fx.dust({ x: b.p.x + b.dx * rnd(4, 11), z: b.p.z + b.dz * rnd(4, 11) }); }
          const x = G.H.p.x - b.p.x, z = G.H.p.z - b.p.z, l = x * b.dx + z * b.dz, s = Math.abs(x * -b.dz + z * b.dx); if (!ray.hit && l > 1 && l < ray.len + .3 && s < .75 + G.H.r * .5) ray.hit = G.strike(28, b, null, true) !== 'evade'; yield; t += dtNow; } }
      ray = null; b.now = null; b.dx = x0; b.dz = z0; anim('idle', true); yield* breathe(1.5, .06); // out of breath: the time to strike
    },
    // up, over, and down where the ring is
    *dive(n = b.phase > 2 ? 2 : 1) {
      for (let i = 0; i < n; i++) {
        const R = 3.5, up = T(.7), fly = T(1.25), c = tells.circle(b.p.x, b.p.z, R, up + fly, { red: true }); turn(1); anim('gust_w', false, up * .7); audio.sfx('bosstell', { pitch: .6 }); b.now = { type: 'red', x: G.H.p.x, z: G.H.p.z, r: R };
        const aim = () => { const x = G.H.p.x - D.x, z = G.H.p.z - D.z, d = Math.hypot(x, z) || 1, k = Math.min(1, D.arena / d); b.now.x = D.x + x * k; b.now.z = D.z + z * k; c.place(b.now.x, b.now.z); };
        let t = 0; while (t < up) { aim(); turn(.2); if (t > up * .7 && b.an !== 'fly') { anim('fly', true); fx.dust(b.p); fx.dust(b.p); audio.sfx('charge', { pitch: .6 }); } b.air = Math.max(0, t / up - .7) * 4; yield; t += dtNow; } const x0 = b.p.x, z0 = b.p.z, y0 = b.air; t = 0;
        while (t < fly) { const k = t / fly, e = clamp(k * 1.25); if (k < .55) aim(); turn(.08); const q = e * e * (3 - 2 * e); b.p.x = x0 + (b.now.x - x0) * q; b.p.z = z0 + (b.now.z - z0) * q; b.air = k < .72 ? y0 + (3.4 - y0) * S(clamp(k / .5) * 1.57) : 3.4 * (1 - ((k - .72) / .28) ** 2); if (k > .84 && b.an !== 'land') anim('land', false, .5); yield; t += dtNow; }
        b.air = 0; b.p.x = b.now.x; b.p.z = b.now.z; b.now = null; audio.sfx('slam', { pitch: .85 }); G.shake(.95); const x = b.p.x, z = b.p.z; for (let j = 0; j < 3; j++) fx.dust({ x, z }); G.ice.burst(x, z, R); circle(x, z, R, 28); if (b.phase > 1) ring(x, z, 8, 7); yield* wait(i < n - 1 ? .5 : 1.1);
      }
      anim('idle', true);
    },
    // phase three: the sky answers her
    *storm() { turn(1); anim('gust_w', false, .7); cry(.9); yield* wait(.7); for (let i = 0; i < 7; i++) { const h = G.H; strikeAt(h.p.x + (h.vx || 0) * .3 * (i % 2), h.p.z + (h.vz || 0) * .3 * (i % 2), .95); yield* wait(.42); } anim('idle', true); yield* wait(1); },
  };
  function* act() {
    const d = to().d, P = b.phase, bag = ['claws', d > 6 ? 'dive' : 'claws', 'gust', 'dive']; if (P > 1) bag.push('spikes'); if (P > 2) bag.push('storm'); let m; count++; if (b.next) { m = b.next; b.next = ''; } else if (count % 4 === 3) m = 'beam'; else do m = bag[Math.random() * bag.length | 0]; while (m === last); last = b.move = m; // every fourth blow is the ray, so one learns to wait for it
    yield* MOVES[m](); b.now = null; anim('idle', true); yield* breathe([0, .95, .75, .55][P]);
  }
  function* rage(p) { b.phase = p; b.inv = true; b.now = null; tells.clear(); extra = []; count = 1; G.foes.clearShots(); turn(1); anim('gust_w', false, .5); cry(p > 2 ? 1 : .8); G.ui.banner(p > 2 ? 'The sky answers' : 'The storm wakes up', ''); ring(b.p.x, b.p.z, 6, 9); for (let i = 0; i < 5; i++) { const a = i * 1.257; sky.push({ x: b.p.x + S(a) * 5, z: b.p.z + C(a) * 5, t: .3 }); audio.sfx('pillar'); yield* wait(.24); } yield* wait(.4); b.inv = false; anim('idle', true); }
  function* fight() { while (true) { if (b.phase === 1 && b.hp < b.max * .68) yield* rage(2); else if (b.phase === 2 && b.hp < b.max * .36) yield* rage(3); yield* act(); } }
  function* open() { b.inv = true; anim('stun', true); yield* wait(.35); anim('gust_w', false, .7); cry(.75); G.ui.banner(D.title, D.sub); yield* wait(1.4); b.inv = false; b.st = 'fight'; anim('idle', true); yield* wait(.5); yield* fight(); }
  function* stunned() { b.stun = true; b.now = null; ray = null; tells.clear(); anim('stun', true); audio.sfx('bossdown'); G.ui.toast('She is down. Strike now!'); G.slow(.35, .5); let t = 3.6; while (t > 0) { b.air = Math.max(0, b.air - dtNow * 9); yield; t -= dtNow; } b.stun = false; b.poise = 100; anim('idle', true); yield* wait(.4); yield* fight(); }

  function hurt(dmg, dx, dz, o = {}) {
    if (!b.on || b.st !== 'fight') return false; if (b.inv) { if (!o.dot) fx.number(V.set(b.p.x, b.p.y + 4, b.p.z), 0, false); return false; }
    const crit = b.stun || o.crit; if (b.stun && !o.dot) dmg *= 1.6; dmg = Math.max(1, Math.round(dmg * (o.dot ? 1 : rnd(.93, 1.07)))); b.hp -= dmg; V.set(b.p.x - dx, b.p.y + 1.6, b.p.z - dz);
    if (o.dot) { V.y += 2.4; fx.number(V, dmg, false); } else { if (!b.stun) b.poise -= (o.poise || 8) * .26; b.a.flash('#ffffff'); fx.hit(V, { x: dx, z: dz }, !!crit); V.y += 2.4; fx.number(V, dmg, !!crit); audio.sfx(crit ? 'crit' : 'hit', { pitch: .8 }); }
    if (b.hp <= 0) die(); else if (b.poise <= 0 && !b.stun) run = stunned(); return true;
  }
  function clear() { for (const w of wave) { scene.remove(w.m); w.m.material.dispose(); } wave = []; extra = []; sky = []; ray = null; }
  function die() { b.hp = 0; b.st = 'die'; b.t = 0; b.now = null; b.stun = false; run = null; b.status.clear(); tells.clear(); clear(); G.ice.clear(); G.foes.clearShots(); anim('die', false, 1.5); audio.sfx('roar', { pitch: .55 }); G.slow(.18, 1.4); G.shake(1); G.guardDead(b, D); }
  const hold = () => { world.collide(b.p, b.r * .8); const x = b.p.x - D.x, z = b.p.z - D.z, d = Math.hypot(x, z); if (d > D.arena) { b.p.x = D.x + x / d * D.arena; b.p.z = D.z + z / d * D.arena; } };
  function rest() { run = null; clear(); b.status.clear(); b.air = 0; b.on = false; b.now = null; b.stun = b.inv = false; b.st = 'rest'; b.p.set(D.x, 0, D.z); b.dx = D.face[0]; b.dz = D.face[1]; if (b.a) { if (done()) anim('die', false, .01); else { anim('stun', true); b.a.rate = .5; } } if (G.boss === b) G.setBoss(null); world.lair?.(!done(), true); }
  function start() { if (b.on || !b.a || b.a.waiting) return; G.H.mount && G.on.mount?.(); clear(); b.status.clear(); b.max = b.hp = D.hp; b.poise = 100; b.phase = 1; count = 0; b.on = true; world.lair?.(false); b.st = 'intro'; away = 0; G.setBoss(b); run = open(); }
  function update(dt, here) {
    if (!here) { if (b.a) b.a.group.visible = false; if (bolts) bolts.mesh.visible = false; return; }
    if (!b.a) { bolts = makeBolts(G); G.ice.run; b.a = sprites.make('skaldra'); b.a.scale = D.size; b.a.glow = .75; rest(); }
    if (b.a.waiting) { sprites.north('skaldra'); b.a.group.visible = true; return; } b.a.group.visible = done() || b.st !== 'rest' && !world.lairFlying; dtNow = dt; const h = G.H, d0 = Math.hypot(h.p.x - D.x, h.p.z - D.z);
    if (b.st === 'rest') { if (!done() && d0 < D.wake && G.started && !G.calm && !G.fight && h.st !== 'dead' && h.st !== 'fish') start(); }
    else {
      if (b.status.on) b.status.update(dt); if (run) run.next(); if (b.st === 'die') { b.air = Math.max(0, b.air - dt * 6); b.t += dt; if (b.t > 3.2) { b.on = false; b.st = 'rest'; G.setBoss(null); } }
      for (let i = extra.length; i--;) { const e = extra[i]; e.t -= dt; if (e.t <= 0) { extra.splice(i, 1); V.set(e.x, world.heightAt(e.x, e.z), e.z); fx.dust(V); sky.push({ x: e.x, z: e.z, t: .22 }); audio.sfx('pillar', { pitch: 1.4, pan: G.pan(V) }); G.shake(.25); circle(e.x, e.z, e.r, 16); } }
      for (let i = wave.length; i--;) { const w = wave[i], d = Math.hypot(h.p.x - w.x, h.p.z - w.z); w.r += w.sp * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = clamp((w.R - w.r) * .8); if (!w.hit && Math.abs(d - w.r) < .42) { w.hit = true; if (b.st === 'fight') G.strike(13, b, null, true); } if (w.r > w.R) { scene.remove(w.m); w.m.material.dispose(); wave.splice(i, 1); } }
      if (b.st !== 'die') hold(); if (b.on && b.st === 'fight' && h.st !== 'dead') { away = d0 > D.leash ? away + dt : 0; if (away > 1.2) { tells.clear(); G.foes.clearShots(); G.ui.toast(`${D.title} lets you go`); rest(); } }
    }
    const low = b.st === 'rest' && done() || b.st === 'die', ox = h.p.x - b.p.x, oz = h.p.z - b.p.z, od = Math.hypot(ox, oz) || .01, m = b.r + h.r; if (!low && od < m && !(b.air > .9)) { h.p.x = b.p.x + ox / od * m; h.p.z = b.p.z + oz / od * m; }
    b.p.y = world.heightAt(b.p.x, b.p.z) + b.air; b.a.group.position.copy(b.p); b.a.face(b.dx, b.dz);
    bolts.begin(dt);
    if (ray) { mouth(V); const q = r => { const x = b.p.x + S(ray.a) * r, z = b.p.z + C(ray.a) * r; return new THREE.Vector3(x, world.heightAt(x, z) + .25, z); }, a = q(3.4), e = q(Math.max(3.6, ray.len)); bolts.bolt(V, a, .13, .45, 1); bolts.bolt(V, a, .05, 1.2, 21); bolts.bolt(a, e, .15, .6, 41); bolts.bolt(a, e, .06, 1.8, 61); bolts.bolt(a, e, .05, 2.4, 81); fx.hit(e, { x: S(ray.a), z: C(ray.a) }, false); }
    for (let i = sky.length; i--;) { const s = sky[i]; if ((s.t -= dt) <= 0) { sky.splice(i, 1); continue; } W.set(s.x, world.heightAt(s.x, s.z), s.z); V.set(s.x + 1.5, W.y + 13, s.z - 2); bolts.bolt(V, W, .17, 1.3, i * 9 + 5, Math.min(1, s.t * 8)); }
    bolts.end();
  }
  Object.defineProperties(b, { extra: { get: () => extra }, waves: { get: () => wave } }); // real getters: Object.assign would copy today's list
  return Object.assign(b, { D, start, stop: rest, update, done });
}
