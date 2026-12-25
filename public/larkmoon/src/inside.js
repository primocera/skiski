// The inside of the castle: the great hall and the tower of books. Both stand far to the side of the castle's land, so nothing of the outside is near them, but
// with a z that belongs to that land: the save, the land under the feet and the building of lands never notice. While the hero is inside, the outside is switched off.
import * as THREE from 'three';
import { REGION, IN, CLIMB, TURN, env, U, W, clamp, lerp, dist2d, smooth, angleDelta } from './shared.js';
import { hallSteps, createCradle, HALL, DOORS, FINDS } from './regions/hall.js';
import { buildTower, TOWER, STEP } from './regions/tower.js';
import { createWater } from './water.js';
import { createBell } from './bell.js';
import { SKILLS } from './data.js';

const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))), S1 = Math.sin, C1 = Math.cos, V = (x, y, z) => new THREE.Vector3(x, y, z);
// where a tower quest stands (save.tower): 0 not seen, 1 light the lamps, 2 climb, 3 the cat Vellum, 4 the piece lies free, 5 the piece was taken
export function createInside(G) {
  const { pos, H, scene, world, ui, audio, fx, cam, after } = G, R = fx.R, S = () => G.S; let hidden = null, old = null, busy = false, cradle = null, tw = null;

  // ---------- the great hall ----------
  const c = HALL.cradle, solid = [[...FINDS.chest, .9], [c.x, c.z, 4.6], [-5.7, -2, .7], [6.8, -5.5, .7], [5.6, 11.5, .9], [8.2, 8.4, .9], [6.5, 9.7, .6], [-8.8, -3.4, .7], [-4.9, c.z + 6.2, .6]]; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) solid.push([s * 12, 24 - i * 10, 3.5]); // [x, z, radius]; the columns stand on wide roots
  // the same hall once the castle stands: slender columns, four long tables, the cradle high overhead
  const upright = [[...FINDS.chest, .9]]; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) upright.push([s * 12, 24 - i * 10, 1.9]); for (const [x, z] of [[6.4, 9], [-6.4, 8], [6.4, -11], [-6.4, -12.5]]) for (let i = -5; i <= 5; i++) upright.push([x, z + i * 1.15, 1.3]);
  const up = () => S().up2 > 0;
  const pushOut = (p, list, r0) => { for (const [a, b, r] of list) { const dx = p.x - a, dz = p.z - b, d = Math.hypot(dx, dz) || 1e-3, m = r + r0; if (d < m) { p.x = a + dx / d * m; p.z = b + dz / d * m; } } };
  const hall = {
    x: 600, z: -520, root: null, eye: [1.6, 4.4, 26.5], at: [-.2, 13.4, -19], name: 'The Great Hall',
    h(x, z) { if (up()) return 0; const r = Math.hypot(x - c.x, z - c.z); let y = 0; for (const q of [9.7, 8.4, 7.1]) y += .637 * (1 - smooth(q - .2, q + .2, r)); return y; },
    confine(p) { for (let n = 0; n < 2; n++) { pushOut(p, up() ? upright : solid, .4); p.x = clamp(p.x, -11.3, 11.3); p.z = clamp(p.z, HALL.z1 + 1.5, HALL.z0 - 1.2); } },
    rock(x, z) { if (Math.abs(x) > 11.6 || z > HALL.z0 - .7 || z < HALL.z1 + .8 || !up() && Math.hypot(x - c.x, z - c.z) < 3) return true; for (let i = 0; i < 8; i++) if (Math.hypot(Math.abs(x) - 12, z - 24 + i * 10) < 2.1) return true; return false; },
    lens(p) { if (up()) pushOut(p, upright.slice(1, 17), .25); else pushOut(p, [[c.x, c.z, 3.05], ...solid.slice(9).map(([a, b]) => [a, b, 2.15])], 0); p.x = clamp(p.x, -11.5, 11.5); p.z = clamp(p.z, HALL.z1 + .9, HALL.z0 - .8); },
    *steps(root) { const g = yield* hallSteps(root, sky, up()); yield; cradle = createCradle(g); S().cradle.forEach((_, i) => cradle.set(i, 1)); root.userData.third(S().cradle.length > 1); root.userData.stone = root.userData.front.material; lidK = S().finds & 8 ? 1 : 0; root.userData.lid.rotation.x = -lidK * 1.8; },
    async make(root) { prep = null; await night(); for (const _ of this.steps(root)); },
    update(dt) { cradle.update(dt, G.time); wakeT -= dt; const l = hall.root.userData.lid, n = S().finds & 8 ? 1 : 0; if (lidK !== n) { lidK = Math.min(1, lidK + dt * 1.6); l.rotation.x = -(1 - (1 - lidK) ** 3) * 1.8; } if (S().roam === 1) for (let i = 0; i < 3; i++) if (!(S().finds & [2, 4, 8][i]) && Math.random() < dt * 3) { const [x, z] = [FINDS.letter(up()), [DOORS[2][0] * 11.4, DOORS[2][1]], FINDS.chest][i]; fx.spark(hall.x + x + R(.4), R(.2, 1.1), hall.z + z + R(.4), 0, R(.2, .5), 0, '#cfdcff', 1.1, 1.3, .16, 0); } },
  };

  let lidK = 0, wakeT = 0;

  // ---------- the tower of books ----------
  const low = TOWER.low, heap = [[8.3, -2.6, 1.9], ...TOWER.lamps.map(([x, z]) => [x, z, .45])]; let way = false, k = 0, bad = 0, firm = -1, clock = 0, told = false, wave = [], start = -1;
  const step = (x, z) => (Math.atan2(x, -z) + 1.62) / .232; // which step of the way lies in this direction, as a broken number
  const stepU = (x, z) => { const u = step(x, z); return u < -7 ? u + 27.08 : u; };
  const topOf = i => i < 0 ? 0 : tw ? tw.treads[Math.min(i, 13)].y + tw.treads[Math.min(i, 13)].dy : STEP(Math.min(i, 13)).y;
  const tower = {
    x: 700, z: -520, root: null, eye: [.7, 3, 10.4], at: [.1, 7.8, -4], name: 'The Tower of Books',
    h(x, z) { if (!way) return 0; const u = clamp(stepU(x, z), -1, 13), i = Math.floor(u), f = smooth(.3, .7, u - i); return lerp(topOf(i), topOf(Math.min(13, i + 1)), f) + S1(f * Math.PI) * .22; },
    confine(p, hero) {
      if (hero && way) { let u = stepU(p.x, p.z); if (u > 18) u = -1; if (u < -.75) { way = false; return; } u = Math.min(u, 13.35); const a = -1.62 + u * .232, d = 8.6 - u * .13, r = clamp(Math.hypot(p.x, p.z), d - .85, d + .8); p.x = S1(a) * r; p.z = -C1(a) * r; return; }
      pushOut(p, S().tower >= 3 && S().tower < 5 ? [...heap, [low.x, low.z, 2.5]] : heap, .4); const r = Math.hypot(p.x, p.z), m = 10.2; if (r > m) { p.x *= m / r; p.z *= m / r; }
      if (hero && S().tower === 2 && tw.treads[0].out > .95) { const q = tw.treads[0]; if (Math.hypot(p.x - q.x, p.z - q.z) < 1) { way = true; k = -.4; firm = -1; bad = 0; const u = clamp(stepU(p.x, p.z), -.5, .4), a = -1.62 + u * .232; p.x = S1(a) * 8.6; p.z = -C1(a) * 8.6; } }
    },
    rock(x, z) { return way && Math.hypot(x, z) > 10.9; }, lens(p) { const r = Math.hypot(p.x, p.z); if (r > 10.8) { p.x *= 10.8 / r; p.z *= 10.8 / r; } },
    async make(root) { tw = buildTower(root); for (let i = 0; i < 3; i++) tw.lamps[i].visible = !!(S().lamps & 1 << i); if (S().tower === 1 && S().lamps === 7) S().tower = 2; if (S().tower === 2) for (const t of tw.treads) { t.out = 1; t.place(); } if (S().tower >= 3) shard(1); tw.shard.visible = tw.glow.visible = S().tower < 5; },
    update: climb,
  };
  /** 0: high up in its iron cradle, 1: down on the ground */
  const shard = f => { const q = TOWER.shard, e = f * f * (3 - 2 * f); tw.shard.position.set(lerp(q.x, low.x, e), lerp(q.y + .2, low.y, e), lerp(q.z, low.z, e)); tw.glow.position.copy(tw.shard.position).z += 1; };
  const say = t => ui.toast(t, 'quest');
  function climb(dt) {
    const s = S(), t = tw.treads; clock += dt; const up = s.tower === 2;
    for (const o of t) { const want = up && clock > start + o.i * .22 ? 1 : up ? o.out : 0; if (o.out !== want) { const was = o.out; o.out = clamp(o.out + Math.sign(want - o.out) * dt * 1.1); if (was < .9 && o.out >= .9) audio.sfx('clack', { pitch: .7 + o.i * .04, vol: .5 }); } }
    // the light runs up between two shelves; a book carries only while it glows
    let a = -1; for (let b = 0; b < t.length; b++) { if (!t[b].firm) continue; const n = b - a - 1, sec = [2, 6, 10, 13].indexOf(b), gap = [.6, .62, .56, .55][sec], hold = [2.3, 1.75, 1.5, 1.4][sec], loop = n * gap + hold + .8, p = (clock + sec * 1.7) % loop; for (let j = 0; j < n; j++) { const o = t[a + 1 + j], q = p - j * gap; o.on = q > 0 && q < hold ? 1 : 0; o.warn = o.on && hold - q < .45; } t[b].on = 1; a = b; }
    const here = way ? clamp(Math.round(k = stepU(pos.x - tower.x, pos.z - tower.z)), -1, 13) : -2;
    for (const o of t) { const lit = o.firm ? .8 : o.on ? (o.warn ? .55 + .45 * S1(clock * 40) : 1.25) : .03; o.lit.value += (lit - o.lit.value) * Math.min(1, dt * 14); const sink = here === o.i && !o.firm && !o.on ? -Math.min(1, bad * bad * 4) : o.firm ? 0 : o.on ? S1(clock * 2 + o.i) * .04 : -.16; o.dy += (sink - o.dy) * Math.min(1, dt * 9); o.place(); if (up && o.on && !o.firm && Math.random() < dt * 5) fx.spark(tower.x + o.x + R(1), o.y + .2, tower.z + o.z + R(.6), 0, R(.4, .9), 0, '#bcd2ff', 1.3, 1.1, .2, 0); }
    if (way && !up) way = false;
    if (way && here >= 0) {
      const o = t[here]; if (o.firm) { if (firm !== here) { firm = here; audio.sfx('chime', { pitch: .7 + here * .03, vol: .4 }); } bad = 0; } else if (o.on) bad = Math.max(0, bad - dt * 3); else if ((bad += dt) > .5) fall();
      if (!told && here > -1) { told = true; say('A book carries you while it glows'); }
    }
    if (wave.length && wave.every(e => e.dead)) { wave = []; if (s.lamps === 7) rise(); else say('One more lamp burns. The light is getting stronger'); }
    if (fell) { fell.t = Math.min(1, fell.t + dt / 2.4); shard(fell.t); if (fell.t >= 1) fell = null; }
    if (s.tower < 5) tw.glow.material.uniforms.uK.value = .2 + S1(clock * 1.1) * .03;
  }
  let fell = null;
  function fall() { bad = 0; audio.sfx('gust', { vol: .6 }); fx.burst(V(pos.x, pos.y + .6, pos.z), 18, '#bcd2ff', { speed: 4, g: 0 }); const i = firm, p = i < 0 ? { x: -7.4, z: 2.2 } : STEP(i); way = i >= 0; H.vel.set(0, 0, 0); H.dashT = H.lungeT = 0; H.inv = .6; pos.set(tower.x + p.x, 0, tower.z + p.z); pos.y = tower.h(p.x, p.z); fx.burst(V(pos.x, pos.y + .8, pos.z), 18, '#bcd2ff', { speed: 3, g: 0 }); }
  const foe = (x, z) => { const e = G.spawn('book', tower.x + x, tower.z + z, S().level); e.moon = false; e.name = 'Restless book'; e.max = e.hp = Math.round(G.D.atk * 4.4); e.atk = 9 + S().level * 1.6; e.aggro = e.noLeash = true; e.seen = 999; e.t = R(.8, 1.8); fx.burst(V(e.p.x, 1.2, e.p.z), 14, '#cfd8f0', { speed: 3 }); return e; };
  function light(i) { S().lamps |= 1 << i; tw.lamps[i].visible = true; G.save(); G.refreshQuest(); audio.sfx('ember', { vol: .5, pitch: 1.3 }); const [x, z] = TOWER.lamps[i], n = S().lamps === 7 ? 4 : i === 0 && S().lamps === 1 ? 2 : 3; fx.burst(V(tower.x + x, 2.1, tower.z + z), 24, '#ffb45c', { speed: 3, up: 2 }); wave = []; const mine = wave; busy2 = 1.2; after(.7, () => { audio.sfx('flutter', {}); if (IN.room !== tower) return; if (S().lamps === 1 << i) say('The books do not like the light'); for (let j = 0; j < n; j++) { const a = Math.atan2(x, z) + Math.PI + (j - (n - 1) / 2) * .9; mine.push(foe(S1(a) * 6.5, C1(a) * 6.5)); } }); }
  let busy2 = 0;
  function rise() { S().tower = 2; start = clock; firm = -1; G.save(); G.refreshQuest(); G.shake(.4); audio.sfx('slam', { pitch: .6, vol: .7 }); ui.banner('The way opens', 'Follow the light up'); }
  async function reach() { // at the top: the piece comes loose and sinks, and she with it
    if (busy) return; busy = true; try { audio.sfx('bell', { pitch: .5 }); G.shake(.7); await ui.dark(true); way = false; S().tower = 3; G.save(); G.refreshQuest(); stand(tower, -.6, 6.4, Math.PI); fell = { t: 0 }; await breathe(); await breathe(); } finally { busy = false; ui.dark(false); } after(2.3, fight);
  }
  function fight() { if (S().tower !== 3 || G.boss || H.dead || IN.room !== tower) return; G.startBoss('warden', { x: tower.x, z: tower.z - 1, r: 9.6, still: true, yaw: Math.atan2(pos.x - tower.x, pos.z - tower.z + 1) }); const b = G.boss; b.loose = false; b.max = b.hp = Math.round(G.D.atk * 125); b.atk = 16 + S().level * 2.2; }
  function killed(e) { wet.killed(e); bell.killed(e); if (e.kind !== 'warden') return; S().tower = 4; }
  function take() { S().tower = 5; S().pieces.push('books'); G.save(); G.refreshQuest(); audio.sfx('levelup', { pitch: .9 }); fx.beam(pos, 1.6, 9, '#bcd2ff', 1.6); fx.burst(V(tower.x + low.x, low.y, tower.z + low.z), 50, '#dfe8ff', { speed: 5, g: 0 }); tw.shard.visible = tw.glow.visible = false; ui.banner('A piece of the moon', 'Carry it to the cradle'); }

  // ---------- the tower of water ----------
  const wet = createWater(G, { pushOut, stand, fightOk: r => !G.boss && !H.dead && IN.room === r, async dark(f) { if (busy) return; busy = true; try { await ui.dark(true); f(); await breathe(); await breathe(); } finally { busy = false; ui.dark(false); } } }), water = wet.room;
  // ---------- the tower of the bell ----------
  const bell = createBell(G, { pushOut, stand, fightOk: wet.fightOk, dark: wet.dark }), belfry = bell.room, rooms = [hall, tower, water, belfry];

  // ---------- going from room to room ----------
  /** the outside goes dark; only the hero and his magic stay */
  function swap(on, more = []) {
    if (on) {
      const keep = new Set([...rooms.map(o => o.root), G.hero.group, G.shell, fx.beacon.parent, ...more]); hidden = scene.children.filter(o => o.visible && !keep.has(o)); for (const o of hidden) o.visible = false;
      old = { bg: scene.background, near: scene.fog.near, far: scene.fog.far, exp: world.exposure() }; scene.background = new THREE.Color('#0a0e1a'); scene.fog.near = 1e5; scene.fog.far = 2e5; world.exposure(1.15);
    } else if (hidden) { for (const o of hidden) o.visible = true; hidden = null; scene.background = old.bg; scene.fog.near = old.near; scene.fog.far = old.far; world.exposure(old.exp); }
    IN.on = on;
  }
  IN.h = (x, z) => IN.room.h(x - IN.room.x, z - IN.room.z);
  const q0 = { x: 0, z: 0 }; IN.confine = (x, z, out, hero) => { const r = IN.room; q0.x = x - r.x; q0.z = z - r.z; r.confine(q0, hero); out.x = r.x + q0.x; out.z = r.z + q0.z; return out; };
  IN.rock = (x, z) => IN.room.rock(x - IN.room.x, z - IN.room.z);
  IN.eye = v => { const r = IN.room; q0.x = v.x - r.x; q0.z = v.z - r.z; r.lens(q0); const x = r.x + q0.x, z = r.z + q0.z; if (r !== hall) v.y = Math.min(v.y + Math.hypot(v.x - x, v.z - z) * (G.boss ? .62 : r === water ? .36 : .12), r.top || 40); v.x = x; v.z = z; }; // the wall is in the way: the eye goes up instead of closer
  /** on the way up the view follows it, a little from the inside */
  IN.lead = yaw => { if (IN.room === belfry) return bell.lead(yaw); if (IN.room !== tower || !way) return null; const a = -1.62 + k * .232, tx = C1(a), tz = S1(a), up = S1(yaw) * tx + C1(yaw) * tz < 0 ? 1 : -1; return Math.atan2(-tx * up, -tz * up) + up * .1; };
  function stand(r, x, z, yaw) { pos.set(r.x + x, 0, r.z + z); pos.y = r.h(x, z); H.vel.set(0, 0, 0); H.lungeT = H.dashT = 0; H.yaw = yaw; G.hero.group.rotation.y = yaw; cam.yaw = yaw - Math.PI; cam.k = 1; cam.pitch = cam.base = .12; cam.high = 0; cam.look.set(pos.x, pos.y + 1.4, pos.z); U.uPlayer.value.copy(pos); }
  function clean() { G.endBoss(); for (const e of [...G.foes]) if (e.kind === 'book') G.removeFoe(e); wave = []; way = false; fell = null; if (tw && S().tower >= 3) shard(1); if (wet.w) wet.clean(); if (bell.w) bell.clean(); }
  async function go(r, x, z, yaw, show) {
    if (busy) return; busy = true;
    try {
      await ui.dark(true); const first = !r.root; if (r === hall && !S().roam) S().roam = 1; if (first) { r.root = new THREE.Group(); r.root.position.set(r.x, 0, r.z); r.root.visible = false; await r.make(r.root); scene.add(r.root); } if (IN.on) clean();
      CLIMB.on = false; IN.room = r; if (up() && r === hall) S().up2 = 2; if (!IN.on) swap(true); for (const o of rooms) if (o.root) o.root.visible = o === r; stand(r, x, z, yaw); S().hall = rooms.indexOf(r) + 1; S().door = 1; G.save(); G.refreshQuest(); G.nightIn(); r.update(.016);
      if (first) await Promise.race([Promise.all([r.root, G.hero.group].map(o => world.compile(o))), new Promise(q => setTimeout(q, 4000))]); await breathe(); await breathe(); cam.show = show ? 1 : 0;
    } finally { busy = false; ui.dark(false); }
    if (show) ui.banner(r.name, r === hall ? up() ? 'The right way up' : 'Mind your head' : r === belfry ? 'Nothing ticks' : r === tower ? 'Something rustles' : 'Somebody walks above you');
  }
  const [bs, bz] = DOORS[0], enter = () => S().hall === 2 ? toTower() : S().hall === 3 ? toWater() : S().hall === 4 ? toBell() : go(hall, 0, 17.5, Math.PI, true);
  const toTower = () => { if (!S().tower) S().tower = 1; return go(tower, -1.6, 7.2, Math.PI + .2, true); }, toWater = () => { if (!S().water) S().water = 1; return go(water, -1.6, 7.6, Math.PI + .2, true); }, toBell = () => { if (!S().bell) S().bell = 1; return go(belfry, -1.6, 7.6, Math.PI + .2, true); }, toHall = () => { const [s, z] = DOORS[IN.room === belfry ? 2 : IN.room === water ? 1 : 0]; return go(hall, s * (up() ? 9.2 : 6.4), z, -s * Math.PI / 2, false); };
  /** back to the outside, wherever the hero is put then */
  function out() { G.gate?.set(0); clean(); for (const o of rooms) if (o.root) o.root.visible = false; swap(false); S().hall = 0; }
  async function leave() {
    if (busy || !IN.on) return; busy = true;
    try { await ui.dark(true); out(); const d = W('hang').door; CLIMB.on = true; stand({ x: d.x, z: d.z, h: () => 46 }, 0, 3.2, 0); cam.yaw = 0; G.save(); G.refreshQuest(); for (let i = 0; i < 3; i++) await breathe(); } finally { busy = false; ui.dark(false); }
  }
  /** after a lost fight: up again just inside the door of the same room */
  function back() { clean(); if (IN.room !== hall) stand(IN.room, -1.6, 7.6, Math.PI + .2); else stand(hall, 0, 17.5, Math.PI); }

  // ---------- the hall is made ready while she climbs, a little in every picture ----------
  let sky = null, skyWait = null, prep = null, ready = false;
  const night = () => skyWait ||= new THREE.TextureLoader().loadAsync(new URL('../img/pano_night.jpg', import.meta.url).href).catch(() => new THREE.Texture()).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.center.set(.5, .5); t.rotation = Math.PI; sky = t; });
  const what = () => ({ root: hall.root, rest: [G.shell, fx.beacon.parent], moved: [G.hero.group, ...G.gate?.leaves || []], shift: G.gate ? V(hall.x - G.gate.x, -G.gate.y, hall.z + HALL.z0 - G.gate.z) : V(0, 0, 0) });
  function* prepare() { night(); while (H.combat > 0) yield 1; while (!sky) yield 1; if (!hall.root) { const r = new THREE.Group(); r.position.set(hall.x, 0, hall.z); r.visible = false; yield* hall.steps(r); scene.add(r); hall.root = r; } yield 1; yield* G.post.through.warm({ ...what(), extra: [...G.gate?.extra || [], new THREE.Mesh(hall.root.userData.front.geometry, veil)] }); ready = true; }

  // ---------- through the great doors ----------
  // One movement: she pushes the leaves open, walks in, and the camera follows her through and looks up into the hall. All places count from the threshold (x, y, z; inside is -z), so they are the same before and after it.
  const LONG = { hold: .5, end: 6.3, push: .3, open: [.55, 2.9], out: [4.6, 6.2], hero: [[-.9, 1.15], [.9, 1.1], [1.6, .7], [2.4, -.8], [3.3, -3.4], [5, -8.5], [5.7, -9.9], [6.3, -10.3]],
    eye: [[-.9, .5, 2, 5.6], [.9, .45, 1.9, 5], [2, .3, 1.95, 3.4], [2.9, .12, 2.1, 1], [3.4, .1, 2.3, -.5], [4.5, .9, 3.7, -2.9], [6.3, .8, 3.9, -4.6]], at: [[-.9, 0, 2, -3], [.9, 0, 2.05, -4], [2, 0, 2.4, -8], [2.9, 0, 3.6, -14], [3.4, 0, 5, -20], [4.5, -.1, 9.5, -34], [6.3, 0, 5.5, -32]] };
  const SHORT = { hold: .12, end: 2.7, push: 0, open: [.1, 1.05], out: [1.2, 2.6], hero: [[-.5, 1.15], [.3, 1], [.8, -.1], [1.3, -1.9], [2.2, -5.2], [2.7, -6.2]],
    eye: [[-.5, .4, 2, 4.8], [.3, .3, 1.95, 4], [.8, .2, 2, 2.4], [1.25, .1, 2.2, .1], [1.7, .1, 2.5, -1.4], [2.7, .1, 2.9, -2.6]], at: [[-.5, 0, 2, -4], [.3, 0, 2.1, -6], [.8, 0, 2.3, -9], [1.25, 0, 2.6, -14], [1.7, 0, 3, -18], [2.7, 0, 3, -20]] };
  /** a soft line through keys [t, a, b, ...] */
  const along = (keys, t, n) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], q = clamp((t - a[0]) / h), m = j => { const l = keys[Math.max(0, j - 1)], r = keys[Math.min(keys.length - 1, j + 1)]; return j === 0 || j === keys.length - 1 ? 0 : (r[n] - l[n]) / (r[0] - l[0]); }, q2 = q * q, q3 = q2 * q; return a[n] * (2 * q3 - 3 * q2 + 1) + b[n] * (3 * q2 - 2 * q3) + h * (m(i) * (q3 - 2 * q2 + q) + m(i + 1) * (q3 - q2)); };
  const still = on => hall.root.traverse(o => { if (o.isLight && o.shadow) o.shadow.autoUpdate = !on; }); // seen from outside the shadows in the hall do not move
  let P = null, dusk = 0; const veil = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function door() {
    const g = G.gate; if (busy || P || !g) return; if (S().hall > 1) return enter(); busy = g.busy = true; const K = S().door ? SHORT : LONG, ui_ = document.getElementById('ui'), skip = () => { if (P && P.age > .4) P.fast = true; };
    H.lungeT = H.dashT = H.busy = 0; H.vel.set(0, 0, 0); return new Promise(done => { P = { K, g, t: K.eye[0][0], age: 0, rate: 1, from: pos.clone(), o: V(g.x, g.y, g.z), film: { pos: V(0, 0, 0), at: V(0, 0, 0), k: 0 }, w: null, exp: world.exposure(), done, skip, ui: ui_ }; ui_.classList.add('talking'); addEventListener('pointerdown', skip); addEventListener('keydown', skip); H.auto = { p: pos.clone(), v: 0, yaw: Math.PI }; cam.film = P.film; });
  }
  function pass(dt) {
    const p = P, { K, g, o, film } = p; p.age += dt; p.rate += ((p.fast ? 4 : 1) - p.rate) * Math.min(1, dt * 8); if (ready && !p.w) { p.w = what(); hall.root.userData.front.material = veil; G.post.through.on = p.w; still(true); }
    const t0 = p.t; p.t = Math.min(p.t + dt * p.rate, ready ? 99 : K.hold); const t = p.t, on = n => t0 < n && t >= n;
    const k = smooth(K.eye[0][0], 0, t), z = along(K.hero, t, 1), q = H.auto.p, x0 = q.x, z0 = q.z; q.set(lerp(p.from.x - g.x, 0, k) + o.x, o.y, (t < 0 ? lerp(p.from.z - g.z, along(K.hero, 0, 1), k) : z) + o.z); const dx = q.x - x0, dz = q.z - z0; H.auto.v = Math.min(7, Math.hypot(dx, dz) / Math.max(dt, .001)) * .5 + H.auto.v * .5; H.auto.yaw = t < -.12 && Math.hypot(dx, dz) > .02 ? Math.atan2(dx, dz) : Math.PI; if (H.auto.v < .7) H.yaw += angleDelta(H.yaw, H.auto.yaw) * (1 - Math.exp(-12 * dt));
    if (on(K.push)) { G.hero.play('push', K === LONG ? 2.1 : 1); audio.sfx('clack', { pitch: .45, vol: .8 }); }
    if (on(K.open[0])) { audio.sfx('slam', { pitch: .55, vol: K === LONG ? .8 : .4 }); audio.sfx('dash', { pitch: .3, vol: .6 }); G.shake(K === LONG ? .3 : .12); }
    if (K === LONG && on(1.3)) audio.sfx('dash', { pitch: .24, vol: .7 }); if (K === LONG && on(2.75)) { audio.sfx('slam', { pitch: .42, vol: .5 }); G.shake(.16); } if (K === LONG && on(3.6)) audio.sfx('chime', { pitch: .5, vol: .5 }); if (K === LONG && on(4)) ui.banner(hall.name, up() ? 'The right way up' : 'Mind your head');
    const a = smooth(...K.open, t) ** 1.15 * 1.82, e = n => along(K.eye, t, n), l = n => along(K.at, t, n), cz = e(3), light = smooth(0, .5, a) * (1 - smooth(2.6, .6, cz)); film.pos.set(o.x + e(1), o.y + e(2), o.z + cz); film.at.set(o.x + l(1), o.y + l(2), o.z + l(3)); film.k = k * (1 - smooth(...K.out, t));
    { const d = hall.root?.userData.day, n = U.uNight.value; if (d) { d.color.set(n > .5 ? '#a9bcf0' : '#e2e4b4'); d.intensity = p.in ? d.intensity * (1 - Math.min(1, dt * 1.6)) : lerp(5, 2.5, n); } }
    if (!p.in) { g.set(a, light, !!p.w && a > .002); dusk = smooth(3.4, .5, cz); world.exposure(lerp(p.exp, 1.15, dusk)); if (p.w) hall.update(dt); if (a > .01 && a < 1.7) for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const w = R(1.9); fx.spark(g.x + w, g.y + 4.5, g.z + R(.1, .5), R(.3), R(-.9, -.2), R(.2, .8), i ? '#c9cede' : '#aeb9d8', .22, 1.7, .07, .34); } if (cz < .35 && p.w) cross(p); }
    else for (const m of g.leaves) m.rotation.y = -m.s * a;
    if (t >= K.end) finish(p);
  }
  /** the eye is in the doorway, which fills the picture: from here on the hall itself is drawn, from the same place */
  function cross(p) {
    const { shift, moved } = p.w; still(false); G.post.through.end(); p.in = true; dusk = 0; world.exposure(p.exp); CLIMB.on = false; IN.room = hall; if (up()) S().up2 = 2; swap(true, p.g.leaves); for (const r of rooms) if (r.root) r.root.visible = r === hall; for (const m of moved) if (m !== G.hero.group) m.position.add(shift);
    pos.add(shift); H.auto.p.add(shift); G.hero.group.position.copy(pos); G.hero.shift(shift); p.o.add(shift); p.film.pos.add(shift); p.film.at.add(shift); cam.look.add(shift); cam.yaw = 0; cam.pitch = cam.base = .12; cam.high = 0; cam.k = 1; cam.show = 0; U.uPlayer.value.copy(pos); G.nightIn(); if (!S().door && !S().roam) S().roam = 1; S().hall = 1; S().door = 1; G.save(); G.refreshQuest();
  }
  function finish(p) {
    for (const m of p.g.leaves) { m.position.sub(p.w.shift); m.visible = false; } hidden.push(...p.g.leaves); p.g.set(0); hall.root.userData.front.material = hall.root.userData.stone; hall.root.userData.day.intensity = 0; cam.film = null; H.auto = null; H.yaw = Math.PI; removeEventListener('pointerdown', p.skip); removeEventListener('keydown', p.skip); p.ui.classList.remove('talking'); P = null; busy = p.g.busy = false; G.save(); p.done();
  }
  function before(dt) { // begins behind the title, or as soon as the Dragon has been beaten
    if (P) pass(dt); if (ready || IN.on || busy && !P || !G.gate || G.boss || REGION.id !== 'hang' || !(S().kills.moondragon > 0)) return; const t = performance.now(); prep ||= prepare(); do { const s0 = performance.now(), r = prep.next(); if (globalThis.SLOW) SLOW.push(Math.round(performance.now() - s0) + ' ' + G.post.through.at); if (r.done) prep = null; if (r.done || r.value) break; } while (performance.now() - t < 3);
  }

  // ---------- things to touch, and the goal ----------
  const talk = lines => ui.dialogue({ who: 'Moon Dragon', role: 'Far above', lines });
  const look = () => { if (S().roam === 1) after(.1, () => { S().roam = 2; G.refreshQuest(); }, true); const n = S().cradle.length; return talk(n > 2 ? ['Look up. The moon sleeps in its cradle again, and the floor is a floor.', 'You did that, little one.'] : n > 1 ? ['Two pieces. Listen, the hall has begun to hum.', 'The third door has opened, the far one on the left. The last piece hangs up there, in the bell.'] : n ? ['One piece is back, and the hall remembers its light.', S().tower === 5 ? 'The second lies in the tower of water, on the right as you come in. Watch your own reflection there.' : 'The other open door leads to the tower of books. A piece lies there too.'] : ['The moon used to sleep in this cradle. When the castle turned over, it fell out and broke.', 'Three pieces are missing, one for each hollow in the step. Two towers stand open: the books on the left as you come in, the water on the right.']); };
  function set() {
    const s = S(), i = s.cradle.length; s.roam = 2; wakeT = 3.2; s.cradle.push(s.pieces.shift()); cradle.set(i); const p = cradle.at(i), at = V(hall.x + p.x, p.y + .4, hall.z + p.z); audio.sfx('bell', { pitch: .7 }); fx.burst(at, 50, '#cfe0ff', { speed: 4, up: 4, g: 0 }); fx.beam(at, 1, 14, '#bcd2ff', 2.4); G.shake(.3); after(1.1, () => audio.sfx('chime', { pitch: .8 }));
    const gift = !s.gifts.includes('echo') ? 'echo' : !s.gifts.includes('echo2') ? 'echo2' : ''; if (gift) { s.gifts.push(gift); after(2.2, () => { G.refreshSkills(); const q = SKILLS.find(x => x.gift === 'echo'); if (gift === 'echo') { ui.banner('New power', q.name); ui.toast(q.desc, 'quest'); } else { ui.banner('Moon echo grows', 'Two twins now'); ui.toast('Moon echo calls two twins, one at each shoulder', 'quest'); } audio.sfx('levelup'); fx.beam(pos, 1.8, 12, '#dfe6ff', 1.6); }, true); } else { s.coins += 200; after(2.2, () => ui.toast('200 coins', 'loot'), true); }
    root3(); G.save(); G.refreshQuest(); if (s.cradle.length > 2) { audio.sfx('slam', { pitch: .5, vol: .6 }); G.shake(.5); ui.banner('The moon is home', 'The castle holds its breath'); }
  }
  const root3 = () => hall.root?.userData.third(S().cradle.length > 1), wait = t => new Promise(r => after(t, r, true));
  /** All three pieces are home, and she has woken it: the castle lifts, turns over in the sky and comes down on its feet. She sees it from the road; from now on it stays like that */
  async function turnOver() {
    const s = S(); busy = true; s.door = 1; G.save(); const root = document.getElementById('ui'), film = { pos: V(0, 0, 0), at: V(0, 0, 0), k: 1 }, d = W('hang').door, a0 = V(d.x + 5, 5.5, d.z + 146), a1 = V(d.x - 5, 20, d.z + 158);
    try {
      audio.sfx('bell', { pitch: .5 }); await wait(.8); audio.sfx('slam', { pitch: .5 }); G.shake(1); ui.banner('The whole castle hums', 'It remembers which way is up'); await wait(1); audio.sfx('slam', { pitch: .6 }); G.shake(1); await wait(1); await ui.dark(true);
      out(); s.up2 = 1; G.save(); prep = null; ready = false; for (const o of [hall]) { o.root.removeFromParent(); o.root.traverse(m => { m.geometry?.dispose(); if (m.material) { m.material.map?.dispose(); m.material.dispose(); } m.shadow?.dispose(); }); o.root = null; skyWait = sky = null; } cradle = null; G.place(d.x + 1.5, d.z + 117); H.vel.set(0, 0, 0); env.clock = .9; root.classList.add('talking'); cam_(film, a0, a1, 0); G.cam.film = film; for (let i = 0; i < 30; i++) await breathe();
    } finally { ui.dark(false); }
    try { await new Promise(done => { let t = -1.2, last = performance.now(), beat = 0, stage = 0; const D = 13, f = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const q = clamp(t / D), e = q * q * q * (q * (q * 6 - 15) + 10); cam_(film, a0, a1, clamp((t + 1.2) / (D + 2))); TURN.set(q >= 1 ? 1 : t <= 0 ? 0 : clamp(e, .0001, .9999), S1(clamp((t - .2) / (D - .4)) * Math.PI) ** .8 * 34, t > D - 1.6 ? smooth(D - 1.6, D, t) : 1 - smooth(0, 1.1, t) * .9);
        if (t > 0 && !stage) { stage = 1; audio.sfx('slam', { pitch: .5 }); audio.sfx('clack', { pitch: .5 }); G.shake(.9); } if (t > 0 && t < D && (beat -= dt) < 0) { beat = 1.15; audio.sfx('dash', { pitch: .28, vol: .5 }); G.shake(.12); } if (t > D * .5 && stage === 1) { stage = 2; audio.sfx('chime', { pitch: .5 }); } if (q >= 1 && stage === 2) { stage = 3; audio.sfx('slam', { pitch: .45 }); G.shake(1); audio.sfx('bell', { pitch: .5 }); after(1, () => audio.sfx('bell', { pitch: .6 }), true); after(2, () => audio.sfx('bell', { pitch: .5 }), true); ui.banner('The castle stands', 'A small city in the sky, as it once was'); }
        if (t < D + 3) return requestAnimationFrame(f); done(); }; requestAnimationFrame(f); });
      await new Promise(done => { let k = 0, last = performance.now(); const f = now => { k += Math.min(.05, (now - last) / 1000) / 2.2; last = now; film.k = 1 - smooth(0, 1, k); if (k < 1) return requestAnimationFrame(f); done(); }; requestAnimationFrame(f); });
    } finally { TURN.set(1); G.cam.film = null; root.classList.remove('talking'); busy = false; G.save(); G.refreshQuest(); }
  }
  const cam_ = (f, a, b, k) => { f.pos.lerpVectors(a, b, k); f.at.set(W('hang').door.x, lerp(46, 58, smooth(0, .8, k)), W('hang').door.z - 10); };
  // small things to find in the hall
  const toWake = () => S().cradle.length > 2 && !up(), found = n => { S().finds |= n; G.save(); };
  function listen() { found(4); audio.sfx('bell', { pitch: .42, vol: .22 }); ui.toast('Behind it something heavy hangs very still. Two pieces might wake it', 'quest'); }
  async function view() { // the eye goes to the great round window, stays a while and comes back
    found(1); const film = { pos: V(hall.x, 17, hall.z - 33), at: V(hall.x, 18.6, hall.z - 70), k: 0 }, land = hall.root.getObjectByName('outside').parent.children.find(o => o.name === 'outside' && o.position.z < HALL.z1), root = document.getElementById('ui'); let t = 0, last = performance.now(), told = false, fast = 1; const skip = () => { if (t > .4) fast = 4; }; root.classList.add('talking'); addEventListener('pointerdown', skip); cam.film = film;
    await new Promise(done => { const f = now => { t += Math.min(.05, (now - last) / 1000) * fast; last = now; film.k = smooth(0, 1.5, t) * (1 - smooth(4.6, 6, t)); film.pos.y = 17 + t * .12; land.scale.setScalar(1 + .5 * film.k); if (!told && t > 1.3) { told = true; ui.toast(up() ? 'The land lies far below, small and quiet' : 'The whole land hangs overhead, small and quiet', 'quest'); } if (t < 6) return requestAnimationFrame(f); done(); }; requestAnimationFrame(f); });
    cam.film = null; removeEventListener('pointerdown', skip); root.classList.remove('talking');
  }
  function open() { found(8); audio.sfx('chest'); const [x, z] = FINDS.chest; fx.burst(V(hall.x + x, .8, hall.z + z), 26, '#dfe4f4', { speed: 2.4, up: 2, g: -1 }); S().coins += 80; S().hpPots++; S().mpPots++; ui.toast('80 coins, 1 red, 1 blue', 'loot'); G.save(); }
  const finds = [{ get x() { return FINDS.letter(up())[0]; }, get z() { return FINDS.letter(up())[1]; }, r: 2.3, text: 'Read the old letter', act: () => { found(2); return ui.dialogue({ who: 'An old letter', role: 'Half of it is gone', lines: ['Supper at moonrise. If the floor should lean, hold on to your soup.'] }); } }, { x: FINDS.window[0], z: FINDS.window[1], r: 4.5, text: 'Look out of the window', act: view }, { x: FINDS.chest[0], z: FINDS.chest[1], r: 2.6, text: 'Open the chest', when: () => !(S().finds & 8), act: open }];
  const spots = { hall: [{ x: c.x, z: c.z + 10.4, r: 4.2, when: () => wakeT <= 0, text: () => S().pieces.length ? 'Set the piece in the cradle' : toWake() ? 'Wake the castle' : up() ? 'Look up at the cradle' : 'Look at the cradle', act: () => S().pieces.length ? set() : toWake() ? turnOver() : look() }, { x: 0, z: HALL.z0, r: 6, text: 'Go outside', act: leave }, ...finds, ...DOORS.map(([s, z, open]) => ({ x: s * 10.6, z, r: 3.6, text: !open ? () => S().cradle.length > 1 ? 'Enter the tower of the bell' : 'Listen at the door' : s < 0 ? 'Enter the tower of books' : 'Enter the tower of water', act: open ? (s < 0 ? toTower : toWater) : () => S().cradle.length > 1 ? toBell() : listen() }))],
    bell: [{ x: TOWER.door.x, z: TOWER.door.z, r: 2.4, text: 'Back to the great hall', when: () => !G.boss && !bell.way, act: () => toHall() }, ...bell.spots],
    water: [{ x: TOWER.door.x, z: TOWER.door.z, r: 2.4, text: 'Back to the great hall', when: () => !G.boss, act: () => toHall() }, ...wet.spots],
    tower: [{ x: TOWER.door.x, z: TOWER.door.z, r: 2.4, text: 'Back to the great hall', when: () => !G.boss && !way, act: () => toHall() }, ...TOWER.lamps.map(([x, z], i) => ({ x, z, r: 2.4, text: 'Light the lamp', when: () => S().tower === 1 && busy2 <= 0 && !(S().lamps & 1 << i) && !wave.some(e => !e.dead), act: () => light(i) })),
      { x: STEP(13).x, z: STEP(13).z, r: 1.7, text: 'Reach for the piece', when: () => S().tower === 2 && way && k > 12.3, act: reach }, { x: low.x, z: low.z, r: 7, text: () => S().tower === 4 ? 'Take the piece of the moon' : 'Reach for the piece', when: () => !G.boss && !fell && (S().tower === 4 || S().tower === 3), act: () => S().tower === 4 ? take() : fight() }] };
  const goalAt = (r, x, z, title, text, progress = []) => ({ title, x: r.x + x, z: r.z + z, text, progress });
  return {
    enter, door, before, get dusk() { return dusk; }, get ready() { return ready; }, get passing() { return P; }, leave, out, back, killed, get busy() { return busy; }, get way() { return IN.room === belfry ? bell.way : way; }, get tw() { return tw; }, get step() { return k; }, get firm() { return firm; }, wet, bell, toWater, toTower, toBell, toHall, turnOver,
    hot() { let b = null, bd = 99; if (!busy) for (const s of IN.room === hall ? spots.hall : IN.room === water ? spots.water : IN.room === belfry ? spots.bell : spots.tower) { const d = dist2d(pos.x, pos.z, IN.room.x + s.x, IN.room.z + s.z); if (d < s.r && d < bd && (!s.when || s.when())) { b = s; bd = d; } } return b && { text: typeof b.text === 'function' ? b.text() : b.text, act: b.act }; },
    goal() {
      const s = S(), T = 'The Tower of Books', cr = [c.x, c.z + 10.4], d = TOWER.door;
      if (IN.room === hall) { const L = 'The Upside-down Castle', n = s.cradle.length, p = [{ label: 'Pieces of the moon', n, of: 3 }]; return s.roam === 1 && !s.tower && !s.water && !n && !s.pieces.length ? goalAt(hall, ...cr, L, 'Look around the hall') : s.pieces.length ? goalAt(hall, ...cr, L, 'Set the piece in the cradle', p) : toWake() ? goalAt(hall, ...cr, L, 'The moon is home. When you are ready, wake the castle at the cradle', p) : n > 2 ? goalAt(hall, 0, HALL.z0, 'The Castle', 'The castle stands, and the moon is home', p) : n > 1 ? goalAt(hall, DOORS[2][0] * 10.6, DOORS[2][1], L, 'The last piece hangs in the tower of the bell. Its door has opened', p) : s.tower < 5 ? goalAt(hall, bs * 10.6, bz, L, 'A piece of the moon lies in the tower of books. Its door is open', p) : goalAt(hall, DOORS[1][0] * 10.6, DOORS[1][1], L, 'The next piece lies in the tower of water. Its door is open', p); }
      if (IN.room === water) return wet.goal(goalAt); if (IN.room === belfry) return bell.goal(goalAt);
      if (s.tower === 1) { const i = [0, 1, 2].find(i => !(s.lamps & 1 << i)) ?? 0, n = [0, 1, 2].filter(i => s.lamps & 1 << i).length; return goalAt(tower, ...TOWER.lamps[i], T, wave.some(e => !e.dead) ? 'Calm the restless books' : 'Light the three lamps', [{ label: 'Lamps', n, of: 3 }]); }
      if (s.tower === 2) return way ? goalAt(tower, STEP(13).x, STEP(13).z, T, 'Wait on a shelf, then follow the light over the books') : goalAt(tower, STEP(0).x, STEP(0).z, T, 'Step onto the great books and follow the light up');
      return s.tower === 3 ? goalAt(tower, low.x, low.z, T, G.boss ? 'Calm Madam Vellum' : 'Reach for the piece of the moon') : s.tower === 4 ? goalAt(tower, low.x, low.z, T, 'Take the piece of the moon') : goalAt(tower, d.x, d.z, T, 'Carry the piece back to the cradle in the great hall');
    },
    update(dt) { busy2 -= dt; IN.room.update(dt); },
  };
}
