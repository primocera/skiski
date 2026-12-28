// What the spells of kits.js are made of: harm, shots, places on the ground that do something, dashes, ties. sim.js makes one of these for each match and calls step() once a tick.
import { KITS } from './kits.js';
import { DT, HARM, HERO } from './rules.js';
import { harmOf, powerOf, lifeOf, has, penOf, rankHarm } from './hero.js';
import { DODGE } from '../data.js';
const { hypot, min, max, sin, cos, atan2 } = Math;
export function createSpells({ S, ev, G, alive, refOf, harm, hurtMinion, hurtBeast, sees, loose, NONE }) {
  S.zones = []; let pw = 1; const withPw = (k, fn) => { const was = pw; pw = k ?? 1; try { return fn(); } finally { pw = was; } }; /* how hard the spell at work is (its rank); shots, zones and what comes later keep the one they were cast with */ const queue = []; let zoneN = 0;
  const units = h => [...S.heroes.filter(o => o.team !== h.team && o.st !== 'dead'), ...S.minions.filter(o => o.team !== h.team && o.hp > 0), ...S.beasts.filter(alive)], isHero = f => f.weapon !== undefined;
  const T = {
    alive, lost: f => isHero(f) ? 1 - f.hp / lifeOf(f) : 0,
    list: (h, x, z, r) => units(h).filter(f => hypot(f.x - x, f.z - z) < r + f.r).sort((a, b) => (isHero(b) - isHero(a)) * 50 + hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)),
    each(h, x, z, r, fn) { for (const f of T.list(h, x, z, r)) if (alive(f)) fn(f); },
    friendsAt(h, x, z, r, fn) { for (const o of S.heroes) if (o.team === h.team && o.st !== 'dead' && hypot(o.x - x, o.z - z) < r + o.r) fn(o); },
    friends: (h, r, fn) => T.friendsAt(h, h.x, h.z, r, fn),
    // the friend who needs it most, herself among them
    friend: (h, r) => S.heroes.filter(o => o.team === h.team && o.st !== 'dead' && hypot(o.x - h.x, o.z - h.z) < r).sort((a, b) => a.hp / lifeOf(a) - b.hp / lifeOf(b))[0] || h,
    // the foe one means: near, before her, a hero rather than a walker
    foe: (h, r, only) => units(h).filter(f => (isHero(f) ? sees(h.team, f) : !only) && hypot(f.x - h.x, f.z - h.z) - f.r < r).map(f => { const x = f.x - h.x, z = f.z - h.z, l = hypot(x, z) || 1; return { f, s: l + (1 - (x * h.dx + z * h.dz) / l) * 2.4 - (isHero(f) ? 3 : 0) }; }).sort((a, b) => a.s - b.s)[0]?.f,
    spot(h, r, ahead = r * .65) { const f = T.foe(h, r); return f ? { x: f.x, z: f.z } : { x: h.x + h.dx * ahead, z: h.z + h.dz * ahead }; },
    strike(h, f, dmg, type, o = {}) {
      if (!alive(f) || S.over >= 0) return ''; if (o.once) { if (h.onceKey !== o.once) { h.onceKey = o.once; h.onceHit = []; } if (h.onceHit.includes(refOf(f))) return ''; h.onceHit.push(refOf(f)); }
      const v = dmg * pw * (type === 'ap' ? powerOf : harmOf)(h); h.shown = 1.5;
      if (isHero(f)) { if (f.inv > .25) return 'evade'; if (!o.dot && f.st === 'dodge' && f.t < DODGE.to) { ev('evade', f.id, h.id, f.x, f.z); return 'evade'; } const g = blocks(f, h.x, h.z); if (g) ev('guard', f.id, h.id, f.x, f.z); h.angry = 2.5; f.last5 = S.time; harm(f, v * HARM.hero * (g ? .2 : 1), h, !!(o.soft || o.dot || g), { knock: g ? 0 : o.knock, type, pen: penOf(h, type) }); if (g || f.st === 'dead') return 'guard';
        if (!o.dot && has(h, 'witch')) { f.burn = 3; f.burnBy = h.id; } if (has(h, 'rime')) T.slow(f, .9); }
      else if (f.wp !== undefined) { hurtMinion(f, v * HARM.spellMinion, h); if (o.knock) { const l = hypot(f.x - h.x, f.z - h.z) || 1; f.kx += (f.x - h.x) / l * o.knock * 2; f.kz += (f.z - h.z) / l * o.knock * 2; } } else { h.busy = 3; hurtBeast(f, v * HARM.beast, h); }
      if (o.slow) T.slow(f, o.slow); if (o.stun) T.stun(f, o.stun); if (o.burn && isHero(f)) { f.burn = max(f.burn, o.burn); f.burnBy = h.id; }
      if (o.cast && KITS[h.kit].charge) { const c = f.charge?.by === h.id && f.charge.till > S.time ? f.charge : f.charge = { by: h.id, n: 0 }; c.till = S.time + 6; if (++c.n >= 3) { c.n = 0; T.stun(f, 1.1); T.bolt(f); } } return 'hit'; },
    area(h, x, z, r, dmg, type, o = {}) { if (o.boom) T.boom(h, x, z, r); T.each(h, x, z, r, f => T.strike(h, f, dmg, type, o)); },
    slow(f, t) { if (!f.home) f.chill = max(f.chill || 0, t); }, stun(f, t) { if (isHero(f)) { if (f.st === 'dead' || f.nodie > 0 && f.st === 'stun') return; f.st = 'stun'; f.t = 0; f.stunT = t; f.dash = null; } else if (f.wp !== undefined) f.stun = max(f.stun || 0, t); else if (t > .8 && f.st !== 'gone' && f.kind !== 'nythera') { f.st = 'stun'; f.t = 1.5 - t; } },
    give(o, k, t) { o[k] = max(o[k] || 0, t); }, heal(h, o, n, quiet) { if (o.st === 'dead') return; n = Math.round(n * pw * powerOf(h) * (o.venom > 0 ? .5 : 1)); const L = lifeOf(o); if (o.hp >= L) return; o.hp = min(L, o.hp + n); if (!quiet || S.tick % 30 === 0) ev('heal', o.id, NONE, o.x, o.z, n); },
    taunt(h, f, t) { if (isHero(f)) { f.taunt = { by: h.id, t }; f.dash = null; } else f.foe = f.home ? h.id : h; }, drag(h, f, t) { if (isHero(f)) { f.drag = { by: h.id, t }; f.dash = null; } else if (f.wp !== undefined) T.pull(f, h, .8); },
    tie(h, f, t, all) { if (isHero(f)) f.tie = { by: h.id, t, all }; else T.slow(f, t); }, tied: h => S.heroes.find(f => f.team !== h.team && f.st !== 'dead' && f.tie?.by === h.id && hypot(f.x - h.x, f.z - h.z) < 14), marked: (h, r) => S.heroes.find(f => f.st !== 'dead' && f.mark?.by === h.id && hypot(f.x - h.x, f.z - h.z) < r),
    pull(f, p, k) { if (f.home) return; const x = p.x - f.x, z = p.z - f.z, l = hypot(x, z) || 1, d = max(0, l - .8) * k; const to = free(f.x + x / l * d, f.z + z / l * d); f.x = to.x; f.z = to.z; },
    jump(o, x, z) { const p = free(x, z); o.x = p.x; o.z = p.z; o.kx = o.kz = 0; },
    dash(h, o) { const s = o.dist < 0 ? -1 : 1, dx = h.dx * s, dz = h.dz * s; let d = o.dist * s; if (o.fly) while (d > 1 && G.dist(h.x + dx * d, h.z + dz * d) < .4) d -= .3; h.dash = { vx: dx * d / o.time, vz: dz * d / o.time, left: o.time, fly: o.fly && d > 1, pw, on: o.on, stop: o.stop, hit: [], face: s }; },
    shot(h, o) { const a = (o.a ?? atan2(h.dx, h.dz)) + (o.turn || 0); loose({ kind: 9, pw, ...o, on: 1, x: o.x ?? h.x + h.dx * .5, z: o.z ?? h.z + h.dz * .5, dx: sin(a), dz: cos(a), team: h.team, by: h.id, hits: [] }); },
    seek(h, f, dmg, type, look) { if (alive(f)) loose({ kind: 8, pw, look, at: refOf(f), x: h.x + sin(S.tick) * 1.2, z: h.z + cos(S.tick) * 1.2, dx: 0, dz: 1, sp: 15, life: 2, team: h.team, by: h.id, dmg, type }); },
    zone(h, o) { const z = { id: ++zoneN, pw, team: h.team, by: h.id, kit: h.kit, t: 0, next: 0, x: h.x, z: h.z, ...o }; S.zones.push(z); return z; }, mine: (h, tag) => S.zones.find(z => z.by === h.id && z.tag === tag && z.life > z.t), all: (h, tag) => S.zones.filter(z => z.by === h.id && z.tag === tag), end(h, tag) { for (const z of S.zones) if (z.by === h.id && z.tag === tag) z.life = 0; },
    line(h, len, w, dmg, type, o) { ev('line', h.id, NONE, h.x + h.dx * len, h.z + h.dz * len, len); for (const f of units(h)) { const x = f.x - h.x, z = f.z - h.z, a = x * h.dx + z * h.dz, b = Math.abs(x * h.dz - z * h.dx); if (a > -f.r && a < len + f.r && b < w + f.r) T.strike(h, f, dmg, type, o); } },
    later(h, t, fn) { queue.push({ h, pw, at: S.time + t, fn, n: h.deaths }); }, refund(h, i, k = 1) { h.cd[i] *= 1 - k * .9; },
    boom: (h, x, z, r) => ev('boom', h.id, NONE, x, z, r), zap: (a, b) => ev('spark', refOf(a) ?? NONE, refOf(b) ?? NONE, b.x, b.z, [a.x, a.z]), bolt: p => ev('bolt', NONE, NONE, p.x, p.z), star: p => ev('star', NONE, NONE, p.x, p.z), puff: h => ev('puff', h.id, NONE, h.x, h.z), mark: (h, x, z, r, t) => ev('mark', h.id, NONE, x, z, [r, t]), cut: h => ev('cut', h.id, NONE, h.x, h.z) };
  const free = (x, z) => { if (G.dist(x, z) > .38) return { x, z }; for (let r = .4; r < 6; r += .4) for (let i = 0; i < 12; i++) { const a = i * .5236, p = { x: x + sin(a) * r, z: z + cos(a) * r }; if (G.dist(p.x, p.z) > .38) return p; } return { x, z }; };
  // the shield of the Ice Orc: is she hidden behind it from there?
  const blocks = (h, x, z) => { if (!(h.guard > 0) || h.st === 'stun') return false; const a = x - h.x, b = z - h.z, l = hypot(a, b) || 1; return (a * h.dx + b * h.dz) / l > .1; };
  function cast(h, i) { const s = KITS[h.kit].spells[i]; h.hide = 0; h.casts = (h.casts || 0) + 1; ev('cast', h.id, NONE, h.x, h.z, i); withPw(rankHarm(h, i), () => s.go(T, h, s)); }
  // one tick of a shot of a spell; false: it is gone
  const fly = o => withPw(o.pw, () => fly1(o)); function fly1(o) { const h = S.heroes[o.by]; if (o.back && !o.home && o.t > o.back) { o.home = 1; o.hits = []; } if (o.home) { const x = h.x - o.x, z = h.z - o.z, l = hypot(x, z) || 1; o.dx = x / l; o.dz = z / l; if (l < .8 || h.st === 'dead') return false; }
    if (!o.over && !o.home && G.dist(o.x, o.z) < .05 && !T.list(h, o.x, o.z, .7).length) return false; for (const f of units(h)) { if (o.hero && !isHero(f) || o.hits.includes(refOf(f)) || hypot(f.x - o.x, f.z - o.z) > f.r + o.r) continue; o.hits.push(refOf(f)); const r = T.strike(h, f, o.dmg * (1 + (o.grow || 0) * o.t / o.life), o.type, { slow: o.slow, stun: o.stun, knock: 1, cast: 1 }); if (r === 'hit') o.then?.(f); if (r === 'evade') continue; if (!o.pierce || r === 'guard') return false; } return true; }
  // a cloth of wind or a shield stands in its way
  const stopped = o => { for (const z of S.zones) if (z.veil && z.team !== o.team && hypot(z.x - o.x, z.z - o.z) < z.r) return true; if (o.team < 2) for (const h of S.heroes) if (h.team !== o.team && h.guard > 0 && h.st !== 'dead' && hypot(h.x - o.x, h.z - o.z) < 1.5 && blocks(h, o.x - o.dx * 3, o.z - o.dz * 3)) { ev('guard', h.id, NONE, h.x, h.z); return true; } return false; };
  function force(h) { h.force = null; const k = h.drag || h.taunt; if (!k) return; const o = S.heroes[k.by]; if ((k.t -= DT) <= 0 || o.st === 'dead' || h.st === 'dead') { h.drag = h.taunt = null; return; } const x = o.x - h.x, z = o.z - h.z, l = hypot(x, z) || 1, near = l < (h.drag ? 1.3 : KITS[h.kit].basic[0].reach * .8); h.force = { mx: near ? 0 : x / l * (h.drag ? .5 : 1), mz: near ? 0 : z / l * (h.drag ? .5 : 1), b: h.taunt && near ? 1 : 0, aim: Math.round(atan2(x, z) / 6.283185 * 256) & 255 }; }
  function step() {
    for (let i = queue.length; i--;) if (queue[i].at <= S.time) { const [q] = queue.splice(i, 1); if (q.h.deaths === q.n && q.h.st !== 'dead') withPw(q.pw, q.fn); }
    for (const h of S.heroes) { for (const k of TIMES) if (h[k] > 0) h[k] = max(0, h[k] - DT); if (h.flowT > 0 && (h.flowT -= DT) <= 0) h.flow = 0; if (h.mark && (h.mark.t -= DT) <= 0) h.mark = null; const t = h.tie; if (t) { const o = S.heroes[t.by], l = hypot(o.x - h.x, o.z - h.z); if ((t.t -= DT) <= 0 || o.st === 'dead' || h.st === 'dead' || l > 16) h.tie = null; else if (l > 5.6) { h.x += (o.x - h.x) / l * (l - 5.6); h.z += (o.z - h.z) / l * (l - 5.6); G.collide(h, h.r); } }
      const d = h.dash; if (d?.on && h.st !== 'dead') for (const f of T.list(h, h.x, h.z, 1)) if (!d.hit.includes(refOf(f))) { d.hit.push(refOf(f)); withPw(d.pw, () => d.on(f)); if (d.stop) { h.dash = null; break; } } }
    for (const z of S.zones) { const h = S.heroes[z.by]; z.t += DT; if (z.follow) { z.x = h.x; z.z = h.z; if (h.st === 'dead') z.life = 0; } if (z.tag === 'skin' && z.life > z.t) h.hp = max(1, h.hp - 4 * DT); if (z.drive) { const x = h.x + h.dx * 7 - z.x, y = h.z + h.dz * 7 - z.z, l = hypot(x, y); if (l > .3) { z.x += x / l * min(l, z.drive * DT); z.z += y / l * min(l, z.drive * DT); } } if (z.t < z.life && (z.next -= DT) <= 0) { z.next = z.every; withPw(z.pw, () => z.tick(z)); }
      if (z.wall) { const [ax, az, bx, bz] = z.wall, wx = bx - ax, wz = bz - az, q = wx * wx + wz * wz; for (const o of [...S.heroes, ...S.minions, ...S.beasts]) { if (o.st === 'dead' || o.st === 'gone' || o.dash?.fly) continue; const u = max(0, min(1, ((o.x - ax) * wx + (o.z - az) * wz) / q)), x = o.x - ax - wx * u, y = o.z - az - wz * u, l = hypot(x, y) || .01, k = .55 + min(o.r, 1); if (l < k) { o.x += x / l * (k - l); o.z += y / l * (k - l); } } } }
    S.zones = S.zones.filter(z => z.t < z.life); }
  const shown = o => S.zones.some(z => z.show && z.team !== o.team && hypot(z.x - o.x, z.z - o.z) < z.r + 1);
  return { T, cast, fly, stopped, step, force, blocks, shown, withPw };
}
export const TIMES = ['guard', 'hide', 'haste', 'quick', 'hard', 'split', 'drift', 'nodie', 'venom'], clean = h => { for (const k of TIMES) h[k] = 0; h.drag = h.taunt = h.tie = h.mark = h.dash = h.force = null; h.flow = h.flowT = 0; };
