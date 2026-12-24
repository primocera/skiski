// Flow, input, camera and everything you see or hear because of the simulation.
import * as THREE from 'three';
import { U, MOBILE, clamp, lerp, damp, smooth, angleDelta, heightAt, cur } from './shared.js';
import { TRACKS } from './track.js';
import { Race, DT, LEVEL, POINTS } from './sim.js';
import { RIDES, COLORS, RIVALS, YOU } from './roster.js';
import { createWorld, trackOf } from './world.js';
import { createCar, createWheels } from './cars.js';

export const CHARGE = ['#7df06a', '#ffc53a', '#b06bff'], KEY = 'larkrally-1', ORDER = ['meadow', 'hollow', 'pass'];
const fresh = () => ({ ride: 'acorn', color: 0, track: 'meadow', mode: 'race', level: 0, open: ['acorn', 'petal'], best: {}, lap: {}, ghost: {}, cups: 0, medals: {}, sound: true, music: true, help: null, races: 0, cup: null });
const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();

export function createGame({ scene, camera, fx, audio, ui, post, renderer }) {
  const save = Object.assign(fresh(), (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })()); if (!RIDES[save.ride] || !save.open.includes(save.ride)) save.ride = 'acorn'; if (!TRACKS[save.track]) save.track = 'meadow';
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } };
  const inp = { keys: new Set(), touch: 0, touchOn: false, drift: false, use: false, brake: false }, cam = { x: 0, y: 5, z: 0, yaw: 0, fov: 60, shake: 0, kick: 0, tx: 0, ty: 0, tz: 0, cut: true, orbit: 0 }, size = { w: 1, h: 1 };
  let world = null, race = null, cars = [], state = 'load', acc = 0, paused = false, ghost = null, rec = null, ghostCar = null, hudT = 0, finT = 0, busy = false, wheels = createWheels(scene, 9), snap = [], menuCar = null, speedFx = 0, lookers = 0;
  const G = { inp, cam, size, save, store, fps: 60, pr: 1, get race() { return race; }, get world() { return world; }, get state() { return state; }, get paused() { return paused; }, cars: () => cars, fast: 1 };

  const clearCars = () => { for (const c of cars) scene.remove(c.root); if (ghostCar) scene.remove(ghostCar.root); if (menuCar) scene.remove(menuCar.root); cars = []; ghostCar = menuCar = null; };
  async function land(id) { if (world?.T.id === id) return; busy = true; ui.wait(true); await new Promise(r => setTimeout(r, 60)); world?.dispose(); world = null; world = await createWorld(scene, renderer, id); fx.clear(); fx.skidMat.uniforms.uC.value.set(TRACKS[id].snow ? '#6f86b4' : TRACKS[id].mush ? '#0c1020' : '#2a1c18'); busy = false; ui.wait(false); }

  // ---------- menu
  async function menu(keepCup) {
    paused = false; race = null; state = 'menu'; if (!keepCup) { save.cup = null; store(); } clearCars(); await land(save.track); show(); cam.cut = true; ui.menu(save); audio.engine(0, 0, 0, false);
  }
  function show() { clearCars(); const T = cur.track, p = T.slot(0); menuCar = createCar(YOU, save.ride, COLORS[save.color][1]); menuCar.at = { x: T.main.X[2], z: T.main.Z[2], y: heightAt(T.main.X[2], T.main.Z[2]) + 0.05, yaw: p.yaw, pitch: 0, roll: 0 }; scene.add(menuCar.root); }

  // ---------- start
  async function start(o = {}) {
    if (busy) return; const mode = save.mode, id = mode === 'cup' ? ORDER[(save.cup ||= { i: 0, pts: {} }).i] : save.track; state = 'load'; ui.hideMenus(); await land(id); clearCars(); fx.clear();
    race = new Race(world.T, { laps: 3, seed: o.seed ?? (Math.random() * 1e6 | 0), rivals: mode === 'trial' ? 0 : 7, level: save.level, items: mode !== 'trial', player: { ride: save.ride, color: COLORS[save.color][1] }, auto: o.auto });
    race.you.assist = (save.help ?? MOBILE) ? 0.75 : 0; for (const c of race.cars) { const k = createCar(c.who, c.ride.id, c.color); k.c = c; k.sk = [null, null]; k.dust = 0; scene.add(k.root); cars.push(k); }
    snap = race.cars.map(c => ({ a: pick(c), b: pick(c) })); rec = mode === 'trial' ? [] : null; ghost = mode === 'trial' ? save.ghost[id] : null; if (ghost) { ghostCar = createCar(YOU, ghost.ride, COLORS[ghost.color][1], true); scene.add(ghostCar.root); }
    if (mode === 'trial') { race.you.item = 'comet'; race.you.itemT = 0; }
    acc = 0; paused = false; finT = 0; hudT = 0; cam.cut = true; cam.orbit = 1; state = 'race'; ui.race(race, world.T, mode); save.races++; store();
  }
  const pick = c => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch, roll: c.roll });

  // ---------- input to the simulation
  function pad() { const g = navigator.getGamepads?.() || []; for (const p of g) if (p?.connected && p.mapping === 'standard') return p; return null; }
  let padWas = 0;
  function read() {
    const k = inp.keys, y = race.you, I = y.inp; let s = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0), d = k.has('Space') || k.has('ShiftLeft') || k.has('ShiftRight') || inp.drift, u = k.has('KeyE') || k.has('Enter') || k.has('ControlLeft') || inp.use, b = k.has('ArrowDown') || k.has('KeyS') || inp.brake;
    if (inp.touchOn) s = inp.touch; const p = pad(); if (p) { const a = p.axes[0]; if (Math.abs(a) > 0.14) s = Math.sign(a) * (Math.abs(a) - 0.14) / 0.86; if (p.buttons[14]?.pressed) s = -1; if (p.buttons[15]?.pressed) s = 1; d ||= p.buttons[0].pressed || p.buttons[5].pressed || p.buttons[7].pressed; u ||= p.buttons[2].pressed || p.buttons[4].pressed; b ||= p.buttons[1].pressed || p.buttons[6].pressed; const st = p.buttons[9]?.pressed ? 1 : 0; if (st && !padWas) G.pause(); padWas = st; }
    if (y.fin || race.o.auto) return; I.steer = s; I.drift = d; I.use = u; I.brake = b;
  }
  G.pause = on => { if (state !== 'race' || race.you.fin) return; paused = on ?? !paused; ui.pause(paused); audio.engine(0, 0, 0, false); inp.keys.clear(); inp.drift = inp.use = inp.brake = false; inp.touch = 0; };

  // ---------- frame
  G.update = dt => {
    U.uTime.value += dt; if (busy || !world) return; const T = world.T;
    if (state === 'menu') { idle(dt); return; } if (!race) return;
    if (!paused) {
      acc += Math.min(dt, 0.1) * G.fast; let n = 0; read();
      while (acc >= DT && n < 60) { acc -= DT; n++; race.cars.forEach((c, i) => { const s = snap[i], t = s.a; s.a = s.b; s.b = t; }); race.step(); race.cars.forEach((c, i) => Object.assign(snap[i].b, pick(c))); if (rec && race.go && !race.you.fin && Math.round(race.you.time * 60) % 6 === 0) { const y = race.you; rec.push(Math.round(y.x * 50), Math.round(y.y * 50), Math.round(y.z * 50), Math.round(y.yaw * 200)); } events(); }
      const k = acc / DT; race.cars.forEach((c, i) => { const { a, b } = snap[i], far = Math.hypot(a.x - b.x, a.z - b.z) > 4, s = snap[i].s || (snap[i].s = {}); for (const q of ['x', 'y', 'z', 'pitch', 'roll']) s[q] = far ? b[q] : lerp(a[q], b[q], k); s.yaw = a.yaw + angleDelta(a.yaw, b.yaw) * (far ? 1 : k); });
      trails(dt);
    }
    const y = race.you, me = snap[y.n].s || snap[y.n].b; lookers += dt;
    cars.forEach((k, i) => { const c = race.cars[i], s = snap[i].s || snap[i].b; let look = null; if (!c.you) { const d = Math.hypot(me.x - s.x, me.z - s.z); if (d < 6.5 && Math.sin(lookers * 1.3 + i * 2) > -0.2) look = me; } if (!paused) k.pose(s, c, dt, look); });
    if (ghostCar) { const G2 = ghost.d, f = y.time * 10, i = Math.min(Math.floor(f), G2.length / 4 - 2) * 4, u = Math.min(1, f - i / 4); if (i >= 0) { ghostCar.root.visible = !y.fin; const s = { x: lerp(G2[i], G2[i + 4], u) / 50, y: lerp(G2[i + 1], G2[i + 5], u) / 50, z: lerp(G2[i + 2], G2[i + 6], u) / 50, yaw: lerp(G2[i + 3], G2[i + 7], u) / 200, pitch: 0, roll: 0, v: 24 }; ghostCar.pose(s, null, dt); } }
    wheels.update(ghostCar ? [...cars, ghostCar] : cars, camera.position); chase(dt, me, y); world.update(paused ? 0 : dt, v3.set(me.x, me.y, me.z), camera, race); U.uPlayer.value.set(me.x, me.y, me.z); if (!paused) { fx.puddles(race.trails); fx.update(dt); }
    const sp = Math.hypot(y.vx, y.vz); speedFx = damp(speedFx, y.boost > 0 && !y.fin ? 1 : clamp(y.draft * 0.3 + smooth(27, 34, sp) * 0.5), 7, dt); post.grade.uSpeed.value = paused ? 0 : speedFx; cam.kick = Math.max(0, cam.kick - dt * 3); post.grade.uKick.value = cam.kick;
    audio.engine(sp, y.boost > 0 ? 1 : 0, y.dd && y.air < 0.1 ? clamp(Math.abs(y.vl || 0) / 9) : 0, !paused && !y.fin && y.rescue <= 0); audio.music({ night: U.uNight.value, combat: paused ? 0.15 : y.fin ? 0.2 : race.go ? 0.75 : 0.35, rush: y.lap === race.o.laps - 1 ? 1 : 0 });
    if ((hudT -= dt) <= 0) { hudT = 0.05; ui.hud(race, G); } ui.live(race, camera, size, snap);
    if (y.fin && state === 'race' && (finT += dt) > 2.6) finish();
  };
  function idle(dt) {
    const c = menuCar; cam.orbit += dt * 0.22; const a = c.at, port = size.w < size.h; c.pose({ ...a, yaw: a.yaw }, null, dt); wheels.update([c]); const r = port ? 6.6 : 6.4, ang = a.yaw + 0.62 + Math.sin(cam.orbit) * 0.42; camera.position.set(a.x + Math.sin(ang) * r, a.y + 1.9 + Math.sin(cam.orbit * 0.7) * 0.2, a.z + Math.cos(ang) * r); const right = v4.set(-Math.cos(ang), 0, Math.sin(ang)); v3.set(a.x, a.y + 0.95, a.z); if (port) v3.y -= 1.35; else v3.addScaledVector(right, -1.6).setY(a.y + 0.75); camera.lookAt(v3); setFov(port ? 50 : 44, dt, true);
    world.update(dt, v3.set(a.x, a.y, a.z), camera, null); U.uPlayer.value.set(a.x, a.y, a.z); fx.update(dt); post.grade.uSpeed.value = 0; audio.music({ night: U.uNight.value });
  }
  function setFov(f, dt, now) { cam.fov = now ? f : damp(cam.fov, f, 6, dt); if (Math.abs(camera.fov - cam.fov) > 0.02) { camera.fov = cam.fov; camera.updateProjectionMatrix(); fx.setScale(size.h * G.pr, camera.fov); } }

  function chase(dt, s, y) { // sits low behind the car, swings out in a slide, stretches back under boost
    const port = size.w < size.h, sp = Math.hypot(y.vx, y.vz), move = sp > 4 && y.rescue <= 0 ? Math.atan2(y.vx, y.vz) : s.yaw, a0 = s.yaw + angleDelta(s.yaw, move) * (y.dd ? 0.55 : 0.35) * (y.vf < 0 ? 0 : 1), snapNow = cam.cut || y.rescue > 0.9 && false;
    if (snapNow) { cam.yaw = a0; cam.ty = s.y; } cam.yaw += angleDelta(cam.yaw, a0) * (1 - Math.exp(-(y.rescue > 0 ? 4 : y.air > 0.1 ? 4 : 7.5) * dt)); cam.ty = damp(cam.ty, s.y, y.air > 0.1 ? 7 : 12, dt); if (Math.abs(cam.ty - s.y) > 3) cam.ty = s.y + Math.sign(cam.ty - s.y) * 3;
    cam.stretch = damp(cam.stretch || 0, y.boost > 0 ? 1 : 0, y.boost > 0 ? 7 : 2.6, dt); let dist = (port ? 6.9 : 6.1) + cam.stretch * 0.5 + (y.air > 0.25 ? 0.9 : 0), h = (port ? 3.5 : 2.75), yaw = cam.yaw;
    if (!race.go) { cam.orbit = clamp(-race.clock / 3.6); const e = cam.orbit * cam.orbit * (3 - 2 * cam.orbit); yaw += e * 2.5; dist += e * 1.6; h -= e * 0.9; } if (y.fin) { cam.fin = (cam.fin || 0) + dt; yaw += Math.min(2.5, cam.fin * 0.9); h -= Math.min(0.9, cam.fin * 0.5); } else cam.fin = 0;
    const px = s.x - Math.sin(yaw) * dist, pz = s.z - Math.cos(yaw) * dist; let py = cam.ty + h; const g = heightAt(px, pz) + 0.8; if (py < g) py = g; cam.shake = Math.max(0, cam.shake - dt * 2.6); const q = cam.shake * cam.shake * 0.28, t = U.uTime.value;
    const pk = cam.cut ? 1 : 1 - Math.exp(-26 * dt); cam.x = lerp(cam.x, px, pk); cam.y = lerp(cam.y, py, cam.cut ? 1 : 1 - Math.exp(-11 * dt)); cam.z = lerp(cam.z, pz, pk); cam.cut = false; camera.position.set(cam.x + Math.sin(t * 61) * q, cam.y + Math.sin(t * 73 + 1) * q, cam.z + Math.cos(t * 67) * q);
    const ah = port ? 3.4 : 3.9, back = race.go ? 1 : 1 - cam.orbit; v3.set(s.x + Math.sin(yaw) * ah * back, cam.ty + (port ? 0.75 : 1.05), s.z + Math.cos(yaw) * ah * back); camera.up.set(0, 1, 0); camera.lookAt(v3); cam.roll = damp(cam.roll || 0, y.dd ? -y.dd * 0.03 : y.steer * 0.012, 5, dt); camera.rotateZ(cam.roll);
    setFov((port ? 71 : 60) + smooth(12, 34, sp) * 8 + cam.stretch * 8, dt, false);
  }

  // ---------- dust, sparks, marks
  function trails(dt) {
    const T = world.T, col = T.def.snow ? '#e8effb' : T.def.mush ? '#5d6a8c' : '#c9a06a', y = race.you;
    for (const k of cars) {
      const c = k.c, near = Math.hypot(c.x - camera.position.x, c.z - camera.position.z); if (near > 60 || c.rescue > 0) { k.sk[0] = k.sk[1] = null; continue; } const s = snap[c.n].s, fx_ = Math.sin(s.yaw), fz = Math.cos(s.yaw), W = k.W, v = Math.hypot(c.vx, c.vz), g = c.air === 0;
      const slide = g && (c.dd || Math.abs(c.vl) > 4.5 || c.spin > 0 || (c.inp.brake && v > 6)); for (const i of [0, 1]) { const o = (i ? 1 : -1) * W.x, wx = s.x - fz * o + fx_ * W.b, wz = s.z + fx_ * o + fz * W.b; k.sk[i] = slide ? fx.skid(k.sk[i], wx, s.y + 0.075, wz, -fz, fx_, W.w * 0.5, c.q.path?.ice ? 0.18 : 0.42) : null; }
      k.dust += dt * (near < 32 ? 1 : 0.4) * (c.you ? 1 : 0.6); const every = MOBILE ? 0.045 : 0.026;
      if (k.dust > every) { k.dust %= every;
        for (const i of [-1, 1]) { const x = s.x - fz * i * W.x + fx_ * (W.b - 0.2), z = s.z + fx_ * i * W.x + fz * (W.b - 0.2);
          if (g && v > 7 && (slide || c.q.edge > 0.3 || Math.random() < 0.22)) fx.spark(x, s.y + 0.12, z, c.vx * 0.12 + fx.R(0.8), 0.7 + Math.random() * 1.1, c.vz * 0.12 + fx.R(0.8), c.q.edge > 0.8 && !T.def.snow ? '#7fa04c' : col, 1, 0.55 + Math.random() * 0.4, 0.75, 0.0, { g: 0.4, drag: 2.4, shape: 3 + Math.random() * 0.2 });
          if (c.dd && g) { const lv = c.lv, color = lv ? CHARGE[lv - 1] : '#dfeaff', n = lv ? (c.you ? 2 : 1) : 1; for (let q = 0; q < n; q++) fx.spark(x, s.y + 0.14, z, -c.dd * -fz * 2.5 + c.vx * 0.25 + fx.R(1.7), 1.6 + Math.random() * 2.6, c.dd * fx_ * -2.5 + c.vz * 0.25 + fx.R(1.7), color, lv ? 1.7 : 0.7, 0.3 + Math.random() * 0.2, lv ? 0.2 + lv * 0.035 : 0.12, 0, { g: -11, drag: 1.2, shape: lv > 1 ? 1 : 0 }); if (lv) fx.spark(x, s.y + 0.16, z, c.vx * 0.9, 0.2, c.vz * 0.9, color, 1.1, 0.09, 0.75 + lv * 0.12, 0.4, {}); }
          if (c.boost > 0) { const e = c.bk > 1.12 ? '#c79aff' : c.bk > 1.08 ? '#ffc558' : '#7fe8ff'; fx.spark(x, s.y + 0.42, z, c.vx * 0.55 + fx.R(0.7), fx.R(0.5), c.vz * 0.55 + fx.R(0.7), e, 1.6, 0.26, 0.62, 0, { drag: 1 }); if (Math.random() < 0.3) fx.spark(x, s.y + 0.4, z, c.vx * 0.3 + fx.R(2), 1.4 + fx.R(1), c.vz * 0.3 + fx.R(2), '#fff3c8', 1.9, 0.5, 0.24, 0, { shape: 1, g: -2 }); } }
        if (c.ride.id === 'kettle' && near < 34) fx.spark(s.x + fx_ * 1.55, s.y + 1.3, s.z + fz * 1.55, c.vx * 0.5 + fx_ * 1.4, 1.1, c.vz * 0.5 + fz * 1.4, '#f6f8ff', 1, 0.5, c.boost > 0 ? 0.75 : 0.42, 0.1, { shape: 3, drag: 2 });
        if (c.puff > 0) { const a = Math.random() * 6.28; fx.spark(s.x + Math.cos(a) * 1.4, s.y + 0.6 + Math.random(), s.z + Math.sin(a) * 1.4, c.vx * 0.9, 0.7, c.vz * 0.9, '#fff6d8', 1.1, 0.45, 0.2, 0, { shape: 1 }); }
        if (c.you && c.draft > 0.25) for (let q = 0; q < 2; q++) { const o = (q ? 1 : -1) * (0.9 + Math.random() * 0.5); fx.spark(s.x - fz * o + fx_ * 3, s.y + 0.4 + Math.random() * 1.1, s.z + fx_ * o + fz * 3, c.vx * 0.35, 0, c.vz * 0.35, '#eaf8ff', c.draft, 0.28, 0.16, 0, { drag: 0 }); }
      }
    }
    // your boost ribbons, and the tether thread
    const s = snap[y.n].s, fx_ = Math.sin(s.yaw), fz = Math.cos(s.yaw), W = cars[y.n].W; for (const i of [0, 1]) { const o = (i ? 1 : -1) * W.x; v3.set(s.x - fz * o + fx_ * W.b, s.y + 0.28, s.z + fx_ * o + fz * W.b); v4.copy(v3); v4.y += 0.34; fx.ribbon(i, v3, v4, y.boost > 0 && y.rescue <= 0, y.bk > 1.12 ? '#b98cff' : y.bk > 1.08 ? '#ffb53a' : '#55dcff', dt); }
    for (const c of race.cars) if (c.tether) { const a = snap[c.n].s, b = snap[c.tether.n].s; for (let i = 0; i < 5; i++) { const t = Math.random(), w = Math.sin(t * 9 + U.uTime.value * 14) * 0.25; fx.spark(lerp(a.x, b.x, t) + w, lerp(a.y, b.y, t) + 0.8 + w, lerp(a.z, b.z, t), 0, 0, 0, '#c9a2ff', 1.5, 0.12, 0.34, 0.1, {}); } }
    for (const g of race.gusts) { const M = T.main, m = ((g.from + g.d) % T.L + T.L) % T.L, i = Math.round(m / M.st) % M.n; for (let q = 0; q < 7; q++) { const o = fx.R(M.half), x = M.X[i] - M.TZ[i] * o, z = M.Z[i] + M.TX[i] * o; fx.spark(x, M.Y[i] + 0.3 + Math.random() * 1.6, z, M.TX[i] * 26, 1.5, M.TZ[i] * 26, q % 2 ? '#ffe9a8' : '#bfffe9', 1.4, 0.45, 0.5, 0, { shape: q % 3 ? 0 : 1 }); } }
    for (const l of T.lift) { const p = l.path, i = l.i + 3, r = 5; if (Math.hypot(p.X[i] - camera.position.x, p.Z[i] - camera.position.z) < 70) for (let q = 0; q < 2; q++) { const a = Math.random() * 6.28, d = Math.random() * r; fx.spark(p.X[i] + Math.cos(a) * d, p.Y[i] + 0.4, p.Z[i] + Math.sin(a) * d, 0, 8 + Math.random() * 5, 0, q ? '#eafff4' : '#ffb7d5', 0.9, 0.8, q ? 0.25 : 0.34, 0.1, { shape: 2, swirl: 3, drag: 0.4 }); } }
  }

  // ---------- one-off moments
  function events() {
    const y = race.you, E = race.events, T = world.T;
    for (const e of E) {
      const c = e.c, me = c === y, p = c || y, d = c ? Math.hypot(c.x - y.x, c.z - y.z) : 0, vol = me ? 1 : clamp(1 - d / 45) * 0.45, pan = me || !c ? 0 : clamp(((c.x - camera.position.x) * -Math.cos(cam.yaw) + (c.z - camera.position.z) * Math.sin(cam.yaw)) / 25, -1, 1), sfx = (n, o = {}) => audio.sfx(n, { vol, pan, ...o }), at = { x: p.x, y: p.y + 0.5, z: p.z };
      switch (e.t) {
        case 'count': audio.sfx('count', { pitch: e.n === 1 ? 1.12 : 1 }); ui.count(e.n); break;
        case 'go': audio.sfx('go'); ui.count(0); cam.shake = 0.4; break;
        case 'start': if (me) ui.pop('Perfect start', CHARGE[1]); sfx('boost'); break;
        case 'hop': if (me) sfx('hop'); break; case 'drift': if (me) sfx('drift'); break;
        case 'charge': if (me) { sfx('charge' + e.lv); const k = Math.sin(c.yaw), q = Math.cos(c.yaw); fx.burst({ x: c.x - k, y: c.y + 0.2, z: c.z - q }, 10, CHARGE[e.lv - 1], { speed: 4, up: 2.5, size: 0.3, life: 0.4, shape: 1 }); ui.buzz(8); } break;
        case 'boost': sfx('boost', { pitch: 0.9 + (e.lv || 1) * 0.1, vol: vol * (e.why === 'pad' && !me ? 0.4 : 1) }); if (d < 40) fx.burst(at, me ? 16 : 7, e.why === 'pad' ? '#7fe8ff' : CHARGE[(e.lv || 1) - 1], { speed: 6, size: 0.34, life: 0.45, shape: 1 }); if (me) { cam.shake = Math.max(cam.shake, 0.35); cam.kick = 0.6; if (e.sweet) { sfx('sweet'); ui.pop('Sweet!', CHARGE[e.lv - 1]); } else if (e.why === 'draft') ui.pop('Slingshot', '#9fe8ff'); else if (e.why === 'trick') ui.pop(e.lv > 1 ? 'Double trick' : 'Nice trick', '#ffb7d5'); ui.buzz(18); } break;
        case 'jump': if (me) sfx('jump'); break; case 'lift': sfx('lift'); if (d < 60) fx.cyclone({ x: p.x, y: heightAt(p.x, p.z), z: p.z }, 4.5, 9, 1.1); break;
        case 'cap': sfx('cap'); if (d < 60) { fx.burst(at, me ? 26 : 10, '#d9b8ff', { speed: 6, up: 3, size: 0.4, life: 0.8, shape: 1, g: -4 }); } if (me) cam.shake = 0.5; break;
        case 'trick': sfx('trick'); if (d < 45) fx.arc(at, c.yaw, { r: 2.2, color: '#ffd9f0', roll: 0.4, d: 0.4, y: 0 }); break;
        case 'fluff': if (me) sfx('thud', { vol: 0.5 }); break;
        case 'land': sfx('land', { vol: vol * clamp(e.hit / 14, 0.3, 1) }); if (d < 45) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; fx.spark(p.x + Math.cos(a), p.y + 0.15, p.z + Math.sin(a), Math.cos(a) * 4 + p.vx * 0.3, 0.8, Math.sin(a) * 4 + p.vz * 0.3, T.def.snow ? '#f2f6ff' : T.def.mush ? '#6b789c' : '#d3ac78', 1, 0.6, 0.95, 0.2, { shape: 3.1, drag: 3 }); } } if (me) { cam.shake = clamp(e.hit / 16, 0.2, 0.8); ui.buzz(14); } break;
        case 'pod': sfx('pod'); if (d < 50) { fx.burst({ x: e.p.x, y: heightAt(e.p.x, e.p.z) + 1.1, z: e.p.z }, 16, '#ffe9a8', { speed: 5, up: 2, size: 0.34, life: 0.55, shape: 1 }); } break;
        case 'use': sfx(e.it); if (e.it === 'bell') fx.decal(p.x, p.z, 8, 0, '#ffe49a', 0.7); if (e.it === 'comet' && me) cam.shake = 0.6; break;
        case 'sticky': sfx('sticky'); break; case 'puffpop': sfx('puffpop'); fx.burst(at, 26, '#fff6e0', { speed: 5, up: 3, size: 0.42, life: 1, g: -1.5, shape: 1 }); break;
        case 'gusted': sfx('jump', { pitch: 0.7 }); fx.burst(at, 10, '#c9ffe9', { speed: 4, up: 4, size: 0.3 }); if (me) cam.shake = 0.6; break;
        case 'hurt': sfx('hurt'); fx.burst(at, 20, '#ffffff', { speed: 6, up: 4, size: 0.5, life: 0.7, shape: 3 }); fx.burst(at, 12, '#ffd35a', { speed: 6, up: 5, size: 0.42, shape: 1 }); if (me) { cam.shake = 1; cam.kick = 1; ui.buzz(40); } break;
        case 'bump': { const mine = me || e.b === y; audio.sfx('bump', { vol: mine ? clamp(e.v / 10, 0.25, 0.9) : vol * 0.5, pan }); if (d < 30) fx.burst({ x: (c.x + e.b.x) / 2, y: c.y + 0.6, z: (c.z + e.b.z) / 2 }, 7, '#fff0c0', { speed: 5, size: 0.22, life: 0.3, shape: 1 }); if (mine) { cam.shake = Math.max(cam.shake, clamp(e.v / 14, 0.1, 0.6)); const o = me ? e.b : c; if (Math.random() < 0.6) audio.sfx('honk', { vol: 0.5, pitch: 0.7 + o.n * 0.12 }); } break; }
        case 'thud': sfx('thud'); if (me) cam.shake = 0.7; fx.burst(at, 8, '#d8b890', { speed: 4, size: 0.5, shape: 3 }); break;
        case 'save': sfx(e.why === 'splash' ? 'splash' : 'bubble'); if (e.why === 'splash' && d < 70) { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28; fx.spark(p.x, p.y + 0.3, p.z, Math.cos(a) * 4, 5 + Math.random() * 6, Math.sin(a) * 4, '#d8f4ff', 1.1, 0.8, 0.5, 0.1, { g: -16, shape: 3.1 }); } } break;
        case 'back': if (me) sfx('back'); fx.burst(at, 14, '#bfeaff', { speed: 5, size: 0.3, life: 0.4 }); break;
        case 'lap': if (me) { sfx(e.lap === race.o.laps - 1 ? 'last' : 'lap'); ui.lap(e.lap === race.o.laps - 1 ? 'Final lap' : 'Lap ' + (e.lap + 1), e.time); } break;
        case 'finish': if (me) { audio.sfx('finish'); ui.finish(race.o.rivals ? e.place : 0); const M = T.main; for (let k = 0; k < 5; k++) setTimeout(() => { for (let i = 0; i < 26; i++) fx.spark(M.X[0] + fx.R(7), M.Y[0] + 6, M.Z[0] + fx.R(7), fx.R(5), 2 + Math.random() * 5, fx.R(5), ['#e8432e', '#f2b63c', '#3fd07a', '#4fb8ff', '#ee6fa8'][i % 5], 1.1, 2.4, 0.3, 0.2, { g: -5, drag: 1.4, shape: 2, swirl: 2 }); }, k * 260); } break;
      }
    }
    E.length = 0;
  }

  // ---------- the end of a race
  function finish() {
    state = 'results'; const y = race.you, id = world.T.id, mode = save.mode, news = []; let rows;
    const best = Math.min(...y.laps); if (!save.lap[id] || best < save.lap[id]) { save.lap[id] = best; }
    const open = (r, why) => { if (!save.open.includes(r)) { save.open.push(r); news.push(r); } };
    if (mode === 'trial') { const old = save.best[id], rec_ = !old || y.fin < old; if (rec_) { save.best[id] = y.fin; save.ghost[id] = { ride: save.ride, color: save.color, d: rec }; } ui.trial(race, old, rec_); if (rec_) audio.sfx('unlock'); store(); return; }
    // whoever is still driving gets a fair estimate instead of a wait
    const L = world.T.L, all = race.cars.map(c => ({ c, t: c.fin || race.you.fin + Math.max(0.4, (race.o.laps * L - c.dist) / 25.5) })).sort((a, b) => a.t - b.t); rows = all.map((r, i) => ({ id: r.c.who.id, name: r.c.who.name, t: r.t, place: i + 1, pts: POINTS[i] })); const place = rows.find(r => r.id === 'you').place;
    if (place <= 3) open('kettle'); if (!save.medals[id] || place < save.medals[id]) save.medals[id] = place; let cup = null;
    if (mode === 'cup') { const C = save.cup; for (const r of rows) C.pts[r.id] = (C.pts[r.id] || 0) + r.pts; C.i++; const tab = Object.entries(C.pts).map(([k, p]) => ({ id: k, name: k === 'you' ? 'You' : RIVALS.find(q => q.id === k).name, pts: p })).sort((a, b) => b.pts - a.pts || (a.id === 'you' ? -1 : 1)); cup = { tab, done: C.i >= ORDER.length, next: ORDER[C.i], place: tab.findIndex(q => q.id === 'you') + 1 }; if (cup.done) { if (cup.place <= 3) open('moth'); if (cup.place === 1) save.cups++; save.cup = null; } }
    store(); if (news.length) setTimeout(() => audio.sfx('unlock'), 500); ui.results(rows, cup, news, world.T.def.name);
  }

  // ---------- what the interface may ask for
  Object.assign(G, { menu, start, show() { if (state === 'menu') { show(); store(); } }, async pickTrack(id) { if (busy) return; save.track = id; store(); if (state === 'menu') { clearCars(); await land(id); show(); } },
    key(code, down) { if (down) { if (code === 'Escape' || code === 'KeyP') { if (state === 'race') G.pause(); return; } if (state === 'menu' && code === 'Enter') { ui.go(); return; } if (state === 'results' && code === 'Enter') { ui.next(); return; } inp.keys.add(code); } else inp.keys.delete(code); },
    applySound() { audio.setSound(save.sound); audio.setMusic(save.music); if (race) race.you.assist = (save.help ?? MOBILE) ? 0.75 : 0; store(); },
    async init() { await land(save.track); await menu(true); } });
  addEventListener('visibilitychange', () => { if (document.hidden && state === 'race' && !race.you.fin && !paused) G.pause(true); });
  return G;
}
