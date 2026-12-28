// The computer players. Each looks at the match like a player would (nobody in the tall grass is seen), decides a few times a second where it wants to be, and presses the same buttons as a person.
import { LANES, CAMPS, SPAWNS, START, atHome } from './layout.js';
import { ITEMS, TOWER } from './rules.js';
import { KITS } from './kits.js';
import { BTN, SPELL, lifeOf, stepOf, costOf, bootOf, canLearn } from './hero.js';
import { mulberry } from '../world/map.js';
const { hypot, min, max, atan2 } = Math, WANT = { // what each kind of player buys, in this order
  Fighter: ['boots', 'blade', 'iron', 'blood', 'heart', 'tip', 'scale'], Tank: ['boots', 'heart', 'warded', 'thorns', 'cloak', 'scale', 'rime'], Assassin: ['boots', 'blade', 'wind', 'tip', 'blood', 'crow', 'heart'], Shooter: ['boots', 'blade', 'fast', 'spark', 'tip', 'blood', 'heart'],
  Mage: ['boots', 'wand', 'warded', 'witch', 'star', 'void', 'heart'], Control: ['boots', 'wand', 'iron', 'rime', 'heart', 'witch', 'void'], Support: ['boots', 'wand', 'warded', 'heart', 'rime', 'cloak', 'star'] }, wants = k => k.id === 'raven' ? WANT.Mage : WANT[k.role];
// how far along its lane a place is, counted from the blue base
const along = (lane, x, z) => { const P = LANES[lane]; let b = 1e9, at = 0, s = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = hypot(bx - ax, bz - az), t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), d = hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t); if (d < b) { b = d; at = s + l * t; } s += l; } return at; };
const LONG = LANES.map(P => P.reduce((s, p, i) => i ? s + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0)), onLane = (lane, s) => { const P = LANES[lane]; for (let i = 0; i < P.length - 1; i++) { const l = hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (s <= l || i === P.length - 2) { const t = max(0, min(1, s / l)); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; } s -= l; } };
// in which order they learn: the great one, then one that strikes, then each of the others once, then the same again
const learns = (h, K) => [3, ...[0, 1, 2].sort((a, c) => (h.rank[a] > 0) - (h.rank[c] > 0) || (K.spells[c].ai.k === 'poke') - (K.spells[a].ai.k === 'poke') || a - c)];
export function createBots(sim, ids, seed = 3) {
  const { S } = sim, G = sim.ground, rnd = mulberry(seed), JOB = { 0: 'wood', 1: 'wood', 2: 0, 3: 0, 4: 1, 5: 1 };
  const B = ids.map(id => ({ id, h: S.heroes[id], job: JOB[id], kit: KITS[S.heroes[id].kit], list: wants(KITS[S.heroes[id].kit]), cast: 0, think: rnd() * .3, goal: null, foe: null, flee: false, act: 0, seen: 0, side: rnd() < .5 ? 1 : -1, out: 0 }));
  const inTower = (h, x, z, more = 0) => S.towers.find(t => t.team !== h.team && t.hp > 0 && hypot(t.x - x, t.z - z) < TOWER.reach[t.tier] + more);
  const shield = (h, t) => S.minions.some(m => m.team === h.team && m.hp > 0 && hypot(m.x - t.x, m.z - t.z) < TOWER.reach[t.tier] - .3);
  // the lair: two of a side go for Nythera together (the one of the wood and the nearest other), wait for each other before the web, and give up when it goes badly
  const HUNT = [0, 1].map(() => ({ on: false, who: [], till: 0, next: 200 })), queen = S.beasts.find(o => CAMPS[o.home.camp].lair), pit = CAMPS[queen.home.camp];
  function hunt(team) {
    const q = HUNT[team], ok = o => o.st !== 'dead' && o.hp > lifeOf(o) * (q.on ? .34 : .62), all = B.filter(b => b.h.team === team);
    if (q.on) { q.who = q.who.filter(id => ok(S.heroes[id])); if (!sim.alive(queen) || q.who.length < 2 || S.time > q.till) { q.on = false; q.next = S.time + 40; } return; }
    if (S.time < q.next || !sim.alive(queen) || S.fires[team].rest > 0) return; const c = all.filter(b => ok(b.h) && !b.flee).sort((a, d) => (a.job === 'wood' ? -40 : 0) + hypot(a.h.x - pit.x, a.h.z - pit.z) - (d.job === 'wood' ? -40 : 0) - hypot(d.h.x - pit.x, d.h.z - pit.z)); if (c.length < 2) return; q.on = true; q.who = [c[0].id, c[1].id]; q.till = S.time + 75; }
  function think(b) {
    const h = b.h, L = lifeOf(h), k = h.hp / L, home = atHome(h.team, h.x, h.z), s = h.team ? -1 : 1, near = (o, r) => hypot(o.x - h.x, o.z - h.z) < r; b.foe = null; b.recall = false;
    if (home) { for (const id of b.list) { const i = ITEMS.findIndex(t => t.id === id), q = bootOf(h); if (h.items >> i & 1 || ITEMS[i].boot === 1 && q >= 0) continue; if (h.embers >= costOf(h, i)) sim.buy(b.id, i); else break; } if (h.flasks < 2 && h.embers > 60) sim.buy(b.id, 0); }
    if (k < .30) b.flee = true; if (b.flee && k > (home ? .92 : .6)) b.flee = false;
    const foes = S.heroes.filter(o => o.team !== h.team && o.st !== 'dead' && hypot(Math.abs(o.x) - START, o.z) > 14 && sim.sees(h.team, o)), close = foes.filter(o => near(o, 11)), mates = S.heroes.filter(o => o.team === h.team && o !== h && o.st !== 'dead' && near(o, 10));
    if (b.flee) { const p = SPAWNS[h.team][b.id >> 1]; b.goal = [p.x, p.z]; b.recall = !close.length && !home && hypot(p.x - h.x, p.z - h.z) > 34 && !inTower(h, h.x, h.z, 2); return; }
    if (home && k < .9) { b.goal = [h.x, h.z]; return; }
    // the own nexus is struck: back
    const N = S.fires[h.team]; if (N.hp < N.max && N.rest > 0) { const m = S.minions.filter(m => m.team !== h.team && hypot(m.x - N.x, m.z - N.z) < 16).sort((a, c) => hypot(a.x - h.x, a.z - h.z) - hypot(c.x - h.x, c.z - h.z))[0]; b.foe = foes.filter(o => hypot(o.x - N.x, o.z - N.z) < 18).sort((a, c) => a.hp - c.hp)[0] || m; if (b.foe) { b.goal = [b.foe.x, b.foe.z]; return; } }
    // a heroine near by: is it a good fight?
    const f = close.sort((a, c) => a.hp + hypot(a.x - h.x, a.z - h.z) * 12 - c.hp - hypot(c.x - h.x, c.z - h.z) * 12)[0]; if (f) { const t = inTower(h, f.x, f.z), us = h.hp * (1 + h.lvl * .06) + mates.reduce((n, o) => n + o.hp, 0) * .8, them = close.reduce((n, o) => n + o.hp * (1 + o.lvl * .06), 0); if ((!t || f.hp < 60 && k > .5) && us > them * .66) { b.foe = f; b.goal = [f.x, f.z]; return; } if (us < them * .5 && near(f, 7)) { const own = S.towers.filter(t => t.team === h.team && t.hp > 0).sort((a, c) => hypot(a.x - h.x, a.z - h.z) - hypot(c.x - h.x, c.z - h.z))[0], p = own || S.fires[h.team]; b.goal = [p.x - s * 2.5, p.z * .96]; return; } }
    // the lair
    hunt(h.team); const q = HUNT[h.team]; if (q.on && q.who.includes(b.id)) { const there = q.who.every(id => hypot(S.heroes[id].x - pit.x, S.heroes[id].z - pit.z) < 16); if (there || queen.foe >= 0 && near(queen, 12)) { b.foe = queen; b.goal = [queen.x, queen.z]; } else b.goal = [pit.x - s * 3, pit.z + 12]; return; }
    // in the wood: the next camp of the own half, while there are any and the lanes hold
    if (b.job === 'wood' && k > .5 && (S.time < 150 || S.time % 80 < 34)) { const D = S.beasts.filter(o => sim.alive(o) && !CAMPS[o.home.camp].lair && o.home.x * s < 3); D.sort((a, c) => hypot(a.x - h.x, a.z - h.z) - hypot(c.x - h.x, c.z - h.z)); const o = h.busy > 0 && S.beasts.find(o => o.foe === b.id && sim.alive(o)) || D[0]; if (o) { b.foe = o; b.goal = [o.x, o.z]; return; } }
    // a lane: with the own walkers against the others, then against their stones
    let lane = b.job; const all = S.time > 600 || h.buffs.might > 0 && S.time > 200; if (lane === 'wood' || all || S.time > 540 && b.id >> 1 === 2) { let w = -1e9; for (const l of [0, 1]) { const q = S.minions.filter(m => m.lane === l), v = q.filter(m => m.team === h.team).length - q.filter(m => m.team !== h.team).length + (S.towers.some(t => t.team !== h.team && t.lane === l && t.hp > 0) ? 0 : 3) + (b.lane === l ? 2 : 0) + (all ? B.filter(o => o !== b && o.h.team === h.team && o.lane === l).length * 3 : 0); if (v > w) { w = v; lane = l; } } } b.lane = lane;
    const len = LONG[lane], pos = o => h.team ? len - along(lane, o.x, o.z) : along(lane, o.x, o.z), mine = S.minions.filter(m => m.team === h.team && m.lane === lane), front = mine.length ? max(...mine.map(pos)) : -1, stones = [...S.towers, ...S.wards, ...S.fires].filter(t => t.team !== h.team && sim.open(t) && (t.lane === undefined || t.lane === lane || t.lane === 2)), T = stones.find(t => near(t, 17));
    if (T) { const safe = T.ref >= 20 ? !inTower(h, T.x, T.z) || shield(h, inTower(h, T.x, T.z)) : shield(h, T); if (safe) { const m = S.minions.find(m => m.team !== h.team && near(m, 3)); b.foe = m || T; b.goal = [b.foe.x, b.foe.z]; return; } }
    const m = S.minions.filter(m => m.team !== h.team && m.hp > 0 && near(m, 9) && !inTower(h, m.x, m.z, -.5)).sort((a, c) => a.hp + hypot(a.x - h.x, a.z - h.z) * 14 - c.hp - hypot(c.x - h.x, c.z - h.z) * 14)[0]; if (m && (mine.some(o => near(o, 10)) || k > .7)) { b.foe = m; b.goal = [m.x, m.z]; return; }
    let at = front > 0 ? front - 2.5 : len * .30; const last = S.towers.filter(t => t.team === h.team && t.lane === lane && t.hp > 0).map(pos); if (front < 0 && last.length) at = max(...last) + 1; let p = onLane(lane, h.team ? len - at : at); const t = inTower(h, p[0], p[1], 1.5); if (t && !shield(h, t)) { at = max(4, at - 9); p = onLane(lane, h.team ? len - at : at); } b.goal = p;
  }
  // which spell now? -1 none. Each says itself when it is of use (ai in kits.js)
  function spell(b, inp) { const h = b.h, k = h.hp / lifeOf(h), K = b.kit.spells, d = o => hypot(o.x - h.x, o.z - h.z), foes = S.heroes.filter(o => o.team !== h.team && o.st !== 'dead' && sim.sees(h.team, o) && d(o) < 21), own = S.heroes.filter(o => o.team === h.team && o.st !== 'dead'), low = o => o.hp / lifeOf(o), at = (o, back) => { const x = o.x - h.x, z = o.z - h.z, l = hypot(x, z) || 1; inp.aim = Math.round(atan2(x, z) / 6.283185 * 256) & 255; if (back) { const w = G.steer(h, SPAWNS[h.team][0].x, SPAWNS[h.team][0].z); inp.mx = w.x; inp.mz = w.z; inp.aim = Math.round(atan2(w.x, w.z) / 6.283185 * 256) & 255; } }, in_ = r => foes.filter(o => d(o) < r).sort((a, c) => d(a) - d(c));
    if (sim.home(h)) return -1; const minions = r => S.minions.filter(m => m.team !== h.team && d(m) < r), beast = b.foe?.home && sim.alive(b.foe) ? b.foe : null;
    for (const i of [3, 0, 1, 2]) { const s = K[i], r = s.ai.r, L = in_(r); if (h.cd[i] > 0 || !h.rank[i]) continue; const f = L[0];
      switch (s.ai.k) {
        case 'poke': if (f) return at(f), i; if (beast && d(beast) < r + 1) return at(beast), i; { const m = minions(r); if (m.length > 2 && !b.flee) return at(m[0]), i; } break;
        case 'self': if (f && !b.flee) return i; if (beast && d(beast) < min(r, 4)) return i; if (minions(min(r, 4)).length > 2) return i; break;
        case 'great': if (L.length > 1 || f && low(f) < .7) return at(f), i; if (beast?.kind === 'nythera' && d(beast) < r) return at(beast), i; break;
        case 'kill': { const v = L.find(o => low(o) < (r > 15 ? .35 : .55)); if (v) return at(v), i; break; }
        case 'gap': if (b.flee && in_(7).length) return at(foes[0], 1), i; if (f && d(f) > 2.6 && b.foe === f && k > .45 && !S.towers.some(t => t.team !== h.team && t.hp > 0 && hypot(t.x - f.x, t.z - f.z) < 9)) return at(f), i; break;
        case 'arms': { const o = b.foe && sim.alive(b.foe) ? b.foe : null, far = !!(o && (o.weapon === undefined && !o.home ? h.weapon === 2 : d(o) > 5.5 || d(o) > 3.5 && h.weapon === 2) || b.flee && f); if (far !== (h.weapon === 2)) return i; if (!far && h.weapon !== 0) return i; break; }
        case 'escape': if (in_(r).length && (b.flee || k < .5)) return at(foes[0], b.flee), i; break;
        case 'guard': if (f && f.st === 'atk' || k < .5 && f) return at(f), i; break;
        case 'heal': if (own.some(o => low(o) < .72 && d(o) < r)) return i; break;
        case 'save': if (own.some(o => low(o) < .3 && d(o) < r && S.heroes.some(q => q.team !== h.team && q.st !== 'dead' && hypot(q.x - o.x, q.z - o.z) < 9))) return i; break;
        case 'rod': { const z = sim.spells.T.mine(h, 'rod'); if (z && foes.some(o => hypot(o.x - z.x, o.z - z.z) < r)) return i; break; }
        case 'tied': if (sim.spells.T.tied(h) && k > .4) return i; break;
        case 'wall': if (f && (b.flee || low(f) < .4)) return at(f), i; break;
        case 'skin': { const on = !!sim.spells.T.mine(h, 'skin'), use = f || minions(4).length > 1 || beast && d(beast) < 5; if (!!use !== on) return i; break; } } } return -1; }
  function press(b, dt) {
    const h = b.h, inp = { mx: 0, mz: 0, b: 0, aim: -1 }; if (h.st === 'dead' || S.over >= 0) return inp; if ((b.think -= dt) <= 0) { for (const i of learns(h, b.kit)) if (canLearn(h, i)) { sim.learn(b.id, i); break; } b.think = .22 + rnd() * .16; think(b); } b.cast -= dt; b.act -= dt; b.out -= dt;
    const L = lifeOf(h); if (h.hp < L * .5 && h.flasks > 0 && !h.slowEat && !atHome(h.team, h.x, h.z) && S.tick % 9 === b.id) inp.b |= BTN.eat;
    // a blow is coming: sometimes parried, sometimes dodged, often too late
    if (b.act <= 0) { let red = null; for (const o of S.beasts) if (o.st === 'tell' && o.t > .55 && (o.move === 'leap' ? hypot(o.tx - h.x, o.tz - h.z) < 3 : hypot(o.x + o.dx * 1.6 - h.x, o.z + o.dz * 1.6 - h.z) < 3.6)) red = o; for (const o of S.heroes) if (o.team !== h.team && o.st === 'atk' && hypot(o.x - h.x, o.z - h.z) < 3.4 && (h.x - o.x) * o.dx + (h.z - o.z) * o.dz > 0) red = o; if (red) { b.act = red.home ? 1.2 : .8 + rnd() * .6; const r = rnd(); if (red.home ? r < .7 : r < .38) { if (r < .2 && b.kit.spells[1].parry) inp.b |= SPELL[1]; else { if (b.kit.tumble) inp.b |= BTN.dodge; /* the others only step aside */ const l = hypot(h.x - red.x, h.z - red.z) || 1; inp.mx = (h.x - red.x) / l * .5 - (h.z - red.z) / l * b.side; inp.mz = (h.z - red.z) / l * .5 + (h.x - red.x) / l * b.side; b.side = -b.side; return inp; } } } }
    const t = inTower(h, h.x, h.z); if (t && t.foe === b.id && b.foe?.weapon === undefined && !shield(h, t)) { b.out = 1.4; b.from = t; } if (b.out > 0 && b.from) { const w = G.steer(h, SPAWNS[h.team][0].x, SPAWNS[h.team][0].z); inp.mx = w.x; inp.mz = w.z; return inp; }
    if (b.recall && h.st !== 'hurt') { inp.b |= BTN.home; return inp; }
    if (b.cast <= 0 && h.st !== 'cast' && h.st !== 'stun') { const i = spell(b, inp); if (i >= 0) { b.cast = .45 + rnd() * .5; inp.b |= SPELL[i]; return inp; } }
    const f = b.foe && sim.alive(b.foe) ? b.foe : null, reach = stepOf(h).shot ? stepOf(h).reach - .5 : stepOf(h).reach; if (f) { const x = f.x - h.x, z = f.z - h.z, l = hypot(x, z) || 1, d = l - f.r; if (d < reach * .92 && (reach < 7 || l < 5 || G.clear(h.x, h.z, f.x, f.z, .1))) { inp.aim = Math.round(atan2(x, z) / 6.283185 * 256) & 255; inp.b |= BTN.atk; if (reach > 5 && f.weapon !== undefined && d < 4) { inp.mx = -x / l; inp.mz = -z / l; } return inp; } }
    if (b.goal) { let [x, z] = f ? [f.x, f.z] : b.goal; const l = hypot(x - h.x, z - h.z); if (l > (f ? .5 : 1.2)) { if (l > 14) { x = Math.round(x / 4) * 4; z = Math.round(z / 4) * 4; } const w = G.steer(h, x, z); inp.mx = w.x; inp.mz = w.z; } } return inp;
  }
  return { list: B, inputs(out, dt) { for (const b of B) out[b.id] = press(b, dt); return out; } };
}
