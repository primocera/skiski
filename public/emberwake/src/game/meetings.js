// Now and then somebody is on the same way: a traveller in trouble, a trader who is somewhere else each time, and rarely a golden imp with a sack that is not his. One at a time, a little off the way ahead, never announced.
// createMeetings({ S, G, H, ui, sprites, audio, fx, save, give, addPick, project }): spots(add), update(dt) once a frame, clear() when she leaves the land, meet(kind) for tests
import { FOES } from '../data.js';
import { FOES2 } from './foes2.js'; import { PASS } from '../lands.js';
const LANDS = ['', 'hills', 'east', 'wood', 'grove', 'high', 'lake', 'peaks', 'waste', 'ash', 'swords'], FIRST = [180, 300], NEXT = [360, 600], rnd = (a, b) => a + Math.random() * (b - a), one = l => l[Math.random() * l.length | 0];
const HELP = [['Thank you. They wanted the door. It only opens for me.', 'The house burned. The door was open, so I took it.', 'Here. I have more pockets than I need.'], ['You hit harder than you look. Good.', 'I knocked on forty towns. Nobody has the right wall for it.', 'Take this. It was heavy anyway.'], ['You again. And them again. I should walk behind you.', 'There is still a light in the window. I do not ask who is in.', 'For your trouble.']];
const TRADER = { name: 'The Far Trader', hello: ['Tomorrow I am somewhere else. Buy today.', 'Do not ask where I sleep. The drawers know.'], again: ['You again. The road is short.', 'It is fresh. It was somewhere else yesterday.', 'I never stand in one place twice.'], sold: ['Lighter for me.', 'It was waiting for you.', 'No returns. I will be gone.'] }, STOCK = ['fire', 'frost', 'thorn', 'storm', 'pSwift', 'pMana', 'pStone', 'pRage', 'bomb', 'scare', 'wasps'];
const LOOT = { ...FOES.imp, name: 'Golden imp', hp: 150, poise: 1e9, heavy: 1, see: 0, drop: ['berry', 'mushroom'], embers: 20 };
export function createMeetings({ S, G, H, ui, sprites, audio, fx, save, give, addPick, project }) {
  let next = rnd(...FIRST), m = null, last = '', count = 0; const far = p => Math.hypot(p.x - H.p.x, p.z - H.p.z), W = () => G.world, met = S.met ||= {};
  const free = () => G.started && !G.paused && !G.fight && !G.calm && !G.cine && !G.boss.on && !G.fog?.on && H.st !== 'dead' && LANDS.includes(G.region) && !W().wide && !W().chase && !W().awake;
  // every named place of the land keeps its peace
  const quiet = (x, z) => { if (PASS[G.region]?.dark({ x, z }) > -2) return false; const s = W().spots; for (const k in s) if (!/picks|fish|climbs/.test(k)) for (const q of [].concat(s[k])) if (q && Math.hypot((q.x ?? q.from?.x ?? 1e4) - x, (q.z ?? q.from?.z ?? 1e4) - z) < (/boss|lair/i.test(k) ? 28 : 4)) return false; for (const c of W().camps) if (c.kinds?.length && Math.hypot(c.x - x, c.z - z) < c.r + 4.5) return false; for (const f of G.foes.list) if (Math.hypot(f.p.x - x, f.p.z - z) < 7) return false; for (const g of G.guards || []) if (g.p && Math.hypot(g.p.x - x, g.p.z - z) < 28) return false; return true; };
  // can one walk there from where she is?
  const reach = (x, z) => { const p = H.p.clone(); let y = p.y; for (let i = 0; i < 80; i++) { const a = x - p.x, b = z - p.z, d = Math.hypot(a, b); if (d < .8) return true; p.x += a / d * .5; p.z += b / d * .5; W().collide(p, .45); const h = W().heightAt(p.x, p.z); if (Math.abs(h - y) > .7 || W().waterAt?.(p.x, p.z)) return false; y = h; } return false; };
  const level = (x, z, r) => { const y = W().heightAt(x, z); for (let i = 0; i < 8; i++) { const a = i * .785, p = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r }, q = { ...p }; W().collide(q, .4); if (Math.hypot(q.x - p.x, q.z - p.z) > .25 || Math.abs(W().heightAt(p.x, p.z) - y) > .7) return false; } return true; };
  const hidden = (x, z) => { const y = W().heightAt(x, z), out = v => { const q = project(H.p.clone().set(x, v, z)); return q.x < -30 || q.x > G.size.w + 30 || q.y < -20 || q.y > G.size.h + 20; }; return out(y) && out(y + 2.8); };
  function place(room) { const a0 = Math.hypot(H.vx, H.vz) > 1 ? Math.atan2(H.vx, H.vz) : Math.atan2(H.dx, H.dz); for (let i = 0; i < 48; i++) { const a = a0 + (i & 1 ? 1 : -1) * rnd(.1, .5 + i * .02), d = rnd(14, 30), x = H.p.x + Math.sin(a) * d, z = H.p.z + Math.cos(a) * d; if (hidden(x, z) && quiet(x, z) && level(x, z, room) && reach(x, z)) return { x, z }; } return null; }
  function person(anim, p) { const a = sprites.make('wayfolk'); a.group.position.set(p.x, W().heightAt(p.x, p.z), p.z); a.setAnim(anim, { loop: true }); a.glow = .3; a.face(H.p.x - p.x, H.p.z - p.z); return a; }
  // two or three of the lightest that live here
  function pack() { const l = [...new Set(W().camps.flatMap(c => c.kinds || []))].map(k => [k, FOES[k] || FOES2[k.replace('*', '')] || FOES2[k]]).filter(([k, d]) => d && !d.wake && d.hp < 260).sort((a, b) => a[1].hp - b[1].hp).slice(0, 2); if (!l.length) return null; const n = l[0][1].hp > 90 ? 2 : 3; return Array.from({ length: n }, (_, i) => l[i ? Math.min(i - 1, l.length - 1) : 0][0]); }
  function meet(kind, at) {
    clear(); const p = at || place(kind === 'imp' ? .8 : 1.3); if (!p) return null; const kinds = kind === 'traveller' && pack(); if (kind === 'traveller' && !kinds) return null;
    m = { kind, p, t: 0, st: 'wait' }; last = kind;
    if (kind === 'imp') { const f = m.f = G.foes.spawn('imp', p.x, p.z, null, sprites.make('impG')); f.d = LOOT; f.hp = f.max = LOOT.hp; f.poise = LOOT.poise; f.a.glow = .4; m.was = f.hp; m.side = 1; m.turn = 0; m.paid = 0; }
    else m.a = person(kind === 'trader' ? 'trader' : 'travellerH', p);
    if (kinds) m.foes = kinds.map((k, i) => { const a = i / kinds.length * 6.28 + .5, f = G.foes.spawn(k, p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2, null); f.lunge = i * 1.3; return f; });
    if (kind === 'trader') { const all = [...G.shop.GOODS, ...G.shop.MAGIC, ...Object.values(G.shop.SELLERS).flatMap(s => s.goods)].flatMap(g => g.list), l = STOCK.filter(k => S.bow || !all.find(g => g.id === k).bow); while (l.length > 4) l.splice(Math.random() * l.length | 0, 1); m.goods = [{ title: 'Out of the drawers', list: l.map(k => all.find(g => g.id === k)) }]; }
    return m;
  }
  function gone(f) { const l = G.foes.list, i = l.indexOf(f); if (i >= 0) l.splice(i, 1); f.tell?.end(); f.tell = null; f.status?.clear?.(); f.a.remove(); }
  function clear() { if (!m) return; m.a?.remove(); for (const f of m.foes || []) if (f.st !== 'die') gone(f); if (m.f && m.f.st !== 'die') gone(m.f); m = null; next = rnd(...NEXT); }
  function thanks() { G.paused = true; m.st = 'talk'; m.a.setAnim('travellerT', { loop: true }); ui.talk('traveller', 'The man with the door', HELP[Math.min(met.traveller || 0, HELP.length - 1)], () => { G.paused = false; met.traveller = (met.traveller || 0) + 1; const e = 40 + Math.min(80, m.foes.reduce((s, f) => s + f.d.hp, 0) * .2 | 0); for (let i = 0; i < 5; i++) addPick('ember', m.a.group.position.x, m.a.group.position.z, { pop: 1, n: Math.ceil(e / 5) }); give(one(['herb', 'berry', 'trout', 'mushroom'])); m.st = 'leave'; m.t = 0; const x = m.p.x - H.p.x, z = m.p.z - H.p.z, a0 = Math.atan2(x, z); m.go = [0, .6, -.6, 1.2, -1.2, 1.8, -1.8].map(d => a0 + d).find(a => reach(m.p.x + Math.sin(a) * 9, m.p.z + Math.cos(a) * 9)) ?? a0; m.a.setAnim('travellerW', { loop: true }); save(); }); }
  function flee(dt) {
    const f = m.f; if (f.st === 'die') { if (!m.end) { m.end = 1; met.imp = (met.imp || 0) + 1; for (let i = 0; i < 8; i++) addPick('ember', f.p.x, f.p.z, { pop: 1, n: 15 }); for (const id of ['glowcarp', 'berry', 'herb']) addPick(id, f.p.x, f.p.z, { pop: 1 }); audio.sfx('treasure'); save(); } if (f.gone) { m = null; next = rnd(...NEXT); } return; }
    if (m.st === 'wait') { if (f.hp >= f.max && far(f.p) > 8.5) { f.seen = 0; return; } m.st = 'run'; m.t = 0; audio.cry('imp', G.pan(f.p)); }
    f.st = 'flee'; f.show = 3; f.seen = 0;
    if (f.hp < m.was) { m.was = f.hp; m.stop = 0; m.dash = .7; if (++m.paid <= 14) addPick('ember', f.p.x, f.p.z, { pop: 1, n: 6 }); }
    // the sack is heavy: every few steps he has to put it down
    if (m.t > 20) { fx.dust(f.p); fx.ember(f.p); audio.cry('imp', G.pan(f.p)); gone(f); m = null; next = rnd(...NEXT); return; }
    m.dash = Math.max(0, (m.dash || 0) - dt); if (m.stop > 0) { m.stop -= dt; const x = H.p.x - f.p.x, z = H.p.z - f.p.z, l = Math.hypot(x, z) || 1; f.dx = x / l; f.dz = z / l; if (f.an !== 'idle') f.a.setAnim(f.an = 'idle', { loop: true }); return; }
    if ((m.turn -= dt) <= 0) { m.turn = rnd(.45, .8); m.side = -m.side; if (++m.n > 5 || !m.n) { m.n = 1; if (m.t > 1.5) { m.stop = 1; return; } }
      const a0 = Math.atan2(f.p.x - H.p.x, f.p.z - H.p.z); let best = -9; for (let i = -6; i <= 6; i++) { const a = a0 + m.side * .7 + i * .45; let open = 0, y = f.p.y; for (; open < 6; open++) { const q = { x: f.p.x + Math.sin(a) * (open + 1) * .8, z: f.p.z + Math.cos(a) * (open + 1) * .8 }, x = q.x, z = q.z; W().collide(q, .4); const h = W().heightAt(x, z); if (Math.hypot(q.x - x, q.z - z) > .2 || Math.abs(h - y) > .6 || W().waterAt?.(x, z)) break; y = h; } const s = open - Math.abs(i) * .55; if (s > best) { best = s; m.a0 = a; } } }
    const v = (m.dash ? 6.6 : 5.4) * (f.status?.k ?? 1); f.dx = Math.sin(m.a0); f.dz = Math.cos(m.a0); f.p.x += f.dx * v * dt; f.p.z += f.dz * v * dt; W().collide(f.p, f.r); if (f.an !== 'run') f.a.setAnim(f.an = 'run', { loop: true, speed: 1.25 });
  }
  return { get now() { return m; }, get next() { return next; }, set next(v) { next = v; }, meet, clear, place,
    spots(add) { if (!m?.a || G.fight) return; if (m.kind === 'trader') add(m.p, 2.8, 'Trade', () => G.shop.openSeller('trader', { ...TRADER, goods: m.goods }), .6); else if (m.st === 'safe') add(m.p, 2.8, 'Talk', thanks, .6); },
    update(dt) {
      if (!m) { if (free() && Math.hypot(H.vx, H.vz) > 1) { next -= dt; if (next <= 0) { const k = count < 2 || last === 'imp' || Math.random() > .16 ? last === 'traveller' || last !== 'trader' && Math.random() < .5 && !W().spots.trader /* no second merchant where one stands already (user, 28 Dec) */ ? 'trader' : 'traveller' : 'imp'; if (meet(k)) count++; else next = 2; } } if (next < 40 && LANDS.includes(G.region)) { sprites.pre('wayfolk'); if (next < 20) sprites.pre('impG'); } return; }
      if (G.paused) { if (m.kind === 'trader') m.a.setAnim('traderT', { loop: true }); return; } m.t += dt; const d = far(m.f?.p || m.p);
      if (d > 48 && (m.st !== 'run')) { clear(); return; } if (m.f) return flee(dt);
      const a = m.a, look = () => a.face(H.p.x - m.p.x, H.p.z - m.p.z);
      if (m.kind === 'trader') { a.setAnim('trader', { loop: true }); if (d < 14) look(); return; }
      if (m.st === 'wait') { let near = null, n = 0; for (const f of m.foes) { if (f.st === 'die' || f.gone) continue; n++; const x = m.p.x - f.p.x, z = m.p.z - f.p.z, l = Math.hypot(x, z) || 1; if (!near || l < near.l) near = { l, x, z }; if (f.st !== 'idle') continue; f.t = 0; f.dx = x / l; f.dz = z / l; f.a.face(f.dx, f.dz); f.lunge = (f.lunge + dt) % 3.4; const k = f.lunge < .5 ? 1 : f.lunge < 1.1 ? -.85 : 0; if (k && (l > 1.5 || k < 0)) { f.p.x += f.dx * k * 1.5 * dt; f.p.z += f.dz * k * 1.5 * dt; } }
        if (near && near.l < 6) a.face(-near.x, -near.z); else look(); if (!n) { m.st = 'safe'; a.setAnim('traveller', { loop: true }); audio.sfx('notice', { pitch: .7, vol: .4 }); } return; }
      if (m.st === 'safe') return look();
      if (m.st === 'leave') { m.p.x += Math.sin(m.go) * 1.5 * dt; m.p.z += Math.cos(m.go) * 1.5 * dt; const q = { x: m.p.x, z: m.p.z }; W().collide(q, .4); m.p = q; a.group.position.set(q.x, W().heightAt(q.x, q.z), q.z); a.face(Math.sin(m.go), Math.cos(m.go)); if (m.t > 7) a.alpha = Math.max(0, 1 - (m.t - 7) / 1.5); if (m.t > 8.5) clear(); }
    } };
}
