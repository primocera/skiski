// The whole adventure: hero, story, fishing, food, travel. Foes, boss and ground warnings live in game/.
import { createBehind } from './areas/behind.js';
import * as THREE from 'three';
import { WEAPONS, SKILLS, PARRY, DODGE, FOES, ITEMS, DISHES, MUSH, BUFFS, CHESTS, ECHESTS, DCHESTS, HCHESTS, CHESTS2, MATS, MAT, CH2, NAMES2, STORY, TALK, cook, DEG } from './data.js';
import { createTells } from './game/tells.js';
import { createFoes } from './game/foes.js';
import { createBoss } from './game/boss.js';
import { createShop } from './game/shop.js';
import { createArrows } from './game/arrows.js';
import { createSkaldra } from './game/skaldra.js';
import { createOmen } from './game/omen.js';
import { createGuardian } from './game/guardians.js';
import { PASS, BESIDE } from './lands.js';

const KEY = 'emberwake1', clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a);
const fresh = () => ({ v: 1, f: {}, kills: { imp: 0, husk: 0, archer: 0, brute: 0 }, beacons: [false, false, false], spear: false, bow: false, weapon: 'sword', maxHp: 100, hp: 100, flask: 3, maxFlask: 3, bag: { herb: 1 }, food: {}, known: {}, slot: 'flask', embers: 0, wishes: 0, chests: [], hare: false, won: false, hardWon: false, pos: null, rest: null, time: 0, sound: true, music: true });

export function createGame(X) {
  const { scene, camera, world, sprites, fx, audio, ui, post, mobile, lands } = X, V = new THREE.Vector3(), V2 = new THREE.Vector3();
  let S = load() || fresh(), spots = lands.of('').spots, east = false, land = ''; const first = (S.region === 'east' || S.region !== 'sea' && lands.of(S.region)) ? S.region || '' : ''; lands.go('');
  const G = { ...X, S, T: 0, once: {}, calm: false, size: { w: 1, h: 1 }, started: false, paused: false };
  const H = G.H = { p: new THREE.Vector3(), vx: 0, vz: 0, kx: 0, kz: 0, dx: 0, dz: 1, r: .35, st: 'free', t: 0, step: 0, hp: S.hp, en: 30, inv: 0, cool: 0, parryCool: 0, buffs: {}, mount: false, pend: null, chain: 0 };
  const hero = sprites.hero, inp = { mx: 0, mz: 0, keys: new Set(), stick: { x: 0, z: 0 }, atk: false, act: false, buf: null, aim: null };
  G.tells = createTells(scene, world); G.foes = createFoes(G); G.boss = createBoss(G); G.foes.list.forEach(G.foes.wrap);
  const spawn0 = G.foes.spawn; G.foes.spawn = (...a) => G.foes.wrap(spawn0(...a));
  G.save = save; G.arrows = createArrows(G); G.shop = createShop(G);
  const { foes, tells } = G, warden = G.boss; let boss = warden; // whoever is fighting right now
  G.setBoss = b => { boss = G.boss = b || warden; }; const guards = G.guards = ['rootback', 'gravewarden'].map(k => createGuardian(G, k)), skaldra = createSkaldra(G); guards.push(skaldra); const omen = G.omen = createOmen(G, () => CH2[land] && land !== 'sea' && land !== 'peaks' && !S.guards?.skaldra && G.started && !cine && !cross && !G.calm && !G.fight && H.st !== 'dead');
  G.guardDead = (b, D) => { const n = S.guards[b.id] = (S.guards[b.id] || 0) + 1; setTimeoutG(() => { ui.banner(D.title, D.rest); audio.sfx('treasure'); for (let i = 0; i < 8; i++) addPick('ember', b.p.x, b.p.z, { pop: 1, n: Math.ceil(D.embers / 8 * (n > 1 ? .5 : 1)) }); setTimeoutG(G.smile, 1.5); if (n === 1) { S.maxHp += 15; H.hp = S.maxHp; setTimeoutG(() => ui.toast(D.win, 'heart'), 3); } save(true); }, 2.2); };

  // ---------- small helpers ----------
  let hop = 0, hopV = 0, stop = 0, slowT = 0, slowK = 1, shake = 0, nudge = new THREE.Vector2(), hold = 0, scenePan = null, saveT = 0, areaId = '', areaT = 0;
  G.shake = a => { shake = Math.max(shake, a); }; G.slow = (k, t) => { slowK = k; slowT = t; }; G.stop = t => { stop = Math.max(stop, t); };
  G.smile = () => { if (H.st === 'free') H.smile = 1.6; }; // when all is quiet, after a won fight, over a good meal
  G.pan = p => clamp((p.x - H.p.x) / 9, -1, 1);
  G.targets = () => { const l = []; for (const f of foes.list) if (f.st !== 'die') l.push(G.foes.wrap(f)); if (boss.on && boss.st === 'fight') l.push(boss); return l; };
  G.noticed = f => { if (f.kind === 'imp' && !G.once.imp) { G.once.imp = 1; } };
  const at = (s, y = 0) => V.set(s.x, world.heightAt(s.x, s.z) + y, s.z);
  const dist = s => Math.hypot(H.p.x - s.x, H.p.z - s.z);
  function save(now) { if (boss.on && !now) return; S.hp = H.hp; if (H.st !== 'dead' && H.st !== 'climb' && !boss.on) S.pos = (land === 'fog' || land === 'hills' || land === 'sea') && world.safe(H.p.x, H.p.z) || (land === 'sea' ? null : [H.p.x, H.p.z]); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? Object.assign(fresh(), s) : null; } catch { return null; } }
  // The land in the east has its own chests and its own small goal. One walks there through the gorge on the right side of the lake.
  S.east ||= []; S.deep ||= []; S.wheels ||= []; S.hill ||= []; S.fog ||= []; S.guards ||= {}; S.c2 ||= {}; S.mats ||= []; for (const k of ['wood', 'high', 'lake', 'peaks']) S.c2[k] ||= { chests: [], fires: [] }; let opened = S.chests; const SIGN = { '': { x: 22.6, z: 1.6 }, east: { x: -33.2, z: 13.9 } }, WAY = { x: -40, z: 11.6 };
  const EAST = { id: 'east', text: 'Look for the chests of the Millrace', n: 5, count: () => opened.length, at: 'echest' }, HOME = { id: 'home', text: 'Explore, or take the western path home', at: 'home' };
  const FOUR = { id: 'four', text: 'Light the four flames', n: 4, count: () => S.flames.length, at: 'flame' }, TELL = { id: 'tell', text: 'Tell Hobb about the four flames', at: 'home' }; S.flames ||= [];
  const WHEELS = { id: 'wheels', text: 'Turn the two old wheels', n: 2, count: () => S.wheels.length, at: 'wheel' }, STAIR = { id: 'stair', text: 'Take the stair up to the hills', at: 'stair' }, HATCH = { id: 'below', text: 'Climb down the hatch in the bell yard', at: 'hatch' }, TAM = { id: 'tam', text: 'Follow the smoke up the hill', at: 'keeper' }, HIGH = { id: 'high', text: 'Light the high beacon', at: 'flame' }, HOLD = { id: 'hold', text: 'Stay by the fire', n: 3, count: () => siege ? siege.n : 0, at: 'flame2' }, TAM2 = { id: 'tam2', text: 'Tell Tam it burns', at: 'keeper' }, HCH = { id: 'hch', text: 'Look for the chests in the hills', n: 3, count: () => opened.length, at: 'echest' }, UPWAY = { id: 'hills', text: 'Down the hatch, then up the old stair', at: 'hatch' }, DEEP = { id: 'deep', text: 'Look for the chests under the town', n: 2, count: () => opened.length, at: 'echest' };
  const CHEEK = { id: 'cheek', text: 'Check out the peak of the mountain', at: 'cheek' }, RUN = { id: 'run', text: 'Run down off him!', at: 'run' }, FEET = { id: 'feet', text: 'Go up to his feet', at: 'feet' }, TIPS = { id: 'tips', text: 'Walk out along his finger to go down', at: 'tips' }, NORTH = { id: 'north', text: 'Check out the peak of the mountain', at: 'north' };
  const c2 = () => S.c2[land], BOAT = { id: 'boat', text: 'Take the boat across the clouds', at: 'boat' }, MEND = { id: 'mend', text: 'Mend the boat', at: 'boat' }, GATHER = { id: 'gather', text: 'Gather what the boat needs', n: MATS.length, count: () => S.mats.length, at: 'mat' }, FIRES = { id: 'fires', text: 'Light the four fires', n: 4, count: () => c2().fires.length, at: 'flame' }, ONWARD = { id: 'onward', text: 'The way on is open', at: 'onward' }, TOP = { id: 'top', text: 'Climb to the frozen summit', at: 'boss' };
  const story2 = () => land === 'sea' || cine ? null : land === 'peaks' ? (S.guards.skaldra ? opened.length < 3 ? { id: 'ch', text: 'Look for the chests of the peaks', n: 3, count: () => opened.length, at: 'echest' } : null : TOP) : c2().fires.length < spots.beacons.length ? FIRES : ONWARD;
  const BACKTO = { id: 'back', text: 'Go back to the giant', at: 'north' };
  const door = id => lands.doors(land).find(d => d.id === id), hillsOpen = () => !!door('stair')?.there;
  let cine = null, siege = null; const story = () => CH2[land] ? story2() : land === 'fog' && !cine && S.f.rode && world.quay ? S.f.boat ? BOAT : S.mats.length < MATS.length ? GATHER : MEND : land === 'hills' && world.wide ? (cine ? null : RUN) : land === 'hills' ? (siege ? HOLD : !S.f.tam ? TAM : !S.f.high ? HIGH : !S.f.kept ? TAM2 : S.f.landed && opened.length < HCH.n ? HCH : S.f.risen || S.f.rode ? BACKTO : NORTH) : land === 'fog' ? (cine ? null : world.aloft ? TIPS : world.awake ? RUN : world.waits ? FEET : world.stage === 'asleep' ? CHEEK : null) : land === 'deeps' ? (!S.f.stair ? WHEELS : hillsOpen() && !S.f.landed ? STAIR : opened.length < DEEP.n ? DEEP : null) : east ? (S.flames.length < 4 ? FOUR : S.beacons[2] && !S.f.smoke ? TELL : S.f.under && !S.f.stair ? HATCH : S.f.stair && !S.f.landed ? UPWAY : opened.length < EAST.n ? EAST : HOME) : STORY.find(q => !q.done(S)), burns = i => CH2[land] ? !!c2()?.fires.includes(i) : land === 'hills' ? !!S.f.high || !!siege : east ? S.flames.includes(i) : S.beacons[i];
  const GUARD = { 1: 'rootback', 2: 'gravewarden' }, guardOf = i => { const g = guards.find(g => g.id === GUARD[i]); return g && !g.done() ? g : null; };
  const banks = { foes: {}, picks: { deeps: [], hills: [], fog: [], sea: [], wood: [], high: [], lake: [], peaks: [] } }; let cross = null, extras = { '': [], east: [], hills: [], fog: [] };
  let parked = null; // foes and things on the ground wait elsewhere while he is up
  const behind = createBehind(scene, camera, lands); post.under(behind);
  const NORTHERN = { sea: 'rimehorn', wood: 'rimehorn', high: ['griffin', 'orc'], lake: 'ogre', peaks: 'rimehorn' };
  function enter(id, how) { behind.stop(); if (id === 'hills' && land === 'fog' && world.awake) how = 'chase'; if (id === 'fog') lands.of(id).moor(!!S.f.rode, !!S.f.boat, !!S.f.risen); if (id === 'fog' || id === 'hills') lands.of(id).begin(how); camera.far = id === 'fog' ? 220 : 90; if (camera.fov !== 30) camera.fov = 30; camera.updateProjectionMatrix(); // change the land under the hero's feet
    const old = land; if (id !== old) { foes.clearShots(); tells.clear(); G.arrows.clear(); }
    if (id !== old) { lands.go(id); banks.foes[old] = foes.swap(banks.foes[id]); for (const p of picks) p.m.visible = false; banks.picks[old] = picks.splice(0); if (parked) { banks.foes[old] = parked.foes; banks.picks[old] = parked.picks; parked = null; } }
    east = id === 'east'; land = id; S.region = id === 'sea' ? 'wood' : id; spots = world.spots; opened = east ? S.east : land === 'deeps' ? S.deep : land === 'hills' ? S.hill : land === 'fog' ? S.fog : CH2[land] ? c2()?.chests || [] : S.chests; post.land(lands.U, !!land); areaId = ''; G.region = id; if (NORTHERN[id]) sprites.north(...[].concat(NORTHERN[id])); else sprites.south();
    if (CH2[id]) world.lair?.(!S.guards?.skaldra, true); for (const k in extras) for (const o of extras[k]) o.visible = k === id; if (banks.picks[id]) picks.push(...banks.picks[id]); else wild(); if (how) { parked = { foes: foes.swap([]), picks: picks.splice(0) }; for (const p of parked.picks) p.m.visible = false; } if (id === 'hills') tamAt(); world.setTime(S.time, true);
  }
  function travel(to) { if (cross) return; if (G.fight || boss.on) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } mount(false); if (CH2[land]) { cross = { t: 0, id: '', to: [spots0.spawn.x, spots0.spawn.z] }; audio.sfx('step'); return; } if (land === 'hills' || !PASS[land]) return useDoor(door(land === 'hills' ? 'stair' : 'hatch')); const g = PASS[land]; cross = { t: 0, id: g.id, to: g.to, veil: g.veil }; audio.sfx('step'); }
  function useDoor(d) { if (cross) return; if (!d.there || d.needs && !S.f[d.needs]) { ui.toast(d.wait && !S.f[d.needs] ? d.wait : d.shut); audio.sfx('deny'); return; } if (G.fight || boss.on) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } mount(false); cross = { t: 0, id: d.there.land, to: [d.there.x, d.there.z], door: 1 }; audio.sfx('step', { pitch: .7 }); setTimeoutG(() => audio.sfx('step', { pitch: .65 }), .25); }
  function ready(id) { // builds a land while the picture is black, and draws it once so nothing is made later
    const c = cross; c.busy = true; const had = ['hills', 'fog', BESIDE[id] || id, id].filter(l => !lands.of(l)); lands.load(id).then(() => { for (const l of new Set(had)) if (lands.of(l)) restore(l); c.busy = false; c.fresh = 1; }).catch(e => { console.warn(e); cross = null; post.dim(0); ui.toast('The way is blocked. Try again.'); });
  }
  function tamAt() { const w = lands.of('hills'), s = w.spots.keeper; tam.group.position.set(s.x, w.heightAt(s.x, s.z), s.z); tam.setAnim('idle', { loop: true }); tam.face(.7, w.wide ? -.7 : .7); }
  function restore(id) { const w = lands.of(id); if (S.c2[id]) { const c = S.c2[id]; c.chests.forEach(i => w.openChest(i, true)); c.fires.forEach(i => w.lightBeacon(i, true, true)); if (c.fires.length >= 4) w.openWay?.(true); return; } if (id === 'hills') { S.hill.forEach(i => w.openChest(i, true)); if (S.f.high) w.lightBeacon(0, true, true); tamAt(); } if (id === 'deeps') { S.deep.forEach(i => w.openChest(i, true)); S.wheels.forEach(i => w.turnWheel(i, true)); if (S.f.stair) w.openStair(true); } }
  const spots0 = lands.of('').spots, at2 = id => { const s = lands.of(id)?.spots.arrive || lands.of(id)?.spots.spawn; return [s.x, s.z]; };
  const drawLand = (id, x, z) => { const w = lands.of(id), s = w.stages; if (s) for (const n of s) if (n !== w.stage) { const now = w.stage; w.show(n); w.warm(); G.drawAll(id, x, z); w.show(now); } G.drawAll(id, x, z); }; // everything once, also what comes later
  // chapter 2 is one long walk: at both ends of a land the mist closes in while she walks, and opens again in the next one. No button
  const gateOf = () => { if (!CH2[land]) return PASS[land]; if (cine || !spots.arrive) return null; const n = spots.next, on = n && NEXT[land] && H.p.z < (n.z + spots.arrive.z) / 2, id = on ? NEXT[land] : BACK[land]; if (!id || on && c2().fires.length < spots.beacons.length) return null;
    const far = on ? H.p.z - n.z + .6 : spots.arrive.z + 3.5 - H.p.z, side = on ? H.p.x - n.x : H.p.x - spots.arrive.x; return { id, veil: 1, walk: on ? 1 : -1, dark: () => clamp((3 - far) / 2.5) * clamp((7 - Math.abs(side)) / 2.5), over: () => far < .3 && Math.abs(side) < 4.6, get to() { const w = lands.of(id)?.spots, a = on ? w?.arrive : w?.next; return a ? [a.x + clamp(side, -1, 1), a.z + (on ? 0 : 5)] : [0, 0]; } }; };
  let heldT = 0;
  function updateCross(dt) { if (cine) return; // walking through the gorge, or travelling from the menu: a short dark moment, no loading
    if (cross) { cross.t += dt; const up = world.awake || world.chase ? 1 : 0, dim = cross.veil ? k => post.veil(k, up) : post.dim; if (!cross.done) { dim(Math.max(cross.k || 0, clamp(cross.t / .3))); if (cross.busy) cross.t = .3; else if (cross.t >= .3 && !lands.of(cross.id)) ready(cross.id); else if (cross.t >= .3) { cross.done = true; const fresh = cross.fresh; cross.t = 0; S.rest = null; const m = H.mount, vx = H.vx, vz = H.vz, from = land, was = land === 'fog' && world.awake && camera.position.clone(); enter(cross.id); place(was ? .2 : cross.to[0], cross.to[1]); if (fresh) { const o = BESIDE[cross.id]; if (o) { const q = PASS[cross.id]?.to || at2(o); lands.of(o).begin?.(); lands.go(o); H.p.set(q[0], lands.of(o).heightAt(...q), q[1]); drawLand(o, ...q); lands.go(cross.id); place(...cross.to); } drawLand(cross.id, ...cross.to); } if (cross.door) { H.dx = 0; H.dz = 1; } H.vx = vx; H.vz = vz; if (m && hare) { hare.p.copy(H.p); } moveCamera(1); if (was) behind.start(was, H.p); if (CH2[cross.id]) lands.drop('hills', 'fog', ...['sea', 'wood', 'high', 'lake', 'peaks'].filter(l => l !== cross.id && l !== from && l !== BESIDE[cross.id])); save(); if (cross.id === 'sea') { cross = null; G.calm = true; post.veil(1); setSail(); return; } } } else { const g = gateOf(), left = cross.veil && g ? clamp(g.dark(H.p)) * (world.chase ? .92 : 1) : 0; dim(Math.max(left, (1 - clamp((cross.t - .1) / .5)) * (world.chase ? .92 : 1))); if (cross.t > .6) { cross = null; dim(left); } } return; }
    if (H.st === 'dead' || boss.on || !G.started) return; const g = gateOf(); if (!g) return post.veil(0); const k = clamp(land === 'fog' && world.awake ? (H.p.z - 18.9) / 2.5 : g.dark(H.p)); if (g.veil) { post.dim(0); post.veil(world.awake || world.chase ? k * .92 : k, world.awake || world.chase ? 1 : 0); if (!g.over(H.p)) return; if (g.walk && G.fight) { H.p.z += g.walk * .12; if (!(G.T < heldT)) { heldT = G.T + 4; ui.toast('Not while they are near'); } return; } if (G.fight || siege) { H.p.z = land === 'fog' ? 21.5 : -67.5; return; } cross = { t: .3, k, id: g.id, get to() { return g.to; }, veil: 1 }; return; } post.veil(0); post.dim(k * .55); if (g.over(H.p)) cross = { t: .3 * k * .55, k: k * .55, id: g.id, to: g.to };
  }
  function setAnim(n, loop = false, speed = 1) { if (H.an === n && loop) return; H.an = n; hero.setAnim(n, { loop, speed }); }
  const go = (st) => { H.st = st; H.t = 0; };
  function give(id, n = 1) { S.bag[id] = (S.bag[id] || 0) + n; ui.gain(id, ITEMS[id].name, n); audio.sfx('pickup'); }

  // ---------- pickups ----------
  const picks = [], tex = {};
  function iconTex(id) { if (tex[id]) return tex[id]; const c = ui.icon(id), t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return tex[id] = t; }
  function addPick(id, x, z, o = {}) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(id), alphaTest: .4, transparent: false })); m.scale.setScalar(id === 'ember' ? .42 : .75); scene.add(m); const y = world.heightAt(x, z); const p = { id, m, x, z, y, vy: o.pop ? 4.5 : 0, vx: o.pop ? rnd(-2, 2) : 0, vz: o.pop ? rnd(-1.5, 1.5) : 0, h: .35, t: 0, away: 0, wild: !o.pop, n: o.n || 1 }; picks.push(p); return p; }
  G.drop = (p, ids, embers) => { const k = Math.min(5, Math.ceil(embers / 4)); for (let i = 0; i < k; i++) addPick('ember', p.x, p.z, { pop: 1, n: Math.ceil(embers / k) }); if (Math.random() < .6) addPick(ids[Math.random() * ids.length | 0], p.x, p.z, { pop: 1 }); };
  function wild() { // the same herbs in the same places every time
    const camp = spots.campfire || spots.arrive; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, kinds = ['herb', 'berry', 'mushroom', 'root'], c = new THREE.Vector3(); let n = 0;
    for (let i = 0; i < 700 && n < 30; i++) { const x = (r() - .5) * 64, z = 24 - r() * 150, id = kinds[r() * 4 | 0]; if (world.waterAt(x, z) || land === 'high' && z < -84 || east && z < -47 && z > -76 && x > 0) continue; c.set(x, world.heightAt(x, z), z); world.collide(c, .6); if (Math.hypot(c.x - x, c.z - z) > .02 || picks.some(p => Math.hypot(p.x - x, p.z - z) < 7) || Math.hypot(x - camp.x, z - camp.z) < 3) continue; addPick(id, x, z); n++; }
    if (spots.mount) for (const [a, b] of [[2.2, 1], [-2, 1.6]]) addPick('herb', spots.mount.x + a, spots.mount.z + b);
  }
  function updatePicks(dt) {
    for (let i = picks.length; i--;) { const p = picks[i]; p.t += dt; if (p.away > 0) { p.away -= dt; p.m.visible = p.away <= 0; continue; }
      const dx = H.p.x - p.x, dz = H.p.z - p.z, d = Math.hypot(dx, dz); p.m.visible = Math.abs(dx) < 24 && Math.abs(dz) < 26; if (!p.m.visible && p.wild) continue;
      if (!p.wild) { p.vy -= 14 * dt; p.h = Math.max(.3, p.h + p.vy * dt); if (p.h <= .3) { p.vx = p.vz = 0; p.vy = 0; } p.x += p.vx * dt; p.z += p.vz * dt; if (p.t > .55 && d < 5) { const s = (8 - d) * dt * 1.6 / (d || 1); p.x += dx * s; p.z += dz * s; } }
      p.m.position.set(p.x, world.heightAt(p.x, p.z) + p.h + .1 + (p.wild ? 0 : Math.sin(p.t * 4) * .06), p.z);
      p.m.material.color.setScalar(p.id === 'ember' ? 1.7 : G.dark ? .55 : 1);
      if (d < .95 && p.t > .4 && H.st !== 'dead') { if (p.id === 'ember') { S.embers += p.n; audio.sfx('ember', { vol: .6 }); } else give(p.id, 1); if (p.wild) { p.away = 180; p.m.visible = false; } else { scene.remove(p.m); p.m.material.dispose(); picks.splice(i, 1); } } }
  }

  // ---------- harm ----------
  // Returns 'evade' | 'perfect' | 'guard' | 'hit'. A blow that lands waits one short grace moment, so a late press still counts.
  G.strike = (dmg, src, shot = null, red = false) => {
    if (H.st === 'dead' || G.calm || H.inv > 0) return 'evade';
    if (H.st === 'dodge' && H.t < DODGE.to) { if (!H.evaded) { H.evaded = 1; H.en = Math.min(100, H.en + 5); audio.sfx('evade'); ui.word(H.p, 'Dodged', 0); } return 'evade'; }
    if (H.st === 'parry' && !red) { if (H.t < PARRY.perfect) { perfect(src, shot); return 'perfect'; } if (H.t < PARRY.guard) { audio.sfx('guard'); fx.hit(V.copy(H.p).setY(H.p.y + 1), { x: H.dx, z: H.dz }, false); damage(dmg * .3, src, true); return 'guard'; } }
    if (!H.pend) H.pend = { dmg, src, shot, red, t: PARRY.grace }; return 'hit';
  };
  function perfect(src, shot) {
    H.pend = null; H.inv = .35; H.en = Math.min(100, H.en + 20); const x = src.p.x - H.p.x, z = src.p.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; V.set(H.p.x + H.dx * .7, H.p.y + 1.1, H.p.z + H.dz * .7); fx.perfect(V); world.pulse?.(V.x, V.y, V.z, '#ffe0a0', 2.2, 6); audio.sfx('perfect'); ui.word(H.p, 'Perfect!', 1); G.stop(.07); G.slow(.28, .38); G.shake(.3); nudge.set(-H.dx * .4, -H.dz * .4); H.cool = 0; go('free'); H.riposte = 1.2; S.f.parried = 1;
    if (!shot && src !== boss) foes.stagger(src, 1.7);
  }
  function damage(dmg, src, guarded) {
    dmg = Math.round(dmg * (H.buffs.ward ? .65 : 1)); H.hp -= dmg; S.hp = H.hp; const x = H.p.x - src.p.x, z = H.p.z - src.p.z, l = Math.hypot(x, z) || 1; H.kx += x / l * (guarded ? 3 : 7); H.kz += z / l * (guarded ? 3 : 7);
    ui.hurt(guarded ? .3 : 1); if (!guarded) { hero.flash('#ff5a40'); audio.sfx('hurt'); G.stop(.06); G.shake(.45); nudge.set(x / l * .5, z / l * .5); fx.number(V.set(H.p.x, H.p.y + 2, H.p.z), dmg, false); }
    if (H.hp <= 0 && !G.shop.onDeath()) return fall(); if (!guarded) { H.inv = .7; if (H.mount) mount(false); cancelFish(); go('hurt'); setAnim('hurt'); }
  }
  function fall() { H.hp = 0; go('dead'); setAnim('die'); audio.sfx('fall'); G.slow(.3, .7); H.pend = null; tells.clear(); setTimeoutG(() => ui.fade(true), 1.5); setTimeoutG(rise, 2.4); }
  function rise() { G.shop.onRest(); const inCourt = boss.on && !boss.wild; boss.stop(); foes.clearShots(); world.setGate(S.beacons[1]); const r = inCourt ? { x: spots.bossGate.x, z: spots.bossGate.z + 5 } : S.rest || spots.spawn; place(r.x, r.z); H.hp = S.maxHp; S.flask = S.maxFlask; H.en = Math.max(H.en, 30); H.buffs = {}; H.inv = 1.5; go('free'); for (const f of foes.list) if (f.st !== 'die') { f.tell?.end(); f.tell = null; f.p.x = f.home.x; f.p.z = f.home.z; f.st = 'idle'; f.seen = 0; f.hp = f.max; } ui.fade(false); save(); }
  const later = []; function setTimeoutG(fn, t) { later.push({ fn, t }); }

  // ---------- moves ----------
  const wantDir = () => { const l = Math.hypot(inp.mx, inp.mz); return l > .15 ? { x: inp.mx / l, z: inp.mz / l } : null; };
  function aim(reach) { // help the swing find the foe the player means
    const w = inp.aim || wantDir() || { x: H.dx, z: H.dz }, push = !!(inp.aim || wantDir()); let best = null, bs = 1e9;
    for (const f of G.targets()) { const x = f.p.x - H.p.x, z = f.p.z - H.p.z, d = Math.hypot(x, z) - f.r, l = Math.hypot(x, z) || 1, c = (x * w.x + z * w.z) / l; if (d > reach + 1.6 || (push && c < .35 && d > .6)) continue; const s = d + (1 - c) * 2.2; if (s < bs) { bs = s; best = { x: x / l, z: z / l, d, f }; } }
    if (best) { H.dx = best.x; H.dz = best.z; } else if (push) { H.dx = w.x; H.dz = w.z; } inp.aim = null; return best;
  }
  function attack() { const w = WEAPONS[S.weapon]; if (G.T - (H.lastAtk || -9) > .55 || H.lastW !== S.weapon) H.step = 0; const s = w.steps[H.step % w.steps.length]; H.lastW = S.weapon; H.cur = s; H.near = aim(s.reach); H.step = (H.step + 1) % w.steps.length; H.hits = new Set(); go('atk'); H.stage = 0; const k = H.buffs.swift ? .88 : 1; H.k = k; setAnim(s.anim, false, .4 / ((s.wind + s.act + s.rec) * k)); S.f.swung = 1; }
  function parry() { if (H.parryCool > 0) return false; go('parry'); setAnim('parry'); audio.sfx('ready', { vol: .5 }); const near = G.targets().sort((a, b) => a.p.distanceTo(H.p) - b.p.distanceTo(H.p))[0]; if (near && near.p.distanceTo(H.p) < 7) { const x = near.p.x - H.p.x, z = near.p.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; } if (H.pend && !H.pend.red) perfect(H.pend.src, H.pend.shot); return true; }
  function dodge() { if (H.cool > 0) return false; const w = wantDir(); H.rx = w ? w.x : H.dx * (boss.on || G.fight ? -1 : 1); H.rz = w ? w.z : H.dz * (boss.on || G.fight ? -1 : 1); if (w) { H.dx = w.x; H.dz = w.z; } go('dodge'); H.evaded = 0; setAnim('dodge', false, .4 / DODGE.time); audio.sfx('dodge'); fx.dust(H.p); S.f.dodged = 1; if (H.pend) { H.pend = null; H.evaded = 1; H.en = Math.min(100, H.en + 5); audio.sfx('evade'); } return true; }
  function skill(id) { const s = SKILLS[id]; if (!S.beacons[s.beacon]) return false; if (H.en < s.cost) { audio.sfx('deny'); ui.noFocus(); return false; } H.en -= s.cost; H.near = aim(9); H.sk = id; H.stage = 0; go('cast'); setAnim('cast'); audio.sfx('charge', { vol: .6 }); return true; }
  const might = () => (H.buffs.might ? 1.3 : 1) * (S.hardWon ? 1.2 : 1) * (H.riposte > 0 ? 1.35 : 1);
  function swing(s) {
    if (s.shot) { const dir = new THREE.Vector3(H.dx, 0, H.dz), from = new THREE.Vector3(H.p.x + H.dx * .5, H.p.y + 1, H.p.z + H.dz * .5), tgt = H.near && H.near.f; foes.shot({ pr: fx.projectile('arrow', from, dir), dir, sp: 21, t: 0, life: .75, mine: true, dmg: s.dmg * might(), y: tgt ? tgt.p.y + Math.min(1.6, tgt.h * .5) : H.p.y + .9, r: .4, o: { knock: s.knock, poise: s.poise } }); audio.sfx('bow'); return; }
    V.set(H.p.x, H.p.y + .85, H.p.z); fx.slash(V, { x: H.dx, z: H.dz }, s.fx); audio.sfx(s.fx, { pitch: 1 }); nudge.set(H.dx * .16, H.dz * .16);
  }
  function sweepHit(s) { for (const f of G.targets()) { if (H.hits.has(f)) continue; const x = f.p.x - H.p.x, z = f.p.z - H.p.z, l = Math.hypot(x, z) || 1, d = l - f.r; if (d > s.reach || Math.abs(f.p.y - H.p.y) > 2.2) continue; const c = (x * H.dx + z * H.dz) / l, half = Math.cos((s.arc / 2) * DEG + Math.atan2(f.r, l)); if (c < half && d > .25) continue; H.hits.add(f); if (f.hurt(s.dmg * might(), x / l, z / l, { knock: s.knock, poise: s.poise, crit: H.riposte > 0 })) { G.shop.onHit(f, s.dmg * might(), x / l, z / l); G.stop(s.stop); G.shake(s.stop * 3); H.en = Math.min(100, H.en + (H.buffs.focus ? 7 : 3.5)); H.riposte = 0; } } }
  function castNow() {
    if (H.sk === 'wave') { const dir = new THREE.Vector3(H.dx, 0, H.dz), from = V.set(H.p.x + H.dx, H.p.y + .8, H.p.z + H.dz).clone(); fx.slash(from, { x: H.dx, z: H.dz }, 'wave'); foes.shot({ pr: fx.projectile('cinder', from, dir), dir, sp: 15, t: 0, life: .7, mine: true, pierce: true, dmg: SKILLS.wave.dmg * might(), y: H.p.y + .8, r: 1.1, o: { knock: 4, poise: 40, skill: true } }); audio.sfx('wave'); G.shake(.3); world.pulse?.(from.x, from.y, from.z, '#ff9a40', 2, 6); }
    else { fx.slash(V.set(H.p.x, H.p.y + .8, H.p.z), { x: H.dx, z: H.dz }, 'burst'); fx.ring(H.p, 5, .35); fx.ember(H.p); world.pulse?.(H.p.x, H.p.y + 1, H.p.z, '#ff9a40', 3, 9); post.flash('#ffb050', .3); audio.sfx('burst'); G.shake(.7); G.stop(.06); for (const f of G.targets()) { const x = f.p.x - H.p.x, z = f.p.z - H.p.z, l = Math.hypot(x, z) || 1; if (l - f.r < 5) f.hurt(SKILLS.burst.dmg * might(), x / l, z / l, { knock: 6, poise: 80, skill: true }); } }
  }
  function eat() { if (H.hp >= S.maxHp && S.slot === 'flask') { audio.sfx('deny'); return; } let id = S.slot, d;
    if (id === 'flask' || !(S.food[id] > 0)) { if (S.flask < 1) { const any = Object.keys(S.food).find(k => S.food[k] > 0); if (!any) { audio.sfx('deny'); ui.toast('No flasks left. A fire fills them.'); return; } id = any; } else { S.flask--; d = { heal: 45 }; } }
    if (!d) { d = DISHES[id] || MUSH; S.food[id]--; if (S.food[id] <= 0) { delete S.food[id]; S.slot = 'flask'; } }
    H.hp = Math.min(S.maxHp, H.hp + d.heal); if (d.buff) { H.buffs[d.buff] = d.time; ui.toast(BUFFS[d.buff], id); } fx.heal(H.p); audio.sfx('eat'); H.slowEat = .45; S.f.ate = 1; }
  function cycleSlot(n = 1) { const l = ['flask', ...Object.keys(S.food).filter(k => S.food[k] > 0)]; S.slot = l[(l.indexOf(S.slot) + n + l.length) % l.length]; audio.sfx('ui'); }
  function weapon(id) { if (typeof id === 'number') { const l = G.shop.weapons(); id = l[(l.indexOf(S.weapon) + 1) % l.length]; } if (id === S.weapon || (id !== 'sword' && !S[id])) return; S.weapon = id; hero.setWeapon(id); H.step = 0; audio.sfx('draw'); }

  // ---------- hare ----------
  let hare = null; if (spots.mount || S.hare) { hare = sprites.make('hare'); hare.p = at(spots.mount || spots.spawn).clone(); hare.setAnim('idle', { loop: true }); hare.group.position.copy(hare.p); if (!S.hare) extras[''].push(hare.group); }
  function mount(on) { if (!hare || !S.hare || on === H.mount) return; if (on && (land === 'deeps' || world.awake || world.wide || land === 'fog' && world.aloft || boss.on || G.area === 'court' && !S.won || !['free'].includes(H.st))) { audio.sfx('deny'); return; } H.mount = on; hare.group.visible = true; if (on) { audio.sfx('hare'); fx.dust(H.p); } else { hare.p.set(H.p.x - H.dx * 1.1 + H.dz * .7, 0, H.p.z - H.dz * 1.1 - H.dx * .7); hare.p.y = world.heightAt(hare.p.x, hare.p.z); H.an = ''; } H.anH = ''; H.hy = 0; }
  function updateHare(dt) {
    if (!hare) return; const set = (n, l = true) => { if (H.anH !== n) { H.anH = n; hare.setAnim(n, { loop: l, speed: 1 }); } };
    if (H.mount) { hare.p.copy(H.p); hare.group.position.set(H.p.x, H.p.y, H.p.z + (H.dz > .2 ? .3 : -.02)); hare.face(H.dx, H.dz); set(Math.hypot(H.vx, H.vz) > .5 ? 'run' : 'idle'); }
    else if (S.hare) { const dx = H.p.x - hare.p.x, dz = H.p.z - hare.p.z, d = Math.hypot(dx, dz); const hide = cine || world.awake || world.wide || land === 'fog' && world.aloft || boss.on || G.area === 'court' || land === 'deeps'; hare.group.visible = !hide; if (d > 22) { hare.p.set(H.p.x - H.dx * 3, 0, H.p.z - H.dz * 3); if (world.waterAt(hare.p.x, hare.p.z)) hare.p.copy(H.p); } if (d > 3.4 && H.st !== 'climb') { hare.p.x += dx / d * 5 * dt; hare.p.z += dz / d * 5 * dt; world.collide(hare.p, .5); hare.face(dx / d, dz / d); set('run'); } else if (d < 2.6) set('idle'); hare.p.y += (world.heightAt(hare.p.x, hare.p.z) - hare.p.y) * Math.min(1, dt * 10); hare.group.position.copy(hare.p); }
  }

  // ---------- fishing ----------
  const F = { on: false }, tip = new THREE.Vector3(), LN = 12, TIP = [.52, 1.72, -.35];
  const bobC = document.createElement('canvas'); bobC.width = 9; bobC.height = 13; { const g = bobC.getContext('2d'), r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; r('#1a0f14', 3, 0, 3, 13); r('#1a0f14', 1, 3, 7, 8); r('#1a0f14', 0, 4, 9, 6); r('#fff3d6', 4, 1, 1, 3); r('#ff5a3c', 2, 4, 5, 3); r('#ff5a3c', 1, 5, 7, 2); r('#ffb08a', 2, 4, 2, 2); r('#fff3d6', 1, 7, 7, 2); r('#fff3d6', 2, 9, 5, 1); r('#e0c8a0', 5, 7, 3, 2); }
  const bobT = new THREE.CanvasTexture(bobC); bobT.magFilter = bobT.minFilter = THREE.NearestFilter; bobT.generateMipmaps = false; bobT.colorSpace = THREE.SRGBColorSpace;
  const bob = new THREE.Sprite(new THREE.SpriteMaterial({ map: bobT, alphaTest: .4 })); bob.scale.set(.42, .6, 1); bob.visible = false; scene.add(bob);
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LN * 3), 3)), new THREE.LineBasicMaterial({ color: '#fff3d6' })); line.frustumCulled = false; line.visible = false; scene.add(line);
  let catchM = null;
  // float, line and the fish coming out of the water
  function drawFish() {
    const out = F.on && ['fly', 'wait', 'bite', 'reel'].includes(F.ph); bob.visible = line.visible = out; if (catchM) catchM.visible = F.on && F.ph === 'done' && !!F.got; tip.set(H.p.x + TIP[0], H.p.y + TIP[1], H.p.z + TIP[2]);
    if (out) {
      const k = F.ph === 'fly' ? Math.min(1, F.t / .55) : 1, dip = F.ph === 'bite' ? -.24 + Math.sin(F.t * 26) * .07 : F.ph === 'reel' ? -.14 + Math.sin(F.t * 17) * .08 : F.nib && F.t < F.nibT + .3 ? -.09 : Math.sin(F.t * 2.4) * .025;
      bob.position.set(tip.x + (F.x - tip.x) * k, k < 1 ? tip.y + (F.y + .2 - tip.y) * k + Math.sin(k * Math.PI) * 1.5 : F.y + .2 + dip, tip.z + (F.z - tip.z) * k); if (F.ph === 'reel') bob.position.x += Math.sin(F.t * 9) * .16;
      const a = line.geometry.attributes.position, sag = F.ph === 'wait' ? .55 : F.ph === 'fly' ? .2 : .04; for (let i = 0; i < LN; i++) { const q = i / (LN - 1); a.setXYZ(i, tip.x + (bob.position.x - tip.x) * q, tip.y + (bob.position.y + .25 - tip.y) * q - Math.sin(q * Math.PI) * sag, tip.z + (bob.position.z - tip.z) * q); } a.needsUpdate = true;
    }
    if (catchM?.visible) { const k = Math.min(1, F.t / .5); catchM.position.set(F.x + (H.p.x - F.x) * k, F.y + (H.p.y + 2.75 - F.y) * k + Math.sin(k * Math.PI) * 1.2, F.z + (H.p.z + .1 - F.z) * k); }
  }
  function startFish() { mount(false); const d = spots.dock; H.p.x = d.x; H.p.z = d.z; H.dx = d.dx; H.dz = d.dz; H.p.y = world.heightAt(d.x, d.z); go('fish'); setAnim('fish', true); Object.assign(F, { on: true, ph: 'ready', p: 0, t: 0, got: null }); ui.fish(F); audio.sfx('draw'); }
  function cancelFish() { if (!F.on) return; F.on = false; drawFish(); ui.fish(null); if (H.st === 'fish') { go('free'); H.an = ''; } }
  function fishPress(down) {
    if (down && F.ph === 'ready') { F.ph = 'power'; F.t = 0; F.p = 0; audio.sfx('reel', { vol: .4 }); }
    else if (!down && F.ph === 'power') { F.power = F.p; F.ph = 'fly'; F.t = 0; F.nib = 0; let far = 2.4 + F.power * 4.6; while (far > 2.4 && !world.waterAt(H.p.x + H.dx * (far + .5), H.p.z + H.dz * (far + .5))) far -= .3; F.x = H.p.x + H.dx * far; F.z = H.p.z + H.dz * far; audio.sfx('cast'); }
    else if (down && F.ph === 'wait') { audio.sfx('nibble', { vol: .4 }); F.when = Math.max(F.when, F.t + .7); } // an early tap costs a moment, never the cast
    else if (down && F.ph === 'bite') { F.ph = 'reel'; F.t = 0; F.hit = 0; F.miss = 0; const deep = F.power > .82 ? 2 : F.power > .45 ? 1 : 0, r = Math.random(); F.fish = !S.f.fished ? (deep ? 'trout' : 'minnow') : deep === 2 ? (r < .5 ? 'glowcarp' : 'trout') : deep === 1 ? (r < .75 ? 'trout' : 'minnow') : 'minnow'; F.a = 0; F.sp = S.f.fished ? { minnow: 2.2, trout: 2.7, glowcarp: 3.3 }[F.fish] : 1.9; F.size = S.f.fished ? { minnow: 1.3, trout: 1.1, glowcarp: .9 }[F.fish] : 1.5; F.goal = 2.2; F.need = { minnow: 2, trout: 3, glowcarp: 4 }[F.fish]; if (!S.f.fished) F.need = 2; audio.sfx('bite'); }
    else if (down && F.ph === 'reel') { const d = Math.abs(((F.a - F.goal + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (d < F.size / 2 + .14) { F.hit++; audio.sfx('reel', { pitch: 1 + F.hit * .12 }); fx.splash(V.set(F.x, F.y, F.z)); F.x += (H.p.x - F.x) * .3; F.z += (H.p.z - F.z) * .3; F.goal = (F.goal + rnd(1.8, 4.4)) % (Math.PI * 2); F.sp *= -1.06; if (F.hit >= F.need) { S.f.fished = 1; F.got = F.fish; if (!catchM) scene.add(catchM = new THREE.Sprite(new THREE.SpriteMaterial({ alphaTest: .4 }))); catchM.material.map = iconTex(F.fish); catchM.material.needsUpdate = true; catchM.scale.setScalar(1.1); give(F.fish); audio.sfx('catch'); ui.word(H.p, ITEMS[F.fish].name, 1); F.ph = 'done'; F.t = 0; save(); } } else { F.miss++; audio.sfx('deny'); if (F.miss >= (S.f.fished ? 3 : 6)) { F.got = null; ui.toast('It got away'); F.ph = 'done'; F.t = 0; } } }
    else if (down && F.ph === 'done' && F.t > .7) { F.ph = 'ready'; F.t = 0; }
  }
  function updateFish(dt) {
    F.t += dt; if (F.ph === 'power') F.p = .5 - .5 * Math.cos(F.t * 2.6); F.y = -.35;
    if (F.ph === 'fly' && F.t > .55) { F.ph = 'wait'; F.t = 0; F.when = rnd(1.4, 3.4); F.nib = 0; fx.splash(V.set(F.x, F.y, F.z)); audio.sfx('splash'); }
    if (F.ph === 'wait') { if (!F.nib && F.t > F.when * .55) { F.nib = 1; F.nibT = F.t; audio.sfx('nibble'); } if (F.t > F.when) { F.ph = 'bite'; F.t = 0; audio.sfx('bite'); fx.splash(V.set(F.x, F.y, F.z)); } }
    if (F.ph === 'bite' && F.t > (S.f.fished ? 2 : 6)) { F.ph = 'ready'; F.t = 0; ui.toast('It got away'); }
    if (F.ph === 'reel') F.a = (F.a + F.sp * dt + Math.PI * 4) % (Math.PI * 2);
    if (F.ph === 'done' && F.t > 1.8) { F.ph = 'ready'; F.t = 0; }
    drawFish();
    ui.fish(F, F.ph === 'ready' || F.ph === 'power' || F.ph === 'done' ? null : project(V.set(F.x, F.y + .1, F.z)));
  }

  // ---------- things to do with E ----------
  const chestInfo = i => (l => l[i % l.length])(east ? ECHESTS : land === 'deeps' ? DCHESTS : land === 'hills' ? HCHESTS : CHESTS2[land] || CHESTS);
  function rest(s) { G.shop.onRest(); S.flask = S.maxFlask; H.hp = S.maxHp; S.rest = { x: s.x, z: s.z }; save(); }
  function spotNow() {
    if (H.st !== 'free' || boss.on || G.calm || world.awake || world.chase) return null; const L = [], q = story(), add = (s, r, text, fn, pr = 0) => { if (!s) return; const d = dist(s); if (d < r) L.push({ d: d - pr, text, fn }); };
    G.shop.spots(spots, add); add(spots.hobb, 2.4, 'Talk', talkHobb, .5); if (!G.fight) add(spots.keeper, 2.2, 'Talk', talkTam, .8); add(spots.dock, 1.9, 'Fish', startFish);
    if (spots.campfire) add(spots.campfire, 2.6, 'Cook', openCook);
    if (land !== 'hills' || !world.wide) spots.chests.forEach((c, i) => opened.includes(i) || add(c, 1.9, 'Open', () => chest(i), land === 'hills' ? 2.4 : 0));
    spots.beacons.forEach((b, i) => { if (land === 'hills') { if (!burns(i)) add(b, 4.4, 'Light the high beacon', lightHigh, 3); else if (!siege) add(b, 4.2, 'Rest', restHere); } else if (CH2[land]) { if (!burns(i)) add(b, 3.2, 'Light the fire', () => fire2(i), 3); else add(b, 2.6, 'Rest', restHere); } else if (!burns(i)) { if (east) add(b, 3.2, 'Light the flame', () => flame(i), 3); else if (i < 2 || S.won) add(b, 3.2, 'Light the beacon', () => beacon(i), 3); } else add(b, 2.6, 'Rest', restHere); });
    (spots.climbs || []).forEach(c => { if (Math.abs(world.heightAt(c.from.x, c.from.z) - H.p.y) < 1.4) add(c.from, 1.5, 'Climb', () => climb(c.from, c.to), .2); if (Math.abs(world.heightAt(c.to.x, c.to.z) - H.p.y) < 1.4) add(c.to, 1.3, 'Climb down', () => climb(c.to, c.from)); });
    for (const d of lands.doors(land)) { if (dist(d.here) < 16 && d.there && !lands.of(d.there.land)) lands.fetch(d.there.land).catch(() => {}); add(d.here, d.id === 'stair' ? 2.2 : 1.7, d.here.text, () => useDoor(d), .1); }
    if (spots.wheels) spots.wheels.forEach((w, i) => S.wheels.includes(i) || add(w, 1.9, 'Turn the wheel', () => wheel(i), .3));
    for (const g of guards) if ((g === skaldra ? land === 'peaks' : east) && g.a && g.st === 'rest' && g.done()) add(g.p, 2.6, g.D.again, () => g.start());
    if (!S.spear && spots.spear) add(spots.spear, 1.9, 'Take the spear', () => { S.spear = true; world.takeSpear?.(); weapon('spear'); hero.setWeapon('spear'); ui.banner('Bridge spear', 'Long reach, narrow thrust'); audio.sfx('treasure'); fx.ember(H.p); if (spearPick) spearPick.visible = false; save(); }, .3);
    if (hare && !S.hare) add(spots.mount, 2.6, 'Greet the bird', greet); if (hare && S.hare && !H.mount && dist(hare.p) < 1.6) L.push({ d: 1.5, text: 'Ride', fn: () => mount(true) });
    if (spots.well) add(spots.well, 2.5, S.wishes < 3 ? `Wish  ${40 * (S.wishes + 1)} embers` : 'Listen', wish);
    if (S.beacons[2]) add(spots.bossCentre, 2.4, S.hardWon ? 'Face the Warden again' : 'Wake the Warden, hard', () => startBoss(true));
    if (land === 'fog') { const b = world.quay; if (b) { if (dist(b) < 14) for (const l of ['sea', 'wood']) if (!lands.of(l)) lands.fetch(l).catch(() => {}); add(b, 2.8, S.f.boat ? 'Set sail' : 'Mend the boat', S.f.boat ? setOut : mend, 1); } }
    L.sort((a, b) => a.d - b.d); return L[0] || null;
  }
  function restHere() { go('cook'); setAnim('cook', true); H.restT = 1.1; audio.sfx('rest'); rest({ x: H.p.x, z: H.p.z }); fx.heal(H.p); ui.toast('Rested. Flasks are full.'); }
  function talkTam() { mount(false); G.paused = true; const id = !S.f.tam ? 'tam' : !S.f.high ? 'tamGo' : !S.f.kept ? 'tamDone' : 'tamEnd'; tam.face(H.p.x - spots.keeper.x, H.p.z - spots.keeper.z); ui.talk('keeper', 'Tam', TALK[id], () => { G.paused = false; if (id === 'tam') S.f.tam = 1; if (id === 'tamDone') { S.f.kept = 1; S.maxHp += 20; H.hp = S.maxHp; ui.toast('You feel sturdier', 'heart'); audio.sfx('treasure'); for (let k = 0; k < 8; k++) addPick('ember', H.p.x, H.p.z, { pop: 1, n: 25 }); setTimeoutG(G.smile, 1); } save(); }); }
  // The high beacon: once it is lit the dark comes up the path three times. The fire grows with every wave. If she falls it goes out and can be lit again.
  const WAVES = [['imp', 'imp', 'imp', 'imp'], ['husk', 'archer', 'husk', 'imp'], ['brute', 'archer', 'husk', 'archer']], RIM = [[-6.4, -49.6], [-7.4, -55.6], [6.6, -51.4], [-2.4, -57.2]];
  function lightHigh() {
    if (!S.f.tam) { ui.toast('The wood is dry. Somebody keeps it. Ask at the camp fire first.'); audio.sfx('deny'); return; } if (G.fight) { ui.toast('Not while they are near'); audio.sfx('deny'); return; }
    mount(false); const b = spots.beacons[0], x = b.x - H.p.x, z = b.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); rest({ x: H.p.x, z: H.p.z }); siege = { n: 0, t: 4.2, out: false }; world.feed(0, .12); world.lightBeacon(0, true); audio.sfx('beacon'); G.shake(.4); fx.ember(at(b, 4)); scenePan = { s: b, t: 0, d: 2.6 }; G.calm = true;
    setTimeoutG(() => { G.calm = false; ui.banner('A small flame', 'They have seen it. Stay by the fire'); audio.sfx('roar', { pitch: .8 }); }, 2.4);
  }
  function endHold() { for (const f of foes.list) if (f.wave && f.st !== 'die') f.hurt(9999, 0, 0); }
  // ---------- chapter 2 ----------
  const NEXT = { wood: 'high', high: 'lake', lake: 'peaks' }, BACK = { high: 'wood', lake: 'high', peaks: 'lake' };
  function go2(id, spot) { if (cross) return; if (G.fight || boss.on) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } mount(false); const c = cross = { t: 0, id, veil: 1, get to() { const s = lands.of(id)?.spots[spot] || lands.of(id)?.spots.spawn; return s ? [s.x, s.z] : [0, 0]; } }; audio.sfx('step'); return c; }
  // from the map of the continent to the waypoint of a region
  function journey(to) { if (cross || cine) return; if (G.fight || boss.on || siege || world.awake || world.chase) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } mount(false); audio.sfx('step'); cross = { t: 0, id: to, veil: 1, get to() { if (!to) return [spots0.spawn.x, spots0.spawn.z]; return at2(to); } }; }
  const mats = MATS.map(([id, x, z]) => ({ id, x, z, m: null })); // what the boat needs, lying about on the islet
  function updateMats(dt) { const on = land === 'fog' && !cine && !!world.quay && !S.f.boat; mats.forEach((p, i) => { const here = on && !S.mats.includes(i); if (!here) { if (p.m) p.m.visible = false; return; } if (!p.m) { p.m = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(p.id), alphaTest: .4, transparent: false })); p.m.scale.setScalar(1.05); scene.add(p.m); } p.m.visible = true; p.m.position.set(p.x, world.heightAt(p.x, p.z) + .75 + Math.sin(G.T * 2.4 + i) * .1, p.z); if (dist(p) < (H.mount ? 1.9 : 1.4) && H.st !== 'dead') { S.mats.push(i); ui.gain(p.id, MAT[p.id], 1); audio.sfx('pickup'); fx.ember(p.m.position); if (S.mats.length === MATS.length) ui.toast('That is everything. Back to the boat'); save(); } }); }
  function mend() { if (S.mats.length < MATS.length) { const n = {}; mats.forEach((p, i) => { if (!S.mats.includes(i)) n[p.id] = (n[p.id] || 0) + 1; }); ui.toast('Still missing: ' + Object.keys(n).map(k => (n[k] > 1 ? n[k] + ' ' : '') + MAT[k].toLowerCase() + (n[k] > 1 ? 's' : '')).join(', ')); audio.sfx('deny'); return; }
    mount(false); H.dx = .2; H.dz = -1; go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); audio.sfx('gate'); fx.ember(H.p); S.f.boat = 1; world.moor(true, true); setTimeoutG(() => { audio.sfx('treasure'); ui.banner('The boat floats', 'Its sails are made of fog'); }, .8); save(); }
  function setOut() { if (G.fight || cross) return; mount(false); const id = S.f.landed ? 'wood' : 'sea', spot = S.f.landed ? 'arrive' : 'spawn'; // she sails off herself, then comes the crossing
    scene2('depart', { steer: () => inp.mx, ended: () => { cine = null; G.calm = false; ui.glide(false); const c = go2(id, spot); if (c) { c.t = .3; c.k = 1; } G.calm = true; if (id === 'wood') setTimeoutG(function free() { if (land === 'wood') { G.calm = false; ui.cinema(false); } else setTimeoutG(free, .3); }, .3); } }); ui.cinema(false); ui.glide(true); } // the crossing is seen once
  function scene2(kind, more) { if (H.st !== 'free') go('free'); H.pend = null; G.calm = true; ui.cinema(true); cine = world[kind]({ from: H.p.clone(), sfx: (n, o) => audio.sfx(n, o), shake: k => { G.shake(k); if (k > .5) navigator.vibrate?.(60 * k | 0); }, ...more }); updateGiant(1e-4); }
  function setSail() { scene2('sail', { title: () => ui.banner('Chapter 2', NAMES2.sea), ended: () => { cine = null; enter('wood'); place(...at2('wood')); if (!world.land) return ashore(); scene2('land', { ended: ashore }); } }); }
  function ashore() { cine = null; H.an = ''; post.veil(0); G.calm = false; ui.cinema(false); S.f.landed = 1; place(...at2('wood')); H.dx = 0; H.dz = -1; lands.drop('sea'); rest({ x: H.p.x, z: H.p.z }); ui.area(NAMES2.wood); }
  function fire2(i) {
    if (G.fight) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } const l = c2().fires, b = spots.beacons[i]; if (l.includes(i)) return; l.push(i); mount(false); { const x = b.x - H.p.x, z = b.z - H.p.z, d = Math.hypot(x, z) || 1; H.dx = x / d; H.dz = z / d; } go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); world.lightBeacon(i, true); audio.sfx('beacon'); G.shake(.3); fx.ember(at(b, 2)); for (let k = 0; k < 6; k++) addPick('ember', b.x, b.z, { pop: 1, n: 10 }); rest({ x: H.p.x, z: H.p.z });
    if (land === 'peaks') { ui.banner('The frozen beacon burns', ''); save(); return; }
    if (l.length < 4) { ui.banner(['The first fire', 'The second fire', 'The third fire'][l.length - 1], `${4 - l.length} still dark`); return; } G.calm = true; setTimeoutG(() => { scenePan = { s: spots.next, t: 0, d: 4 }; world.openWay?.(); audio.sfx('gate'); ui.banner('Four fires burn', 'The way on is open'); }, 1.4); setTimeoutG(() => { G.calm = false; }, 5.2); save(); }
  // the giant: he wakes when she steps onto his face, and lifts her over the clouds; from there his finger is the way down. What comes after the ride can start in `above`
  const above = () => { S.f.rode = 1; world.moor(true, !!S.f.boat, true); areaId = G.area = 'aloft'; save(); ui.banner('Above the Clouds', 'He holds you up to the moon'); };
  // his palm comes down beside her: she is thrown up a little, dust stands all round the hand, everything hops
  function slammed(x, y, z, k) { audio.sfx('thump', { pitch: .62, vol: 1 }); audio.sfx('quake', { vol: .9 * k }); G.shake(.55 + .65 * k); navigator.vibrate?.([70, 30, 110]); hopV = 3.2 + 2.6 * k; quakeT = 1.6; fx.crash(V2.set(x, y, z), 4.4); }
  function giantRide(kind) { mount(false); if (H.st !== 'free') go('free'); H.pend = null; G.calm = true; ui.cinema(!['glide', 'rise', 'stand'].includes(kind)); ui.glide(kind === 'glide'); if (kind === 'wake') save(); cine = lands.of(land)[kind]({ from: H.p.clone(), steer: () => inp.mx, hit: slammed, sfx: (n, o) => audio.sfx(n, o), shake: k => { G.shake(k); if (k > .5) navigator.vibrate?.(60 * k | 0); }, ended: () => { cine = null; H.an = ''; if (kind === 'glide') { giantRide('rise'); return; } if (kind === 'rise') { enter('fog'); giantRide('stand'); return; } post.veil(0); G.calm = false; ui.cinema(false); if (hare && S.hare) hare.p.set(H.p.x - 1.5, H.p.y, H.p.z + 1); if (kind === 'stand') S.f.risen = 1; if (kind === 'lift') above(); else if (kind === 'wake') { quakeT = 1.2; awakeT = 0; ui.banner('Run!', 'The hill is getting up'); foes.clearShots(); } else save(); } }); }
  let slideT = 0, quakeT = 0, awakeT = 0;
  let breathT = 5; // long before he wakes: by the high beacon the ground breathes, hardly to be heard
  function updateGiant(dt) { if (land === 'hills' && !world.wide && !cine && !siege && !G.fight && H.p.z < -46 && G.started && (breathT -= dt) < 0) { breathT = 8 + Math.random() * 4; audio.sfx('groan', { pitch: .5, vol: .13 }); G.shake(.16); }
    if (land !== 'fog' && !cine && !(land === 'hills' && world.wide)) return;
    if (cine) { const c = cine; H.still = H.smile = 0; c.update(dt); const w = c.who; H.p.set(w.x, w.y, w.z); H.vx = H.vz = H.kx = H.kz = 0; H.dx = w.dx; H.dz = w.dz; hero.group.position.copy(H.p); if (c.south) hero.face(-H.dx, -H.dz); else hero.face(H.dx, H.dz); /* seen from behind */ if (cine) { setAnim(w.an, true); post.veil(c.veil); if (w.slide && (slideT -= dt) < 0) { slideT = c.steer ? .13 : .07; fx.dust(H.p); } } return; }
    if (!G.started || G.fight || H.st === 'dead' || cross) return; if (!S.f.sleeper && world.stage === 'asleep' && dist(spots.sleeper) < 3.4) { S.f.sleeper = 1; ui.banner('The Sleeper', 'The hill has a face, and it breathes'); audio.sfx('groan', { vol: .35 }); save(); }
    if (world.awake) { awakeT += dt; if ((quakeT -= dt) < 0) { quakeT = 1.7; audio.sfx('quake', { vol: .7 }); G.shake(.45); } return; }
    if (land === 'hills') { if (world.chase) { if ((quakeT -= dt) < 0) { quakeT = 1.4 + Math.random() * .7; audio.sfx('quake', { vol: .7 }); if (Math.random() < .3) audio.sfx('groan', { pitch: .7, vol: .6 }); G.shake(.5); } if (world.off(H.p.x, H.p.z)) giantRide('glide'); } return; }
    if (world.atFeet(H.p.x, H.p.z)) giantRide('lift'); else if (world.onFace(H.p.x, H.p.z)) giantRide('wake'); else if (world.atTips(H.p.x, H.p.z)) giantRide('down'); }
  function updateHold(dt) {
    if (!siege) return; if (H.st === 'dead' || land !== 'hills') { if (land === 'hills') { world.lightBeacon(0, false); endHold(); } siege = null; return; }
    if (siege.t > 0) { if ((siege.t -= dt) > 0) return; if (siege.n >= 3) return won(); WAVES[siege.n].forEach((k, i) => setTimeoutG(() => { if (!siege) return; const [x, z] = RIM[(i + siege.n) % 4], f = foes.spawn(k, x, z, null); f.wave = 1; f.seen = 30; f.cool = rnd(.5, 1.5); fx.dust(f.p); audio.sfx('notice', { pan: G.pan(f.p) }); }, i * .5)); siege.out = false; siege.w = 2.4; return; }
    if ((siege.w -= dt) > 0) return; for (const f of foes.list) if (f.wave && f.st !== 'die') { f.seen = Math.max(f.seen, 6); siege.out = true; } if (foes.list.some(f => f.wave && f.st !== 'die')) return;
    siege.n++; world.feed(0, [.12, .4, .7, 1][siege.n]); audio.sfx('beacon', { pitch: .9 + siege.n * .1 }); G.shake(.3); fx.ember(at(spots.beacons[0], 4)); siege.t = siege.n < 3 ? 4 : 1; if (siege.n < 3) { ui.banner(siege.n === 1 ? 'The fire grows' : 'Once more', siege.n === 1 ? 'Two more times' : 'The last ones are the worst'); H.hp = Math.min(S.maxHp, H.hp + S.maxHp * .25); fx.heal(H.p); }
  }
  function won() { siege = null; S.f.high = 1; const b = spots.beacons[0]; post.flash('#ffc060', .7); G.shake(.8); audio.sfx('treasure'); G.calm = true; scenePan = { path: [b, { x: -4, z: -59 }, b], t: 0, d: 6 }; ui.banner('The high beacon burns', 'Every tower along the coast can see it'); setTimeoutG(() => ui.banner('Far off, another answers', ''), 3); setTimeoutG(() => { G.calm = false; learnHigh(); }, 6); save(); }
  function learnHigh() { S.maxFlask++; S.flask = S.maxFlask; ui.toast('One more flask', 'flask'); save(); }
  function talkHobb() { const q = story(); mount(false); G.paused = true; ui.talk('hobb', 'Hobb', TALK[q ? q.id : 'end'], () => { G.paused = false; for (const k of ['east', 'smoke', 'under', 'brother']) if (q && q.id === k) { S.f[k] = 1; if (k === 'smoke') S.f.under = 1; save(); } if (!S.f.hobb) { S.f.hobb = 1; save(); } }); }
  function greet() { if (!(S.bag.herb > 0)) { ui.toast('It sniffs at your bag. It would like bitterleaf.', 'herb'); audio.sfx('hare'); return; } S.bag.herb--; S.hare = true; audio.sfx('treasure'); fx.heal(hare.p); ui.banner('Ember grouse', mobile ? 'It follows you now' : 'It follows you now. H to ride'); save(); }
  function wish() { const c = 40 * (S.wishes + 1); if (S.wishes >= 3) { ui.toast('Far below, water hums a tune.'); audio.sfx('wish', { vol: .4 }); return; } if (S.embers < c) { audio.sfx('deny'); ui.toast('The well waits for more embers.', 'ember'); return; } S.embers -= c; S.wishes++; S.maxHp += 15; H.hp = S.maxHp; audio.sfx('wish'); fx.heal(H.p); ui.toast('You feel sturdier', 'heart'); save(); }
  function chest(i) { opened.push(i); world.openChest(i); audio.sfx('chest'); const c = chestInfo(i); fx.ember(at(spots.chests[i], .5)); if (c.bow) { S.bow = true; ui.banner('Willow bow', mobile ? 'Tap the weapon to change' : 'Keys 1 2 3 change weapon'); } if (c.embers) S.embers += c.embers; if (c.heart) { S.maxHp += c.heart; H.hp = S.maxHp; ui.toast(c.text, 'heart'); } if (c.flask) { S.maxFlask++; S.flask = S.maxFlask; ui.toast(c.text, 'flask'); } if (c.items) for (const k in c.items) give(k, c.items[k]); setTimeoutG(() => audio.sfx('treasure'), .3); save(); }
  function beacon(i) {
    const q = story(); if (i === 0 && q && ['hobb', 'imps', 'fish', 'cook'].includes(q.id)) { ui.toast(q.id === 'hobb' ? 'Ask Hobb first' : 'Not on an empty stomach. ' + q.text); audio.sfx('deny'); return; } if (i === 1 && !S.beacons[0]) { ui.toast('The lake beacon first'); return; } if (G.fight) { ui.toast('Not while they are near'); audio.sfx('deny'); return; }
    mount(false); go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); S.beacons[i] = true; const b = spots.beacons[i]; const x = b.x - H.p.x, z = b.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; world.lightBeacon(i); audio.sfx('beacon'); post.flash('#ffc060', .7); G.shake(.5); fx.ember(at(b, 2)); G.calm = true; rest({ x: H.p.x, z: H.p.z });
    scenePan = { s: b, t: 0, d: i === 2 ? 3 : 3.4 };
    if (i === 0) { S.time = 1; setTimeoutG(() => { world.setTime(1); ui.banner('Night falls', 'The lake burns bright. The road north is open.'); }, 1.4); setTimeoutG(() => { G.calm = false; learn('wave'); }, 3.6); }
    if (i === 1) { world.setGate(true); setTimeoutG(() => ui.banner('Two lamps burn', 'A gate groans open in the north'), 1.2); setTimeoutG(() => { G.calm = false; learn('burst'); }, 3.6); }
    if (i === 2) ending(); save();
  }
  function flame(i) { // one of the four in the east; two of them are guarded
    const g = guardOf(i); if (g) { ui.toast(`Not while ${g.title.replace('The ', 'the ')} keeps it`); audio.sfx('deny'); return; } if (G.fight) { ui.toast('Not while they are near'); audio.sfx('deny'); return; }
    mount(false); go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); S.flames.push(i); const n = S.flames.length, b = spots.beacons[i], x = b.x - H.p.x, z = b.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; world.lightBeacon(i); audio.sfx('beacon'); post.flash('#ffc060', .6); G.shake(.4); fx.ember(at(b, 2)); G.calm = true; rest({ x: H.p.x, z: H.p.z }); scenePan = { s: b, t: 0, d: 3 };
    setTimeoutG(() => ui.banner(['', 'One flame burns', 'Two flames burn', 'Three flames burn', 'Four flames burn'][n], n < 4 ? '' : 'Far up in the hills, somebody lights a fire back'), 1.2);
    setTimeoutG(() => { G.calm = false; if (n === 4) { S.maxFlask++; S.flask = S.maxFlask; ui.toast('One more flask', 'flask'); audio.sfx('treasure'); save(); } }, 3.4); save();
  }
  function wheel(i) { // two of them lift the gate to the hill stair
    if (G.fight) { ui.toast('Not while they are near'); audio.sfx('deny'); return; } mount(false); const w = spots.wheels[i], x = w.x - H.p.x, z = w.z - H.p.z, l = Math.hypot(x, z) || 1; H.dx = x / l; H.dz = z / l; go('cast'); H.sk = null; H.stage = 1; setAnim('cast'); S.wheels.push(i); world.turnWheel(i); audio.sfx('gate'); G.shake(.3); G.calm = true; const all = S.wheels.length >= spots.wheels.length, s = spots.stair;
    if (all) S.f.stair = 1; save(); setTimeoutG(() => { scenePan = { s, t: 0, d: 3.2 }; if (all) { world.openStair(); audio.sfx('gate', { pitch: .8 }); G.shake(.5); } else audio.sfx('deny', { pitch: .6 }); }, 1.3);
    setTimeoutG(() => ui.banner(all ? 'The gate is open' : 'Something heavy moves', all ? 'Night wind comes down the stair, and the smell of grass' : 'One more wheel'), 2);
    setTimeoutG(() => { G.calm = false; if (all) { S.maxHp += 15; H.hp = S.maxHp; ui.toast('You feel sturdier', 'heart'); audio.sfx('treasure'); for (let k = 0; k < 6; k++) addPick('ember', H.p.x, H.p.z, { pop: 1, n: 20 }); } save(); }, 4.6);
  }
  function learn(id) { const s = SKILLS[id]; ui.toast(`New skill: ${s.name}${mobile ? '' : '  (' + s.key + ')'}`, id); H.en = 100; audio.sfx('treasure'); }
  function ending() { S.time = 2; setTimeoutG(() => { world.setTime(2); audio.mood = 'dawn'; }, 1.2); const B = spots.beacons, path = [B[2], B[1], B[0]]; scenePan = { path, t: 0, d: 13 }; ui.cinema(true); setTimeoutG(() => ui.banner('Dawn', 'Every lamp in the valley burns'), 3); setTimeoutG(() => ui.ending(), 9.5); setTimeoutG(() => { ui.cinema(false); G.calm = false; H.st = 'free'; S.f.ended = 1; save(); }, 13.2); }
  function climb(a, b) { mount(false); go('climb'); setAnim('climb', true); H.ca = { x: H.p.x, z: H.p.z, y: H.p.y }; H.cb = { x: b.x, z: b.z, y: world.heightAt(b.x, b.z) }; H.ct = Math.max(.7, Math.abs(H.cb.y - H.ca.y) / 2.6); const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, up = H.cb.y > H.ca.y ? 1 : -1; H.dx = (b.x - a.x) / l * up; H.dz = (b.z - a.z) / l * up; }
  function openCook() { mount(false); go('cook'); setAnim('cook', true); H.restT = 1e9; rest({ x: H.p.x, z: H.p.z }); ui.cook(S, (how, ids) => { const id = cook(how, ids); for (const k of ids) { S.bag[k]--; if (S.bag[k] <= 0) delete S.bag[k]; } const isNew = id !== 'mush' && !S.known[id]; if (isNew) S.known[id] = 1; S.food[id] = (S.food[id] || 0) + 1; S.slot = id; S.f.cooked = 1; audio.sfx('cook'); setTimeoutG(() => audio.sfx(id === 'mush' ? 'deny' : 'catch'), .7); fx.ember(at(spots.campfire, .8)); save(); return { id, isNew, dish: DISHES[id] || MUSH }; }, () => { if (H.st === 'cook') { go('free'); H.an = ''; G.smile(); } }); }

  function startBoss(hard = false) { mount(false); world.setGate(false); boss.start(hard); ui.banner('The Cinder Warden', hard ? 'It remembers you' : 'Keeper of the stolen light'); audio.sfx('gate'); S.f.court = 1; H.p.z = Math.min(H.p.z, spots.bossGate.z - 3); }
  G.bossDead = hard => { S.won = true; if (hard) { S.hardWon = true; } setTimeoutG(() => { world.setGate(true); ui.banner(hard ? 'White heat, broken' : 'The Warden rests', hard ? 'Your ember blade burns hotter' : 'Take back the light'); audio.sfx('treasure'); const c = spots.bossCentre; for (let i = 0; i < 10; i++) addPick('ember', c.x, c.z, { pop: 1, n: 12 }); rest({ x: H.p.x, z: H.p.z }); save(true); }, 3.2); };

  function place(x, z) { H.p.set(x, 0, z); world.collide(H.p, H.r); H.p.y = world.heightAt(H.p.x, H.p.z); H.kx = H.kz = H.vx = H.vz = 0; cam.copy(H.p); if (hare && S.hare) hare.p.set(H.p.x - 1.5, H.p.y, H.p.z + 1); }

  // ---------- hero step ----------
  const take = k => { if (inp.buf && inp.buf.k === k) { inp.buf = null; return true; } return false; };
  function step(dt) {
    H.t += dt; H.inv -= dt; H.cool -= dt; H.parryCool -= dt; if (H.riposte > 0) H.riposte -= dt; if (H.slowEat > 0) H.slowEat -= dt; for (const k in H.buffs) if ((H.buffs[k] -= dt) <= 0) delete H.buffs[k];
    if (H.st !== 'dead') H.en = Math.min(100, H.en + dt * 1.5); if (inp.buf && (inp.buf.t -= dt) <= 0) inp.buf = null;
    if (H.pend) { H.pend.t -= dt; if (H.pend.t <= 0) { const p = H.pend; H.pend = null; damage(p.dmg, p.src); } }
    const w = wantDir(); let mvx = 0, mvz = 0; const can = !G.calm;
    const acts = (d = true, p = true, a = true) => { if (!can || !inp.buf) return false; const k = inp.buf.k; if (d && k === 'dodge') { if (H.mount) { mount(false); } if (dodge()) { inp.buf = null; return true; } } if (p && k === 'parry') { mount(false); if (parry()) { inp.buf = null; return true; } } if (a) { if (k === 'attack') { mount(false); inp.buf = null; attack(); return true; } if (k === 'wave' || k === 'burst') { mount(false); inp.buf = null; return skill(k); } } return false; };
    switch (H.st) {
      case 'free': {
        if (acts()) break; const L = Math.min(1, Math.hypot(inp.mx, inp.mz)), sp = (H.mount ? 9.6 : 5.1) * (H.buffs.swift ? 1.22 : 1) * (H.slowEat > 0 ? .55 : 1) * (H.chill > 0 ? .6 : 1) * (L < .55 && L > .15 ? .55 : 1);
        if (w && can) { H.dx = w.x; H.dz = w.z; mvx = w.x * sp; mvz = w.z * sp; H.walk = (H.walk || 0) + dt * sp; if (H.walk > (H.mount ? 3 : 1.7)) { H.walk = 0; audio.sfx(H.mount ? 'hop' : 'step', { vol: .6 }); if (H.mount) fx.dust(H.p); } } const calm = !(w && can) && !H.mount && !G.fight && !boss.on; H.still = calm ? (H.still || 0) + dt : 0; if (H.still > 7) { H.still = rnd(-6, 0); G.smile(); } H.smile = calm ? (H.smile || 0) - dt : 0;
        if (H.smile > 0) { if (H.an !== 'smile') { H.dx = .36; H.dz = .93; setAnim('smile'); } } else setAnim(H.mount ? 'ride' : w && can ? 'run' : 'idle', true, H.buffs.swift ? 1.2 : 1);
        if (inp.atk && inp.atkT > .16 && !inp.buf) press('attack'); break; }
      case 'atk': { const s = H.cur, k = H.k, a = s.wind * k, b = a + s.act * k, c = b + s.rec * k;
        if (H.t < a) { if (acts(true, true, false)) break; if (w && H.t < a * .6 && !H.near) { H.dx = w.x; H.dz = w.z; } } if (H.stage === 0 && H.t >= a) { H.stage = 1; swing(s); }
        if (H.t < b && s.push) { const room = H.near ? clamp((H.near.d - .55) / s.push, 0, 1.6) : .6; const v = s.push * room / (a + s.act * k); mvx = H.dx * v; mvz = H.dz * v; }
        if (H.t >= a && H.t < b + .02 && !s.shot) sweepHit(s); if (H.t >= b) { if (acts(true, true, H.t > b + s.rec * k * .32)) break; if (inp.atk && H.t > c - .03) { H.lastAtk = G.T; attack(); break; } }
        H.lastAtk = G.T; if (H.t > c) { go('free'); H.an = ''; } break; }
      case 'dodge': { const k = H.t / DODGE.time, v = DODGE.dist / DODGE.time * (1.45 - k * .9); mvx = H.rx * v; mvz = H.rz * v; if (k > .72 && acts(false, true, true)) { H.cool = DODGE.cool; break; } if (k >= 1) { H.cool = DODGE.cool; go('free'); H.an = ''; } break; }
      case 'parry': if (H.t > PARRY.guard && acts()) { break; } if (H.t > PARRY.guard + PARRY.rec) { H.parryCool = .06; go('free'); H.an = ''; } break;
      case 'cast': if (H.sk && H.stage === 0 && H.t > .26) { H.stage = 1; castNow(); } if (H.t > (H.sk ? .5 : 1)) { if (acts() || !G.calm || H.t > 1.6) { go('free'); H.an = ''; } } break;
      case 'hurt': if (H.t > .16 && acts(true, true, false)) break; if (H.t > .3) { go('free'); H.an = ''; } break;
      case 'climb': { const k = clamp(H.t / H.ct), up = H.cb.y > H.ca.y, y = up ? clamp(k * 1.15) : clamp((k - .13) * 1.15), h = up ? clamp((k - .8) * 5) : clamp(k * 5); H.p.set(H.ca.x + (H.cb.x - H.ca.x) * h, H.ca.y + (H.cb.y - H.ca.y) * y, H.ca.z + (H.cb.z - H.ca.z) * h); if ((H.clk = (H.clk || 0) + dt) > .3) { H.clk = 0; audio.sfx('step', { pitch: .7 }); } if (k >= 1) { go('free'); H.an = ''; } hero.group.position.copy(H.p); hero.face(H.dx, H.dz); return; }
      case 'cook': if ((H.restT -= dt) <= 0) { go('free'); H.an = ''; } break;
      case 'fish': updateFish(dt); break;
    }
    const fr = Math.exp(-10 * dt); H.p.x += (mvx + H.kx) * dt; H.p.z += (mvz + H.kz) * dt; H.kx *= fr; H.kz *= fr; H.vx = mvx; H.vz = mvz;
    if (H.st !== 'fish') world.collide(H.p, H.mount ? .5 : H.r); const y = world.heightAt(H.p.x, H.p.z); H.p.y += (y - H.p.y) * Math.min(1, dt * 18);
    if (hopV || hop > 0) { hop += hopV * dt; hopV -= 17 * dt; if (hop <= 0) { hop = hopV = 0; fx.dust(H.p); } }
    H.hy = (H.mount ? 1.35 : 0) + hop; hero.group.position.set(H.p.x, H.p.y + H.hy, H.p.z); hero.face(H.dx, H.dz);
  }

  // ---------- camera ----------
  const cam = new THREE.Vector3(), look = new THREE.Vector3(); let zoom = 1, seed = 0, pitch = 46 * DEG;
  function moveCamera(dt) {
    const asp = G.size.w / G.size.h, far = land === 'fog' || land === 'sea' ? 220 : CH2[land] && world.far ? world.far : world.wide ? 260 : 90; if (camera.far !== far) { camera.far = far; camera.updateProjectionMatrix(); } let D = asp < .8 ? 38 : G.size.h < 480 ? 25 : 28; V.copy(H.p); if (G.look0) { V.x += G.look0.x; V.z += G.look0.z; }
    if (H.vx || H.vz) { V.x += H.vx * .2; V.z += H.vz * .16; } if (boss.on) { V.lerp(V2.set(boss.p.x, H.p.y, boss.p.z), .32); D *= boss.frame || (asp < .8 ? 1.12 : 1.2); } if (H.mount) D *= 1.12; let P = (land ? 46 : 48) * DEG, fov = 30; if (land === 'fog' && world.aloft) { P = 15 * DEG; fov = asp < .8 ? 48 : 42; D = asp < .8 ? 31 : 27; V.y += asp < .8 ? 3.2 : 4.4; V.z -= 3; V.x += (.2 - V.x) * .6; } else if (world.awake || world.chase) { const u = asp < .8; P = (u ? 17 : 19) * DEG; fov = u ? 58 : 48; D = u ? 30 : 25; V.y += 1.6; V.z -= 9.5; const n0 = clamp(land === 'hills' ? (-53.5 - H.p.z) / 3.5 : (H.p.z - 6) / 12), n = n0 * n0 * (3 - 2 * n0); V.x -= n * 4; /* past the beacon, which would stand before her */ if (land === 'hills') { const q = clamp(behind.t / 5); P -= 5 * DEG * q; V.y += 3.2 * q; } } // behind her everything rolls up
    else if (CH2[land] && world.vista && !boss.on) { const e = world.vista(H.p), v = world.view; P -= e * v.pitch * DEG; fov += e * v.fov; D += e * (v.back - 4); V.y += e * v.up; V.z -= e * 4; }
    else if (land === 'fog' && world.stage === 'standing') { const k = clamp((12 - H.p.z) / 11), e = k * k * (3 - 2 * k), u = asp < .8; P -= e * 38 * DEG; fov += e * (u ? 22 : 14); D += e * (u ? -10 : -3); V.y += e * (u ? 5.2 : 5.6); V.z -= e * 3; V.x += (.4 - V.x) * e * .45; } else if (land === 'fog') { const k = clamp((-23 - H.p.z) / 8), e = k * k * (3 - 2 * k); V.x += (.4 - V.x) * e * .6; V.y += e * 1.2; V.z -= e * (asp < .8 ? 7.2 : 6) * (1 - .75 * clamp((-34 - H.p.z) / 7)); D *= 1 + e * (asp < .8 ? .28 : .42); } if (F.on) { V.x += H.dx * 2.5; V.z += H.dz * 2.5; D *= .82; } if (H.st === 'cook') D *= .8;
    let k = 1 - Math.exp(-dt * 6.5); if (scenePan) { scenePan.t += dt; const p = scenePan; if (p.path) { const u = clamp(p.t / (p.d - 1)) * (p.path.length - 1), i = Math.min(p.path.length - 2, u | 0), f = u - i, e = f * f * (3 - 2 * f), a = p.path[i], b = p.path[i + 1]; const x = a.x + (b.x - a.x) * e, z = a.z + (b.z - a.z) * e; V.set(x, world.heightAt(x, z), z); D *= 1.25; k = 1 - Math.exp(-dt * 3); if (p.t > p.d) { scenePan = null; cam.copy(H.p); } } else { V.lerp(at(p.s, 1.5).clone(), .8); D *= 1.12; k = 1 - Math.exp(-dt * 2.6); if (p.t > p.d) scenePan = null; } }
    cam.lerp(V, k); zoom += (D - zoom) * (zoom === 1 ? 1 : 1 - Math.exp(-dt * 2.5)); shake = Math.max(0, shake - dt * 2.2); seed += dt * 34; nudge.multiplyScalar(Math.exp(-dt * 9)); const sh = shake * shake * .45, sx = Math.sin(seed * 1.7) * sh, sy = Math.sin(seed * 2.3 + 1) * sh;
    look.set(cam.x + nudge.x + sx, cam.y + .9, cam.z + nudge.y + sy + (asp < .8 && !F.on ? 1.5 : 0));   // upright phones: the hero stands above the buttons
    camera.own = fov; if (!cine && Math.abs(fov - camera.fov) > .01) { camera.fov += (fov - camera.fov) * k; camera.updateProjectionMatrix(); } pitch += (P - pitch) * (zoom === 1 ? 1 : k); P = pitch; camera.position.set(look.x, look.y + Math.sin(P) * zoom, look.z + Math.cos(P) * zoom); camera.lookAt(look); camera.updateMatrixWorld(); if (cine) { cine.view(camera, asp); camera.position.x += sx * 1.6; camera.position.y += sy * 1.6; camera.updateMatrixWorld(); }
  }
  function project(v) { const p = v.clone().project(camera); return { x: (p.x * .5 + .5) * G.size.w, y: (-p.y * .5 + .5) * G.size.h }; }
  G.project = project; Object.defineProperty(G, 'cine', { get: () => cine });

  // ---------- what the player reads ----------
  const AT = { boat: () => world.quay, mat: () => { let b = null, d = 1e9; mats.forEach((p, i) => { if (!S.mats.includes(i) && dist(p) < d) { d = dist(p); b = p; } }); return b; }, onward: () => spots.next, run: () => spots.run, feet: () => spots.feet, cheek: () => spots.cheek, tips: () => lands.of('fog').tips, north: () => spots.north, sleeper: () => spots.sleeper, keeper: () => spots.keeper, flame2: () => spots.beacons[0], drain: () => door('drain')?.here, hatch: () => door('hatch')?.here, stair: () => door('stair')?.here, wheel: () => { let b = null, d = 1e9; (spots.wheels || []).forEach((w, i) => { if (!S.wheels.includes(i) && dist(w) < d) { d = dist(w); b = w; } }); return b; }, home: () => WAY, gorge: () => SIGN[''], flame: () => { let b = null, d = 1e9; spots.beacons.forEach((c, i) => { if (!burns(i) && dist(c) < d) { d = dist(c); b = c; } }); return b; }, echest: () => { let b = null, d = 1e9; spots.chests.forEach((c, i) => { if (!opened.includes(i) && dist(c) < d) { d = dist(c); b = c; } }); return b; }, hobb: () => spots.hobb, dock: () => spots.dock, fire: () => spots.campfire, spear: () => spots.spear, gate: () => spots.bossGate, boss: () => spots.bossCentre, beacon0: () => spots.beacons[0], beacon1: () => spots.beacons[1], beacon2: () => spots.beacons[2], imp: () => { let b = null, d = 1e9; for (const f of foes.list) if (f.kind === 'imp' && f.st !== 'die') { const q = dist(f.p); if (q < d) { d = q; b = f.p; } } return b || spots.campfire; } };
  let spot = null, hint = '', useT = 0;
  function hints() { if (cine?.steer && cine.t < 4) return mobile ? 'Steer with your thumb' : 'A and D to steer'; if (!G.started || G.calm || G.paused || H.st === 'dead') return ''; if (!S.f.moved) return mobile ? 'Left thumb to walk' : 'W A S D to walk'; if (G.fight && !boss.on) { if (!S.f.swung) return mobile ? 'Tap the blade' : 'J or click to strike'; if (!S.f.dodged) return mobile ? 'Dodge with the boot' : 'Space to dodge'; if (!S.f.parried && S.kills.imp > 0) return mobile ? 'Shield just before the blow lands' : 'K just before the blow lands'; } if (H.hp < S.maxHp * .45 && !S.f.ate) return mobile ? 'Tap the flask to drink' : 'F to drink'; return ''; }
  function hud(dt) {
    const q = story(), t = q && AT[q.at](); ui.hud({ ...G.shop.hud(), hp: H.hp, maxHp: S.maxHp, en: H.en, embers: S.embers, weapon: S.weapon, spear: S.spear, bow: S.bow, slot: S.slot, slotN: S.slot === 'flask' ? S.flask : S.food[S.slot] || 0, wave: S.beacons[0], burst: S.beacons[1], buffs: H.buffs, hare: S.hare, mount: H.mount, fight: G.fight || boss.on });
    ui.objective(q ? q.text : '', q && q.n ? `${Math.min(q.n, q.count(S))} / ${q.n}` : ''); ui.boss(boss.on && boss.st !== 'die' && !(boss.wild && boss.st === 'intro') ? { name: boss.title ? boss.title : boss.hard ? 'Cinder Warden, white heat' : 'The Cinder Warden', hp: boss.hp / boss.max, poise: boss.stun ? 1 : 1 - boss.poise / 100, stun: boss.stun } : null);
    if (t && !world.awake && !world.wide && !G.fight && !boss.on && !G.calm && !F.on && G.started) { const p = project(V.set(t.x, world.heightAt(t.x, t.z) + (land === 'fog' && world.aloft ? 1 : 3.1), t.z)), d = dist(t), behind = t.z > H.p.z + 22; ui.marker({ x: behind ? G.size.w / 2 + (t.x - H.p.x) * 40 : p.x, y: behind ? G.size.h * 2 : p.y, d }); } else ui.marker(null);
    ui.bars(foes.list.filter(f => f.st !== 'die' && (f.show > 0 || f.st === 'stagger') && f.hp < f.max).map(f => ({ id: f, k: f.hp / f.max, stun: f.st === 'stagger', ...project(V.set(f.p.x, f.p.y + f.h + .45, f.p.z)) })));
    spot = spotNow(); if (useT > 0) { useT -= dt; if (spot) on.use(true); } ui.prompt(spot ? spot.text : F.on && ['ready', 'done'].includes(F.ph) ? 'Leave' : null); const h = hints(); if (h !== hint) { hint = h; ui.hint(h); }
    const a = world.areaAt(H.p.x, H.p.z); if (a && a.id !== areaId && !cine && !world.awake && !world.chase) { areaT += dt; if (areaT > .5 || !areaId) { const first = !areaId; areaId = G.area = a.id; areaT = 0; if ((!first || G.started) && world.stage !== 'standing') ui.area(a.name); } } else areaT = 0;
  }

  // ---------- input ----------
  const press = k => { inp.buf = { k, t: k === 'attack' ? .28 : .2 }; };
  const on = { get region() { return land; }, travel,
    start() { if (G.started) return; G.started = true; ui.title(false); audio.unlock(); },
    stick(x, z) { inp.stick.x = x; inp.stick.z = z; }, attack(d, aimAt) { if (F.on) return fishPress(d); inp.atk = d; if (d) { inp.atkT = 0; inp.aim = aimAt || null; press('attack'); } }, parry() { press('parry'); }, dodge() { if (F.on) return cancelFish(); press('dodge'); }, skill(k) { press(k); },
    use(d = true) { if (F.on) { if (F.ph === 'ready' && d === 'leave') cancelFish(); else fishPress(d); return; } if (d && !G.paused) { if (spot) { audio.sfx('ui'); const s = spot; spot = null; useT = 0; s.fn(); } else useT = .45; } }, leave() { if (F.on) cancelFish(); else on.use(true); }, eat() { if (['free', 'atk', 'dodge'].includes(H.st) && !G.calm) eat(); }, slot(n) { cycleSlot(n); }, weapon(w) { if (H.st !== 'atk' || H.t > .2) weapon(w ?? 0); }, mount() { if (S.hare) mount(!H.mount); },
    arrow() { if (!G.paused) G.arrows.cycle(); }, pause(b) { G.paused = b; if (b) { inp.atk = false; inp.keys.clear(); inp.stick.x = inp.stick.z = 0; } }, sound(b) { S.sound = b; audio.setSound(b); save(); }, flash(b) { S.flash = b; sprites.plain = !b; save(); }, music(b) { S.music = b; audio.setMusic(b); save(); }, again() { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } G.noSave = true; location.reload(); },
    get state() { return S; }, get fishing() { return F.on; }, journey, map() { return { world: { land: land === 'high' && H.p.z < -88 ? 'cliff' : land, open: r => r === 1 || !!S.f.landed }, canvas: world.minimap, hero: H.p, dir: [H.dx, H.dz], goal: (q => q && AT[q.at]())(story()), beacons: spots.beacons.map((b, i) => ({ ...b, on: burns(i) })), dock: spots.dock, fire: spots.campfire, chests: opened.map(i => spots.chests[i]), hidden: G.shop.chests(spots.chests, opened), name: NAMES2[land] ? NAMES2[land] : land === 'fog' ? world.aloft ? 'Above the Clouds' : 'The Hill in the Clouds' : land === 'hills' ? 'The Beacon Hills' : land === 'deeps' ? 'The Undercroft' : east ? 'The east' : 'The valley' }; },
  };
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  G.key = (c, d) => { if (d) audio.unlock(); if (ui.key(c, d)) return; if (d && inp.keys.has(c)) return; if (d) { inp.keys.add(c); if (!G.started) on.start(); } else inp.keys.delete(c); if (G.paused) return;
    if (c === 'KeyJ' || c === 'Enter') on.attack(d); else if (c === 'KeyE') on.use(d); else if (!d) return; else if (c === 'KeyK' || c === 'ShiftLeft') on.parry(); else if (c === 'Space') on.dodge(); else if (c === 'KeyQ') on.skill('wave'); else if (c === 'KeyR') on.skill('burst'); else if (c === 'KeyF') on.eat(); else if (c === 'KeyG') on.slot(1); else if (c === 'KeyH') on.mount(); else if (c === 'Digit1') on.weapon('sword'); else if (c === 'Digit2') on.weapon('spear'); else if (c === 'Digit3') on.weapon('bow'); else if (c === 'Digit4') on.weapon('dagger'); else if (c === 'KeyC') on.arrow(); };
  let padOld = []; function pad() { const p = navigator.getGamepads?.()[0]; if (!p) return null; const b = p.buttons.map(x => x.pressed), hit = i => b[i] && !padOld[i], rel = i => !b[i] && padOld[i]; if (b.some(Boolean) && !G.started) on.start(); if (ui.pad(b, padOld)) { padOld = b; return null; } if (!G.paused) { if (hit(2)) on.attack(true); if (rel(2)) on.attack(false); if (hit(0)) on.use(true); if (rel(0)) on.use(false); if (hit(1)) on.dodge(); if (hit(5) || hit(4)) on.parry(); if (hit(3)) on.eat(); if (hit(6)) on.skill('wave'); if (hit(7)) on.skill('burst'); if (hit(12)) on.weapon(0); if (hit(13)) on.slot(1); if (hit(14)) on.mount(); } if (hit(9)) ui.toggle('menu'); if (hit(8)) ui.toggle('map'); padOld = b; const [x, y] = p.axes; return Math.hypot(x, y) > .25 ? { x, z: y } : null; }

  // ---------- frame ----------
  function update(real) {
    const p = pad(); inp.mx = inp.stick.x + (p ? p.x : 0); inp.mz = inp.stick.z + (p ? p.z : 0); for (const k of inp.keys) if (MOVE[k]) { inp.mx += MOVE[k][0]; inp.mz += MOVE[k][1]; } if (inp.atk) inp.atkT += real; if (!S.f.moved && G.started && Math.hypot(inp.mx, inp.mz) > .3) S.f.moved = 1;
    let dt = real; if (stop > 0) { stop -= real; dt = 0; } else if (slowT > 0) { slowT -= real; dt *= slowK; } G.T += dt;
    if (!G.paused && dt > 0) {
      const n = Math.max(1, Math.ceil(dt / .0168)), h = dt / n; for (let i = 0; i < n; i++) { step(h); G.fight = foes.update(h); G.arrows.update(h); G.shop.update(h); warden.update(h * (warden.k ?? 1)); for (const g of guards) g.update(h * (g.k ?? 1), g === skaldra ? land === 'peaks' : east); }
      if (!land && !S.won && !boss.on && S.beacons[1] && H.st !== 'dead' && Math.hypot(H.p.x - spots.bossCentre.x, H.p.z - spots.bossCentre.z) < 13.5 && H.p.z < spots.bossGate.z - 2.5) startBoss(false);
      for (let i = later.length; i--;) if ((later[i].t -= dt) <= 0) { const l = later.splice(i, 1)[0]; l.fn(); }
      updateHold(dt); updateGiant(dt); updateHare(dt); updateCross(dt); updatePicks(dt); updateMats(dt); tells.update(dt); if ((saveT += dt) > 8) { saveT = 0; if (!G.noSave && G.started && !G.fight) save(); }
    }
    G.dark = land ? world.night > .5 : S.time === 1; world.update(G.paused ? real * .5 : dt || real * .1, cine?.focus || H.p, camera, G.size.h * (G.pr || 1)); omen.update(dt); if (land === 'high' && H.st !== 'dead' && H.p.z < -80 && !(S.rest?.z < -70)) S.rest = { x: 1, z: -81 }; fx.update(dt); moveCamera(real); behind.update(dt, H.p); sprites.update(G.paused ? real : dt, camera); hud(real);
    const hp = project(V.set(H.p.x, H.p.y + 1, H.p.z)); post.setFocus(cine || land === 'fog' && world.aloft ? .6 : clamp(1 - hp.y / G.size.h, .1, .9)); audio.music({ mood: land ? (G.dark ? 1 : 0) : S.time, area: areaId, fight: G.fight ? 1 : 0, boss: boss.on && boss.st !== 'die' ? boss.phase : 0, quiet: H.st === 'dead' });
  }
  function init() {
    const rest0 = S.rest; enter(''); opened.forEach(i => world.openChest(i, true)); S.east.forEach(i => lands.of('east').openChest(i, true)); S.flames.forEach(i => lands.of('east').lightBeacon(i, true)); enter('east'); if (first !== 'east') { if (first) { restore(first); if (BESIDE[first]) restore(BESIDE[first]); } enter(first); } S.rest = rest0; const p = S.pos || (CH2[land] ? at2(land) : [spots.spawn.x, spots.spawn.z]); place(p[0], p[1]); hero.setWeapon(S.weapon); { const w = lands.of(''); S.beacons.forEach((b, i) => b && w.lightBeacon(i, true)); w.setTime(S.time, true); w.setGate(S.beacons[1], true); if (S.spear) w.takeSpear?.(true); } audio.setSound(S.sound); audio.setMusic(S.music); S.flash ??= true; sprites.plain = !S.flash; ui.title(true, !!S.f.hobb);
    { const h = lands.of('').spots.hobb; hobb.group.position.set(h.x, lands.of('').heightAt(h.x, h.z), h.z); hobb.setAnim('idle', { loop: true }); hobb.face(0, 1); } moveCamera(1);
  }
  const tam = sprites.make('keeper'); extras.hills.push(tam.group); tam.group.visible = false;
  const hobb = sprites.make('hobb'); extras[''].push(hobb.group); let spearPick = null; if (!world.takeSpear && spots.spear) { spearPick = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex('spear'), alphaTest: .4 })); spearPick.scale.setScalar(1.3); spearPick.position.copy(at(spots.spear, 1)); spearPick.visible = !S.spear; scene.add(spearPick); }
  for (const id of ['', 'east']) { // a signpost where the gorge begins, on both sides
    const east = id === 'east', GATE = SIGN[id], world = lands.of(id), scene = lands.stageOf(id);
    const c = document.createElement('canvas'); c.width = 26; c.height = 30; const g = c.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
    R(11, 4, 4, 26, '#2a1a14'); R(12, 5, 2, 24, '#7a5236'); const l = east ? -1 : 1; for (let i = 0; i < 5; i++) { const w = 21 + (i < 3 ? i : 4 - i) * 2, x = l > 0 ? 2 : 24 - w; R(x, 7 + i * 2, w - 1, 2, i === 0 || i === 4 ? '#2a1a14' : ['', '#c08a55', '#a87447', '#8c5d38'][i]); } R(6, 11, 13, 1, '#3a241a'); R(l > 0 ? 17 : 7, 10, 1, 3, '#3a241a');
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide })), x = GATE.x, z = GATE.z; m.position.set(x, world.heightAt(x, z) + 1.42, z); m.rotation.x = -.3; m.castShadow = true; scene.add(m);
    const lc = document.createElement('canvas'); lc.width = 256; lc.height = 64; const q = lc.getContext('2d'); q.font = '800 44px Alegreya, Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = '#1b1210'; const word = east ? 'Valley' : 'East'; q.strokeText(word, 128, 32); q.fillStyle = '#ffd98a'; q.fillText(word, 128, 32);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const ls = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, fog: false })); ls.scale.set(3.4, .85, 1); ls.position.set(x, world.heightAt(x, z) + 3.5, z); ls.renderOrder = 20; scene.add(ls);
  }
  addEventListener('pagehide', () => { if (!G.noSave && G.started) save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && G.started && !G.noSave) save(); });
  // Draw the other land once behind the loading picture, so crossing over never stutters.
  G.drawAll = (id, x, z) => { const off = []; world.update(.016, H.p, camera, 700); camera.position.set(x, 21, z + 19); camera.lookAt(H.p); camera.updateMatrixWorld(); sprites.update(0, camera); lands.stage.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); post.render(.016); for (const o of off) o.frustumCulled = true; };
  G.warm = () => {
    const back = land, from = H.p.clone(), look = (id, x, z) => { // draws everything of a land, also what is out of sight, with the hero and the foes in it
      if (land !== id) enter(id); const y = world.heightAt(x, z), off = []; H.p.set(x, y, z); hero.group.position.copy(H.p); if (world.stages) { drawLand(id, x, z); } world.update(.016, H.p, camera, 700); camera.position.set(x, y + 21, z + 19); camera.lookAt(H.p); camera.updateMatrixWorld(); updatePicks(0); sprites.update(0, camera);
      lands.stage.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; off.push(o); } }); post.render(.016); for (const o of off) o.frustumCulled = true; };
    for (const id of ['', 'east']) if (id !== back) look(id, ...PASS[id ? '' : 'east'].to); if (BESIDE[back] && PASS[back]) look(BESIDE[back], ...PASS[back].to); look(back, from.x, from.z); H.p.copy(from); hero.group.position.copy(from); moveCamera(1);
  };
  return Object.assign(G, { on, travel, enter, inp, F, init, update, save, place, story, startBoss, hero, fishPress, spotNow });
}
