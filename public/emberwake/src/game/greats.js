// The great ones after Skaldra: Orsevar, the Chained King (on top of the volcano in the Burning Sands), and Nythera, the Needle Queen (her nest in the west of the Twisted Treeline).
// Same interface as skaldra.js: rests, wakes, three phases, lets go, falls. Blows are read from the body; only what comes from above shows where it lands. Harder than Skaldra: more life, harder blows, ground that stays dangerous.
import * as THREE from 'three';
import { makeStatus } from './foes2.js';
const V = new THREE.Vector3(), S = Math.sin, C = Math.cos, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const GREATS = {
  orsevar: { title: 'Orsevar', sub: 'The Chained King', land: 'ash', x: 0, z: -88, face: [.2, .98], wake: 8.5, arena: 10.4, leash: 21, r: 1.9, h: 4.8, hp: 2700, speed: 4, size: .8, embers: 260, again: 'Rattle the chains', rest: 'The old fire is out', win: 'You feel sturdier', rages: ['His own fire eats him', 'The chains break'], down: 'He is down. Strike now!', tint: ['#ff9a30', '#ff5a18', '#ffd070'], floor: '#ff5a14', dmg: { claw: 26, spin: 28, breath: 24, leap: 32, rain: 18, floor: 9 }, bag: ['claws', 'claws', 'breath', 'leap', 'chains'], more: { 2: ['chains'], 3: ['rain'] } },
  nythera: { title: 'Nythera', sub: 'The Needle Queen', land: 'grove', x: -50, z: -89, face: [.94, .34], wake: 9, arena: 11, leash: 24, r: 1.8, h: 4.2, hp: 3200, speed: 5.4, size: .85, embers: 320, again: 'Pluck the web', rest: 'The threads go slack', win: 'You feel sturdier', rages: ['The web tightens', 'Every needle at once'], down: 'She is down. Strike now!', tint: ['#c08cff', '#8a4cff', '#f0e4ff'], floor: '#b48cff', slow: .5, dmg: { claw: 24, spin: 0, breath: 0, leap: 34, rain: 20, floor: 0, rush: 30, web: 14 }, bag: ['claws', 'claws', 'leap', 'rush', 'webs'], more: { 2: ['webs', 'rush'], 3: ['rain'] } } };

export function createGreat(G, id, place = {}) {
  const D = { ...GREATS[id], ...place }, { world, sprites, fx, audio, scene, tells } = G, tone = D.tint.map(c => fx.c3(c)), X = D.dmg;
  const b = { id, wild: true, title: D.title, p: new THREE.Vector3(D.x, 0, D.z), a: null, on: false, hp: 0, max: D.hp, r: D.r, h: D.h, dx: D.face[0], dz: D.face[1], poise: 100, phase: 1, st: 'rest', kind: 'boss', now: null, stun: false, inv: false, air: 0, ownStatus: true, frame: 1.3, hurt };
  b.status = makeStatus(G, b, true); let run = null, dtNow = 0, extra = [], wave = [], floors = [], webs = [], last = '', away = 0; const done = () => (G.S.guards ||= {})[id] > 0, was = { x: 0, z: 0 };
  const ringGeo = new THREE.RingGeometry(.9, 1, 64).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), T = t => t * [1, 1, .92, .84][b.phase];
  const anim = (n, loop = false, time = 0) => { b.a.rate = 1; b.a.setAnim(n, { loop, speed: time ? b.a.len(n) / time : 1 }); b.an = n; }, keep = n => { if (b.an !== n) anim(n, true); };
  const to = () => { const x = G.H.p.x - b.p.x, z = G.H.p.z - b.p.z, d = Math.hypot(x, z) || .01; return { x: x / d, z: z / d, d }; };
  function turn(k = 1) { const t = to(); b.dx += (t.x - b.dx) * k; b.dz += (t.z - b.dz) * k; const l = Math.hypot(b.dx, b.dz) || 1; b.dx /= l; b.dz /= l; }
  function* wait(t) { while (t > 0) { yield; t -= dtNow; } }
  function* breathe(t) { while (t > 0) { yield; t -= dtNow * b.status.k; turn(.1); } }
  function* near(dist, max) { let t = 0; while (to().d > dist && t < max) { t += dtNow; turn(.12); keep('walk'); const s = D.speed * (1 + b.phase * .12) * b.status.k * dtNow; b.a.rate = b.status.k; b.p.x += b.dx * s; b.p.z += b.dz * s; yield; } b.a.rate = 1; }
  const OWN = id === 'nythera' && { bosstell: 'spidertell', bossswing: 'spiderclaw', charge: 'spiderrun', slam: 'spiderland' }, say = (n, o) => OWN ? audio.sfx(OWN[n]) : audio.sfx(n, o);
  const circle = (x, z, r, dmg) => Math.hypot(G.H.p.x - x, G.H.p.z - z) < r + .1 && G.strike(dmg, b, null, true), cry = p => { audio.sfx(id === 'nythera' ? 'spiderwake' : 'roarorsevar', { pitch: .6 + p * .4 }); G.shake(.7); };
  const flame = (x, y, z, vx, vy, vz, life = .5, size = .4) => fx.bit({ x, y, z, vx, vy, vz, life: rnd(.7, 1.1) * life, size: rnd(.6, 1.2) * size, c: tone[Math.random() * 3 | 0], cells: [4, 4, 15], drag: 1.5 });
  function ring(x, z, R, sp) { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: D.tint[0], transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, world.heightAt(x, z) + .22, z); m.renderOrder = 4; scene.add(m); wave.push({ m, x, z, R, sp, r: .8, hit: false }); }
  // burning ground with a ragged edge and hot veins, or the threads of a web; pixels like everything else
  const ground = () => { const u = { uA: { value: 0 }, uT: { value: rnd(0, 9) } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uA, uT; varying vec2 vP; void main() { vec2 p = (floor(vP * 18.) + .5) / 18.; float r = length(p), a = atan(p.y, p.x);' + (D.slow ? 'float w = abs(fract(a * 1.2732 + .5) - .5) * r * 1.6, k = fract(r * 4.2 + .18 * cos(a * 8.)), l = max(step(w, .045), step(abs(k - .5), .11)) * step(r, .96); if (l < .5) discard; gl_FragColor = vec4(mix(vec3(.62, .48, .95), vec3(.95, .90, 1.), step(r, .5)), uA * .9); }' : 'float e = .84 + .10 * sin(a * 5. + uT) + .07 * sin(a * 11. - uT * 1.7), w = sin(p.x * 9. + uT * 1.6) + sin(p.y * 10. - uT * 1.3) + sin((p.x + p.y) * 7. + uT); if (r > e) discard; vec3 c = mix(vec3(.16, .03, .03), vec3(.95, .24, .04), smoothstep(-.6, .7, w)); c = mix(c, vec3(1.7, .95, .25), smoothstep(1.1, 1.9, w)); c = mix(c, vec3(1.5, .55, .10), step(e - r, .07)); gl_FragColor = vec4(c, uA * .88); }') }); return m; };
  // ground that burns, or a web that holds her feet
  function floor(x, z, r, time) { if (floors.length > 9) gone(0); const m = new THREE.Mesh(discGeo, ground()); m.position.set(x, world.heightAt(x, z) + .12, z); m.scale.setScalar(r); m.renderOrder = 2; scene.add(m); floors.push({ m, x, z, r, t: 0, time, next: .7 }); }
  function gone(i) { const [f] = floors.splice(i, 1); scene.remove(f.m); f.m.material.dispose(); }
  function strikeAt(x, z, time, r = 1.7) { tells.circle(x, z, r, time, { red: true }); extra.push({ x, z, r, t: time, time }); }

  // one cut from the side; true when it was parried
  function* cut(time, R, arc) {
    turn(1); time = T(time); anim('claw_w', false, time * .8); say('bosstell', { pitch: .9 }); b.now = { type: 'sweep', left: time, total: time }; let t = 0, hit = false;
    while (t < time) { yield; t += dtNow; b.now.left = time - t; if (t < time * .6) turn(.14); if (!hit && t > time - .1) { hit = true; anim('claw'); } }
    V.copy(b.p); V.y += 1; fx.slash(V, { x: b.dx, z: b.dz }, 'soul'); say('bossswing'); G.shake(.3); const h = to(); b.now = null;
    if (h.d < R + G.H.r && h.x * b.dx + h.z * b.dz > C(arc * Math.PI / 360 + .1) && G.strike(X.claw, b) === 'perfect') { b.poise -= 28; if (b.poise > 0) { anim('hurt'); yield* wait(.6); } return true; }
    yield* wait(.15); return false;
  }
  const MOVES = {
    *claws() { const n = b.phase + (id === 'nythera' ? 2 : 1); for (let i = 0; i < n; i++) { yield* near(4.2, i ? .6 : 1.6); if (yield* cut(i ? .28 : .42, 5.4, id === 'nythera' ? 80 : 120)) return; } },
    // fire out of the mouth, swept from one side to the other; the ground keeps burning where it went
    *breath() {
      yield* near(7, .9); turn(1); const load = T(.55), half = .85, R = 9.5, a0 = Math.atan2(b.dx, b.dz), n = b.phase > 2 ? 2 : 1, dir = Math.random() < .5 ? 1 : -1; anim('beam_w', false, load); audio.sfx('bosstell', { pitch: .5 }); b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: b.dx, dz: b.dz, w: 1, len: R, wide: half, left: load };
      let t = 0; while (t < load) { yield; t += dtNow; b.now.left = load - t; flame(b.p.x + b.dx * 2.4 + rnd(-.5, .5), b.p.y + 3.6, b.p.z + b.dz * 2.4, 0, 1, 0, .35, .25); }
      const x0 = b.dx, z0 = b.dz; anim('beam', true); audio.sfx('wave', { pitch: .55 }); G.shake(.7); let drop = 0;
      for (let i = 0; i < n; i++) { const time = T(1.35), d = i ? -dir : dir; t = 0; let len = 0, hit = false; while (t < time) {
        const a = a0 + d * half * (2 * t / time - 1), dx = S(a), dz = C(a); b.dx = b.now.dx = dx; b.dz = b.now.dz = dz; len = Math.min(R, len + dtNow * 40); G.shake(.15);
        for (let k = 0; k < 5; k++) { const e = rnd(-.16, .16), vx = S(a + e), vz = C(a + e), sp = rnd(11, 17); flame(b.p.x + dx * 2.6, b.p.y + 1.9, b.p.z + dz * 2.6, vx * sp, -rnd(1, 3), vz * sp, .6, .7); }
        if ((drop -= dtNow) < 0) { drop = .42; const q = rnd(4, 8); floor(b.p.x + dx * q, b.p.z + dz * q, 1.4, 4 + b.phase); audio.sfx('wisp', { pitch: .5, vol: .7 }); }
        const h = to(), off = Math.abs(Math.atan2(h.x * dz - h.z * dx, h.x * dx + h.z * dz)); if (!hit && h.d < len + 2 && h.d < R + .3 && off < .2 + .5 / h.d) hit = G.strike(X.breath, b, null, true) !== 'evade'; yield; t += dtNow; } }
      b.now = null; b.dx = x0; b.dz = z0; anim('idle', true); yield* breathe(.7);
    },
    // the loose chains go round once, all around him
    *chains() {
      const n = b.phase > 1 ? 2 : 1; yield* near(5, 1.2); for (let i = 0; i < n; i++) { const time = T(i ? .45 : .6), R = 6.4; anim('beam_w', false, time); audio.sfx('bosstell', { pitch: .7 }); b.now = { type: 'red', x: b.p.x, z: b.p.z, r: R, left: time }; yield* wait(time); anim('claw', false, .3); audio.sfx('bossswing', { pitch: .6 }); audio.sfx('slam', { pitch: 1.3, vol: .7 }); G.shake(.6);
        const a0 = Math.atan2(b.dx, b.dz); fx.ring(b.p, R, .35); for (let k = 0; k < 40; k++) { const a = a0 + k / 40 * 6.283, q = R * rnd(.7, 1); flame(b.p.x + S(a) * q, b.p.y + .5, b.p.z + C(a) * q, C(a) * 6, rnd(.5, 2), -S(a) * 6, .35, .35); } circle(b.p.x, b.p.z, R, X.spin); yield* wait(.25); } b.now = null; anim('idle', true); yield* breathe(.3);
    },
    // up, over, and down where the ring is
    *leap() {
      const n = b.phase > 2 || id === 'nythera' ? 2 : 1; for (let i = 0; i < n; i++) {
        const R = 3.5, up = T(.38), fly = T(.8), c = tells.circle(b.p.x, b.p.z, R, up + fly, { red: true }); turn(1); anim('gust_w', false, up * .7); say('bosstell', { pitch: .6 }); b.now = { type: 'red', x: G.H.p.x, z: G.H.p.z, r: R };
        const aim = () => { const x = G.H.p.x - D.x, z = G.H.p.z - D.z, d = Math.hypot(x, z) || 1, k = Math.min(1, D.arena / d); b.now.x = D.x + x * k; b.now.z = D.z + z * k; c.place(b.now.x, b.now.z); };
        let t = 0; while (t < up) { aim(); turn(.2); if (t > up * .7 && b.an !== 'fly') { anim('fly', true); fx.dust(b.p); audio.sfx('charge', { pitch: .6 }); } b.air = Math.max(0, t / up - .7) * 4; yield; t += dtNow; } const x0 = b.p.x, z0 = b.p.z, y0 = b.air; t = 0;
        while (t < fly) { const k = t / fly, e = clamp(k * 1.25); if (k < .55) aim(); turn(.08); const q = e * e * (3 - 2 * e); b.p.x = x0 + (b.now.x - x0) * q; b.p.z = z0 + (b.now.z - z0) * q; b.air = k < .72 ? y0 + (3.4 - y0) * S(clamp(k / .5) * 1.57) : 3.4 * (1 - ((k - .72) / .28) ** 2); if (k > .84 && b.an !== 'land') anim('land', false, .5); yield; t += dtNow; }
        b.air = 0; b.p.x = b.now.x; b.p.z = b.now.z; b.now = null; say('slam', { pitch: .85 }); G.shake(.95); const { x, z } = b.p; fx.crash(b.p, R); circle(x, z, R, X.leap); floor(x, z, 2.6, 5); if (b.phase > 1) ring(x, z, 8, 7); yield* wait(i < n - 1 ? .2 : .5);
      } anim('idle', true);
    },
    // straight through her, legs first
    *rush() {
      for (let i = 0; i < (b.phase > 1 ? 2 : 1); i++) { turn(1); const load = T(.5); anim('gust_w', false, load); say('bosstell', { pitch: 1.1 }); b.now = { type: 'line', x: b.p.x, z: b.p.z, dx: b.dx, dz: b.dz, w: 1.6, len: 12, left: load }; let t = 0, hit = false; while (t < load) { if (t < load * .7) turn(.2); b.now.dx = b.dx; b.now.dz = b.dz; b.now.left = load - t; yield; t += dtNow; }
        anim('walk', true); b.a.rate = 2; say('charge', { pitch: 1.1 }); t = 0; while (t < .55) { b.p.x += b.dx * 21 * dtNow; b.p.z += b.dz * 21 * dtNow; fx.dust(b.p); if (!hit && to().d < 2.5) hit = G.strike(X.rush, b, null, true) !== 'evade'; yield; t += dtNow; } b.now = null; anim('idle', true); yield* breathe(.25); }
    },
    // threads out of her body: they fly, and where they land the ground is sticky
    *webs() { yield* near(9, .5); turn(1); const load = T(.55); anim('beam_w', false, load); say('bosstell', { pitch: 1.3 }); yield* breathe(load); anim('beam', true); const n = 3 + b.phase, a0 = Math.atan2(b.dx, b.dz); for (let i = 0; i < n; i++) { const a = a0 + (i / (n - 1) - .5) * 1.5; webs.push({ x: b.p.x + S(a) * 2, y: b.p.y + 2, z: b.p.z + C(a) * 2, dx: S(a), dz: C(a), t: 0 }); if (!i) audio.sfx('spiderweb'); yield* wait(.07); } yield* wait(.3); anim('idle', true); },
    *rain() { turn(1); anim('gust_w', false, .4); cry(.9); yield* wait(.4); for (let i = 0; i < 10; i++) { if (OWN && i % 4 === 2) audio.sfx('spiderneedles'); const h = G.H; strikeAt(h.p.x + (h.vx || 0) * .35 * (i % 2), h.p.z + (h.vz || 0) * .35 * (i % 2), .6); yield* wait(.28); } anim('idle', true); yield* breathe(.5); },
  };
  function* act() { const bag = [...D.bag]; for (let p = 2; p <= b.phase; p++) bag.push(...D.more[p]); let m; if (b.next) { m = b.next; b.next = ''; } else do m = bag[Math.random() * bag.length | 0]; while (m === last); last = b.move = m; yield* MOVES[m](); b.now = null; anim('idle', true); yield* breathe([0, .45, .32, .2][b.phase]); }
  function* rage(p) { b.phase = p; b.inv = true; b.now = null; tells.clear(); extra = []; G.foes.clearShots(); turn(1); anim('gust_w', false, .5); cry(p > 2 ? 1 : .8); G.ui.banner(D.rages[p - 2], ''); ring(b.p.x, b.p.z, 7, 9); for (let i = 0; i < 60; i++) { const a = i * 2.4, q = rnd(1, 3); flame(b.p.x + S(a) * q, b.p.y + rnd(.3, 3), b.p.z + C(a) * q, S(a) * 5, rnd(1, 5), C(a) * 5, .8, .6); if (i % 5 === 4) yield* wait(.09); } b.inv = false; anim('idle', true); }
  function* fight() { while (true) { if (b.phase === 1 && b.hp < b.max * .68) yield* rage(2); else if (b.phase === 2 && b.hp < b.max * .36) yield* rage(3); yield* act(); } }
  function* open() { b.inv = true; anim('stun', true); yield* wait(.5); anim('gust_w', false, .8); cry(.65); G.ui.banner(D.title, D.sub); yield* wait(1.4); b.inv = false; b.st = 'fight'; anim('idle', true); yield* wait(.5); yield* fight(); }
  function* stunned() { b.stun = true; b.now = null; tells.clear(); extra = []; anim('stun', true); audio.sfx('bossdown'); G.ui.toast(D.down); G.slow(.35, .5); let t = 3.4; while (t > 0) { b.air = Math.max(0, b.air - dtNow * 9); yield; t -= dtNow; } b.stun = false; b.poise = 100; anim('idle', true); yield* wait(.4); yield* fight(); }

  function hurt(dmg, dx, dz, o = {}) {
    if (!b.on || b.st !== 'fight') return false; if (b.inv) { if (!o.dot) fx.number(V.set(b.p.x, b.p.y + 4, b.p.z), 0, false); return false; }
    const crit = b.stun || o.crit; if (b.stun && !o.dot) dmg *= 1.6; dmg = Math.max(1, Math.round(dmg * (o.dot ? 1 : rnd(.93, 1.07)))); b.hp -= dmg; V.set(b.p.x - dx, b.p.y + 1.6, b.p.z - dz);
    if (o.dot) { V.y += 2.4; fx.number(V, dmg, false); } else { if (!b.stun) b.poise -= (o.poise || 8) * .24; b.a.flash('#ffffff'); fx.hit(V, { x: dx, z: dz }, !!crit); V.y += 2.4; fx.number(V, dmg, !!crit); audio.blow({ arm: G.S.weapon, kind: b.id, crit, skill: o.skill, big: 1 }); }
    if (b.hp <= 0) die(); else if (b.poise <= 0 && !b.stun) run = stunned(); return true;
  }
  function clear() { for (const w of wave) { scene.remove(w.m); w.m.material.dispose(); } wave = []; extra = []; webs = []; while (floors.length) gone(0); }
  function die() { b.hp = 0; b.st = 'die'; b.t = 0; b.now = null; b.stun = false; run = null; b.status.clear(); tells.clear(); clear(); G.foes.clearShots(); anim('die', false, 1.7); id === 'nythera' ? audio.sfx('spiderdeath') : audio.sfx('roarorsevar', { pitch: .75 }); G.slow(.18, 1.4); G.shake(1); G.guardDead(b, D); }
  const hold = () => { world.collide(b.p, b.r * .8); const x = b.p.x - D.x, z = b.p.z - D.z, d = Math.hypot(x, z); if (d > D.arena) { b.p.x = D.x + x / d * D.arena; b.p.z = D.z + z / d * D.arena; } };
  function rest() { run = null; clear(); b.status.clear(); b.air = 0; b.on = false; b.now = null; b.stun = b.inv = false; b.st = 'rest'; b.p.set(D.x, 0, D.z); b.dx = D.face[0]; b.dz = D.face[1]; if (b.a) { if (done()) anim('die', false, .01); else { anim('stun', true); b.a.rate = .5; } } if (G.boss === b) G.setBoss(null); }
  function start() { if (b.on || !b.a || b.a.waiting) return; G.H.mount && G.on.mount?.(); clear(); b.status.clear(); b.max = b.hp = D.hp; b.poise = 100; b.phase = 1; b.on = true; b.st = 'intro'; away = 0; G.setBoss(b); run = open(); }
  function update(dt, here) {
    if (!here) { if (b.a) b.a.group.visible = false; if (floors.length || wave.length) clear(); return; }
    const h = G.H, d0 = Math.hypot(h.p.x - D.x, h.p.z - D.z); if (!b.a) { if (d0 > 48) return; b.a = sprites.make(id); b.a.scale = D.size; b.a.glow = .6; rest(); } // drawn only when she comes nearer
    if (b.a.waiting) { sprites.pre(id); /* never north(): that throws away the drawings of everybody else here */ b.a.group.visible = true; return; } b.a.group.visible = d0 < 40; dtNow = dt;
    if (b.st === 'rest') { if (!done() && d0 < D.wake && G.started && !G.calm && (!G.fight || d0 < D.wake - 1.5) && h.st !== 'dead' && h.st !== 'fish') start(); }
    else {
      if (b.status.on) b.status.update(dt); if (run) run.next(); if (b.st === 'die') { b.air = Math.max(0, b.air - dt * 6); b.t += dt; if (b.t > 3.2) { b.on = false; b.st = 'rest'; G.setBoss(null); } }
      for (let i = extra.length; i--;) { const e = extra[i], y = world.heightAt(e.x, e.z); e.t -= dt; const u = clamp(e.t / e.time); if (dt) for (let k = 0; k < 2; k++) flame(e.x + u * 2 + rnd(-.2, .2), y + u * 9 + rnd(0, .5), e.z - u * 2, 0, 2, 0, .3, .5); if (e.t <= 0) { extra.splice(i, 1); V.set(e.x, y, e.z); fx.dust(V); for (let k = 0; k < 14; k++) { const a = k * .45; flame(e.x, y + .3, e.z, S(a) * 5, rnd(1, 4), C(a) * 5, .45, .45); } if (!OWN) audio.sfx('pillar', { pitch: 1.1, pan: G.pan(V) }); G.shake(.25); circle(e.x, e.z, e.r, X.rain); if (Math.random() < .35) floor(e.x, e.z, 1.3, 3.5); } }
      for (let i = wave.length; i--;) { const w = wave[i], d = Math.hypot(h.p.x - w.x, h.p.z - w.z); w.r += w.sp * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = clamp((w.R - w.r) * .8); if (!w.hit && Math.abs(d - w.r) < .42) { w.hit = true; if (b.st === 'fight') G.strike(15, b, null, true); } if (w.r > w.R) { scene.remove(w.m); w.m.material.dispose(); wave.splice(i, 1); } }
      for (let i = webs.length; i--;) { const w = webs[i], g = world.heightAt(w.x, w.z); w.t += dt; w.x += w.dx * 11 * dt; w.z += w.dz * 11 * dt; w.y = Math.max(g + .7, w.y - dt * 1.5); for (let k = 0; k < 2; k++) flame(w.x + rnd(-.25, .25), w.y + rnd(-.25, .25), w.z, 0, 0, 0, .25, .6); const hit = Math.hypot(h.p.x - w.x, h.p.z - w.z) < h.r + .45 && G.strike(X.web, b, null, true) !== 'evade'; if (hit || w.t > .75 + i * .05) { floor(w.x, w.z, 1.6, 6); webs.splice(i, 1); } }
      for (let i = floors.length; i--;) { const f = floors[i]; f.t += dt; if (f.t > f.time) { gone(i); continue; } { const u = f.m.material.uniforms; u.uA.value = Math.min(1, f.t * 3, (f.time - f.t) * 1.5); u.uT.value += dt; } if (Math.random() < dt * (D.slow ? 5 : 22)) { const a = rnd(0, 6.28), q = Math.sqrt(Math.random()) * f.r; flame(f.x + S(a) * q, f.m.position.y + .1, f.z + C(a) * q, 0, rnd(1, 2.4), 0, .5, .32); }
        if (Math.hypot(h.p.x - f.x, h.p.z - f.z) < f.r * .9) { if (D.slow) f.on = true; else if ((f.next -= dt) <= 0 && b.st === 'fight') { f.next = .8; G.strike(X.floor, b, null, true); } } else f.on = false; }
      if (D.slow && floors.some(f => f.on) && !(h.inv > 0)) { const x = h.p.x - was.x, z = h.p.z - was.z; if (Math.hypot(x, z) < 1) { h.p.x = was.x + x * D.slow; h.p.z = was.z + z * D.slow; } } was.x = h.p.x; was.z = h.p.z;
      if (b.st !== 'die') hold(); if (b.on && b.st === 'fight' && h.st !== 'dead') { away = d0 > D.leash ? away + dt : 0; if (away > 1.2) { tells.clear(); G.foes.clearShots(); G.ui.toast(`${D.title} lets you go`); rest(); } }
    }
    const low = b.st === 'rest' && done() || b.st === 'die', ox = h.p.x - b.p.x, oz = h.p.z - b.p.z, od = Math.hypot(ox, oz) || .01, m = b.r + h.r; if (!low && od < m && !(b.air > .9)) { h.p.x = b.p.x + ox / od * m; h.p.z = b.p.z + oz / od * m; }
    b.p.y = world.heightAt(b.p.x, b.p.z) + b.air; b.a.group.position.copy(b.p); b.a.face(b.dx, b.dz);
  }
  Object.defineProperties(b, { extra: { get: () => extra }, waves: { get: () => wave } });
  return Object.assign(b, { D, start, stop: rest, update, done });
}
