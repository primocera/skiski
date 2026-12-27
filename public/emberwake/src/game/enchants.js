// What Tallow sells to fight with: the numbers of his weapons, how a wand throws, and the enchants that sit on a weapon.
import * as THREE from 'three';
import { WEAPONS } from '../data.js'; import { createEdge } from './edge.js';
// Damage a second when she keeps striking: blade 43, spear 47, bow 25, dagger 37; wisp wand 26, candle wand 26 (and a third of it to whoever stands beside), scythe 41, maul 47
const st = (anim, fx, wind, act, rec, dmg, reach, arc, push, stop, knock, poise) => ({ anim, fx, wind, act, rec, dmg, reach, arc, push, stop, knock, poise }), bolt = (anim, wind, rec, dmg, poise, magic) => ({ anim, shot: true, magic, wind, act: .05, rec, dmg, reach: 11, arc: 0, push: 0, stop: .03, knock: 1.2, poise });
export const ARMS = {
  wandW: { name: 'Wisp wand', steps: [bolt('atk1', .15, .18, 8, 7, 'boltW'), bolt('atk2', .15, .18, 8, 7, 'boltW'), bolt('atk3', .24, .24, 15, 16, 'boltB')] },
  wandE: { name: 'Candle wand', steps: [bolt('atk1', .30, .36, 18, 14, 'boltE'), bolt('atk2', .30, .36, 18, 14, 'boltE')] },
  scythe: { name: 'Moon scythe', steps: [st('atk1', 'scythe1', .11, .08, .23, 15, 2.8, 200, .6, .045, 1.8, 11), st('atk2', 'scythe2', .11, .08, .23, 15, 2.8, 200, .6, .045, 1.8, 11), st('atk3', 'scythe3', .18, .10, .34, 26, 3, 230, 1.1, .08, 4, 24)] },
  maul: { name: 'Stump maul', steps: [st('atk1', 'maul1', .26, .09, .35, 28, 2.5, 140, .7, .08, 4, 34), st('atk3', 'maul2', .32, .10, .40, 41, 2.9, 110, 1.2, .12, 6, 56)] } };
ARMS.harpoon = { name: 'Ice harpoon', steps: [st('atk1', 'harpoon1', .10, .07, .22, 17, 3.7, 30, .8, .05, 2, 15), st('atk2', 'harpoon1', .10, .07, .22, 17, 3.7, 30, .8, .05, 2, 15), { anim: 'atk3', shot: true, magic: 'rope', wind: .22, act: .05, rec: .47, dmg: 28, reach: 7.5, arc: 0, push: 0, stop: .06, knock: .01, poise: 40 }] }; // found in the wreck on the Frozen Lake (harpoon.js), damage a second 44
const SOUND = { harpoon1: 'spear',  scythe1: 'sword1', scythe2: 'sword2', scythe3: 'sword3', maul1: 'bossswing', maul2: 'slam' }; for (const a of Object.values(ARMS)) for (const s of a.steps) if (s.fx) s.snd = SOUND[s.fx];
Object.assign(WEAPONS, ARMS);
// `every`: the blow that wakes it. on(f, x) does the thing
export const ENCHANTS = {
  witch: { name: 'Witchfire', hex: '#ff4ad0', every: 4, mat: ['#a81080', '#d81ea8', '#ff4ad0', '#ff86e2', '#ffc4f2', '#ffffff'] },
  rime: { name: 'Rime', hex: '#8fdcff', every: 4, mat: ['#1c78b4', '#3aa8e4', '#74d0ff', '#a8e6ff', '#dcf6ff', '#ffffff'] },
  spark: { name: 'Storm spark', hex: '#ffe45c', every: 5, mat: ['#b88a10', '#e4b81c', '#ffe040', '#fff07c', '#fffac0', '#ffffff'] },
  blood: { name: 'Blood', hex: '#ff2a20', every: 4, mat: ['#5c0410', '#9c0a16', '#e0201c', '#ff5440', '#ff9a80', '#ffe4d8'] },
  venom: { name: 'Venom', hex: '#7cff40', every: 5, mat: ['#176a14', '#2ea024', '#5ce03a', '#94fa60', '#ccffa0', '#f6ffe4'] },
  void: { name: 'Void', hex: '#9a50ff', every: 5, mat: ['#0c0418', '#200a48', '#4a1aa0', '#8a44f4', '#c49aff', '#ffffff'] } };
const GLOW = { sword: ['ember'], spear: ['ember'], bow: ['ember'], swordV: ['ember', 'aura'], bowV: ['ember', 'aura'], dagger: ['edge', 'ruby', 'aura'], wandW: ['gem'], wandE: ['gem'], scythe: ['moon'], maul: ['gem'], harpoon: ['hcore', 'hice'] };
// lightning from one to the next ones who stand near
export function jump(G, from, dmg, n, range, hex) { const near = G.targets().filter(f => f !== from && !(f.air > .5) && Math.hypot(f.p.x - from.p.x, f.p.z - from.p.z) < range + f.r).sort((a, b) => a.p.distanceTo(from.p) - b.p.distanceTo(from.p)).slice(0, n); let a = from; for (const f of near) { G.fx.zap({ x: a.p.x, y: a.p.y + a.h * .55, z: a.p.z }, { x: f.p.x, y: f.p.y + f.h * .55, z: f.p.z }, hex); const x = f.p.x - a.p.x, z = f.p.z - a.p.z, l = Math.hypot(x, z) || 1; f.hurt(dmg, x / l, z / l, { knock: .6, poise: 8 }); a = f; } if (near.length) G.audio.sfx('clang', { pitch: 1.9, vol: .5, pan: G.pan?.(from.p) }); return near.length; }
export function createEnchants(G) {
  const { S, H, fx, audio, sprites, foes } = G; if (!S.ench || typeof S.ench !== 'object') S.ench = {}; let n = 0, clock = 0, last = -1, shown = {}, looks = 0; const edge = createEdge(G); const V = new THREE.Vector3(), D = new THREE.Vector3();
  const api = { of: w => ENCHANTS[S.ench[w]] ? S.ench[w] : '',
    put(id, w = S.weapon) { if (id && !S.own[id]) return false; if (id) S.ench[w] = id; else delete S.ench[w]; n = 0; if (id) { audio.sfx('charge', { pitch: 1.5, vol: .5 }); } else audio.sfx('ui'); return true; },
    onHit(f, dx, dz) { const id = api.of(S.weapon), E = ENCHANTS[id]; if (!E || f.st === 'die') return; if (clock - last < .05) return; last = clock; edge.blow(); /* one blow counts once, however many it hits */ if (++n < E.every) return; n = 0; const s = f.status;
      if (id === 'witch') { if (s && !(s.burn > 0 && s.hit.burn > 2.1)) { s.add('burn', { dmg: 12, time: 3 }); s.witch = 1; } fx.land('witch', f.p, f.h); }
      else if (id === 'rime') { s?.add('slow', { time: 2 }); fx.land('frost', f.p, f.h); }
      else if (id === 'blood') { const n = Math.min(S.maxHp * .04, S.maxHp - H.hp); fx.land('blood', f.p, f.h); if (n > 0) { H.hp += n; fx.drops(V.set(f.p.x, f.p.y + f.h * .5, f.p.z), { x: H.p.x, y: H.p.y + 1, z: H.p.z }, 6); } }
      else if (id === 'venom') { s?.add('thorn', { dmg: 10, time: 1.8 }); fx.land('thorn', f.p, f.h); }
      else if (id === 'void') { fx.land('void', f.p, f.h); f.hurt(16, dx, dz, { knock: .4, poise: 14, skill: true }); }
      else { fx.land('storm', f.p, f.h); jump(G, f, 10, 2, 4, E.hex); } audio.sfx('ember', { pitch: 1.5, vol: .5, pan: G.pan?.(f.p) }); },
    // the weapon wears the colour of what is on it. look: the sheet that shows the weapon
    paint(look, eyes) { if (looks !== sprites.looks) { looks = sprites.looks; shown = {}; } const w = S.weapon, k = look(w), id = api.of(w), key = id + (eyes ? '+' + eyes.c[1] : ''); if (shown[k] === key || !GLOW[k]) return; shown[k] = key; sprites.tint(k, { ...(id ? Object.fromEntries(GLOW[k].map(m => [m, { e: 1, c: ENCHANTS[id].mat }])) : {}), ...(eyes ? { eye: eyes, iris: eyes } : {}) }); },
    // a wand throws. k: how hard she hits just now
    swing(s, k) { const t = H.near && H.near.f, dir = new THREE.Vector3(H.dx, 0, H.dz), from = V.set(H.p.x + H.dx * .75, H.p.y + 1.05, H.p.z + H.dz * .75).clone(), glob = s.magic === 'boltE', sh = { pr: fx.projectile(s.magic, from, dir), dir, sp: glob ? 13 : 17, t: 0, life: glob ? .95 : .75, mine: true, wand: true, home: glob ? 0 : t || 1, dmg: s.dmg * k, y: t ? t.p.y + Math.min(1.6, t.h * .5) : H.p.y + .95, r: glob ? .5 : .42, o: { knock: s.knock, poise: s.poise } };
      sh.hit = new Set(); const add = sh.hit.add; sh.hit.add = f => { add.call(sh.hit, f); fx.magic(sh.pr.pos, s.magic); G.shop.onHit(f, sh.dmg, dir.x, dir.z); if (glob) for (const o of G.targets()) if (o !== f && !(o.air > .5)) { const x = o.p.x - f.p.x, z = o.p.z - f.p.z, l = Math.hypot(x, z) || 1; if (l < 1.9 + o.r) o.hurt(sh.dmg * .35, x / l, z / l, { knock: 1, poise: s.poise * .5 }); } return sh.hit; };
      foes.shot(sh); fx.flare(from, s.magic); audio.sfx(glob ? 'cinder' : 'wisp', { pitch: glob ? 1.3 : s.magic === 'boltB' ? 1.15 : 1.55, vol: .7 }); },
    update(dt) { clock += dt; edge.update(dt, api.of(S.weapon), G.camera);  for (const s of foes.shots) if (s.wand && s.home && s.mine) { const p = s.pr.pos; let t = s.home.st && s.home.st !== 'die' && !s.home.gone ? s.home : null; if (!t) { let b = 6; for (const f of G.targets()) { D.set(f.p.x - p.x, 0, f.p.z - p.z); const l = D.length(); if (l < b && D.dot(s.dir) > l * .5) { b = l; t = f; } } if (t) s.home = t; } if (!t) continue; const a = Math.atan2(s.dir.x, s.dir.z), q = Math.atan2(t.p.x - p.x, t.p.z - p.z) - a, w = Math.atan2(Math.sin(q), Math.cos(q)), m = 4.5 * dt, b = a + Math.max(-m, Math.min(m, w)); s.dir.set(Math.sin(b), 0, Math.cos(b)); s.y = t.p.y + Math.min(1.6, t.h * .5); } } };
  return api;
}
