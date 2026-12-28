// How a heroine of the arena moves: the step() of src/game.js without pictures and sounds. The server uses it to decide, and every client uses the same function for its own figure, so that it moves at once.
import { WEAPONS, PARRY, DODGE, DEG } from '../data.js';
import { HERO, BOON, ITEMS, FLASK, LEVELS } from './rules.js';
export const ARMS = ['sword', 'spear', 'bow'], ST = ['free', 'atk', 'dodge', 'parry', 'hurt', 'stun', 'home', 'dead'], BTN = { atk: 1, parry: 2, dodge: 4, w1: 8, w2: 16, w3: 32, eat: 64, home: 128 }; // atk and home stay down as long as they are held, the others are single presses
export const IDLE = { mx: 0, mz: 0, b: 0, aim: -1 }; // aim: 0..255, a full turn; -1 none (a mouse points, a thumb does not)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const newHero = (id, team) => ({ id, team, x: 0, z: 0, dx: team ? -1 : 1, dz: 0, kx: 0, kz: 0, st: 'free', t: 0, step: 0, stage: 0, weapon: 0, buf: 0, bufT: 0, held: 0, heldT: 0, since: 9, rx: 0, rz: 0, near: -1, hitN: 0, cool: 0, parryCool: 0, inv: 0, tough: 0, riposte: 0, slowEat: 0, chill: 0, burn: 0, hp: HERO.life, lvl: 1, xp: 0, embers: 0, items: 0, flasks: FLASK.start, buffs: { might: 0, ward: 0, swift: 0 }, down: 0, kills: 0, deaths: 0, helps: 0 });
export const has = (h, id) => { const i = ITEMS.findIndex(t => t.id === id); return h.items >> i & 1; };
const sum = (h, k) => ITEMS.reduce((n, t, i) => n + (h.items >> i & 1 ? t[k] || 0 : 0), 0);
export const lifeOf = h => HERO.life + HERO.lifeUp * (h.lvl - 1) + sum(h, 'life'), harmOf = h => (1 + HERO.harmUp * (h.lvl - 1)) * (1 + sum(h, 'harm')) * (h.buffs.might > 0 ? BOON.might : 1), wardOf = h => (1 - sum(h, 'ward')) * (h.buffs.ward > 0 ? BOON.ward : 1), levelOf = xp => { let l = 1; while (l < LEVELS.length && xp >= LEVELS[l]) l++; return l; };
export const stepOf = h => { const w = WEAPONS[ARMS[h.weapon]].steps; return w[h.step % w.length]; };
export const stateLen = h => h.st === 'atk' ? (s => s.wind + s.act + s.rec)(stepOf(h)) : h.st === 'dodge' ? DODGE.time : h.st === 'parry' ? PARRY.guard + PARRY.rec : 1;
// env: collide(p, r), targets(h) -> [{x, z, r}] whom the swing may look for, and on the server only: swing(h, s), sweep(h, s), event(h, name)
export function stepHero(h, inp, dt, env) {
  const say = env.event || (() => {}), go = st => { h.st = st; h.t = 0; }; h.t += dt; h.cool -= dt; h.parryCool -= dt; h.inv -= dt; h.tough -= dt; h.riposte = Math.max(0, h.riposte - dt); h.slowEat = Math.max(0, h.slowEat - dt); h.chill = Math.max(0, h.chill - dt); h.since = Math.min(9, h.since + dt);
  if (h.st === 'dead') { h.held = inp.b; return; }
  // presses wait a moment, so one that comes a little early still counts
  const now = inp.b & ~h.held; for (const [k, bit] of [['atk', 1], ['parry', 2], ['dodge', 4]]) if (now & bit) { h.buf = bit; h.bufT = k === 'atk' ? .22 : .18; } if (h.buf && (h.bufT -= dt) <= 0) h.buf = 0; h.held = inp.b; h.heldT = inp.b & 1 ? h.heldT + dt : 0;
  for (let i = 0; i < 3; i++) if (now & 8 << i && h.weapon !== i && h.st !== 'atk') { h.weapon = i; h.step = 0; }
  if (now & BTN.eat && h.flasks > 0 && h.hp < lifeOf(h)) { h.flasks--; h.hp = Math.min(lifeOf(h), h.hp + FLASK.heal); h.slowEat = .6; say(h, 'drink'); }
  const l = Math.hypot(inp.mx, inp.mz), w = l > .15 ? { x: inp.mx / l, z: inp.mz / l } : null; let vx = 0, vz = 0;
  const aim = reach => { const a = inp.aim >= 0 ? { x: Math.sin(inp.aim / 256 * 6.283185), z: Math.cos(inp.aim / 256 * 6.283185) } : null, d0 = a || w || { x: h.dx, z: h.dz }, push = !!(a || w); let best = null, bs = 1e9;
    for (const f of env.targets(h)) { const x = f.x - h.x, z = f.z - h.z, L = Math.hypot(x, z) || 1, d = L - f.r, c = (x * d0.x + z * d0.z) / L; if (d > reach + 1.6 || push && c < .35 && d > .6) continue; const s = d + (1 - c) * 2.2 + (f.last || 0); if (s < bs) { bs = s; best = { x: x / L, z: z / L, d }; } }
    if (best) { h.dx = best.x; h.dz = best.z; } else if (push) { h.dx = d0.x; h.dz = d0.z; } return best ? best.d : -1; };
  const attack = () => { if (h.since > .55) h.step = 0; else h.step = (h.step + 1) % WEAPONS[ARMS[h.weapon]].steps.length; const s = stepOf(h); h.near = aim(s.reach); h.hitN = 0; h.stage = 0; h.since = 0; go('atk'); say(h, 'swing'); };
  const parry = () => { if (h.parryCool > 0) return false; let b = 7, f0 = null; for (const f of env.targets(h)) { const d = Math.hypot(f.x - h.x, f.z - h.z); if (d < b) { b = d; f0 = f; } } if (f0 && b > .01) { h.dx = (f0.x - h.x) / b; h.dz = (f0.z - h.z) / b; } go('parry'); return true; };
  const dodge = () => { if (h.cool > 0) return false; h.rx = w ? w.x : -h.dx; h.rz = w ? w.z : -h.dz; if (w) { h.dx = w.x; h.dz = w.z; } go('dodge'); say(h, 'dodge'); return true; };
  const acts = (d = true, p = true, a = true) => { const b = h.buf; if (d && b === 4 && dodge() || p && b === 2 && parry()) { h.buf = 0; return true; } if (a && b === 1) { h.buf = 0; attack(); return true; } return false; };
  switch (h.st) {
    case 'free': {
      if (acts()) break; if (inp.b & BTN.home && !w && h.hp > 0) { go('home'); say(h, 'home'); break; } const L = Math.min(1, l), sp = HERO.run * (1 + sum(h, 'run')) * (h.buffs.swift > 0 ? BOON.swift : 1) * (h.slowEat > 0 ? .55 : 1) * (h.chill > 0 ? .6 : 1) * (L < .55 && L > .15 ? .55 : 1);
      if (w) { h.dx = w.x; h.dz = w.z; vx = w.x * sp; vz = w.z * sp; } if (inp.b & 1 && h.heldT > .16 && !h.buf) { h.buf = 1; h.bufT = .22; } break; }
    case 'atk': { const s = stepOf(h), a = s.wind, b = a + s.act, c = b + s.rec; h.since = 0; if (h.t < a) { if (acts(true, true, false)) break; if (w && h.t < a * .6 && h.near < 0) { h.dx = w.x; h.dz = w.z; } }
      if (h.stage === 0 && h.t >= a) { h.stage = 1; env.swing?.(h, s); } if (h.t < b && s.push) { const room = h.near >= 0 ? clamp((h.near - .55) / s.push, 0, 1.6) : .6, v = s.push * room / (a + s.act); vx = h.dx * v; vz = h.dz * v; }
      if (h.stage === 1 && h.t < b + .034 && !s.shot) env.sweep?.(h, s); if (h.t >= b) { if (acts(true, true, h.t > b + s.rec * .32)) break; if (inp.b & 1 && h.t > c - .03) { attack(); break; } } if (h.t > c) go('free'); break; }
    case 'dodge': { const k = h.t / DODGE.time, v = DODGE.dist / DODGE.time * (1.45 - k * .9); vx = h.rx * v; vz = h.rz * v; if (k > .72 && acts(false, true, true)) { h.cool = .35; break; } if (k >= 1) { h.cool = .35; go('free'); } break; }
    case 'parry': if (h.t > PARRY.guard && acts()) break; if (h.t > PARRY.guard + PARRY.rec) { h.parryCool = .25; go('free'); } break;
    case 'hurt': if (h.t > .1 && acts(true, true, false)) break; if (h.t > HERO.flinch) go('free'); break;
    case 'stun': if (h.t > HERO.stagger) go('free'); break;
    case 'home': if (w || !(inp.b & BTN.home) || h.buf) { go('free'); break; } if (h.t >= HERO.recall) { env.home?.(h); go('free'); } break;
  }
  const fr = Math.exp(-10 * dt); h.x += (vx + h.kx) * dt; h.z += (vz + h.kz) * dt; h.kx *= fr; h.kz *= fr; env.collide(h, HERO.r); h.moving = !!(w && h.st === 'free');
}
// does a swing of h reach this one
export const reaches = (h, s, f) => { const x = f.x - h.x, z = f.z - h.z, l = Math.hypot(x, z) || 1, d = l - f.r; if (d > s.reach) return false; return (x * h.dx + z * h.dz) / l >= Math.cos(Math.min(Math.PI, (s.arc / 2) * DEG + Math.atan2(f.r, l))) || d < .25; };
