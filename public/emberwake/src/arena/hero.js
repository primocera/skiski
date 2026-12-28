// How a heroine of the arena moves: the step() of src/game.js without pictures and sounds. The server uses it to decide, and every client uses the same function for its own figure, so that it moves at once.
import { WEAPONS, PARRY, DODGE, DEG } from '../data.js';
import { HERO, PAY, BOON, ITEMS, FLASK, LEVELS, RESIST, RANK } from './rules.js';
import { KITS } from './kits.js';
export const ST = ['free', 'atk', 'dodge', 'parry', 'hurt', 'stun', 'home', 'dead', 'cast'], BTN = { atk: 1, parry: 2, dodge: 4, eat: 64, home: 128 }, SPELL = [8, 16, 32, 256]; // atk and home stay down as long as they are held, the others are single presses
export const IDLE = { mx: 0, mz: 0, b: 0, aim: -1 }; // aim: 0..255, a full turn; -1 none (a mouse points, a thumb does not)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const newHero = (id, team, kit = 0) => ({ id, team, kit, cd: [0, 0, 0, 0], rank: [0, 0, 0, 0], cast: 0, want: -1, wantT: 0, flow: 0, flowT: 0, x: 0, z: 0, dx: team ? -1 : 1, dz: 0, kx: 0, kz: 0, st: 'free', t: 0, step: 0, stage: 0, weapon: 0, buf: 0, bufT: 0, held: 0, heldT: 0, since: 9, rx: 0, rz: 0, near: -1, hitN: 0, cool: 0, parryCool: 0, inv: 0, tough: 0, riposte: 0, slowEat: 0, chill: 0, burn: 0, hp: HERO.life, lvl: 1, xp: 0, embers: PAY.start, items: 0, flasks: FLASK.start, buffs: { might: 0, ward: 0, swift: 0 }, down: 0, kills: 0, deaths: 0, helps: 0 });
export const has = (h, id) => { const i = ITEMS.findIndex(t => t.id === id); return h.items >> i & 1; };
const sum = (h, k) => ITEMS.reduce((n, t, i) => n + (h.items >> i & 1 ? t[k] || 0 : 0), 0);
const grown = (h, k) => (1 + HERO.harmUp * (h.lvl - 1)) * (1 + sum(h, k)) * (h.buffs.might > 0 ? BOON.might : 1);
export const lifeOf = h => KITS[h.kit].life + KITS[h.kit].up * (h.lvl - 1) + sum(h, 'life'), harmOf = h => grown(h, 'ad'), powerOf = h => grown(h, 'ap'), resistOf = (h, k) => KITS[h.kit][k] + RESIST[k] * (h.lvl - 1) + sum(h, k) + (h.hard > 0 ? RESIST.hard : 0), penOf = (h, type) => has(h, type === 'ap' ? 'void' : 'tip') ? .4 : 0,
  // what is left of a blow of that kind ('ad', 'ap'; without one it goes through)
  wardOf = (h, type, pen = 0) => (type ? 100 / (100 + resistOf(h, type === 'ap' ? 'mr' : 'arm') * (1 - pen)) : 1) * (h.buffs.ward > 0 ? BOON.ward : 1),
  rateOf = h => (1 + sum(h, 'as')) * (h.quick > 0 ? 1.35 : 1) * (1 + .05 * h.flow), runOf = h => KITS[h.kit].run * (1 + sum(h, 'run')) * (h.buffs.swift > 0 ? BOON.swift : 1) * (h.haste > 0 ? 1.32 : 1) * (1 + .035 * h.flow) * (h.guard > 0 ? .6 : 1) * (h.slowEat > 0 ? .55 : 1) * (h.chill > 0 ? .6 : 1);
export const bootOf = h => ITEMS.findIndex((t, i) => t.boot && h.items >> i & 1), carried = h => ITEMS.filter((t, i) => h.items >> i & 1).length, costOf = (h, i) => { const b = bootOf(h); return ITEMS[i].price - (ITEMS[i].boot === 2 && b >= 0 && ITEMS[b].boot === 1 ? ITEMS[b].price : 0); };
// points of the levels not yet spent, whether spell i can be learnt (again) now, how long one waits for it, how hard it is
export const pointsOf = h => h.lvl - h.rank.reduce((a, b) => a + b, 0), canLearn = (h, i) => pointsOf(h) > 0 && h.rank[i] < (KITS[h.kit].spells[i].max || RANK.max) && h.lvl >= (i === 3 ? RANK.great[h.rank[i]] : h.rank[i] * 2 + 1), coolOf = (h, i) => KITS[h.kit].spells[i].cd * (1 - RANK.cool * Math.max(0, h.rank[i] - 1)), rankHarm = (h, i) => (i === 3 ? RANK.greatHarm : RANK.harm)[Math.max(0, h.rank[i] - 1)];
export const levelOf = xp => { let l = 1; while (l < LEVELS.length && xp >= LEVELS[l]) l++; return l; };
export const armOf = (h, n = 0) => { const a = KITS[h.kit].arms; return a ? a[(h.weapon + n) % a.length] : null; }, basicOf = h => KITS[h.kit].arms ? WEAPONS[armOf(h)].steps : KITS[h.kit].basic; // which weapon she holds (n: the next ones), and its blows
export const stepOf = h => { const w = basicOf(h); return w[h.step % w.length]; }, spellOf = h => KITS[h.kit].spells[h.cast];
export const stateLen = h => h.st === 'atk' ? (s => s.wind + s.act + s.rec)(stepOf(h)) : h.st === 'dodge' ? DODGE.time : h.st === 'parry' ? PARRY.guard + PARRY.rec : h.st === 'cast' ? spellOf(h).wind + spellOf(h).rec : 1;
// env: collide(p, r), targets(h) -> [{x, z, r}] whom the swing may look for, and on the server only: swing(h, s), sweep(h, s), event(h, name)
export function stepHero(h, inp, dt, env) {
  const say = env.event || (() => {}), go = st => { h.st = st; h.t = 0; }; h.t += dt * (h.st === 'atk' ? rateOf(h) : 1); for (let i = 0; i < 4; i++) if (h.cd[i] > 0) h.cd[i] = Math.max(0, h.cd[i] - dt); if (h.force) inp = h.force; h.cool -= dt; h.parryCool -= dt; h.inv -= dt; h.tough -= dt; h.riposte = Math.max(0, h.riposte - dt); h.slowEat = Math.max(0, h.slowEat - dt); h.chill = Math.max(0, h.chill - dt); h.since = Math.min(9, h.since + dt);
  if (h.st === 'dead') { h.held = inp.b; return; }
  // presses wait a moment, so one that comes a little early still counts
  const now = inp.b & ~h.held; for (const [k, bit] of [['atk', 1], ['parry', 2], ['dodge', 4]]) if (now & bit) { h.buf = bit; h.bufT = k === 'atk' ? .22 : .18; } if (h.buf && (h.bufT -= dt) <= 0) h.buf = 0; h.held = inp.b; h.heldT = inp.b & 1 ? h.heldT + dt : 0;
  // the four spells: a press waits a moment, some can be cast while one does something else
  for (let i = 0; i < 4; i++) if (now & SPELL[i]) { h.want = i; h.wantT = .3; } if (h.want >= 0 && (h.wantT -= dt) <= 0) h.want = -1;
  if (now & BTN.eat && h.flasks > 0 && h.hp < lifeOf(h)) { h.flasks--; h.hp = Math.min(lifeOf(h), h.hp + FLASK.heal); h.slowEat = .6; say(h, 'drink'); }
  const l = Math.hypot(inp.mx, inp.mz), w = l > .15 ? { x: inp.mx / l, z: inp.mz / l } : null; let vx = 0, vz = 0;
  const aim = reach => { const a = inp.aim >= 0 ? { x: Math.sin(inp.aim / 256 * 6.283185), z: Math.cos(inp.aim / 256 * 6.283185) } : null, d0 = a || w || { x: h.dx, z: h.dz }, push = !!(a || w); let best = null, bs = 1e9;
    for (const f of env.targets(h)) { const x = f.x - h.x, z = f.z - h.z, L = Math.hypot(x, z) || 1, d = L - f.r, c = (x * d0.x + z * d0.z) / L; if (d > reach + 1.6 || push && c < .35 && d > .6) continue; const s = d + (1 - c) * 2.2 + (f.last || 0); if (s < bs) { bs = s; best = { x: x / L, z: z / L, d }; } }
    if (best) { h.dx = best.x; h.dz = best.z; } else if (push) { h.dx = d0.x; h.dz = d0.z; } return best ? best.d : -1; };
  const attack = () => { if (h.since > .55) h.step = 0; else h.step = (h.step + 1) % basicOf(h).length; const s = stepOf(h); h.near = aim(s.reach); h.hitN = 0; h.stage = 0; h.since = 0; go('atk'); say(h, 'swing'); };
  const parry = () => { if (h.parryCool > 0) return false; let b = 7, f0 = null; for (const f of env.targets(h)) { const d = Math.hypot(f.x - h.x, f.z - h.z); if (d < b) { b = d; f0 = f; } } if (f0 && b > .01) { h.dx = (f0.x - h.x) / b; h.dz = (f0.z - h.z) / b; } go('parry'); return true; };
  const dodge = () => { if (h.cool > 0 || !KITS[h.kit].tumble) return false; h.rx = w ? w.x : -h.dx; h.rz = w ? w.z : -h.dz; if (w) { h.dx = w.x; h.dz = w.z; } go('dodge'); say(h, 'dodge'); return true; };
  const acts = (d = true, p = true, a = true) => { const b = h.buf; if (d && b === 4 && dodge() || p && b === 2 && parry()) { h.buf = 0; return true; } if (a && b === 1) { h.buf = 0; attack(); return true; } return false; };
  const spell = () => { const i = h.want; if (i < 0 || h.cd[i] > 0 || !h.rank[i] || h.st === 'stun' || h.st === 'dead') return false; const s = KITS[h.kit].spells[i]; if (s.swap) { if (h.st === 'atk') { const q = stepOf(h); if (h.t < q.wind + q.act + q.rec * .32) { h.wantT = .3; return false; } go('free'); } h.want = -1; h.cd[i] = coolOf(h, i); h.weapon = (h.weapon + 1) % KITS[h.kit].arms.length; h.step = 0; h.since = 9; return false; } if (s.parry) { h.parryCool = 0; h.want = -1; h.cd[i] = coolOf(h, i); return parry(); } if (h.dash) return false; h.want = -1; h.cd[i] = coolOf(h, i); if (s.free) { env.cast?.(h, i); return false; } h.cast = i; h.stage = 0; aim(s.ai.r); if (s.ai.k === 'gap') { if (inp.aim >= 0) { h.dx = Math.sin(inp.aim / 256 * 6.283185); h.dz = Math.cos(inp.aim / 256 * 6.283185); } else if (w) { h.dx = w.x; h.dz = w.z; } } go('cast'); return true; };
  if (h.want >= 0 && (h.st === 'free' || h.st === 'home' || h.st === 'atk' && (h.t < stepOf(h).wind || h.stage) || h.st === 'dodge' && h.t > DODGE.time * .6 || h.st === 'parry' && h.t > PARRY.guard || h.st === 'hurt' && h.t > .12)) spell();
  switch (h.st) {
    case 'cast': { const s = spellOf(h); if (h.stage === 0) { if (h.t >= s.wind) { h.stage = 1; env.cast?.(h, h.cast); } } if (h.stage && !h.dash && h.t >= s.wind + s.rec) go('free'); break; }
    case 'free': {
      if (acts()) break; if (inp.b & BTN.home && !w && h.hp > 0) { go('home'); say(h, 'home'); break; } const L = Math.min(1, l), sp = runOf(h) * (L < .55 && L > .15 ? .55 : 1);
      if (w) { h.dx = w.x; h.dz = w.z; vx = w.x * sp; vz = w.z * sp; } if (inp.b & 1 && h.heldT > .16 && !h.buf) { h.buf = 1; h.bufT = .22; } break; }
    case 'atk': { const s = stepOf(h), a = s.wind, b = a + s.act, c = b + s.rec; h.since = 0; if (h.t < a) { if (acts(true, true, false)) break; if (w && h.t < a * .6 && h.near < 0) { h.dx = w.x; h.dz = w.z; } }
      if (h.stage === 0 && h.t >= a) { h.stage = 1; env.swing?.(h, s); } if (h.t < b && s.push) { const room = h.near >= 0 ? clamp((h.near - .55) / s.push, 0, 1.6) : .6, v = s.push * room / (a + s.act) * rateOf(h); vx = h.dx * v; vz = h.dz * v; }
      if (h.drift > 0 && w) { vx = w.x * runOf(h) * .85; vz = w.z * runOf(h) * .85; }
      if (h.stage === 1 && h.t < b + .034 && !s.shot) env.sweep?.(h, s); if (h.t >= b) { if (acts(true, true, h.t > b + s.rec * .32)) break; if (inp.b & 1 && h.t > c - .03) { attack(); break; } } if (h.t > c) go('free'); break; }
    case 'dodge': { const k = h.t / DODGE.time, v = DODGE.dist / DODGE.time * (1.45 - k * .9); vx = h.rx * v; vz = h.rz * v; if (k > .72 && acts(false, true, true)) { h.cool = .35; break; } if (k >= 1) { h.cool = .35; go('free'); } break; }
    case 'parry': if (h.t > PARRY.guard && acts()) break; if (h.t > PARRY.guard + PARRY.rec) { h.parryCool = .25; go('free'); } break;
    case 'hurt': if (h.t > .1 && acts(true, true, false)) break; if (h.t > HERO.flinch) go('free'); break;
    case 'stun': if (h.t > (h.stunT || HERO.stagger)) { h.stunT = 0; go('free'); } break;
    case 'home': if (w || !(inp.b & BTN.home) || h.buf) { go('free'); break; } if (h.t >= HERO.recall) { env.home?.(h); go('free'); } break;
  }
  const d = h.dash; if (d) { vx = d.vx; vz = d.vz; if ((d.left -= dt) <= 0) h.dash = null; }
  const fr = Math.exp(-10 * dt); h.x += (vx + h.kx) * dt; h.z += (vz + h.kz) * dt; h.kx *= fr; h.kz *= fr; if (!d?.fly || !h.dash) env.collide(h, HERO.r); h.moving = !!(w && h.st === 'free');
}
// does a swing of h reach this one
export const reaches = (h, s, f) => { const x = f.x - h.x, z = f.z - h.z, l = Math.hypot(x, z) || 1, d = l - f.r; if (d > s.reach) return false; return (x * h.dx + z * h.dz) / l >= Math.cos(Math.min(Math.PI, (s.arc / 2) * DEG + Math.atan2(f.r, l))) || d < .25; };
