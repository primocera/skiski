// The day: guests, cooking, serving, money and stars, and the camera that ties it together.
import * as THREE from 'three';
import { U, env, applyClock, clamp, damp, lerp, smooth, angleDelta, MOBILE } from './shared.js';
import { Layout, newLayout, FY, Z0, EXIT } from './layout.js';
import { createRoom } from './room.js';
import { createCook } from './cook.js';
import { createDecor } from './decor.js';
import { kitMat } from './kit.js';
import { ITEMS, FLOORS, PAPERS, COUNTER_Y, TABLE_Y } from './items.js';
import { RECIPES, STEP_STATION, carryGeo, panGeo, dishGeo } from './food.js';
import { createPerson, GUESTS } from './creatures/people.js';

const KEY = 'lark-ladle-save-1', STARS = [0, 16, 55, 115, 185], COUNT = [4, 6, 7, 9, 10, 12, 12], WALK = 3.1, GUEST_WALK = 1.9;
const TOOLS = { knife: ['Sharp knife', 'chop', 'Easier cuts', 45], pan: ['Copper pan', 'fry', 'Longer golden moment', 55], shoes: ['Soft shoes', 'walk', 'Walk faster', 50], charm: ['Lucky bell', 'serve', 'Patient guests, bigger tips', 60] };
const COLORS = { tilda: '#d9702e', bram: '#c79a3a', poppy: '#e8485a', pim: '#e3a01f', rowan: '#2f6b62', nessa: '#6fae6a', otto: '#4a78c8', mei: '#e07fa4', juniper: '#5a47b8', sol: '#e07f2a', quill: '#7a3f8c' };

export function createGame({ scene, camera, world, fx, audio, ui }) {
  let S; const fresh = () => ({ v: 1, day: 1, done: 0, coins: 120, pts: 0, layout: newLayout(), up: { knife: 0, pan: 0, shoes: 0, charm: 0 }, met: {}, hint: {}, opt: { sound: true, music: true, quality: 'auto' }, eve: false, today: { coins: 0, hearts: 0 } });
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch { /* private mode */ } if (!S || S.v !== 1) S = fresh();
  const save = () => { S.layout = layout.save(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* full or private */ } };
  const layout = new Layout(JSON.parse(JSON.stringify(S.layout))), room = createRoom(scene, layout); room.rebuild();
  const cook = createCook({ scene, fx, audio, ui, room }), chef = createPerson('chef'), guests = []; scene.add(chef.group);
  const wallet = { get coins() { return S.coins; }, set coins(v) { S.coins = v; }, get day() { return S.day; }, stations: () => kinds(S.day) };
  const decor = createDecor({ scene, camera, layout, room, fx, audio, ui, wallet, changed: save });
  const dishMat = kitMat({ side: THREE.DoubleSide }), G = { S, layout, room, cook, decor, guests, chef, speed: 1, mode: 'home', size: { w: 1, h: 1 }, stats: { rescued: 0 }, save };
  const dishMesh = (g, mat = dishMat) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const stars = p => STARS.filter(s => p >= s).length, kinds = d => [...new Set(['pantry', ...Object.values(RECIPES).filter(r => r.day <= d).flatMap(r => r.steps.map(s => STEP_STATION[s]))])], menu = () => Object.keys(RECIPES).filter(r => RECIPES[r].day <= S.day && RECIPES[r].steps.every(s => layout.stations.some(q => q.kind === STEP_STATION[s] && q.at)));

  // ---------- cook ----------
  const P = G.player = { x: 0, z: 5.2, yaw: 0, path: null, goal: null, act: null, carry: null, sp: 0, step: 0 }, joy = { on: false, x: 0, y: 0 }, keys = new Set(); let carryMesh = null;
  const setCarry = d => { P.carry = d; if (carryMesh) { chef.hold.remove(carryMesh); carryMesh = null; } if (d) { carryMesh = dishMesh(carryGeo(d.r, d.step)); chef.hold.add(carryMesh); carryMesh.scale.setScalar(0.01); } chef.state.carry = !!d; ui.carry(d); };
  const next = d => RECIPES[d.r].steps[d.step], finished = d => d.step >= RECIPES[d.r].steps.length;
  function walkTo(i, j, act, face) { const p = layout.path(P.x, P.z, i, j) || layout.path(P.x, P.z, i, j, true); if (!p) return false; p.shift(); if (!p.length) p.push([i + 0.5, j + 0.5]); P.path = p; P.act = act || null; P.goal = face || null; return true; }
  function collide() { // keep the cook out of furniture and walls
    const r = 0.24, push = (x0, z0, x1, z1) => { const cx = clamp(P.x, x0, x1), cz = clamp(P.z, z0, z1), dx = P.x - cx, dz = P.z - cz, d = Math.hypot(dx, dz); if (d >= r) return; if (d > 1e-4) { P.x = cx + dx / d * r; P.z = cz + dz / d * r; } else { const a = P.x - x0, b = x1 - P.x, c = P.z - z0, e = z1 - P.z, m = Math.min(a, b, c, e); if (m === a) P.x = x0 - r; else if (m === b) P.x = x1 + r; else if (m === c) P.z = z0 - r; else P.z = z1 + r; } };
    const h = layout.W / 2, f = layout.zf, t = 0.18; for (let k = 0; k < 2; k++) { for (const q of layout.d.items) { const it = ITEMS[q.id]; if (it.layer !== 'floor') continue; const [w, d] = layout.dims(q), s = it.seats ? 0.22 : 0.1; if (Math.abs(P.x - q.i - w / 2) > w / 2 + 1 || Math.abs(P.z - q.j - d / 2) > d / 2 + 1) continue; push(q.i + s, q.j + s, q.i + w - s, q.j + d - s); }
      push(-h - t, Z0 - t, h + t, Z0); push(-h - t, Z0, -h, f); push(h, Z0, h + t, f); push(-h - t, f, -0.85, f + t); push(0.85, f, h + t, f + t); if (layout.d.terrace) { const e = layout.z1; push(-h - 0.05, f + 0.4, -h + 0.05, e); push(h - 0.05, f + 0.4, h + 0.05, e); push(-h, e - 0.05, -1.05, e + 0.05); push(1.05, e - 0.05, h, e + 0.05); } }
    for (const c of world.colliders) { const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 0) { P.x = c.x + dx / d * m; P.z = c.z + dz / d * m; } } const R = Math.hypot(P.x, P.z); if (R > 27) { P.x *= 27 / R; P.z *= 27 / R; }
  }
  const dist = (x, z) => Math.hypot(x - P.x, z - P.z), nearSt = st => st.at && dist(st.at[0] + 0.5, st.at[1] + 0.5) < 0.85 || dist(st.x, st.z) < 1.25;
  const hint = k => { if (!S.hint[k]) { S.hint[k] = 1; } };

  // ---------- stations ----------
  const green = st => st.kind === 'oven' ? [1, 1.45 + S.up.pan * 0.1] : [1, 1.38 + S.up.pan * 0.12], cookScore = (c, g) => clamp(c < g[0] ? 1 - (g[0] - c) * 1.9 : c <= g[1] ? 1 : 1 - (c - g[1]) * 1.15, 0.08, 1);
  function begin(st, kind) { // hands-on step at a counter
    const d = P.carry, dir = { x: P.x - st.x, z: P.z - st.z }, l = Math.hypot(dir.x, dir.z) || 1; dir.x /= l; dir.z /= l; if (Math.abs(dir.x) > Math.abs(dir.z)) { dir.x = Math.sign(dir.x); dir.z = 0; } else { dir.z = Math.sign(dir.z); dir.x = 0; } P.path = null; P.yaw = Math.atan2(-dir.x, -dir.z); if (carryMesh) carryMesh.visible = false;
    G.close = { st, dir, k: 0 }; chef.state.work = kind; cook.start(kind, d, st, dir, S.up, s => { hint(kind); d.q.push(s); d.step++; chef.state.work = ''; G.close = null; setCarry(d); chef.cheer(); if (finished(d)) audio.sfx('ready'); });
  }
  function useStation(st) {
    const d = P.carry, k = st.kind; if (k === 'pantry') { if (d) { setCarry(null); audio.sfx('grab', { pitch: 0.8 }); return; } const w = wants(); ui.pantry(menu().map(r => ({ r, want: w[r] || 0 })).sort((a, b) => b.want - a.want)); return; }
    if (d && !finished(d) && STEP_STATION[next(d)] === k && !st.slot) {
      if (k === 'stove' || k === 'oven') { st.slot = { d, c: 0, side: 0, top: 0 }; st.mat = kitMat({ side: THREE.DoubleSide }); st.mesh = dishMesh(panGeo(d.r), st.mat); st.mesh.position.set(st.x, FY + (k === 'oven' ? 0.64 : COUNTER_Y + 0.045), st.z); st.mesh.rotation.y = st.ry; if (k === 'oven') { st.mesh.position.x += Math.sin(st.ry) * 0.36; st.mesh.position.z += Math.cos(st.ry) * 0.36; st.mesh.scale.setScalar(0.85); } room.lampAt(st.x, 1.2, st.z, st.mat.userData.u.uLampDyn.value); scene.add(st.mesh); setCarry(null); audio.sfx('pan'); fx.dust(st.x, FY + COUNTER_Y, st.z, 4); return; }
      begin(st, next(d)); return;
    }
    if (st.slot && (k === 'stove' || k === 'oven')) { const q = st.slot, g = green(st); if (q.c < 0.55) { audio.sfx('deny'); st.wob = 1; return; }
      const s = cookScore(q.c, g); if (k === 'stove' && !q.side) { q.d.q.push(s); q.side = 1; q.top = q.c; q.c = 0; q.flip = 1; ui.pop(cook.label(s), s); audio.sfx('flip'); fx.sparkle(st.x, FY + 1.1, st.z, s > 0.85 ? 16 : 6); hint('fry'); return; }
      if (d) { ui.toast('Hands are full'); audio.sfx('deny'); return; } if (k === 'stove') q.d.q[q.d.q.length - 1] = (q.d.q.at(-1) + s) / 2; else q.d.q.push(s); q.d.step++; scene.remove(st.mesh); st.mat.dispose(); st.mesh = null; st.slot = null; setCarry(q.d); ui.pop(cook.label(s), s); audio.sfx(s > 0.85 ? 'perfect' : s < 0.35 ? 'burn' : 'good'); fx.sparkle(st.x, FY + 1.1, st.z, 12); hint('take'); if (finished(q.d)) audio.sfx('ready'); return; }
    if (d && !st.slot && k !== 'stove' && k !== 'oven' && k !== 'pot') { st.slot = { d }; st.mesh = dishMesh(carryGeo(d.r, d.step)); st.mesh.position.set(st.x, FY + COUNTER_Y + (k === 'board' ? 0.045 : 0), st.z); st.mesh.rotation.y = st.ry; scene.add(st.mesh); setCarry(null); audio.sfx('plate'); return; }
    if (!d && st.slot) { scene.remove(st.mesh); setCarry(st.slot.d); st.slot = null; st.mesh = null; audio.sfx('grab'); return; }
    audio.sfx('deny'); if (d && !finished(d)) ui.toast('Next: ' + ({ chop: 'chop', stir: 'stir', fry: 'fry', bake: 'bake', plate: 'plate', pour: 'pour' })[next(d)], null);
  }
  const goStation = st => { if (nearSt(st) && !P.path) { P.yaw = Math.atan2(st.x - P.x, st.z - P.z); useStation(st); return true; } return st.at && walkTo(st.at[0], st.at[1], () => useStation(st), st); };
  const making = () => [P.carry, ...layout.stations.map(s => s.slot?.d)].filter(Boolean), waiting = () => guests.filter(g => g.st === 'wait').sort((a, b) => a.p - b.p || a.n - b.n);
  function wants() { const w = {}; for (const g of waiting()) w[g.r] = (w[g.r] || 0) + 1; for (const d of making()) if (w[d.r]) w[d.r]--; return w; }
  function serveSpot(g) { let b = null, bd = 1e9; for (let j = g.seat.j - 2; j <= g.seat.j + 2; j++) for (let i = g.seat.i - 2; i <= g.seat.i + 2; i++) { if (!layout.reachable(i, j) || layout.zone(i, j) !== layout.zone(g.seat.i, g.seat.j)) continue; const D = Math.hypot(i + 0.5 - g.seat.x, j + 0.5 - g.seat.z); if (D > 1.9) continue; const c = dist(i + 0.5, j + 0.5) + D * 0.6; if (c < bd) { bd = c; b = [i, j]; } } return b || g.seat.at; }
  const closeTo = g => dist(g.seat.x, g.seat.z) < 1.95 && layout.zone(Math.floor(P.x), Math.floor(P.z)) === layout.zone(g.seat.i, g.seat.j);
  function goGuest(g) { if (g.st !== 'wait') return false; if (!P.carry || !finished(P.carry) || P.carry.r !== g.r) { if (!P.carry) return startFor(g.r); audio.sfx('deny'); g.wob = 1; return true; } if (closeTo(g)) { P.path = null; P.yaw = Math.atan2(g.seat.x - P.x, g.seat.z - P.z); serve(g); return true; } const s = serveSpot(g); return walkTo(s[0], s[1], () => g.st === 'wait' && serve(g), g.seat); }
  const pantry = () => layout.stations.filter(s => s.kind === 'pantry' && s.at).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0];
  function take(r) { setCarry({ r, step: 0, q: [] }); audio.sfx('grab'); hint('take0'); }
  function startFor(r) { const s = pantry(); if (!s || P.carry) return false; if (nearSt(s)) { P.yaw = Math.atan2(s.x - P.x, s.z - P.z); take(r); return true; } return walkTo(s.at[0], s.at[1], () => !P.carry && take(r), s); }
  const icons = { chop: 'chop', stir: 'stir', fry: 'fry', bake: 'bake', plate: 'plate', pour: 'pour' }, words = { chop: 'Chop', stir: 'Stir', fry: 'Fry', bake: 'Bake', plate: 'Plate', pour: 'Pour' };
  /** The most useful thing to do now. The big button does it, walking there first when needed. */
  function suggest() {
    const hot = layout.stations.filter(s => s.slot && (s.kind === 'stove' || s.kind === 'oven')), d = P.carry, ring = s => { const g = green(s); return { ring: s.slot.c / 2, g0: g[0] / 2, g1: g[1] / 2, hot: s.slot.c >= g[0] }; };
    const nh = hot.filter(s => nearSt(s) && s.slot.c > 0.3 && (!d || !s.slot.side && s.kind === 'stove')).sort((a, b) => b.slot.c - a.slot.c)[0]; if (nh) return { st: nh, icon: nh.kind === 'stove' && !nh.slot.side ? 'flip' : 'take', label: nh.kind === 'stove' && !nh.slot.side ? 'Flip' : 'Take', ...ring(nh), go: () => useStation(nh) };
    if (d && finished(d)) { const g = waiting().filter(q => q.r === d.r)[0]; if (g) return { g, pic: 'd_' + d.r, label: 'Serve', far: !closeTo(g), go: () => goGuest(g) }; const c = layout.stations.filter(s => s.at && !s.slot && (s.kind === 'worktop' || s.kind === 'plate' || s.kind === 'board')).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; return c && { st: c, icon: 'put', label: 'Put down', far: !nearSt(c), go: () => goStation(c) }; }
    if (d) { const k = STEP_STATION[next(d)], all = layout.stations.filter(s => s.kind === k && s.at).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z)), s = all.find(q => !q.slot); if (s) return { st: s, icon: icons[next(d)], label: words[next(d)], far: !nearSt(s), go: () => goStation(s) }; const b = all[0]; if (b?.slot && (k === 'stove' || k === 'oven')) { if (b.slot.c >= 0.95 && (k === 'oven' || b.slot.side)) { const c = layout.stations.filter(q => q.at && !q.slot && ['worktop', 'plate', 'board'].includes(q.kind))[0]; if (c) return { st: c, icon: 'put', label: 'Put down', far: !nearSt(c), go: () => goStation(c) }; } return { st: b, icon: 'wait', label: 'Busy', ...ring(b), far: true, go: () => goStation(b) }; } if (b) { const o = layout.stations.filter(q => q.at && !q.slot && ['worktop', 'plate', 'board'].includes(q.kind))[0]; if (o) return { st: o, icon: 'put', label: 'Put down', far: !nearSt(o), go: () => goStation(o) }; } return null; }
    const rdy = hot.filter(s => s.slot.c >= 0.8).sort((a, b) => b.slot.c - a.slot.c)[0]; if (rdy) return { st: rdy, icon: rdy.kind === 'stove' && !rdy.slot.side ? 'flip' : 'take', label: 'Go', ...ring(rdy), far: true, go: () => goStation(rdy) };
    const rest = layout.stations.filter(s => s.slot && s.kind !== 'stove' && s.kind !== 'oven' && s.at), fin = rest.find(s => !finished(s.slot.d) || waiting().some(g => g.r === s.slot.d.r)); if (fin) return { st: fin, pic: 'd_' + fin.slot.d.r, label: 'Pick up', far: !nearSt(fin), go: () => goStation(fin) };
    const w = wants(), g = waiting().find(q => w[q.r] > 0); if (g) { const s = pantry(); return { st: s, pic: 'b_' + g.r, label: RECIPES[g.r].name, far: !s || !nearSt(s), go: () => startFor(g.r) }; }
    if (hot.length) { const h = hot[0]; return { st: h, icon: 'wait', label: '', ...ring(h), far: true, go: () => h.at && walkTo(h.at[0], h.at[1], null, h) }; } return null;
  }
  G.suggest = suggest;

  // ---------- guests ----------
  let spawnT = 0, serial = 0, plan = [];
  const patience = () => 125 + layout.cosy * 0.5 + S.up.charm * 18 + (S.day < 3 ? 60 : 0);
  function planDay() { const n = COUNT[Math.min(S.day, 7) - 1] + (S.day > 7 ? Math.min(4, S.day - 7) : 0), who = GUESTS.filter(g => g[2] <= S.day), fresh = who.filter(g => S.met[g[0]] === undefined); plan = []; let bag = [];
    for (let i = 0; i < n; i++) { if (!bag.length) bag = who.filter(g => g[0] !== 'quill').sort(() => Math.random() - 0.5); plan.push(bag.pop()); } fresh.filter(f => f[0] !== 'quill').forEach((f, i) => { const at = plan.indexOf(f); if (at >= 0) plan.splice(at, 1); else plan.pop(); plan.splice(Math.min(i, plan.length), 0, f); }); if (S.day % 7 === 0) plan[plan.length - 1] = GUESTS.find(g => g[0] === 'quill'); plan = plan.slice(0, n); G.total = n; plan.splice(0, Math.min(S.done, n - 1)); G.gone = Math.min(S.done, n - 1); }
  function pickOrder(g) { const m = menu(); if (m.includes(g[3]) && Math.random() < 0.45) return g[3]; const w = m.map(r => RECIPES[r].day === S.day ? 3 : 1.2), t = w.reduce((a, b) => a + b, 0); let k = Math.random() * t; for (let i = 0; i < m.length; i++) if ((k -= w[i]) <= 0) return m[i]; return m[0]; }
  function spawn() {
    const free = layout.seats.filter(s => !s.by); if (!free.length || !plan.length) return false; const def = plan[0]; if (guests.some(g => g.def === def)) { const alt = plan.findIndex(d => !guests.some(g => g.def === d)); if (alt < 0) return false; plan.unshift(plan.splice(alt, 1)[0]); }
    const d = plan.shift(), empty = free.filter(s => !layout.seats.some(o => o !== s && o.table === s.table && o.by)), pool = Math.random() < 0.7 && empty.length ? empty : free, seat = pool[Math.random() * pool.length | 0], p = createPerson(d[0]), g = { def: d, id: 'g' + ++serial, n: serial, person: p, seat, x: 1.6, z: 21.5, yaw: Math.PI, st: 'in', t: 0, p: 1, r: null, path: null, k: 0, wob: 0 }; seat.by = g;
    p.group.position.set(g.x, 0, g.z); scene.add(p.group); g.path = layout.path(EXIT.i + 0.5, EXIT.j + 0.5, seat.at[0], seat.at[1]); if (!g.path) { g.path = layout.path(EXIT.i + 0.5, EXIT.j + 0.5, seat.at[0], seat.at[1], true) || [[seat.at[0] + 0.5, seat.at[1] + 0.5]]; G.stats.rescued++; } guests.push(g); if (S.met[d[0]] === undefined) { S.met[d[0]] = 0; ui.toast(d[0] === 'quill' ? 'Madame Quill, the food critic!' : d[1] + ' is new here'); } return true;
  }
  const walk = (g, dt, sp) => { const p = g.path; if (!p || !p.length) return true; const [x, z] = p[0], dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), m = sp * dt; g.t += dt; if (d <= m + (p.length > 1 ? 0.12 : 0.01)) { if (p.length === 1) { g.x = x; g.z = z; } p.shift(); return !p.length; } g.x += dx / d * m; g.z += dz / d * m; g.yaw += angleDelta(g.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-11 * dt)); g.moving = true; return false; };
  function serve(g) {
    const d = P.carry; if (!d || d.r !== g.r || !finished(d)) return; const q = d.q.reduce((a, b) => a + b, 0) / d.q.length, R = RECIPES[g.r], fav = g.def[3] === g.r; let h = q >= 0.82 ? 3 : q >= 0.52 ? 2 : 1; if (g.p < 0.25) h = Math.max(1, h - 1); const quill = g.def[0] === 'quill'; const pay = Math.round(R.price * (0.75 + q * 0.5)), tip = Math.round(R.price * (0.15 + layout.cosy / 140 + S.up.charm * 0.08) * (0.4 + 0.6 * g.p) * (h / 3) * (fav ? 1.5 : 1));
    g.hearts = h * (quill ? 4 : 1); g.pay = pay + tip; g.q = q; g.st = 'eat'; g.t = 0; g.meal = dishMesh(dishGeo(g.r)); g.meal.scale.setScalar(0.88); g.meal.position.set(g.seat.x + g.seat.dx * 0.74, FY + TABLE_Y + 0.004, g.seat.z + g.seat.dz * 0.74); g.meal.rotation.y = g.seat.ry; scene.add(g.meal); setCarry(null); audio.sfx('plate'); audio.sfx('heart', { pitch: 0.9 + h * 0.05 }); const y = 1.75 * g.person.scale + FY; fx.hearts(g.x, y, g.z, h); fx.sparkle(g.meal.position.x, FY + TABLE_Y + 0.1, g.meal.position.z, 10); g.person.cheer(); chef.cheer(); P.yaw = Math.atan2(g.seat.x - P.x, g.seat.z - P.z); hint('serve');
  }
  function leave(g, happy) { g.st = 'up'; g.t = 0; g.k = 1; g.happy = happy; }
  function removeGuest(g) { scene.remove(g.person.group); g.person.dispose(); guests.splice(guests.indexOf(g), 1); G.gone++; S.done = G.gone; save(); }
  function updGuest(g, dt) {
    const s = g.seat, p = g.person, st = p.state; g.moving = false; st.sit = false; st.eat = false; st.sad = false; st.look = 0; g.wob = Math.max(0, g.wob - dt * 2.2); g.age = (g.age || 0) + dt; let y = null;
    if (g.st === 'in') { if (walk(g, dt, GUEST_WALK)) { g.st = 'sitdown'; g.k = 0; g.from = [g.x, g.z]; if (!g.belled) { g.belled = 1; } } if (!g.rang && g.z < layout.zf + 0.4) { g.rang = 1; audio.sfx('bell', { vol: 0.6 }); st.wave = true; g.waveT = 1.3; } }
    else if (g.st === 'sitdown') { g.k = Math.min(1, g.k + dt * 2.6); const k = smooth(0, 1, g.k); g.x = lerp(g.from[0], s.x, k); g.z = lerp(g.from[1], s.z, k); g.yaw += angleDelta(g.yaw, s.ry) * (1 - Math.exp(-10 * dt)); y = Math.sin(k * Math.PI) * 0.22; st.sit = g.k > 0.5; if (g.k >= 1) { g.st = 'think'; g.t = 0; } }
    else if (g.st === 'think') { st.sit = true; g.t += dt; if (g.t > 1.3) { g.r = g.r || pickOrder(g.def); g.st = 'wait'; g.t = 0; g.p = 1; audio.sfx('order'); } }
    else if (g.st === 'wait') { st.sit = true; g.p -= dt / patience(); st.sad = g.p < 0.25; const dx = P.x - g.x, dz = P.z - g.z; st.look = Math.hypot(dx, dz) < 4 ? clamp(angleDelta(g.yaw, Math.atan2(dx, dz)), -0.8, 0.8) : 0; if (g.p <= 0) { audio.sfx('burn', { vol: 0.5 }); G.stats.lost = (G.stats.lost || 0) + 1; leave(g, false); } }
    else if (g.st === 'eat') { st.sit = st.eat = true; g.t += dt; const k = clamp(g.t / 7); g.meal.scale.set(0.88, 0.88 * (1 - k * 0.55), 0.88); if (Math.random() < dt * 1.6) audio.sfx('munch', { vol: 0.5 }); if (Math.random() < dt * 5 && k < 0.6 && g.r !== 'fizz' && g.r !== 'salad') fx.steam(g.meal.position.x, FY + TABLE_Y + 0.12, g.meal.position.z, 0.55, 0.1); if (g.t > 7) { scene.remove(g.meal); g.meal = null; S.coins += g.pay; S.today.coins += g.pay; S.today.hearts += g.hearts; S.pts += g.hearts; S.met[g.def[0]] += g.hearts > 3 ? 3 : g.hearts; fx.coins(g.x + s.dx * 0.7, FY + TABLE_Y + 0.15, g.z + s.dz * 0.7, 7); audio.sfx('coin'); setTimeout(() => audio.sfx('coin', { pitch: 1.2 }), 110); ui.put('pay' + g.id, 'pay', -999, 0, ''); g.payT = 1.2; if (g.def[0] === 'quill') { fx.confetti(g.x, 2, g.z, 60); audio.sfx('fanfare'); } leave(g, true); } }
    else if (g.st === 'up') { g.k = Math.max(0, g.k - dt * 2.6); const k = smooth(0, 1, g.k); const a = s.at; g.x = lerp(a[0] + 0.5, s.x, k); g.z = lerp(a[1] + 0.5, s.z, k); y = Math.sin(k * Math.PI) * 0.2; st.sit = g.k > 0.6; if (g.k <= 0) { s.by = null; g.st = 'out'; g.t = 0; g.path = layout.path(g.x, g.z, EXIT.i, EXIT.j) || layout.path(g.x, g.z, EXIT.i, EXIT.j, true) || [[0.5, 16.5]]; g.path.push([1.6, 22]); } }
    else if (g.st === 'out') { st.sad = !g.happy; if (walk(g, dt, GUEST_WALK * 1.15)) { removeGuest(g); return; } }
    if ((g.st === 'in' || g.st === 'out') && g.t > 45) { G.stats.rescued++; if (g.st === 'in') { g.x = s.at[0] + 0.5; g.z = s.at[1] + 0.5; g.path = []; g.t = 0; } else { removeGuest(g); return; } } // safety net, never seen in tests
    if (g.waveT > 0) { g.waveT -= dt; if (g.waveT <= 0) st.wave = false; } st.moving = g.moving; st.speed = GUEST_WALK; const G0 = p.group; G0.position.set(g.x + Math.sin(g.wob * 26) * g.wob * 0.06, (y ?? 0) + (st.sit ? FY + 0.03 : room.floorY(g.x, g.z)), g.z); G0.rotation.y = g.yaw; room.lampAt(g.x, 1.1, g.z, p.lamp.value); p.update(dt);
  }

  // ---------- days ----------
  const problem = () => layout.problem(kinds(S.day));
  function addStations() { const got = []; for (const k of kinds(S.day)) { if (layout.d.items.some(t => ITEMS[t.id].station === k) || layout.d.inv[k]) continue; const t = layout.findSpot({ id: k, i: 0, j: 0, r: 0 }, 1, Z0, true) || layout.findSpot({ id: k, i: 0, j: 0, r: 0 }, 1, Z0); if (t) layout.d.items.push(t); else layout.d.inv[k] = 1; layout.refresh(); got.push(k); } return got; }
  const setClock = c => { env.clock = c; applyClock(); const q = env.clock; U.uEve.value = q < 0.5 ? 1 - smooth(0.24, 0.31, q) : smooth(0.69, 0.765, q); };
  let clockTo = S.eve ? 0.775 : 0.4, clockNow = clockTo; setClock(clockNow);
  function home() { G.mode = 'home'; ui.mode('home'); P.path = null; P.x = 0.05; P.z = layout.z1 + 1.15; P.yaw = 0; chef.state.wave = true; setTimeout(() => chef.state.wave = false, 1800); setCarry(null); clearStations(); refreshStats(); }
  function clearStations() { for (const s of layout.stations) { if (s.mesh) { scene.remove(s.mesh); s.mesh = null; } s.slot = null; } }
  function open() { if (G.mode !== 'home') return; const w = problem(); if (w) { audio.sfx('deny'); G.decorate(); ui.toast(w); return; } if (!S.done) S.today = { coins: 0, hearts: 0 }; planDay(); clockTo = S.eve ? 0.775 : 0.34; G.mode = 'day'; ui.mode('day'); spawnT = 1.2; P.act = null; const c = layout.reachable(0, -2) ? [0, -2] : [0, layout.zf - 1]; walkTo(c[0], c[1]); audio.sfx('bell'); refreshStats(); save(); }
  function endDay() {
    G.mode = 'result'; ui.mode('result'); P.path = null; const p0 = S.pts, cosy = Math.round(layout.cosy / 9); S.pts += cosy; const a = stars(p0 - S.today.hearts), b = stars(S.pts), bar = p => { const i = stars(p); return i >= 5 ? 1 : (p - STARS[i - 1]) / (STARS[i] - STARS[i - 1]); }, day = S.day; S.day++; S.done = 0; S.eve = !S.eve; if (!S.eve) clockNow -= 1; /* a day service, then a night service; after the night the sun comes up slowly */ const news = Object.entries(RECIPES).filter(([, r]) => r.day === S.day).map(([id, r]) => ({ pic: 'd_' + id, text: r.name })); addStations().forEach(k => news.push({ pic: 'i_' + k, text: ITEMS[k].name })); if (S.day === 3) news.push({ icon: 'house', text: 'Bigger room for sale' }); if (S.day === 4) news.push({ icon: 'star', text: 'Terrace for sale' }); if (day === 7) news.push({ icon: 'star', text: 'A whole week, well done!' });
    room.rebuild(); clearStations(); save(); fx.confetti(P.x, 2.2, P.z, 40); chef.cheer(); setTimeout(() => ui.result({ day, coins: S.today.coins, hearts: S.today.hearts, cosy, stars0: a, stars1: b, k0: bar(p0 - S.today.hearts), k1: bar(S.pts), news, last: day === 7 }), G.speed > 2 ? 60 : 900);
  }
  G.decorate = () => { if (G.mode !== 'home') return; G.mode = 'decor'; ui.mode('decor'); decor.focus.x = 0; decor.focus.z = Z0 + layout.D / 2; cam.px = 0; cam.pz = decor.focus.z; decor.enter(); };
  const refreshStats = () => ui.stats({ day: S.day, coins: S.coins, stars: stars(S.pts), progress: G.mode === 'day' ? G.gone / G.total : 0, problem: G.mode === 'home' ? problem() : '' });

  // ---------- camera ----------
  const cam = G.cam = { yaw: 0.0, dyaw: 0, zoom: 1, px: 0, pz: 0, pos: new THREE.Vector3(6, 4, 20), at: new THREE.Vector3(0, 1.4, 0), out: 1, dy: 0.62, init: false }, want = new THREE.Vector3(), wat = new THREE.Vector3();
  function updCam(dt) {
    const asp = G.size.w / G.size.h, port = asp < 0.8, t = Math.tan(camera.fov * Math.PI / 360), fit = (w, h) => Math.max(w / 2 / (t * asp), h / 2 / t); let speed = 5, out = 0;
    if (G.mode === 'home') { const d = fit(port ? 12.5 : 13, port ? 10 : 9.5), a = (port ? 0.42 : 0.55) + cam.dyaw, e = 0.2; wat.set(0, port ? 2.7 : 2.1, layout.zf - 1.6); want.set(Math.sin(a) * Math.cos(e) * d, wat.y + Math.sin(e) * d, wat.z + Math.cos(a) * Math.cos(e) * d); out = 1; speed = 2.6; }
    else if (G.mode === 'decor') { const d = fit(Math.min(layout.W + 0.8, port ? 9.4 : 14), port ? 8 : layout.D + 1.5) * cam.zoom, e = 0.98; wat.set(cam.px, FY, cam.pz + (port ? 1.7 : 1.2) * cam.zoom); const a = cam.yaw; if (Math.abs(a) > 0.01) wat.set(cam.px + Math.sin(a) * 1.5, FY, cam.pz + Math.cos(a) * 1.5); want.set(wat.x + Math.sin(a) * Math.cos(e) * d, wat.y + Math.sin(e) * d, wat.z + Math.cos(a) * Math.cos(e) * d); }
    else if (G.close) { const c = G.close, st = c.st, d = Math.max(0.36 / (t * asp), 0.46 / t), e = 0.96, y = FY + COUNTER_Y; wat.set(st.x + c.dir.x * 0.02, y + 0.1, st.z + c.dir.z * 0.02); want.set(wat.x + c.dir.x * Math.cos(e) * d, wat.y + Math.sin(e) * d, wat.z + c.dir.z * Math.cos(e) * d); if (want.y > 2.5) want.y = Math.max(2.5, want.y); speed = 7; }
    else { const cx = lerp(P.x, 0, port ? 0.3 : 0.55), cz = lerp(P.z, Z0 + layout.D / 2, port ? 0.35 : 0.5), d = fit(port ? 7.3 : 10.5, port ? 9 : 8.6) * cam.zoom, e = cam.dy; wat.set(clamp(cx, -layout.W / 2, layout.W / 2), 0.55, cz + (port ? 0.25 : 0.1)); const a = cam.yaw; want.set(wat.x + Math.sin(a) * Math.cos(e) * d, wat.y + Math.sin(e) * d, wat.z + Math.cos(a) * Math.cos(e) * d); speed = 4.5; }
    if (!cam.init) { cam.init = true; cam.pos.copy(want); cam.at.copy(wat); cam.out = out; } const k = 1 - Math.exp(-speed * dt); cam.pos.lerp(want, k); cam.at.lerp(wat, k); cam.out = damp(cam.out, out, 3.4, dt); U.uOut.value = cam.out;
    camera.position.copy(cam.pos); const s = cook.kick() * 0.012; camera.position.y -= s; camera.lookAt(cam.at.x, cam.at.y - s, cam.at.z);
  }
  const V = new THREE.Vector3(), scr = (x, y, z) => { V.set(x, y, z).project(camera); return { x: (V.x + 1) / 2 * G.size.w, y: (1 - V.y) / 2 * G.size.h, z: V.z }; };
  G.screen = scr;

  // ---------- input ----------
  const ndc = (x, y) => [x / G.size.w * 2 - 1, 1 - y / G.size.h * 2], ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FY); let go = null, lastTap = null;
  function tapAt(x, y) {
    if (cook.active) return; if (G.mode === 'day') {
      let best = null, bd = MOBILE ? 46 : 38; for (const g of guests) if (g.st === 'wait') { const q = scr(g.x, FY + 1.0, g.z), d = Math.hypot(q.x - x, (q.y - y) * 0.7) - 6; if (d < bd) { bd = d; best = () => goGuest(g); } } for (const s of layout.stations) { const q = scr(s.x, FY + 0.7, s.z), d = Math.hypot(q.x - x, (q.y - y) * 0.85); if (d < bd) { bd = d; best = () => goStation(s); } }
      if (best) { if (best() === false) audio.sfx('deny'); return; } const [a, b] = ndc(x, y); ray.setFromCamera(V.set(a, b, 0), camera); const p = ray.ray.intersectPlane(pl, new THREE.Vector3()); if (p) { let i = clamp(Math.floor(p.x), -9, 8), j = clamp(Math.floor(p.z), -8, 17); if (layout.blocked(i, j)) { let m = 9; const o = [i, j]; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (layout.reachable(o[0] + u, o[1] + v)) { const e = Math.hypot(o[0] + u + 0.5 - p.x, o[1] + v + 0.5 - p.z); if (e < m) { m = e; i = o[0] + u; j = o[1] + v; } } } if (walkTo(i, j)) { go = { x: i + 0.5, z: j + 0.5, t: 0.6 }; fx.dust(go.x, room.floorY(go.x, go.z), go.z, 6); } }
    } else if (G.mode === 'decor') { const [a, b] = ndc(x, y); decor.select(decor.pick(a, b)); }
  }
  G.input = {
    down(p) { if (cook.active) { cook.hold(true); cook.tap(); cook.drag(p.x, p.y); return; } p.kind = ''; if (G.mode === 'decor' && decor.sel) { const [a, b] = ndc(p.x, p.y); if (decor.pick(a, b) === decor.sel && decor.grab(a, b)) p.kind = 'item'; } },
    move(p, dx, dy, n) { if (cook.active) { cook.drag(p.x, p.y); return; } const far = Math.hypot(p.x - p.x0, p.y - p.y0); if (far < (p.touch ? 9 : 5) && !p.moved) return; p.moved = true;
      if (p.kind === 'item') { const [a, b] = ndc(p.x, p.y); decor.move(a, b); return; }
      if (G.mode === 'decor') { if (!p.kind) { const [a, b] = ndc(p.x0, p.y0), t = decor.pick(a, b); if (t && ITEMS[t.id].layer !== 'rug') { decor.select(t); if (decor.grab(a, b)) { p.kind = 'item'; return; } } p.kind = 'pan'; } const s = cam.pos.distanceTo(cam.at) * 2 * Math.tan(camera.fov * Math.PI / 360) / G.size.h, c = Math.cos(cam.yaw), q = Math.sin(cam.yaw); cam.px = clamp(cam.px - (dx * c + dy * q * 1.1) * s, -layout.W / 2, layout.W / 2); cam.pz = clamp(cam.pz - (-dx * q + dy * c * 1.1) * s, Z0 + 1, layout.z1 - 1); decor.focus.x = cam.px; decor.focus.z = cam.pz; return; }
      if (G.mode === 'home') { cam.dyaw = clamp(cam.dyaw - dx * 0.006, -1.3, 0.9); return; }
      if (n > 1) return; if (p.touch) { const x = p.x - p.x0, y = p.y - p.y0, l = Math.hypot(x, y), m = Math.min(1, l / 46); joy.on = true; joy.x = x / l * m; joy.y = y / l * m; ui.joy(p.x0, p.y0, joy.x * 40, joy.y * 40); P.path = null; P.act = null; } else { cam.yaw -= dx * 0.006; cam.dy = clamp(cam.dy + dy * 0.004, 0.42, 1.2); } },
    up(p) { if (cook.active) { cook.hold(false); return; } if (p.kind === 'item') { decor.drop(); return; } if (p.touch) { joy.on = false; ui.joy(null); } if (!p.moved && !p.multi) tapAt(p.x, p.y); },
    pinch(scale, turn, dy) { joy.on = false; ui.joy(null); cam.zoom = clamp(cam.zoom / scale, 0.45, 1.7); cam.yaw += turn; if (G.mode === 'day') cam.dy = clamp(cam.dy + dy * 0.004, 0.42, 1.2); },
    wheel(d) { cam.zoom = clamp(cam.zoom * Math.exp(d * 0.0011), 0.45, 1.7); },
    key(c, on) { if (!on) { keys.delete(c); if (c === 'Space') cook.hold(false); return; } if (keys.has(c)) return; keys.add(c); if (cook.active) { if (c === 'Space' || c === 'KeyE') { cook.hold(true); cook.tap(); } return; } if (c === 'Escape') { if (ui.panel) ui.close(); else if (G.mode === 'decor') decor.sel ? decor.select(null) : on_.exit(); return; } if (G.mode === 'decor') { if (c === 'KeyR') decor.rotate(); if (c === 'Delete' || c === 'Backspace') decor.store(); if (c === 'KeyZ') decor.undo(); if (c === 'Enter') decor.select(null); } else if (G.mode === 'day' && (c === 'Space' || c === 'KeyE')) on_.action(); },
    clear() { keys.clear(); joy.on = false; ui.joy(null); cook.hold(false); },
  };
  const on_ = G.on = {
    sfx: n => audio.sfx(n), unlock: () => audio.unlock(), open, decor: G.decorate, action() { if (G.mode !== 'day' || cook.active) return; const s = suggest(); if (s) s.go(); }, hinted: k => S.hint[k], ticket(id) { const g = guests.find(q => q.id === id); if (!g || cook.active) return; if (P.carry) goGuest(g); else startFor(g.r); }, take, closed() {},
    book() { const tools = () => Object.entries(TOOLS).map(([id, [name, icon, text, c]]) => ({ id, name, icon, text, lv: S.up[id], cost: c * (S.up[id] * 1.6 + 1) | 0 })); G.bookData = () => ({ day: S.day, coins: S.coins, met: S.met, colors: COLORS, tools: tools() }); ui.book(G.bookData()); },
    upgrade(id) { const t = G.bookData().tools.find(q => q.id === id); if (S.coins < t.cost) { audio.sfx('deny'); return; } S.coins -= t.cost; S.up[id]++; audio.sfx('star'); save(); refreshStats(); ui.book(G.bookData(), 'tools'); },
    settings: () => ui.settings(S.opt), opt(k, v) { S.opt[k] = v; if (k === 'sound') audio.setSound(v); if (k === 'music') audio.setMusic(v); if (k === 'quality') G.onQuality(v); save(); }, reset() { G.save = () => {}; try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } G.dead = true; location.reload(); },
    buy: id => decor.buy(id), style: (c, i) => decor.style(c, i), room: id => decor.room(id), rotate: () => decor.rotate(), store: () => decor.store(), done: () => decor.select(null), undo: () => decor.undo(), view() { cam.yaw = Math.round((cam.yaw + Math.PI / 2) / (Math.PI / 2)) * Math.PI / 2; }, exit() { decor.exit(); cam.yaw = Math.abs(cam.yaw % 6.28318) < 0.1 ? 0 : 0; cam.zoom = 1; home(); }, resultDone() { home(); save(); },
  };
  ui.stylePrice = (c, i) => (c === 'floors' ? FLOORS : PAPERS)[i][4]; 
  audio.setSound(S.opt.sound); audio.setMusic(S.opt.music);

  // ---------- frame ----------
  let uiT = 0, stepT = 0, chimT = 0, sug = null;
  function updPlayer(dt) {
    let vx = 0, vz = 0; const sp = WALK * (1 + S.up.shoes * 0.12) * (P.carry ? 0.95 : 1); if (!cook.active && !ui.panel) {
      let x = joy.on ? joy.x : 0, y = joy.on ? joy.y : 0; if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1; if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1; const l = Math.hypot(x, y);
      if (l > 0.15) { const m = Math.min(1, l) / l, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); vx = (x * c + y * s) * m * sp; vz = (-x * s + y * c) * m * sp; P.path = null; P.act = null; }
      else if (P.path) { const [px, pz] = P.path[0], dx = px - P.x, dz = pz - P.z, d = Math.hypot(dx, dz), last = P.path.length === 1; P.stuck = (P.stuck || 0) + dt; if (d < (last ? 0.07 : 0.2) || (last && d <= sp * dt)) { P.path.shift(); P.stuck = 0; if (!P.path.length) { P.path = null; if (P.goal) P.yawTo = Math.atan2(P.goal.x - P.x, P.goal.z - P.z); const a = P.act; P.act = null; if (a) { if (P.goal) P.yaw = P.yawTo; a(); } } } else { vx = dx / d * sp; vz = dz / d * sp; if (P.stuck > 2.5) { P.x = px; P.z = pz; P.stuck = 0; } } } }
    const ox = P.x, oz = P.z; if (vx || vz) { P.x += vx * dt; P.z += vz * dt; if (!P.path) collide(); P.yawTo = Math.atan2(vx, vz); P.moving = true; } else P.moving = false; const real = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4); if (P.yawTo !== undefined) P.yaw += angleDelta(P.yaw, P.yawTo) * (1 - Math.exp(-14 * dt)); if (!P.moving && P.yawTo !== undefined && Math.abs(angleDelta(P.yaw, P.yawTo)) < 0.03) P.yawTo = undefined;
    const st = chef.state; st.moving = P.moving && real > 0.3; st.speed = sp; if (st.moving && (stepT -= dt * sp) < 0) { stepT = 0.85; audio.sfx('step', { vol: 0.6 }); } chef.group.position.set(P.x, room.floorY(P.x, P.z), P.z); chef.group.rotation.y = P.yaw; const see = !G.close || cam.pos.distanceTo(cam.at) > 4; chef.group.visible = G.mode !== 'decor' && see; if (carryMesh) carryMesh.scale.setScalar(damp(carryMesh.scale.x, 0.9, 16, dt)); room.lampAt(P.x, 1.1, P.z, chef.lamp.value); dishMat.userData.u.uLampDyn.value.copy(chef.lamp.value); chef.update(dt);
  }
  function updStations(dt) {
    let siz = 0, boil = cook.stirring() ? 0.8 : 0;
    for (const s of layout.stations) { const q = s.slot; s.wob = Math.max(0, (s.wob || 0) - dt * 2.5); if (q && (s.kind === 'stove' || s.kind === 'oven')) {
        const slow = cook.active ? 0.45 : 1, was = q.c; q.c += dt * slow * (s.kind === 'oven' ? 0.17 : 0.25); const g = green(s); if (was < g[0] && q.c >= g[0]) audio.sfx('ready', { vol: 0.8 }); if (was < g[1] + 0.25 && q.c >= g[1] + 0.25) audio.sfx('burn'); s.mat.userData.u.uCook.value = q.side ? Math.max(q.top * 0.95, 0) + Math.max(0, q.c - g[1]) * 1.2 : s.kind === 'oven' ? q.c * 0.95 + Math.max(0, q.c - g[1]) : q.c * 0.28 + Math.max(0, q.c - g[1]) * 1.4;
        if (q.flip > 0) { q.flip = Math.max(0, q.flip - dt * 2.4); const k = 1 - q.flip; s.mesh.position.y = FY + COUNTER_Y + 0.045 + Math.sin(k * Math.PI) * 0.75; s.mesh.rotation.x = k * Math.PI * 2; if (!q.flip) { s.mesh.rotation.x = 0; for (let i = 0; i < 8; i++) fx.spit(s.x, FY + COUNTER_Y + 0.08, s.z); } } else if (s.kind === 'stove') { s.mesh.position.x = s.x + Math.sin(U.uTime.value * 31) * 0.0025 + Math.sin(s.wob * 30) * s.wob * 0.04; siz = 1; if (Math.random() < dt * 9) fx.spit(s.x, FY + COUNTER_Y + 0.09, s.z); }
        if (q.c > g[1] + 0.15) { if (Math.random() < dt * 9) fx.smoke(s.x, FY + COUNTER_Y + 0.25, s.z); } else if (Math.random() < dt * 8) fx.steam(s.x, FY + COUNTER_Y + (s.kind === 'oven' ? 0.5 : 0.1), s.z, 0.9, 0.17); }
      else if (s.kind === 'pot' && G.mode === 'day' && !cook.active) { boil = Math.max(boil, 0.12); if (Math.random() < dt * 2.2) fx.steam(s.x, FY + COUNTER_Y + 0.32, s.z, 0.7, 0.18); } }
    audio.loops({ sizzle: siz, boil, pour: cook.flow() ? 1 : 0, fire: layout.d.items.some(t => ITEMS[t.id].fire) && G.mode !== 'home' ? 0.7 : 0 });
  }
  function overlay() {
    ui.beginTags(); if (G.mode === 'day' && !cook.active) {
      sug = suggest(); ui.action(sug); const match = P.carry && finished(P.carry) ? P.carry.r : '';
      for (const g of guests) { const y = FY + 1.62 * g.person.scale; if (g.st === 'think') { const q = scr(g.x, y, g.z); ui.put('d' + g.id, 'dots', q.x, q.y, '<div><b></b><b></b><b></b></div>'); } if (g.st === 'wait') { const q = scr(g.x, y, g.z), t = ui.put('b' + g.id, 'bub', q.x, q.y, `<div>${picOf(g.r)}</div>`, clamp(g.p)); t.style.setProperty('--c', g.p > 0.5 ? '#4fb35f' : g.p > 0.25 ? '#f2b63c' : '#e8485a'); t.classList.toggle('match', g.r === match); } if (g.payT > 0) { g.payT -= 0.016; const q = scr(g.x, y + 0.4 + (1.2 - g.payT) * 0.4, g.z); ui.put('pay' + g.id, 'pay fr', q.x, q.y, '+' + g.pay); } }
      for (const s of layout.stations) if (s.slot && (s.kind === 'stove' || s.kind === 'oven')) { const g = green(s), q = scr(s.x, FY + 1.5, s.z), c = s.slot.c, t = ui.put('c' + s.t.u, 'cook', q.x, q.y, `<div>${ui.IC[s.kind === 'stove' && !s.slot.side ? 'flip' : 'take']}</div>`, clamp(c <= g[1] ? c : 1)); t.style.setProperty('--c', c < g[0] ? '#f2b63c' : c <= g[1] ? '#4fc05f' : '#e8485a'); t.classList.toggle('now', c >= g[0]); }
      if (sug && sug.far && (sug.st || sug.g)) { const o = sug.st || sug.g; if (!(sug.st?.slot && (sug.st.kind === 'stove' || sug.st.kind === 'oven')) && !sug.g) { const q = scr(o.x, FY + (o.kind === 'pantry' || o.kind === 'oven' ? 2.0 : 1.25), o.z); ui.put('mark', 'mark', q.x, q.y, '<div><svg viewBox="0 0 30 30"><path d="M15 27L3 11h7V3h10v8h7z"/></svg></div>'); } }
    } else if (G.mode === 'decor') { for (const [i, s] of layout.seats.entries()) { const q = scr(s.x, FY + 0.75, s.z); ui.put('s' + i, 'seat', q.x, q.y, `<div>${ui.IC.ok}</div>`); } for (const [i, s] of layout.badSeats.entries()) { const q = scr(s.x, FY + 0.75, s.z); ui.put('x' + i, 'seat bad', q.x, q.y, `<div>${ui.IC[s.why === 'table' ? 'chair' : 'x']}</div>`); } }
    ui.endTags(); if (cook.active) { const q = scr(G.close.st.x, FY + COUNTER_Y + 0.23, G.close.st.z); ui.c.x = q.x; ui.c.y = q.y; }
  }
  let picOf = () => ''; G.setPic = f => { picOf = r => f('d_' + r); };
  G.start = () => { layout.refresh(); if (addStations().length) room.rebuild(); home(); };
  G.update = real => {
    const dt = Math.min(0.05, real), n = Math.max(1, Math.round(G.speed)); U.uTime.value += dt;
    for (let k = 0; k < n; k++) {
      if (G.mode === 'day') { const t = clamp((G.gone + guests.filter(g => g.st === 'eat').length * 0.5) / G.total); clockTo = S.eve ? lerp(0.775, 0.8, t) : lerp(0.34, 0.752, Math.pow(t, 0.85)); spawnT -= dt * (guests.length ? 1 : 2.5); const max = Math.min(layout.seats.length, 2 + Math.ceil(S.day / 2)); if (spawnT <= 0 && guests.length < max && !cook.active) { spawnT = spawn() ? Math.max(5.5, 10.5 - S.day * 0.7) : 1; } if (!plan.length && !guests.length && !cook.active) endDay(); }
      if (G.mode === 'day' || G.mode === 'result') for (const g of [...guests]) updGuest(g, dt * (cook.active ? 0.5 : 1)); updPlayer(dt); updStations(dt); cook.update(dt); }
    if (G.mode === 'home' || G.mode === 'decor' || G.mode === 'result') clockTo = S.eve ? 0.775 : 0.4; const gap = clockTo - clockNow; clockNow += Math.sign(gap) * Math.min(Math.abs(gap), dt * (clockNow < 0.3 ? 0.03 : 0.05) * n); setClock(clockNow);
    updCam(dt); camera.updateMatrixWorld(); room.update(dt, camera.position, cam.out, G.mode === 'home'); decor.update(dt); U.uPlayer.value.set(P.x, 0, P.z);
    if (cam.out > 0.5 && (chimT -= dt) < 0) { chimT = 0.45; const D = layout.D + 1.1; fx.chimney(-layout.W * 0.29, FY + 2.5 + D * 0.36 * 0.9 + 1, Z0 + layout.D / 2 - D * 0.2); }
    fx.update(dt); overlay(); if ((uiT -= dt) < 0) { uiT = 0.12; if (G.mode !== 'decor') refreshStats(); if (G.mode === 'day') ui.tickets(waiting().sort((a, b) => a.n - b.n).map(g => ({ id: g.id, r: g.r, p: clamp(g.p), n: g.n, busy: making().some(d => d.r === g.r) }))); audio.music({ night: U.uEve.value * 0.9, combat: 0, boss: 0 }); }
    world.update(dt, { x: 0, y: 0, z: G.mode === 'home' ? 1 : 0 }, camera, P);
  };
  return G;
}
