// The quest in the tower of water. Mirrors lead the moonlight to two eyes in the wall and then into a dish; overhead her own reflection walks on the pool.
// It copies her until both eyes are open. Then it goes its own way and turns every mirror that is dark, and in the end it steps down.
// save.water: 0 not seen, 1 wake the eyes, 2 the reflection is loose, 3 the fight, 4 the piece lies free, 5 the piece was taken. save.eyes: bits. save.mir: how the mirrors stand
import * as THREE from 'three';
import { clamp, lerp, dist2d, angleDelta } from './shared.js';
import { buildWater, WATER } from './regions/mirrors.js';
import { createHero } from './creatures/people.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), EIGHTH = Math.PI / 8, S1 = Math.sin, C1 = Math.cos, BY = WATER.y;
export function createWater(G, { pushOut, dark, stand, fightOk }) {
  const { pos, H, audio, fx, ui, after } = G, R = fx.R, S = () => G.S, dish = WATER.dish, say = t => ui.toast(t, 'quest'); let w = null, twin = null, holder = null, tp = { x: 0, z: 5, yaw: 0, sp: 0, t: 3, aim: null }, hold = [0, 0], fill = 0, fell = null, sunk = 0, last = null, tick = 0, busy = 0, told = 0;
  const stage = () => S().water, home = { x: 0, y: WATER.pool - .5, z: dish.z }, low = { x: 0, y: 1.5, z: dish.z };
  const room = {
    x: 800, z: -520, root: null, eye: [.8, 2.6, 10.3], at: [0, 6.6, -4], name: 'The Tower of Water', h: () => 0,
    confine(p) { if (sunk < .5) pushOut(p, WATER.mirrors.map(([x, z]) => [x, z, .55]), .4); pushOut(p, WATER.stones.map(([x, z]) => [x, z, .75]), .4); if (stage() === 4) pushOut(p, [[low.x, low.z, 1.5]], .4); const r = Math.hypot(p.x, p.z), m = 10.2; if (r > m) { p.x *= m / r; p.z *= m / r; } },
    top: WATER.pool - 1.2, rock: () => false, lens(p) { const r = Math.hypot(p.x, p.z); if (r > 11) { p.x *= 11 / r; p.z *= 11 / r; } },
    async make(root) {
      w = buildWater(root); w.mirrors.forEach((m, i) => { m.goal = S().mir[i]; m.ang = m.goal * EIGHTH; m.t.rotation.y = Math.atan2(S1(m.ang), -C1(m.ang)); }); w.lids.forEach((l, i) => { l.v = S().eyes >> i & 1; }); fill = w.eyes.value = S().eyes === 3 ? 1 : S().eyes ? .5 : 0;
      twin = createHero(); twin.tint(.85); twin.setAura(.35); twin.setWeapon({ color: '#6f8cff' }); holder = new THREE.Group(); holder.scale.y = -1; holder.position.y = WATER.pool - .03; holder.add(twin.group); root.add(holder); clean();
    },
    update,
  };
  /** the light: from the window to the first mirror, then straight on, and at every mirror it turns. Returns what it reached */
  function trace() {
    const hit = { eye: -1, dish: false, last: 0, pts: [V(0, 7.4, -11.6)] }; for (const m of w.mirrors) m.on = false; let p = V(WATER.mirrors[0][0], BY, WATER.mirrors[0][1]), dx = 0, dz = 1, i = 0;
    for (let n = 0; n < 6; n++) {
      hit.pts.push(p.clone()); if (i < 0) break; const m = w.mirrors[i]; if (m.on) break; m.on = true; hit.last = i; const nx = S1(m.ang), nz = -C1(m.ang), q = 2 * (dx * nx + dz * nz); dx -= q * nx; dz -= q * nz;
      let best = Infinity, kind = '', id = -1; const test = (x, z, r, k, j) => { const a = x - p.x, b = z - p.z, f = a * dx + b * dz; if (f > .5 && f < best && Math.abs(a * dz - b * dx) < r) { best = f; kind = k; id = j; } };
      w.mirrors.forEach((o, j) => j !== i && test(o.x, o.z, .4, 'm', j)); WATER.stones.forEach(([x, z], j) => test(x, z, .7, 's', j)); WATER.eyes.forEach(([x, z], j) => test(x, z, .6, 'e', j)); if (S().eyes === 3) test(dish.x, dish.z, .6, 'd', 0);
      if (best === Infinity) { const b = p.x * dx + p.z * dz; best = -b + Math.sqrt(Math.max(0, b * b - p.x * p.x - p.z * p.z + 11.7 * 11.7)); kind = 'w'; } else if (kind === 's') best -= .5; else if (kind === 'm') best = Math.hypot(w.mirrors[id].x - p.x, w.mirrors[id].z - p.z);
      p = kind === 'm' ? V(w.mirrors[id].x, BY, w.mirrors[id].z) : kind === 'd' ? V(dish.x, .2, dish.z) : V(p.x + dx * best, BY, p.z + dz * best); i = kind === 'm' ? id : -1; if (kind === 'e') hit.eye = id; if (kind === 'd') hit.dish = true;
    }
    return hit;
  }
  function turn(i, who = 1) { const m = w.mirrors[i]; m.goal++; S().mir[i] = m.goal % 8; audio.sfx('clack', { pitch: who ? .8 : .5, vol: who ? .6 : .4 }); if (who) { busy = .28; H.yaw = Math.atan2(m.x + room.x - pos.x, m.z + room.z - pos.z); G.save(); } }
  function wake(i) { S().eyes |= 1 << i; G.save(); G.refreshQuest(); audio.sfx('bell', { pitch: .6 + i * .12 }); G.shake(.35); const [x, z] = WATER.eyes[i]; fx.burst(V(room.x + x * .93, BY, room.z + z * .93), 30, '#bcd2ff', { speed: 3, g: 0 }); if (S().eyes !== 3) { ui.banner('An eye opens', 'The pool grows lighter'); return; } loosen(); }
  /** both eyes are open: overhead she stops, and does not walk on when the hero does */
  function loosen() { S().water = 2; G.save(); G.refreshQuest(); tp.t = 2.6; tp.aim = null; ui.banner('It stopped copying you', 'Look up'); after(1.5, () => { if (!w || stage() !== 2) return; audio.sfx('gust', { pitch: .6 }); w.mirrors.forEach((m, i) => { m.goal += [3, 5, 2, 1][i]; S().mir[i] = m.goal % 8; }); G.save(); }); after(4.4, () => stage() === 2 && say('It turns the dark mirrors. A lit one it cannot touch')); }
  function overhead(dt) {
    const x0 = tp.x, z0 = tp.z, hx = pos.x - room.x, hz = pos.z - room.z; holder.visible = stage() < 3; if (!holder.visible) return;
    if (stage() < 2) { tp.x = hx; tp.z = hz; tp.yaw = H.yaw; } else {
      tp.t -= dt; const m = tp.aim !== null && w.mirrors[tp.aim]; if (m && m.on) tp.aim = null;
      if (tp.aim === null && tp.t < 0) { const l = [0, 1, 2, 3].filter(i => !w.mirrors[i].on && dist2d(hx, hz, w.mirrors[i].x, w.mirrors[i].z) > 3.4); if (l.length) tp.aim = l[Math.random() * l.length | 0]; else tp.t = 1; }
      else if (m) { const dx = m.x - tp.x, dz = m.z - tp.z, d = Math.hypot(dx, dz); tp.yaw += angleDelta(tp.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); if (d > .9) { tp.x += dx / d * dt * 3.2; tp.z += dz / d * dt * 3.2; } else { twin.play('cast', .6); const i = tp.aim; tp.aim = null; tp.t = 5.5; fx.burst(V(room.x + m.x, 2, room.z + m.z), 10, '#7f9cff', { speed: 2, g: 0 }); turn(i, 0); } }
      else tp.yaw += angleDelta(tp.yaw, Math.atan2(hx - tp.x, hz - tp.z)) * Math.min(1, dt * 3);
    }
    const sp = Math.hypot(tp.x - x0, tp.z - z0) / Math.max(dt, .001); tp.sp = lerp(tp.sp, Math.min(sp, 8), Math.min(1, dt * 10)); holder.position.x = tp.x; holder.position.z = tp.z; twin.group.rotation.y = tp.yaw; twin.update(dt, { speed: tp.sp, moving: tp.sp > .4 }); w.step.value.set(tp.x, tp.z, Math.min(9, tp.sp * 2 + 2));
  }
  function update(dt) {
    busy -= dt; const s = S(), quiet = stage() >= 3; for (const m of w.mirrors) { const g = m.goal * EIGHTH; m.ang += (g - m.ang) * Math.min(1, dt * 9); if (Math.abs(g - m.ang) < .002) m.ang = g; m.t.rotation.y = Math.atan2(S1(m.ang), -C1(m.ang)); }
    sunk = clamp(sunk + (quiet ? dt : -dt) * .8); for (const m of w.mirrors) { m.g.position.y = -3.6 * sunk; m.g.visible = sunk < .99 && dist2d(G.camera.position.x - room.x, G.camera.position.z - room.z, m.x, m.z) > (dist2d(pos.x - room.x, pos.z - room.z, m.x, m.z) < 3 ? 1.6 : 5); }
    const hit = last = quiet ? { eye: -1, dish: false, last: 0, pts: [] } : trace(); w.bars.forEach((b, i) => { if (i < hit.pts.length - 1) w.bar(i, hit.pts[i], hit.pts[i + 1], i ? .17 : .24); else b.visible = false; });
    for (const m of w.mirrors) m.lit.value += ((m.on && !quiet ? 1 : 0) - m.lit.value) * Math.min(1, dt * 8); const e = hit.pts[hit.pts.length - 1]; if (e && Math.random() < dt * 22) fx.spark(room.x + e.x + R(.1), e.y + R(.1), room.z + e.z + R(.1), R(1), R(1), R(1), '#cfe0ff', 1.3, .5, .3, 0);
    { const m = quiet ? { x: dish.x, z: dish.z } : w.mirrors[hit.last]; w.lamp.position.x += (m.x - w.lamp.position.x) * Math.min(1, dt * 4); w.lamp.position.z += (m.z - w.lamp.position.z) * Math.min(1, dt * 4); }
    w.lids.forEach((l, i) => { const open = s.eyes >> i & 1; hold[i] = hit.eye === i ? hold[i] + dt : 0; if (!open && hold[i] > .7 && stage() === 1) wake(i); l.v += ((open ? 1 : Math.min(.5, hold[i])) - l.v) * Math.min(1, dt * 3); l.lit.value = l.v; l.k.value = l.v * .45; });
    fill += ((s.eyes === 3 ? 1 : s.eyes ? .5 : 0) - fill) * Math.min(1, dt * 1.2); w.eyes.value = fill; if (hit.dish && stage() === 2) { if ((tick += dt) > .9) { tick = 0; descend(); } } else tick = 0;
    if (fell) { fell.t = Math.min(1, fell.t + dt / 1.6); if (fell.t >= 1) fell = null; } const f = stage() < 4 ? 0 : fell ? fell.t * fell.t : 1; w.shard.position.set(home.x, lerp(home.y - fill * .9, low.y, f), home.z); w.shard.rotation.y += dt * .1; w.glow.position.copy(w.shard.position); w.glow.position.z += .4; w.glow.material.uniforms.uK.value = .14 + fill * .22; w.up.intensity = 18 + fill * 34;
    w.shard.visible = w.glow.visible = stage() < 5; w.column.visible = stage() === 3; overhead(dt);
  }
  /** the light reaches the dish and climbs to the pool: she who walked there lets go */
  async function descend() { S().water = 3; G.save(); G.refreshQuest(); audio.sfx('bell', { pitch: .5 }); G.shake(.8); await dark(() => { stand(room, 0, 7.4, Math.PI); clean(); sunk = 1; update(.016); }); after(.6, fight); }
  function fight() { if (stage() !== 3 || !fightOk(room)) return; G.startBoss('mirrored', { x: room.x, z: room.z - 1, r: 9.8, still: true, yaw: Math.atan2(pos.x - room.x, pos.z - room.z + 1) }); const b = G.boss; b.loose = false; b.light = { x: room.x + dish.x, z: room.z + dish.z }; b.max = b.hp = Math.round(G.D.atk * 135); b.atk = 15 + S().level * 2.1; }
  function killed(e) { if (e.kind !== 'mirrored') return; S().water = 4; fell = { t: 0 }; after(1.5, () => { audio.sfx('slam', { pitch: .8, vol: .6 }); G.shake(.4); }); }
  function take() { S().water = 5; S().pieces.push('water'); G.save(); G.refreshQuest(); audio.sfx('levelup', { pitch: .9 }); fx.beam(pos, 1.6, 9, '#bcd2ff', 1.6); fx.burst(V(room.x + low.x, low.y, room.z + low.z), 50, '#dfe8ff', { speed: 5, g: 0 }); ui.banner('A piece of the moon', 'Carry it to the cradle'); }
  function clean() { fell = null; hold = [0, 0]; tick = 0; sunk = stage() >= 3 ? 1 : 0; tp.t = 3; tp.aim = null; }
  return {
    fightOk, dark, room, clean, killed, trace, get w() { return w; }, get last() { return last; }, get twin() { return tp; },
    spots: [...WATER.mirrors.map(([x, z], i) => ({ x, z, r: 2.3, text: 'Turn the mirror', when: () => stage() < 3 && busy <= 0, act: () => turn(i) })), { x: dish.x, z: dish.z, r: 4.6, text: () => stage() === 4 ? 'Take the piece of the moon' : 'Step into the light', when: () => !G.boss && !fell && (stage() === 4 || stage() === 3), act: () => stage() === 4 ? take() : fight() }],
    goal(at) { const s = S(), T = room.name, d = WATER.door, m = w && last ? WATER.mirrors[last.last] : WATER.mirrors[0]; return s.water < 2 ? at(room, ...m, T, 'Turn the mirrors. Lead the moonlight to the eyes in the wall', [{ label: 'Eyes', n: (s.eyes & 1) + (s.eyes >> 1), of: 2 }]) : s.water === 2 ? at(room, ...m, T, 'Lead the light into the dish in the middle') : s.water === 3 ? at(room, dish.x, dish.z, T, G.boss ? 'Calm your reflection. The light holds it' : 'Step into the light') : s.water === 4 ? at(room, dish.x, dish.z, T, 'Take the piece of the moon') : at(room, d.x, d.z, T, 'Carry the piece back to the cradle in the great hall'); },
  };
}
