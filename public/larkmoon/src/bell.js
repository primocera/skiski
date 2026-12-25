// The quest in the tower of the bell. The clock is wound up, its works carry the hero round the wall to the bell, and the bell calls the Keeper of Hours.
// save.bell: 0 not seen, 1 wind the clock, 2 the way up, 3 the fight, 4 the piece lies free, 5 the piece was taken
import * as THREE from 'three';
import { clamp, lerp, dist2d, smooth } from './shared.js';
import { buildClock, CLOCK, WAY } from './regions/clock.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), S1 = Math.sin, C1 = Math.cos, T = Math.PI * 2, REACH = .6; // so much of a gap one steps over without noticing
export function createBell(G, { pushOut, dark, stand, fightOk }) {
  const { pos, H, audio, fx, ui, after } = G, R = fx.R, S = () => G.S, say = t => ui.toast(t, 'quest'), low = CLOCK.low;
  let w = null, at = -1, time = 0, run = 0, wound = 0, armGoal = 0, out = 1, sunk = 0, fell = null, ring = { t: 9, a: 0 }, ready = 0, busy = 0, told = 0, safe = 0, hits = 0; const stage = () => S().bell;
  const D = (CLOCK.r0 + CLOCK.r1) / 2, near = { x: 0, z: 0 };
  const angle = (x, z, mid) => { let a = Math.atan2(x, -z); while (a < mid - Math.PI) a += T; while (a > mid + Math.PI) a -= T; return a; };
  /** the nearest place on a part of the way to a point; returns how far away it is */
  function onto(o, x, z, m = .28) {
    if (o.t === 'gear') { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), l = o.R - m, k = d > l ? l / d : 1; near.x = o.x + dx * k; near.z = o.z + dz * k; }
    else { const e = m / D, a = clamp(angle(x, z, o.mid + o.off), o.a0 + o.off + (o.i ? e * .4 : 0), o.a1 + o.off - e * .4), d = clamp(Math.hypot(x, z), CLOCK.r0 + m, CLOCK.r1 - m); near.x = S1(a) * d; near.z = -C1(a) * d; }
    return Math.hypot(near.x - x, near.z - z);
  }
  const level = (o, x, z) => o.t === 'stair' ? smooth(0, 1, clamp((angle(x, z, o.mid) - o.a0) / (o.a1 - o.a0))) * .12 * o.y + clamp((angle(x, z, o.mid) - o.a0) / (o.a1 - o.a0)) * .88 * o.y : o.h;
  const BLOCK = [[-1.9, D, 1.2], [-1.62, D, 1.3], [-1.17, 7.7, 2.3], [-.72, D, 1.3], [-.3, D, 1.3]].map(([a, d, r]) => [S1(a) * d, -C1(a) * d, r]);
  const room = {
    x: 900, z: -520, root: null, eye: [.8, 2.6, 10.2], at: [0, 9.4, -5], name: 'The Tower of the Bell', top: 32,
    h: (x, z) => at < 0 || !w ? 0 : level(w.parts[at], x, z),
    confine(p, hero) {
      if (hero && at >= 0) {
        const cur = w.parts[at]; if (!at && angle(p.x, p.z, cur.mid) < cur.a0) { const q = Math.hypot(p.x, p.z); if (q > CLOCK.r0 - .3 && q < CLOCK.r1 + .5) { at = -1; return; } }
        if (onto(cur, p.x, p.z) < .001) return; const y = pos.y; for (const i of [at + 1, at - 1]) { const o = w.parts[i]; if (!o || onto(o, p.x, p.z) > REACH || Math.abs(level(o, near.x, near.z) - y) > .42) continue; at = i; p.x = near.x; p.z = near.z; return; }
        onto(cur, p.x, p.z); p.x = near.x; p.z = near.z; return;
      }
      if (hero && w && stage() < 3) { const o = w.parts[0], a = angle(p.x, p.z, o.mid); if (a > o.a0 - .02 && a < o.a0 + .16 && onto(o, p.x, p.z) < .25) { at = 0; p.x = near.x; p.z = near.z; return; } }
      if (sunk < .5) pushOut(p, [[CLOCK.crank.x, CLOCK.crank.z, 1.25]], .3); if (out > .5) pushOut(p, BLOCK, .35); if (stage() === 4) pushOut(p, [[low.x, low.z, 1.3]], .4); const r = Math.hypot(p.x, p.z), m = 10.2; if (r > m) { p.x *= m / r; p.z *= m / r; }
    },
    rock: (x, z) => at >= 0 && Math.hypot(x, z) > 10.9, lens(p) { const r = Math.hypot(p.x, p.z); if (r > 10.8) { p.x *= 10.8 / r; p.z *= 10.8 / r; } },
    async make(root) { w = buildClock(root); clean(); run = stage() === 2 ? 1 : 0; place(0); }, update,
  };
  /** back and forth with a rest at both ends: 0..1 */
  const shuttle = (o, t) => { const p = 2 * (o.go + o.stay), q = (t % p + p) % p; return q < o.stay ? 0 : q < o.stay + o.go ? smooth(0, 1, (q - o.stay) / o.go) : q < 2 * o.stay + o.go ? 1 : 1 - smooth(0, 1, (q - 2 * o.stay - o.go) / o.go); };
  function place(dt) {
    const e = out * out * (3 - 2 * out); for (const o of w.parts) {
      const h0 = o.h, f0 = o.off; if (o.t === 'lift') o.h = lerp(o.y, o.y1, shuttle(o, time + o.i)); else if (o.t === 'tram') o.off = o.to * shuttle(o, time + 2); else if (o.t === 'gear') o.turn += o.w * run * dt;
      if (at === o.i && dt) { const x = pos.x - room.x, z = pos.z - room.z; if (o.t === 'gear') { const b = o.w * run * dt, c = C1(b), s = S1(b), dx = x - o.x, dz = z - o.z; pos.x = room.x + o.x + dx * c + dz * s; pos.z = room.z + o.z - dx * s + dz * c; H.yaw += b; } else if (o.off !== f0) { const b = o.off - f0, c = C1(b), s = S1(b); pos.x = room.x + x * c - z * s; pos.z = room.z + x * s + z * c; H.yaw -= b; } if (o.h !== h0) pos.y = o.h; }
      const g = o.g, a = o.mid, push = (1 - e) * 7; g.visible = out > .02; if (o.t === 'gear') { g.position.set(o.x + S1(a) * push, o.y, o.z - C1(a) * push); g.rotation.y = o.turn; } else { g.position.set(S1(a) * push, o.t === 'stair' ? -2.4 * (1 - e) : o.h, -C1(a) * push); g.rotation.y = -o.off; } if (o.rail) o.rail.visible = out > .5; }
    for (const p of w.pend) p.ang = S1((time / CLOCK.period + p.ph) * T) * CLOCK.amp * Math.min(1, run + .12); w.swing(e); w.turnCogs(time);
  }
  const bob = p => D - S1(p.ang) * CLOCK.L; // how far from the middle a pendulum is now
  function update(dt) {
    const s = S(), climb = stage() < 3; busy -= dt; ready -= dt; run += ((stage() === 2 ? 1 : stage() === 1 ? wound * .12 : G.boss ? .8 : .25) - run) * Math.min(1, dt * .9); time += dt * run; out = clamp(out + (climb ? dt : -dt) * .8); sunk = clamp(sunk + (stage() > 1 ? dt : -dt) * .8); place(dt);
    w.crank.position.y = -1.7 * sunk; w.crank.visible = sunk < .99; w.arm.rotation.y += (armGoal - w.arm.rotation.y) * Math.min(1, dt * 3.5);
    w.hands[0].rotation.z = -time * .35; w.hands[1].rotation.z = -time * .05 - 1; ring.t += dt; const sw = Math.exp(-ring.t * .55) * ring.a * S1(ring.t * 3.4); w.bell.rotation.set(sw * .55, 0, sw);
    if (climb && at >= 0) {
      const o = w.parts[at], x = pos.x - room.x, z = pos.z - room.z; if (o.t === 'ledge' && !o.pend && safe !== at) { safe = at; audio.sfx('chime', { pitch: .7 + at * .03, vol: .35 }); }
      if (o.pend && H.inv <= 0 && !H.dead) { const a = angle(x, z, o.mid), d = Math.hypot(x, z); for (const p of w.pend) if (p.i === at && Math.abs(a - p.a) * d < .8 && Math.abs(bob(p) - d) < .95) { knocked(o); break; } }
      if (!told) { told = 1; say('The wheels carry you. Watch the pendulums'); }
    }
    for (const p of w.pend) { const v = C1((time / CLOCK.period + p.ph) * T); if (p.v !== undefined && Math.sign(v) !== Math.sign(p.v) && at >= 0 && Math.abs(p.i - at) < 2) audio.sfx('dash', { pitch: .45, vol: .16 }); p.v = v; }
    if (Math.floor(time) !== Math.floor(time - dt * run) && run > .3) audio.sfx('clack', { pitch: Math.floor(time) & 1 ? .62 : .5, vol: G.boss ? .22 : .16 });
    if (fell) { fell.t = Math.min(1, fell.t + dt / 2); if (fell.t >= 1) fell = null; } const f = stage() < 3 ? 0 : fell ? fell.t * fell.t : 1, top = CLOCK.bell.y - .1; w.shard.position.set(low.x * f + S1(sw) * -3 * (1 - f), lerp(top, low.y, f), low.z * f); w.shard.rotation.y += dt * .12; w.glow.position.copy(w.shard.position); w.glow.position.z += .4; w.glow.material.uniforms.uK.value = .24 + S1(G.time * 1.1) * .03;
    w.shard.visible = w.glow.visible = stage() < 5; w.rope.visible = stage() === 3; w.pull.material.uniforms.uK.value = G.boss && ready <= 0 ? .4 + .15 * S1(G.time * 5) : 0;
    if (G.boss && ready <= 0 && Math.random() < dt * 8) fx.spark(room.x + CLOCK.rope.x + R(.3), 1.2 + R(.4), room.z + CLOCK.rope.z + R(.3), 0, R(.4, 1), 0, '#ffb46a', 1.4, .9, .2, 0);
  }
  /** one step back to the start of the same ledge, never further */
  function knocked(o) {
    audio.sfx('slam', { pitch: 1.3, vol: .7 }); G.shake(.5); fx.burst(V(pos.x, pos.y + 1, pos.z), 18, '#ffcf8a', { speed: 5, g: 0 }); hits++; const n = Math.min(Math.round(G.D.maxHp * .07), Math.max(0, H.hp - 1)); H.shield = 0; if (n > 0) G.hurt(n, null, 0); H.inv = 1; H.vel.set(0, 0, 0); H.dashT = H.lungeT = 0;
    let a = o.a0 + .07; const x = angle(pos.x - room.x, pos.z - room.z, o.mid); for (const p of o.pend) if (x > p.a + .14) a = p.a + .15; pos.set(room.x + S1(a) * D, o.h, room.z - C1(a) * D); fx.burst(V(pos.x, pos.y + .8, pos.z), 14, '#bcd2ff', { speed: 3, g: 0 });
  }
  function toll(k = .3, pitch = .55) { ring = { t: 0, a: k }; audio.sfx('bell', { pitch }); }
  function wind() { busy = 1.1; wound++; armGoal += T * .42; H.yaw = Math.atan2(CLOCK.crank.x + room.x - pos.x, CLOCK.crank.z + room.z - pos.z); audio.sfx('clack', { pitch: .5 + wound * .1 }); after(.3, () => audio.sfx('clack', { pitch: .6 + wound * .1 })); after(.6, () => audio.sfx('clack', { pitch: .7 + wound * .1 })); G.shake(.12 * wound); if (wound >= 3) after(.9, () => { if (stage() !== 1) return; S().bell = 2; G.save(); G.refreshQuest(); toll(.12, .8); G.shake(.5); ui.banner('The clock runs', 'Let its wheels carry you up'); }); else G.refreshQuest(); }
  /** at the top: she rings the bell, the piece comes loose, and she goes down with it */
  async function reach() { if (busy > 0) return; busy = 9; toll(.42, .5); G.shake(.8); fx.burst(V(room.x, CLOCK.bell.y, room.z), 40, '#dfe8ff', { speed: 6, g: 0 }); after(.75, () => toll(.42, .5), true); after(1.5, async () => { S().bell = 3; G.save(); G.refreshQuest(); await dark(() => { at = -1; stand(room, 0, 6.8, Math.PI); clean(); fell = { t: 0 }; out = 1; update(.016); }); busy = 0; after(2.2, fight); }, true); }
  function fight() { if (stage() !== 3 || !fightOk(room)) return; G.startBoss('keeper', { x: room.x, z: room.z, r: 9.8, still: true, yaw: Math.atan2(pos.x - room.x, pos.z - room.z) }); const b = G.boss; b.loose = false; b.max = b.hp = Math.round(G.D.atk * 150); b.atk = 17 + S().level * 2.3; b.toll = (k, p) => toll(k, p); ready = 7; after(7.2, () => { if (G.boss === b) say('The rope glows. Ring the bell'); }); }
  function pull() { ready = 17; toll(.4, .6); after(.7, () => toll(.4, .6)); G.shake(.5); H.yaw = Math.atan2(CLOCK.rope.x + room.x - pos.x, CLOCK.rope.z + room.z - pos.z); G.hero.play('cast', .5); fx.decal(room.x, room.z, 11, 4, '#cfdcff', 1); fx.decal(room.x, room.z, 11, 4, '#cfdcff', 1.5); G.boss.rung = 1; }
  function killed(e) { if (e.kind !== 'keeper') return; S().bell = 4; after(1.4, () => toll(.3, .5)); }
  function take() { S().bell = 5; S().pieces.push('bell'); G.save(); G.refreshQuest(); audio.sfx('levelup', { pitch: .9 }); fx.beam(pos, 1.6, 9, '#bcd2ff', 1.6); fx.burst(V(room.x + low.x, low.y, room.z + low.z), 50, '#dfe8ff', { speed: 5, g: 0 }); ui.banner('The last piece of the moon', 'Carry it to the cradle'); }
  function clean() { at = -1; fell = null; safe = 0; busy = 0; wound = 0; out = stage() >= 3 ? 0 : 1; sunk = stage() > 1 ? 1 : 0; }
  const top = WAY[11], topAt = [S1(top.a) * 3.6, -C1(top.a) * 3.6], first = [S1(-2.2) * D, -C1(-2.2) * D];
  return {
    room, clean, killed, get way() { return at >= 0; }, get at() { return at; }, get w() { return w; }, get run() { return run; }, get ready() { return ready; }, get hits() { return hits; }, bob, set at(v) { at = v; },
    /** the view follows the way round; on the last wheel it turns to the bell */
    lead(yaw) { const x = pos.x - room.x, z = pos.z - room.z; if (at === 11) return Math.atan2(x, z); const a = Math.atan2(x, -z), tx = C1(a), tz = S1(a), up = S1(yaw) * tx + C1(yaw) * tz < 0 ? 1 : -1; return Math.atan2(-tx * up, -tz * up) + up * .1; },
    spots: [{ x: CLOCK.crank.x, z: CLOCK.crank.z, r: 2.7, text: 'Wind the clock', when: () => stage() === 1 && at < 0 && busy <= 0 && wound < 3, act: wind }, { x: topAt[0], z: topAt[1], r: 2.3, text: 'Ring the bell', when: () => stage() === 2 && at === 11 && busy <= 0, act: () => { reach(); } },
      { x: CLOCK.rope.x, z: CLOCK.rope.z, r: 2.5, text: 'Ring the bell', when: () => stage() === 3 && G.boss && !G.boss.immune && ready <= 0, act: pull }, { x: low.x, z: low.z, r: 7, text: () => stage() === 4 ? 'Take the piece of the moon' : 'Reach for the piece', when: () => !G.boss && !fell && busy <= 0 && (stage() === 4 || stage() === 3), act: () => stage() === 4 ? take() : fight() }],
    goal(at2) { const s = S(), N = room.name, d = CLOCK.door; return s.bell < 2 ? at2(room, CLOCK.crank.x, CLOCK.crank.z, N, 'The clock stands still. Wind it up', [{ label: 'Turns', n: wound, of: 3 }]) : s.bell === 2 ? at < 0 ? at2(room, ...first, N, 'Take the stair and let the wheels carry you up') : at2(room, ...topAt, N, at === 11 ? 'Ring the bell' : 'Ride the clockwork up to the bell') : s.bell === 3 ? at2(room, low.x, low.z, N, G.boss ? 'Calm the Keeper of Hours. The bell can hold it' : 'Reach for the piece of the moon') : s.bell === 4 ? at2(room, low.x, low.z, N, 'Take the piece of the moon') : at2(room, d.x, d.z, N, 'Carry the piece back to the cradle in the great hall'); },
  };
}
