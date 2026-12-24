import * as THREE from 'three';
import { LAYOUT, WORLD_R, MOBILE, U, env, applyClock, heightAt, clamp, lerp, smooth, damp, dist2d, angleDelta } from './shared.js';
import { SKILLS, ITEMS, POTIONS, FOES, CAMPS, QUESTS, ROWAN, ROWAN_WAIT } from './data.js';
import { createHero, createEnemy, createNPC, createWildlife } from './creatures.js';

const KEY = 'larkmoon-save-1';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const skillOf = Object.fromEntries(SKILLS.map(s => [s.id, s]));
const TITLE = 'Swordsman';

export function createGame({ scene, camera, world, fx, audio, ui, post }) {
  const R = fx.R;
  // ---------- state ----------
  const fresh = () => ({ level: 1, xp: 0, points: 0, str: 0, vit: 0, spi: 0, agi: 0, coins: 0, hpPots: 3, mpPots: 3, items: ['dawnsteel'], weapon: 'dawnsteel', twin: false, stage: 0, count: 0, turnin: false, won: false });
  let S = fresh();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.level) S = { ...S, ...s }; } catch {}
  const cfg = { sound: true, music: true, shake: true, quality: 'auto', cycle: true };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY + '-cfg')) || {}); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(KEY + '-cfg', JSON.stringify(cfg)); } catch {} };
  const D = {
    get maxHp() { return 120 + S.level * 16 + S.vit * 14; }, get maxMp() { return 70 + S.level * 6 + S.spi * 7; },
    get atk() { return ITEMS[S.weapon].atk + S.level * 2.2 + S.str * 2 + (S.weapon === 'mooncut' ? U.uNight.value * 6 : 0); },
    get power() { return 1 + S.spi * 0.03; }, get crit() { return 0.08 + S.agi * 0.012 + (S.twin ? 0.08 : 0); },
    get speed() { return (S.twin ? 7 : 6.4) * (1 + S.agi * 0.008); }, get xpNext() { return 40 + S.level * 35; },
  };
  const hero = createHero(); scene.add(hero.group);
  const pos = hero.group.position.set(LAYOUT.spawn.x, 0, LAYOUT.spawn.z); pos.y = heightAt(pos.x, pos.z);
  const H = { yaw: Math.PI, vel: V(), hp: D.maxHp, mp: D.maxMp, inv: 0, busy: 0, root: 0, combo: 0, comboT: 0, swingT: 0, queued: false, dashCd: 0, dashT: 0, dashDir: V(), regen: 0, stepT: 0, combat: 0, dead: false, spin: 0, aura: 0, lunge: 0, trail: 0 };
  const cds = Object.fromEntries(SKILLS.map(s => [s.id, 0]));
  hero.setTwin(S.twin); hero.setWeapon({ color: ITEMS[S.weapon].color });
  const color = () => ITEMS[S.weapon].color;

  const npcs = ['rowan', 'tilda'].map(n => { const o = createNPC(n), l = LAYOUT[n]; o.group.position.set(l.x, heightAt(l.x, l.z), l.z); scene.add(o.group); o.id = n; o.name = n[0].toUpperCase() + n.slice(1); o.role = n === 'rowan' ? 'Job master' : 'Merchant'; return o; });
  const wild = createWildlife(scene);
  let started = false, paused = false, time = 0, slow = 1, slowT = 0, stop = 0, trauma = 0, kick = 0, hurtFx = 0, talking = false, skipTo = null, eclipseT = 0;
  const timers = []; const after = (t, f) => timers.push({ t, f });
  const shake = (a) => { if (cfg.shake) trauma = Math.min(1, trauma + a); };
  const hitstop = (t) => { stop = Math.max(stop, t); };

  // ---------- screen projection ----------
  const sp = V(), size = { w: 1, h: 1 };
  const project = (x, y, z) => { sp.set(x, y, z).project(camera); return { x: (sp.x * 0.5 + 0.5) * size.w, y: (-sp.y * 0.5 + 0.5) * size.h, ok: sp.z < 1 && Math.abs(sp.x) < 1.1 && Math.abs(sp.y) < 1.1 }; };
  const number = (p, h, text, kind) => { const s = project(p.x + R(0.35), p.y + h + R(0.2), p.z); if (s.ok) ui.damage(s.x, s.y, text, kind); };
  const pan = (p) => clamp(project(p.x, p.y, p.z).x / size.w * 2 - 1, -0.8, 0.8);

  // ---------- enemies ----------
  const foes = []; let uid = 0, boss = null, bossLock = 0;
  const camps = CAMPS.map(c => ({ ...c, foe: null, wait: 0 }));
  function spawn(kind, x, z, lv, camp, anim = true) {
    const f = FOES[kind], moon = kind !== 'mosshorn' && U.uNight.value > 0.6, k = (1 + (lv - 1) * 0.16) * (moon ? 1.35 : 1);
    const body = createEnemy(kind, { moonlit: moon || kind === 'mosshorn', scale: kind === 'mosshorn' ? 1 : kind === 'slime' ? R(0.7, 0.86) : R(0.92, 1.08) });
    const e = { id: 'e' + uid++, kind, f, lv, moon, body, p: body.group.position, home: V(x, 0, z), hp: Math.round(f.hp * k), max: Math.round(f.hp * k), atk: f.atk * (1 + (lv - 1) * 0.1) * (moon ? 1.2 : 1), yaw: R(3), state: 'idle', t: R(0, 2), frozen: 0, stag: 0, knock: V(), camp, dead: false, aggro: false, seen: 0, goal: V(x, 0, z), move: 0, burn: 0, name: (moon ? 'Moonlit ' + f.name.toLowerCase() : f.name) };
    e.p.set(x, heightAt(x, z), z); scene.add(body.group); foes.push(e); if (camp) camp.foe = e; if (anim) body.play('spawn', 0.6); return e;
  }
  camps.forEach(c => spawn(c.kind, c.x, c.z, c.lv, c, false));
  function removeFoe(e) { ui.untag(e.id); scene.remove(e.body.group); e.body.dispose(); foes.splice(foes.indexOf(e), 1); if (e.camp) { e.camp.foe = null; e.camp.wait = 24; } }

  function damage(e, mult, { knock = 3, from = pos, crit, freeze = 0, stag = 0.25, col } = {}) {
    if (e.dead || e.immune) return;
    const c = crit ?? Math.random() < D.crit; const n = Math.max(1, Math.round(D.atk * mult * R(0.9, 1.1) * (c ? 1.8 : 1) * (e.frozen > 0 ? 1.25 : 1)));
    e.hp -= n; e.aggro = true; e.seen = 5; H.combat = 5; e.body.flash();
    number(e.p, e.body.height * 0.85, n, c ? 'crit' : 'hit');
    const dx = e.p.x - from.x, dz = e.p.z - from.z, d = Math.hypot(dx, dz) || 1, big = e.kind === 'mosshorn';
    if (!big) { e.knock.x += dx / d * knock; e.knock.z += dz / d * knock; if (stag && e.state !== 'charge') { e.stag = Math.max(e.stag, stag); if (e.state === 'wind' && (c || stag > 0.4)) { e.state = 'rest'; e.t = 0.6; } e.body.play('hit', 0.28); } }
    if (freeze) { e.frozen = Math.max(e.frozen, big ? freeze * 0.35 : freeze); e.body.setFrozen(true); if (e.state === 'wind' && !big) e.state = 'rest'; }
    const at = V(e.p.x - dx / d * e.body.radius * 0.7, e.p.y + e.body.height * 0.5, e.p.z - dz / d * e.body.radius * 0.7);
    fx.burst(at, c ? 18 : 9, col || color(), { speed: c ? 9 : 6, size: 0.3, life: 0.4, gain: 2, shape: 1, g: -8 });
    fx.spark(at.x, at.y, at.z, 0, 0, 0, '#ffffff', 2.2, 0.12, c ? 2.6 : 1.6, 0.4, { shape: 1 });
    audio.sfx(c ? 'crit' : 'hit', { pan: pan(e.p), pitch: R(0.92, 1.1) }); hitstop(c ? 0.075 : 0.035); shake(c ? 0.3 : 0.14); if (c) kick = 0.8;
    if (e.hp <= 0) kill(e);
  }
  function kill(e) {
    e.dead = true; e.t = 0; e.body.setFrozen(false); const big = e.kind === 'mosshorn'; e.body.play('die', big ? 2.4 : 0.8);
    ui.untag(e.id); audio.sfx('enemydie', { pan: pan(e.p), pitch: big ? 0.5 : R(0.9, 1.15) });
    const c = V(e.p.x, e.p.y + e.body.height * 0.4, e.p.z);
    fx.burst(c, big ? 120 : 26, e.moon ? '#b58cff' : { slime: '#7ee8ff', shroom: '#ff8f7a', boar: '#a6e25a', mosshorn: '#5dffb8' }[e.kind], { speed: big ? 14 : 6, size: 0.4, life: big ? 1.6 : 0.7, up: 3 });
    fx.decal(e.p.x, e.p.z, big ? 12 : 2.6, 0, '#bff6ff', big ? 1.2 : 0.5);
    fx.drop(e.p, Math.min(16, Math.round(e.f.coins * R(0.8, 1.4))), 0); fx.drop(e.p, big ? 12 : 4, 1);
    const xp = Math.round(e.f.xp * (e.moon ? 1.4 : 1)); after(0.8, () => gainXp(xp));
    if (e.kind === 'boar' && !S.items.includes('thornfang') && (Math.random() < 0.22 || (S.boars = (S.boars || 0) + 1) >= 4)) getItem('thornfang');
    if (Math.random() < 0.14) { const h = Math.random() < 0.5; h ? S.hpPots++ : S.mpPots++; ui.log('loot', h ? 'Red potion' : 'Blue potion'); }
    const q = QUESTS[S.stage]; if (q && !S.turnin && (q.type === 'kill' || q.type === 'boss') && q.kind === e.kind) { S.count++; if (S.count >= q.of) questReady(); else audio.sfx('pickup'); refreshQuest(); }
    if (big) { slowmo(0.25, 1.6); shake(1); ui.setBoss(null); boss = null; bossLock = 8; if (!S.items.includes('mossheart')) after(2, () => getItem('mossheart')); after(1.6, () => { ui.banner('Mosshorn rests', 'The meadow is quiet again'); audio.sfx('quest'); }); }
  }
  function getItem(id) { S.items.push(id); ui.toast('New sword: ' + ITEMS[id].name, 'loot'); ui.log('loot', ITEMS[id].name); audio.sfx('levelup', { pitch: 1.2 }); save(); }
  const slowmo = (k, t) => { slow = k; slowT = t; };

  function hurt(n, from, knock = 5) {
    if (H.inv > 0 || H.dead || talking) return false;
    n = Math.max(1, Math.round(n * R(0.9, 1.1) * (100 / (100 + S.vit * 3)))); H.hp -= n; H.inv = 0.45; H.combat = 5; { const w = clamp(n / D.maxHp * 5, 0.25, 1); hurtFx = w * 0.8; kick = Math.max(kick, w * 0.6); }
    number(pos, 1.9, n, 'hurt'); audio.sfx('hurt', { pitch: R(0.95, 1.08) }); shake(0.35); hitstop(0.05); ui.hurt(1);
    if (from) { const d = dist2d(pos.x, pos.z, from.x, from.z) || 1; H.vel.x += (pos.x - from.x) / d * knock; H.vel.z += (pos.z - from.z) / d * knock; }
    if (H.busy <= 0) hero.play('hit', 0.3);
    if (H.hp <= 0) { H.hp = 0; H.dead = true; hero.dead = true; hero.play('die', 1.2); slowmo(0.3, 1); audio.sfx('slam', { pitch: 0.7 }); after(1.3, () => ui.death(true)); }
    return true;
  }
  function respawn() {
    ui.death(false); H.dead = false; hero.dead = false; H.hp = D.maxHp; H.mp = D.maxMp; H.inv = 2; pos.set(LAYOUT.spawn.x, heightAt(LAYOUT.spawn.x, LAYOUT.spawn.z), LAYOUT.spawn.z); H.vel.set(0, 0, 0); cam.yaw = 0; H.yaw = Math.PI; hero.play('revive', 1);
    fx.beam(pos, 1.6, 9, '#8ff3ff', 1.6); if (boss) { removeFoe(boss); boss = null; ui.setBoss(null); } foes.forEach(e => { e.aggro = false; e.state = 'idle'; });
  }
  function gainXp(n) {
    S.xp += n; number(pos, 2.3, '+' + n + ' xp', 'xp'); let up = 0;
    while (S.xp >= D.xpNext) { S.xp -= D.xpNext; S.level++; S.points += 3; up++; }
    if (up) {
      H.hp = D.maxHp; H.mp = D.maxMp; const un = SKILLS.filter(s => s.lv > S.level - up && s.lv <= S.level);
      ui.banner('Level ' + S.level, un.length ? un.map(s => s.name).join(', ') + ' unlocked' : '3 points to spend'); audio.sfx('levelup');
      fx.beam(pos, 1.8, 12, '#ffd76a', 1.8); fx.decal(pos.x, pos.z, 5, 2, '#ffd76a', 1.8); fx.burst(pos, 50, '#ffe08a', { speed: 5, up: 7, life: 1.4, g: -2, shape: 1 }); fx.flashLight(pos, '#ffd76a', 90);
      foes.forEach(e => { if (dist2d(e.p.x, e.p.z, pos.x, pos.z) < 6) { e.knock.x += (e.p.x - pos.x) * 2; e.knock.z += (e.p.z - pos.z) * 2; } });
    }
    save();
  }

  // ---------- enemy brains ----------
  const face = (e, x, z, dt, k = 6) => { e.yaw += angleDelta(e.yaw, Math.atan2(x - e.p.x, z - e.p.z)) * (1 - Math.exp(-k * dt)); };
  function strikeZone(x, z, r, wait, dmg, col, src, done) { // telegraphed circle
    fx.decal(x, z, r, 1, col, wait); after(wait, () => { if (src && (src.dead || src.frozen > 0)) return; if (dist2d(pos.x, pos.z, x, z) < r + 0.3) hurt(dmg, { x, z }, 8); done && done(); });
  }
  function think(e, dt) {
    const dx = pos.x - e.p.x, dz = pos.z - e.p.z, d = Math.hypot(dx, dz), f = e.f; let want = 0;
    e.seen -= dt; e.t -= dt;
    if (e.frozen > 0) { e.frozen -= dt; if (e.frozen <= 0) { e.body.setFrozen(false); fx.burst(V(e.p.x, e.p.y + e.body.height * 0.5, e.p.z), 14, '#bff3ff', { speed: 5, size: 0.22 }); } return 0; }
    if (e.stag > 0) { e.stag -= dt; return 0; }
    const alive = !H.dead && !talking && started;
    if (e.kind === 'mosshorn') return bossThink(e, d, dt, alive);
    if (!e.aggro && alive && d < f.aggro * (S.level >= e.lv + 4 ? 0.5 : 1)) { e.aggro = true; e.seen = 4; }
    if (d < f.aggro) e.seen = Math.max(e.seen, 2);
    if (e.aggro && (!alive || e.seen < 0 || dist2d(e.p.x, e.p.z, e.home.x, e.home.z) > 32)) { e.aggro = false; e.state = 'idle'; e.t = 0; e.hp = Math.min(e.max, e.hp + e.max * 0.5); }
    switch (e.state) {
      case 'idle':
        if (e.aggro) { e.state = 'chase'; break; }
        if (e.t < 0) { e.t = R(2, 5); const a = R(0, 6.28), r = R(0, 5); e.goal.set(e.home.x + Math.cos(a) * r, 0, e.home.z + Math.sin(a) * r); }
        if (dist2d(e.p.x, e.p.z, e.goal.x, e.goal.z) > 0.6) { face(e, e.goal.x, e.goal.z, dt, 3); want = f.speed * 0.4; } break;
      case 'chase':
        if (!e.aggro) { e.state = 'idle'; break; } H.combat = Math.max(H.combat, 2); face(e, pos.x, pos.z, dt);
        if (d < f.reach) { e.state = 'wind'; e.t = f.wind; e.body.play('windup', f.wind); if (e.kind === 'boar') { e.dir = Math.atan2(dx, dz); audio.sfx('boar', { pan: pan(e.p), vol: 0.7 }); } if (e.kind === 'slime') { e.aim = { x: pos.x, z: pos.z }; fx.decal(pos.x, pos.z, 1.5, 1, '#ff6a5a', f.wind + 0.2); } }
        else want = f.speed; break;
      case 'wind':
        if (e.kind === 'boar') { if (e.t > 0.25) e.dir += angleDelta(e.dir, Math.atan2(dx, dz)) * Math.min(1, dt * 8); e.yaw = e.dir; if (Math.random() < dt * 30) fx.burst(V(e.p.x, e.p.y + 0.2, e.p.z), 1, '#c79a63', { speed: 2, gain: 0.5, size: 0.7 }); }
        else face(e, pos.x, pos.z, dt, 5);
        if (e.kind === 'shroom' && d < 3.5) want = -f.speed;
        if (e.t < 0) {
          e.body.play('attack', 0.45);
          if (e.kind === 'slime') { audio.sfx('slime', { pan: pan(e.p) }); const l = dist2d(e.p.x, e.p.z, e.aim.x, e.aim.z) || 1, r = Math.min(l, 2.4); e.knock.x += (e.aim.x - e.p.x) / l * r * 5; e.knock.z += (e.aim.z - e.p.z) / l * r * 5; after(0.2, () => { if (!e.dead && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 1.6) hurt(e.atk, e.p); }); e.state = 'rest'; e.t = f.rest; }
          else if (e.kind === 'shroom') { audio.sfx('shroom', { pan: pan(e.p) }); for (const a of [-0.28, 0, 0.28]) { const y = Math.atan2(dx, dz) + a, o = fx.orb(V(e.p.x, e.p.y + 1, e.p.z), Math.sin(y) * 8, 0, Math.cos(y) * 8, 0.2, e.moon ? '#c08aff' : '#ff9a5a', 1.7); hostile(o, e.atk); } e.state = 'rest'; e.t = f.rest * R(0.8, 1.3); }
          else { e.state = 'charge'; e.t = 0.75; e.hit = false; }
        } break;
      case 'charge':
        e.yaw = e.dir; e.p.x += Math.sin(e.dir) * 14 * dt; e.p.z += Math.cos(e.dir) * 14 * dt; want = 12;
        if (Math.random() < dt * 50) fx.spark(e.p.x + R(0.4), e.p.y + 0.3, e.p.z + R(0.4), R(1), R(0.5, 2), R(1), '#d2ab74', 0.55, 0.6, 0.9, 1.4);
        if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 1.7) { e.hit = true; hurt(e.atk, e.p, 12); }
        if (e.t < 0) { e.state = 'rest'; e.t = f.rest; } break;
      case 'rest': if (d < 1.6 && e.kind === 'slime') want = -0.8; face(e, pos.x, pos.z, dt, 3); if (e.t < 0) e.state = 'chase'; break;
    }
    return want;
  }
  function hostile(o, dmg) { o.tick = (q, k) => { if (k < 0.97 && dist2d(q.mesh.position.x, q.mesh.position.z, pos.x, pos.z) < 0.75 && Math.abs(q.mesh.position.y - pos.y - 0.9) < 1.3) { if (hurt(dmg, q.mesh.position, 3) || H.inv <= 0) { q.t = q.d; fx.burst(q.mesh.position, 10, q.color, { speed: 4 }); } } }; }

  function wakeBoss() {
    const a = LAYOUT.arena; boss = spawn('mosshorn', a.x, a.z - 7, 7, null); boss.name = 'Mosshorn'; boss.state = 'intro'; boss.t = 2.6; boss.immune = true; boss.yaw = 0; boss.phase = 0; boss.body.play('spawn', 2);
    audio.sfx('howl'); shake(0.6); ui.banner('Mosshorn', 'Guardian of the stone ring'); after(1.7, () => { if (boss) { boss.body.play('roar', 1.2); audio.sfx('roar'); shake(0.8); kick = 1; fx.decal(boss.p.x, boss.p.z, 14, 0, '#5dffb8', 1); } });
    after(0.2, () => { for (let i = 0; i < 5; i++) { const n = i / 5 * 6.28; fx.beam(V(a.x + Math.cos(n) * 12, heightAt(a.x + Math.cos(n) * 12, a.z + Math.sin(n) * 12), a.z + Math.sin(n) * 12), 0.8, 14, '#5dffb8', 2.4); } });
    cine = { t: 0, d: 2.9 };
  }
  function bossThink(e, d, dt, alive) {
    let want = 0; H.combat = 5; const rage = e.hp < e.max * 0.5;
    if (e.state === 'intro') { if (e.t < 0) { e.immune = false; e.state = 'chase'; e.t = 0.5; } return 0; }
    if (!alive) return 0;
    if (rage && !e.phase) { e.phase = 1; e.state = 'act'; e.t = 1.8; e.immune = true; e.body.play('roar', 1.6); audio.sfx('roar', { pitch: 0.85 }); shake(1); kick = 1; ui.toast('Mosshorn is furious', 'boss'); fx.decal(e.p.x, e.p.z, 16, 0, '#ff6ad5', 1.2); after(1.6, () => { e.immune = false; }); return 0; }
    if (e.state === 'act') { if (e.dash) { e.p.x += Math.sin(e.dir) * 15 * dt; e.p.z += Math.cos(e.dir) * 15 * dt; e.yaw = e.dir; want = 12; e.dash -= dt; if (e.dash <= 0) e.dash = 0; if (!e.hit && dist2d(pos.x, pos.z, e.p.x, e.p.z) < 2.8) { e.hit = true; hurt(e.atk * 1.2, e.p, 15); } if (Math.random() < dt * 60) fx.spark(e.p.x + R(1), e.p.y + 0.4, e.p.z + R(1), R(2), 2, R(2), '#9affd0', 1, 0.7, 1, 0); } if (e.t < 0) { e.state = 'chase'; e.t = rage ? 0.35 : 0.9; } return want; }
    face(e, pos.x, pos.z, dt, 3);
    if (e.t < 0) {
      const roll = Math.random(); e.state = 'act'; const col = rage ? '#ff5ab0' : '#ffb04a';
      if (d > 8 && roll < 0.55) { // charge
        e.t = 2; e.dir = Math.atan2(pos.x - e.p.x, pos.z - e.p.z); e.body.play('windup', 0.8); audio.sfx('boar', { pitch: 0.5 }); for (let i = 1; i < 6; i++) fx.decal(e.p.x + Math.sin(e.dir) * i * 2.6, e.p.z + Math.cos(e.dir) * i * 2.6, 1.7, 1, col, 0.8 + i * 0.03);
        after(0.8, () => { if (e.dead) return; e.dash = 0.95; e.hit = false; e.body.play('charge', 0.95); audio.sfx('dash', { pitch: 0.6 }); });
      } else if (d < 7 && roll < 0.75) { // slam
        e.t = 1.7; e.body.play('slam', 1.57); const x = e.p.x + Math.sin(e.yaw) * 3, z = e.p.z + Math.cos(e.yaw) * 3;
        strikeZone(x, z, 5, 0.85, e.atk * 1.15, col, e, () => { audio.sfx('slam'); shake(0.8); fx.decal(x, z, rage ? 13 : 8, 0, col, 0.7); fx.burst(V(x, heightAt(x, z) + 0.3, z), 40, '#c8a06a', { speed: 9, up: 5, gain: 0.8, size: 0.6 }); if (rage) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; hostile(fx.orb(V(x, heightAt(x, z) + 1, z), Math.sin(a) * 8, 0, Math.cos(a) * 8, 0.26, '#ff7ad9', 1.6), e.atk * 0.7); } });
      } else if (roll < 0.9 || foes.length > 28) { // raining stones
        e.t = 2.2; e.body.play('roar', 1.2); audio.sfx('roar', { vol: 0.7, pitch: 1.1 });
        for (let i = 0; i < (rage ? 9 : 6); i++) after(0.35 + i * 0.16, () => { if (e.dead) return; const x = pos.x + H.vel.x * 0.4 + R(i ? 4 : 0.2), z = pos.z + H.vel.z * 0.4 + R(i ? 4 : 0.2); fx.orb(V(x, heightAt(x, z) + 14, z), 0, -14 / 0.85, 0, 0.45, col, 0.85); strikeZone(x, z, 2.1, 0.85, e.atk * 0.8, col, e, () => { fx.decal(x, z, 3.4, 0, col, 0.45); fx.burst(V(x, heightAt(x, z) + 0.2, z), 16, col, { speed: 6 }); audio.sfx('meteor', { vol: 0.6, pan: pan({ x, y: 0, z }) }); shake(0.18); }); });
      } else { e.t = 1.8; e.body.play('summon', 1.4); audio.sfx('howl'); for (let i = 0; i < 3; i++) { const a = R(0, 6.28); after(0.5 + i * 0.15, () => { const s = spawn('slime', LAYOUT.arena.x + Math.cos(a) * 8, LAYOUT.arena.z + Math.sin(a) * 8, 3); s.aggro = true; s.seen = 20; fx.decal(s.p.x, s.p.z, 2.2, 3, '#b58cff', 0.8); }); } }
    } else if (d > 4) want = e.f.speed * (rage ? 1.45 : 1);
    return want;
  }

  // ---------- skills ----------
  const near = (x, z, r) => foes.filter(e => !e.dead && dist2d(e.p.x, e.p.z, x, z) < r + e.body.radius);
  function target(range = 7) { // soft lock: closest, weighted toward where the player aims
    const a = inp.mag > 0.2 ? inp.yaw : H.yaw; let best = null, bs = 1e9;
    for (const e of foes) { if (e.dead) continue; const d = dist2d(e.p.x, e.p.z, pos.x, pos.z) - e.body.radius; if (d > range) continue; const s = d + Math.abs(angleDelta(a, Math.atan2(e.p.x - pos.x, e.p.z - pos.z))) * 1.6; if (s < bs) { bs = s; best = e; } }
    return best;
  }
  const aim = (range) => { const t = target(range); if (t) H.yaw = Math.atan2(t.p.x - pos.x, t.p.z - pos.z); else if (inp.mag > 0.2) H.yaw = inp.yaw; return t; };
  function cone(range, half, mult, o) { let n = 0; for (const e of near(pos.x, pos.z, range)) { const a = Math.abs(angleDelta(H.yaw, Math.atan2(e.p.x - pos.x, e.p.z - pos.z))); if (a < half || dist2d(e.p.x, e.p.z, pos.x, pos.z) < 1.2 + e.body.radius) { damage(e, mult, o); n++; } } return n; }

  function slash() {
    if (H.dead || talking) return; if (H.busy > 0) { H.queued = true; return; }
    H.combo = H.comboT > 0 ? (H.combo + 1) % 3 : 0; const i = H.combo, tw = S.twin, dur = (i === 2 ? 0.52 : 0.38) * (tw ? 0.72 : 1);
    const t = aim(6.5); H.busy = dur * 0.82; H.root = dur * 0.75; H.comboT = dur + 0.4; H.trail = dur; hero.play('slash' + (i + 1), dur);
    if (t) H.lunge = clamp(dist2d(t.p.x, t.p.z, pos.x, pos.z) - t.body.radius - 1.3, 0, 3.4) / 0.12; else H.lunge = 7; H.lungeT = 0.12;
    audio.sfx('slash' + (i + 1), { pitch: tw ? 1.2 : R(0.95, 1.05) });
    after(dur * (i === 2 ? 0.45 : 0.3), () => {
      const y = H.yaw, c = color();
      if (i < 2) { fx.arc(pos, y, { r: 2.9, color: c, roll: i ? -0.35 : 0.35, dir: i ? 1 : -1, d: 0.26 }); if (tw) fx.arc(pos, y, { r: 2.5, color: '#ffffff', roll: i ? 0.5 : -0.5, dir: i ? -1 : 1, d: 0.24 }); cone(2.9, 1.25, tw ? 0.8 : 1, { knock: 3 }); }
      else { fx.arc(pos, y, { r: 3.7, color: c, d: 0.34, roll: 1.25, dir: 1 }); fx.arc(pos, y, { r: 3.5, color: c, d: 0.36, dir: -1 }); const x = pos.x + Math.sin(y) * 2, z = pos.z + Math.cos(y) * 2; fx.decal(x, z, 3.2, 0, c, 0.45); fx.burst(V(x, heightAt(x, z) + 0.2, z), 14, c, { speed: 7, up: 3, shape: 1 }); cone(3.8, 1.5, tw ? 1.3 : 1.75, { knock: 9, stag: 0.5 }); shake(0.2); }
    });
  }
  const need = (id) => { const s = skillOf[id]; if (S.level < s.lv) { ui.toast(s.name + ' unlocks at level ' + s.lv, 'info'); audio.sfx('deny'); return false; } if (cds[id] > 0) { audio.sfx('deny', { vol: 0.5 }); return false; } if (H.mp < s.mp) { ui.toast('Not enough mana', 'info'); audio.sfx('deny'); return false; } H.mp -= s.mp; cds[id] = s.cd * (1 - Math.min(0.3, S.agi * 0.008)); return true; };
  function cast(id) {
    if (!started || H.dead || talking || ui.panelOpen) return; if (id === 'slash') return slash();
    if (H.busy > 0.22 || !need(id)) return; H.combat = Math.max(H.combat, 1); const pw = D.power;
    if (id !== 'bloom') audio.sfx(id);
    if (id === 'ember') {
      hero.play('spin', 0.85); H.busy = 0.8; H.spin = 0.8; H.trail = 0.85; H.inv = Math.max(H.inv, 0.3); fx.flashLight(pos, '#ff8a3a', 90);
      for (let i = 0; i < 4; i++) after(i * 0.19, () => { const y = H.yaw + i * 1.7; fx.arc(pos, y, { r: 3.6 + i * 0.25, color: '#ff7a2a', fire: 1, d: 0.42, y: 0.7 + i * 0.18, roll: R(0.2) }); fx.arc(pos, y + 3.1, { r: 3.2, color: '#ffb23e', fire: 1, d: 0.38, y: 1.1 }); for (let k = 0; k < 18; k++) { const a = R(0, 6.28); fx.spark(pos.x + Math.cos(a) * 2.6, pos.y + R(0.2, 1.4), pos.z + Math.sin(a) * 2.6, -Math.sin(a) * 7, R(1, 5), Math.cos(a) * 7, k % 3 ? '#ff7a2a' : '#ffd36a', 2, R(0.4, 0.9), 0.45, 0, { swirl: 3 }); } for (const e of near(pos.x, pos.z, 3.7)) { damage(e, 0.62 * pw, { knock: i === 3 ? 9 : 1, col: '#ff9a3c' }); e.burn = 3; } });
      after(0.76, () => { fx.decal(pos.x, pos.z, 5, 0, '#ff8a3a', 0.5); shake(0.3); });
    } else if (id === 'frost') {
      hero.play('cast', 0.6); H.busy = 0.5; H.root = 0.5; fx.decal(pos.x, pos.z, 5.5, 2, '#7fe6ff', 1.1); const x = pos.x, z = pos.z;
      after(0.26, () => { fx.flashLight(pos, '#7fe6ff', 110); fx.decal(x, z, 7, 0, '#a8f0ff', 0.6); shake(0.35); for (let r = 0; r < 3; r++) { const n = 8 + r * 5, rad = 1.7 + r * 1.55; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r; fx.shard(x + Math.sin(a) * rad, z + Math.cos(a) * rad, a, 0.45, R(0.7, 1.15) * (1 + r * 0.18), r * 0.07, 1.7 + R(0, 0.3)); } } fx.burst(V(x, pos.y + 0.5, z), 50, '#c9f6ff', { speed: 11, up: 2, life: 0.9, size: 0.35, shape: 1 }); near(x, z, 6).forEach(e => damage(e, 1.5 * pw, { knock: 2, freeze: 2.6, col: '#aef0ff' })); });
    } else if (id === 'bloom') {
      hero.play('heal', 0.7); H.busy = 0.45; audio.sfx('bloom'); H.regen = 5; heal(D.maxHp * 0.28 * pw); fx.beam(pos, 1.7, 7, '#6dffb0', 1.5); fx.decal(pos.x, pos.z, 4, 2, '#6dffb0', 1.6); fx.flashLight(pos, '#6dffb0', 60);
      for (let k = 0; k < 46; k++) { const a = R(0, 6.28), r = R(0.4, 2.4); fx.spark(pos.x + Math.cos(a) * r, pos.y + R(0, 0.5), pos.z + Math.sin(a) * r, -Math.sin(a) * 2.4, R(1.2, 4), Math.cos(a) * 2.4, k % 3 ? '#7dffb4' : '#ff9ad0', 1.5, R(0.8, 1.7), 0.32, 0.05, { swirl: 2.4, shape: k % 2 ? 2 : 1, drag: 0.7 }); }
    } else if (id === 'crescent') {
      aim(16); hero.play('slash3', 0.45); H.busy = 0.34; H.root = 0.3; H.trail = 0.4;
      after(0.14, () => { const y = H.yaw; for (const a of S.twin ? [-0.16, 0.16] : [0]) { const o = fx.crescent(pos, y + a, 2.3, 21, color(), 0.85, S.twin ? a * 3 : 0), hit = new Set(); o.tick = (q) => { const p = q.mesh.position; if (Math.random() < 0.9) fx.spark(p.x + R(1.6), p.y + R(0.3), p.z + R(1.6), 0, R(1), 0, color(), 1.4, 0.5, 0.35); const cx = p.x + Math.sin(y) * 1.6, cz = p.z + Math.cos(y) * 1.6; for (const e of near(cx, cz, 1.7)) if (!hit.has(e)) { hit.add(e); damage(e, (S.twin ? 1.05 : 1.7) * pw, { knock: 6 }); } }; } shake(0.2); });
    } else if (id === 'rift') {
      const t = aim(12), y = H.yaw, x0 = pos.x, z0 = pos.z, len = t ? Math.min(11, dist2d(t.p.x, t.p.z, x0, z0) + 2.2) : 8;
      hero.play('dash', 0.3); H.inv = 0.5; H.busy = 0.28; fx.decal(x0, z0, 2.6, 3, '#a45cff', 1); 
      const line = foes.filter(e => { if (e.dead) return false; const ex = e.p.x - x0, ez = e.p.z - z0, f = ex * Math.sin(y) + ez * Math.cos(y), s = Math.abs(ex * Math.cos(y) - ez * Math.sin(y)); return f > -1 && f < len + 1 && s < 1.6 + e.body.radius; });
      for (let k = 0; k < 40; k++) { const f = k / 40 * len; fx.spark(x0 + Math.sin(y) * f + R(0.3), pos.y + R(0.4, 1.5), z0 + Math.cos(y) * f + R(0.3), Math.sin(y) * 3, R(1), Math.cos(y) * 3, k % 2 ? '#a45cff' : '#5df0ff', 2, R(0.3, 0.8), 0.5, 0); }
      const to = confine(x0 + Math.sin(y) * len, z0 + Math.cos(y) * len); pos.x = to.x; pos.z = to.z; pos.y = heightAt(pos.x, pos.z); fx.decal(pos.x, pos.z, 3, 3, '#a45cff', 1); fx.flashLight(pos, '#a45cff', 100); shake(0.25); kick = 0.7; fx.arc(pos, y, { r: 3, color: '#b77bff', d: 0.35 });
      after(0.16, () => { line.forEach((e, i) => after(i * 0.04, () => { damage(e, 1.6 * pw, { knock: 1, stag: 0.6, col: '#c79bff' }); fx.arc(e.p, R(0, 6), { r: 2.2, color: '#b77bff', roll: R(1.2), d: 0.25 }); })); });
    } else if (id === 'starfall') {
      hero.play('starfall', 1.1); H.busy = 0.9; H.root = 0.8; H.inv = 0.9; const cx = pos.x, cz = pos.z; fx.decal(cx, cz, 8, 2, '#ffe27a', 1.9);
      for (let i = 0; i < 12; i++) after(0.4 + i * 0.11, () => { const list = near(cx, cz, 10), e = list[i % (list.length || 1)], x = e ? e.p.x + R(0.5) : cx + R(6.5), z = e ? e.p.z + R(0.5) : cz + R(6.5), y = heightAt(x, z); fx.orb(V(x - 5, y + 15, z - 4), 5 / 0.42, -15 / 0.42, 4 / 0.42, 0.34, i % 3 ? '#ffe27a' : '#8ff3ff', 0.42); after(0.42, () => { const p = V(x, y + 0.3, z); fx.burst(p, 16, i % 3 ? '#ffe27a' : '#8ff3ff', { speed: 8, up: 4, shape: 1 }); fx.decal(x, z, 3, 0, '#ffe9a0', 0.4); fx.flashLight(p, '#ffe27a', 60); audio.sfx('meteor', { vol: 0.6, pitch: R(0.9, 1.3), pan: pan(p) }); shake(0.16); near(x, z, 2).forEach(q => damage(q, 0.95 * pw, { knock: 3, from: p, col: '#ffe27a' })); }); });
    } else if (id === 'cyclone') {
      hero.play('cyclone', 0.9); H.busy = 0.6; H.root = 0.5; const t = aim(12), c = t ? V(t.p.x, 0, t.p.z) : V(pos.x + Math.sin(H.yaw) * 5, 0, pos.z + Math.cos(H.yaw) * 5); c.y = heightAt(c.x, c.z);
      const o = fx.cyclone(c, 3.1, 8, 3.4); fx.decal(c.x, c.z, 5.5, 3, '#8f7bff', 3.4); let beat = 0;
      o.tick = (q, k, dt) => { for (let i = 0; i < 2; i++) { const a = R(0, 6.28), h = R(0, 7), r = 1 + h * 0.34; fx.spark(c.x + Math.cos(a) * r, c.y + h, c.z + Math.sin(a) * r, -Math.sin(a) * 9, 2.5, Math.cos(a) * 9, i ? '#8f7bff' : '#5df0ff', 1.6, 0.6, 0.4, 0, { swirl: 5, drag: 0.4 }); } for (const e of near(c.x, c.z, 8)) if (e.kind !== 'mosshorn') { const dx = c.x - e.p.x, dz = c.z - e.p.z, d = Math.hypot(dx, dz) || 1; e.p.x += (dx / d * 5.5 - dz / d * 4) * dt * Math.min(1, d); e.p.z += (dz / d * 5.5 + dx / d * 4) * dt * Math.min(1, d); } if ((beat -= dt) < 0) { beat = 0.3; near(c.x, c.z, 4.2).forEach(e => damage(e, 0.42 * pw, { knock: 0, from: c, stag: 0.2, col: '#a99bff' })); } };
    } else if (id === 'eclipse') {
      hero.play('eclipse', 2.1); H.busy = 1.9; H.root = 1.9; H.inv = 2.6; eclipseT = 3.4; slowmo(0.45, 0.5); fx.decal(pos.x, pos.z, 13, 2, '#b58cff', 2.2); shake(0.3);
      for (let k = 0; k < 90; k++) { const a = R(0, 6.28), r = R(5, 11); fx.spark(pos.x + Math.cos(a) * r, pos.y + R(0, 5), pos.z + Math.sin(a) * r, -Math.cos(a) * r * 1.3, R(0.5), -Math.sin(a) * r * 1.3, k % 2 ? '#b58cff' : '#8ff3ff', 1.8, 0.9, 0.45, 0, { drag: 0.3 }); }
      for (let i = 0; i < 9; i++) after(0.75 + i * 0.1, () => { fx.arc(pos, R(0, 6.28), { r: R(6, 12), color: i % 2 ? '#c9a6ff' : '#8ff3ff', roll: R(0.9), pitch: R(0.3), d: 0.4, dir: i % 2 ? 1 : -1, y: R(0.8, 2) }); near(pos.x, pos.z, 14).forEach(e => damage(e, 0.45 * pw, { knock: 0, stag: 0.5, crit: false, col: '#d2b5ff' })); audio.sfx('slash' + (i % 3 + 1), { pitch: 1.3, vol: 0.6 }); shake(0.15); });
      after(1.78, () => { ui.flash('#ffffff', 220); kick = 1.6; shake(1); hitstop(0.12); fx.decal(pos.x, pos.z, 17, 0, '#e3d2ff', 1); fx.decal(pos.x, pos.z, 10, 0, '#8ff3ff', 0.7); fx.beam(pos, 4, 26, '#c9a6ff', 1.2); fx.flashLight(pos, '#c9a6ff', 200); fx.burst(V(pos.x, pos.y + 1, pos.z), 120, '#d9c4ff', { speed: 17, up: 5, life: 1.3, size: 0.5, shape: 1 }); audio.sfx('slam'); near(pos.x, pos.z, 15).forEach(e => damage(e, 3.4 * pw, { knock: 14, crit: true, col: '#d9c4ff' })); });
    }
  }
  function heal(n) { n = Math.round(Math.min(n, D.maxHp - H.hp)); if (n > 0) { H.hp += n; number(pos, 2, '+' + n, 'heal'); } }
  function dash() {
    if (!started || H.dead || talking || H.dashCd > 0) return; H.dashCd = 0.7; H.dashT = 0.2; H.inv = Math.max(H.inv, 0.32); H.busy = Math.min(H.busy, 0.12); H.root = 0; H.queued = false;
    const y = inp.mag > 0.2 ? inp.yaw : H.yaw; H.yaw = y; H.dashDir.set(Math.sin(y), 0, Math.cos(y)); hero.play('dash', 0.32); audio.sfx('dash', { pitch: R(0.95, 1.1) }); fx.decal(pos.x, pos.z, 1.8, 0, '#8ff3ff', 0.35);
  }
  function potion(k) { if (H.dead || !started) return; const key = k + 'Pots'; if (!S[key]) { ui.toast('No potions left. Tilda sells them', 'info'); audio.sfx('deny'); return; } if (H[k] >= (k === 'hp' ? D.maxHp : D.maxMp) - 1) return; S[key]--; audio.sfx('pickup', { pitch: 0.8 }); if (k === 'hp') heal(D.maxHp * 0.45); else { H.mp = Math.min(D.maxMp, H.mp + D.maxMp * 0.5); number(pos, 2, 'mana', 'xp'); } fx.burst(V(pos.x, pos.y + 1, pos.z), 16, k === 'hp' ? '#ff7a7a' : '#6ab4ff', { speed: 2, up: 3, g: 0, life: 0.8 }); }
  function twin() { if (H.dead) return; S.twin = !S.twin; hero.setTwin(S.twin); audio.sfx('slash1', { pitch: 1.4 }); fx.burst(V(pos.x, pos.y + 1, pos.z), 20, color(), { speed: 4, shape: 1 }); ui.toast(S.twin ? 'Twin swords: faster, sharper' : 'One sword: heavier hits', 'info'); save(); }

  // ---------- quests, talking, shop ----------
  function refreshQuest() { const q = QUESTS[S.stage]; ui.setQuest(!q ? { title: 'Free roam', text: 'Mosshorn waits in the stone ring', progress: [] } : S.turnin ? { title: q.title, text: 'Return to Rowan', progress: [{ label: 'Done', n: q.of, of: q.of }] } : { title: q.title, text: q.text, progress: q.of ? [{ label: q.label, n: S.count, of: q.of }] : [] }); }
  function questReady() { S.turnin = true; audio.sfx('quest'); ui.banner('Done', 'Return to Rowan'); save(); }
  const goalPos = () => { const q = QUESTS[S.stage]; return !q ? LAYOUT.arena : S.turnin ? LAYOUT.rowan : LAYOUT[q.at]; };
  async function talk(n) {
    talking = true; H.vel.set(0, 0, 0); inp.held = false; audio.sfx('talk'); n.talk(true); promptOn = null; ui.setPrompt(null); H.yaw = Math.atan2(n.group.position.x - pos.x, n.group.position.z - pos.z);
    if (n.id === 'rowan') {
      const q = QUESTS[S.stage], ready = q && (q.type === 'talk' || S.turnin);
      const lines = ready ? ROWAN[S.stage].lines : q ? [ROWAN_WAIT[S.stage - 1]] : ROWAN[4].lines;
      await ui.dialogue({ who: n.name, role: n.role, lines, choices: [{ label: ready ? ROWAN[S.stage].yes : 'See you', id: 'ok' }] });
      if (ready) { const xp = q.xp || 25, c = q.coins || 0; S.stage++; S.count = 0; S.turnin = false; S.coins += c; audio.sfx('quest'); if (c) ui.log('loot', c + ' coins'); after(0.3, () => gainXp(xp)); const nq = QUESTS[S.stage]; after(up2(), () => { nq && ui.toast('New quest: ' + nq.title, 'quest'); }); refreshQuest(); save(); }
    } else {
      const c = await ui.dialogue({ who: n.name, role: n.role, lines: ['Potions, swords, and one slightly bruised apple. What do you need?'], choices: [{ label: 'Show me', id: 'shop' }, { label: 'Just looking', id: 'no' }] });
      if (c === 'shop') ui.openPanel('shop', data('shop'));
    }
    ui.closeDialogue(); n.talk(false); talking = false;
  }
  const up2 = () => 1.8;
  function interact() { if (!started || talking || H.dead || !hot) return; hot.act(); }
  let hot = null, promptOn = null, appleT = 0;
  function findHot() {
    for (const n of npcs) if (dist2d(pos.x, pos.z, n.group.position.x, n.group.position.z) < 3.2) return { text: 'Talk to ' + n.name, act: () => talk(n) };
    if (appleT <= 0 && dist2d(pos.x, pos.z, LAYOUT.cart.x, LAYOUT.cart.z) < 3.2) return { text: 'Take an apple', act: () => { appleT = 30; heal(D.maxHp * 0.3); audio.sfx('pickup'); ui.toast('Crunchy', 'info'); } };
    if (!boss && bossLock <= 0 && S.stage >= 5 && dist2d(pos.x, pos.z, LAYOUT.arena.x, LAYOUT.arena.z) < 6) return { text: 'Wake Mosshorn', act: callMoon };
    return null;
  }
  function callMoon() { bossLock = 6; hot = null; if (env.night < 0.9) { skipTo = env.clock > 0.5 ? 0.97 + 0 : 0.97; audio.sfx('skip'); ui.toast('The moon answers', 'quest'); after(2.6, wakeBoss); } else wakeBoss(); }
  function data(name) {
    if (name === 'stats') return { str: S.str, vit: S.vit, spi: S.spi, agi: S.agi, points: S.points, derived: [['Attack', Math.round(D.atk)], ['Health', D.maxHp], ['Mana', D.maxMp], ['Critical', Math.round(D.crit * 100) + '%'], ['Skill power', Math.round(D.power * 100) + '%'], ['Speed', D.speed.toFixed(1)]] };
    if (name === 'bag') return { items: S.items.map(id => ({ id, ...ITEMS[id], equipped: id === S.weapon })), coins: S.coins };
    if (name === 'shop') return { items: [...Object.entries(POTIONS).map(([id, p]) => ({ id, ...p, owned: false })), ...Object.entries(ITEMS).filter(([, i]) => i.price).map(([id, i]) => ({ id, ...i, owned: S.items.includes(id) }))], coins: S.coins };
    if (name === 'skills') return SKILLS.map(skillView); if (name === 'settings') return { ...cfg };
    return { canvas: world.minimap, x: pos.x, z: pos.z, heroYaw: H.yaw, blips: blips() };
  }
  const skillView = s => ({ id: s.id, key: s.key, name: s.name, icon: s.id, cdMax: s.cd, cd: s.cd, mp: s.mp, desc: s.desc, unlockLevel: s.lv, locked: S.level < s.lv });
  const panel = (n) => { if (!started || talking) return; audio.sfx('ui'); ui.togglePanel(n, data(n)); };

  // moonpetals
  const petals = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283 + 0.3, r = LAYOUT.pond.r + 2.5 + (i % 3) * 2.2; return { x: LAYOUT.pond.x + Math.cos(a) * r, z: LAYOUT.pond.z + Math.sin(a) * r, wait: 0, g: null }; });
  { const leaf = new THREE.SphereGeometry(1, 10, 6).scale(0.13, 0.05, 0.3).translate(0, 0, 0.26), pm = new THREE.MeshStandardMaterial({ color: '#dff4ff', emissive: '#7fc8ff', emissiveIntensity: 1.7, side: THREE.DoubleSide }), core = new THREE.SphereGeometry(0.11, 10, 8), cm = new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffe27a', emissiveIntensity: 2.4 });
    for (const p of petals) { const g = new THREE.Group(), im = new THREE.InstancedMesh(leaf, pm, 12), m = new THREE.Matrix4(); for (let i = 0; i < 12; i++) im.setMatrixAt(i, m.makeRotationFromEuler(new THREE.Euler(i < 6 ? -0.35 : -0.95, i * 1.047 + (i < 6 ? 0 : 0.5), 0, 'YXZ'))); g.add(im, new THREE.Mesh(core, cm)); g.position.set(p.x, heightAt(p.x, p.z) + 0.55, p.z); g.scale.setScalar(0.001); scene.add(g); p.g = g; } }
  function updatePetals(dt) { const q = QUESTS[S.stage], act = q && q.type === 'petal' && !S.turnin; for (const p of petals) { p.wait -= dt; const open = act && U.uNight.value > 0.6 && p.wait <= 0, s = p.g.scale.x = damp(p.g.scale.x, open ? 1.25 : 0.001, 5, dt); p.g.scale.set(s, s, s); p.g.visible = s > 0.01; if (!p.g.visible) continue; p.g.rotation.y += dt * 0.6; if (open && Math.random() < dt * 5) fx.spark(p.x + R(0.4), p.g.position.y, p.z + R(0.4), 0, R(0.5, 1.2), 0, '#9fdcff', 1.6, 1.4, 0.25); if (open && s > 0.9 && dist2d(pos.x, pos.z, p.x, p.z) < 1.5) { p.wait = 60; S.count++; fx.burst(p.g.position, 26, '#bfe6ff', { speed: 4, up: 3, g: -1, shape: 1, life: 1 }); audio.sfx('pickup', { pitch: 1 + S.count * 0.08 }); if (S.count >= q.of) questReady(); refreshQuest(); } } }

  // ---------- movement ----------
  const inp = { x: 0, y: 0, mag: 0, yaw: 0, keys: new Set(), joy: { x: 0, y: 0 }, held: false };
  const tmp = { x: 0, z: 0 };
  function confine(x, z, r = 0.45) {
    for (const c of world.colliders) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > 1e-4 ? m / d : 1; x = c.x + (d > 1e-4 ? dx * k : m); z = c.z + dz * k; } }
    const d = Math.hypot(x, z); if (d > WORLD_R) { x *= WORLD_R / d; z *= WORLD_R / d; } tmp.x = x; tmp.z = z; return tmp;
  }
  function readInput() {
    const k = inp.keys, on = started && !talking && !H.dead && !ui.panelOpen; let x = 0, y = 0;
    if (on) { x = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + inp.joy.x; y = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) + inp.joy.y; if (k.has('ArrowUp')) y++; if (k.has('ArrowDown')) y--; }
    inp.mag = Math.min(1, Math.hypot(x, y)); if (inp.mag > 0.1) inp.yaw = Math.atan2(x, y) * -1 + cam.yaw + Math.PI; inp.x = x;
  }
  function updateHero(dt) {
    for (const s of SKILLS) if (cds[s.id] > 0) cds[s.id] = Math.max(0, cds[s.id] - dt);
    H.busy -= dt; H.root -= dt; H.comboT -= dt; H.inv -= dt; H.dashCd -= dt; H.combat -= dt; H.trail -= dt; bossLock -= dt; appleT -= dt;
    if (!H.dead) { H.mp = Math.min(D.maxMp, H.mp + dt * (3.4 + S.spi * 0.15)); if (H.combat <= 0) H.hp = Math.min(D.maxHp, H.hp + dt * D.maxHp * 0.03); if (H.regen > 0) { const b = Math.floor(H.regen); H.regen -= dt; if (Math.floor(H.regen) !== b) { heal(D.maxHp * 0.04); fx.burst(V(pos.x, pos.y + 0.6, pos.z), 6, '#7dffb4', { speed: 1.5, up: 2.5, g: 0 }); } } }
    if (started && !H.dead && (inp.held || inp.keys.has('Space')) && H.busy <= 0) slash(); else if (H.queued && H.busy <= 0) { H.queued = false; slash(); }
    const sp = D.speed * (H.root > 0 ? 0.12 : H.spin > 0 ? 0.75 : 1); H.spin -= dt; const go = inp.mag > 0.1 && !H.dead;
    H.vel.x = damp(H.vel.x, go ? Math.sin(inp.yaw) * sp * inp.mag : 0, 13, dt); H.vel.z = damp(H.vel.z, go ? Math.cos(inp.yaw) * sp * inp.mag : 0, 13, dt);
    if (go && H.root <= 0) H.yaw += angleDelta(H.yaw, inp.yaw) * (1 - Math.exp(-14 * dt));
    let nx = pos.x + H.vel.x * dt, nz = pos.z + H.vel.z * dt;
    if (H.lungeT > 0) { H.lungeT -= dt; nx += Math.sin(H.yaw) * H.lunge * dt; nz += Math.cos(H.yaw) * H.lunge * dt; }
    if (H.dashT > 0) { H.dashT -= dt; nx += H.dashDir.x * 20 * dt; nz += H.dashDir.z * 20 * dt; for (let i = 0; i < 3; i++) fx.spark(pos.x + R(0.3), pos.y + R(0.2, 1.6), pos.z + R(0.3), -H.dashDir.x * 2, 0, -H.dashDir.z * 2, '#6fe9ff', 1.5, 0.4, 0.5); }
    for (const e of foes) if (!e.dead && H.dashT <= 0) { const dx = nx - e.p.x, dz = nz - e.p.z, d = Math.hypot(dx, dz) || 1, m = e.body.radius + 0.35; if (d < m) { nx = e.p.x + dx / d * m; nz = e.p.z + dz / d * m; } }
    const c = confine(nx, nz); pos.x = c.x; pos.z = c.z; pos.y = heightAt(pos.x, pos.z);
    const v = Math.hypot(H.vel.x, H.vel.z); hero.group.rotation.y = H.yaw;
    if (v > 3 && H.dashT <= 0) { H.stepT -= dt * v; if (H.stepT < 0) { H.stepT = 2.1; audio.sfx('step', { vol: 0.35, pitch: R(0.85, 1.15) }); if (U.uNight.value > 0.5) fx.burst(V(pos.x, pos.y + 0.1, pos.z), 3, '#6fdcff', { speed: 1.3, up: 1.2, g: 0, life: 0.9, size: 0.2 }); else fx.burst(V(pos.x, pos.y + 0.1, pos.z), 2, '#d7c08a', { speed: 1, up: 0.6, g: -1, gain: 0.3, size: 0.45 }); } }
    H.aura = damp(H.aura, H.combat > 0 ? 2.5 : 2.0, 3, dt) ; hero.setAura(H.aura + (H.regen > 0 ? 0.3 : 0) + U.uEclipse.value * 0.8);
    hero.update(dt, { speed: v, moving: go && v > 0.6 });
    const n = S.twin ? 2 : 1; for (let i = 0; i < 2; i++) { hero.blade(i, bb, bt); fx.ribbon(i, bb, bt, i < n && H.trail > 0, H.spin > 0 ? '#ff8a3a' : color(), dt); }
    U.uPlayer.value.copy(pos);
  }
  const bb = V(), bt = V();
  function updateFoes(dt) {
    for (let i = foes.length - 1; i >= 0; i--) {
      const e = foes[i]; if (e.dead) { e.t += dt; e.body.update(dt, { speed: 0 }); if (e.t > (e.kind === 'mosshorn' ? 3 : 1)) removeFoe(e); continue; }
      const d = dist2d(e.p.x, e.p.z, pos.x, pos.z); e.body.group.visible = d < 75; if (d > 75) { if (e.tagged) { ui.untag(e.id); e.tagged = false; } continue; }
      if (e.burn > 0) { const b = Math.floor(e.burn * 2); e.burn -= dt; if (Math.random() < dt * 20) fx.spark(e.p.x + R(0.4), e.p.y + R(0.2, 1), e.p.z + R(0.4), 0, 2, 0, '#ff8a3a', 1.8, 0.5, 0.4); if (Math.floor(e.burn * 2) !== b) { const n = Math.max(1, Math.round(D.atk * 0.12)); e.hp -= n; number(e.p, e.body.height, n, 'hit'); if (e.hp <= 0) { kill(e); continue; } } }
      const want = think(e, dt); if (e.dead) continue; e.move = damp(e.move, want, 8, dt);
      let x = e.p.x, z = e.p.z; if (!(e.state === 'charge' || e.dash)) { x += Math.sin(e.yaw) * e.move * dt; z += Math.cos(e.yaw) * e.move * dt; }
      x += e.knock.x * dt; z += e.knock.z * dt; const k = Math.exp(-6 * dt); e.knock.x *= k; e.knock.z *= k;
      for (const o of foes) if (o !== e && !o.dead) { const dx = x - o.p.x, dz = z - o.p.z, q = Math.hypot(dx, dz), m = (e.body.radius + o.body.radius) * 0.9; if (q < m && q > 0.001) { const w = e.kind === 'mosshorn' ? 0 : 0.5; x += dx / q * (m - q) * w; z += dz / q * (m - q) * w; } }
      if (e.kind === 'mosshorn') { const a = LAYOUT.arena, q = dist2d(x, z, a.x, a.z), m = a.r - 4; if (q > m) { x = a.x + (x - a.x) / q * m; z = a.z + (z - a.z) / q * m; } } else { const c = confine(x, z, e.body.radius * 0.8); x = c.x; z = c.z; }
      e.p.set(x, heightAt(x, z), z); e.body.group.rotation.y = e.yaw; e.body.update(e.frozen > 0 ? dt * 0.02 : dt, { speed: Math.abs(e.move) });
      if (e.kind !== 'mosshorn') { const show = d < 16 && (e.aggro || d < 8), s = show && project(e.p.x, e.p.y + e.body.height + 0.35, e.p.z); if (show && s.ok) { ui.tag(e.id, { x: s.x, y: s.y, visible: true, text: e.name, sub: 'Lv ' + e.lv, hp: e.hp, max: e.max, kind: 'enemy' }); e.tagged = true; } else if (e.tagged) { ui.untag(e.id); e.tagged = false; } }
    }
    for (const c of camps) if (!c.foe && (c.wait -= dt) < 0 && dist2d(c.x, c.z, pos.x, pos.z) > 14) spawn(c.kind, c.x, c.z, c.lv, c);
    if (boss) { ui.setBoss({ name: 'Mosshorn', hp: Math.max(0, boss.hp), max: boss.max }); if (dist2d(pos.x, pos.z, LAYOUT.arena.x, LAYOUT.arena.z) > LAYOUT.arena.r + 14) { removeFoe(boss); boss = null; ui.setBoss(null); bossLock = 3; ui.toast('Mosshorn went back to sleep', 'info'); } }
    const q = QUESTS[S.stage]; if (q && q.type === 'boss' && !S.turnin && !boss && bossLock <= 0 && !H.dead && dist2d(pos.x, pos.z, LAYOUT.arena.x, LAYOUT.arena.z) < 9) callMoon();
  }

  // ---------- camera ----------
  const cam = { yaw: 0, pitch: 0.21, dist: MOBILE ? 11.5 : 13.6, d: 13.6, look: V(pos.x, pos.y + 1.2, pos.z), idle: 0, fov: 50 }; let cine = null;
  const cp = V(), cl = V();
  function updateCamera(dt, raw) {
    if (inp.keys.has('ArrowLeft')) { cam.yaw += raw * 2; cam.idle = 0; } if (inp.keys.has('ArrowRight')) { cam.yaw -= raw * 2; cam.idle = 0; }
    cam.idle += raw; trauma = Math.max(0, trauma - raw * 1.7); kick = damp(kick, 0, 7, raw); post.grade.uKick.value = kick; hurtFx = damp(hurtFx, 0, 5, raw); post.grade.uHurt.value = Math.max(hurtFx, H.dead ? 0.7 : 0);
    const port = size.h > size.w; 
    if (!started) { const a = time * 0.09 + 0.5; cl.set(pos.x, pos.y + 1.7, pos.z); cp.set(pos.x + Math.sin(a) * 8.5, 0, pos.z + Math.cos(a) * 8.5); cp.y = Math.max(pos.y + 2.4, heightAt(cp.x, cp.z) + 1.4); camera.position.copy(cp); camera.lookAt(cl); cam.look.copy(cl); return; }
    if (inp.mag > 0.1 && cam.idle > 0.7 && MOBILE) cam.yaw -= clamp(inp.x, -1, 1) * raw * 0.9; // phones: the view leans into the turn
    let yaw = cam.yaw, pitch = cam.pitch, dist = cam.dist * (port ? 1.18 : 1) + (boss ? 2.4 : 0) + U.uEclipse.value * 4;
    const lx = pos.x + H.vel.x * 0.12, lz = pos.z + H.vel.z * 0.12; cam.look.x = damp(cam.look.x, lx, 11, raw); cam.look.z = damp(cam.look.z, lz, 11, raw); cam.look.y = damp(cam.look.y, pos.y + (port ? 1.2 : 1.7), 9, raw);
    cam.d = damp(cam.d, dist, 3.5, raw); cl.copy(cam.look);
    if (cine && boss) { cine.t += raw; const k = smooth(0, 0.6, cine.t) * (1 - smooth(cine.d - 0.7, cine.d, cine.t)); cl.lerp(sp.set(boss.p.x, boss.p.y + 2.8, boss.p.z), k * 0.85); pitch = lerp(pitch, 0.12, k); if (cine.t > cine.d) cine = null; }
    cp.set(cl.x + Math.sin(yaw) * Math.cos(pitch) * cam.d, cl.y + Math.sin(pitch) * cam.d, cl.z + Math.cos(yaw) * Math.cos(pitch) * cam.d); cp.y = Math.max(cp.y, heightAt(cp.x, cp.z) + 0.7);
    if (blend < 1) { blend = Math.min(1, blend + raw / 1.5); const k = 1 - Math.pow(1 - blend, 3); camera.position.lerpVectors(from, cp, k); } else camera.position.copy(cp);
    camera.lookAt(cl); const s = trauma * trauma, t = time * 38; camera.position.x += Math.sin(t * 1.1) * s * 0.35; camera.position.y += Math.sin(t * 1.7 + 2) * s * 0.3; camera.rotation.z += Math.sin(t * 1.3 + 4) * s * 0.03;
    const fov = (port ? 62 : 50) + (H.dashT > 0 ? 6 : 0) + kick * 3; cam.fov = damp(cam.fov, fov, 9, raw); if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
  }
  let blend = 1; const from = V();
  const look = (dx, dy) => { const k = MOBILE ? 0.0062 : 0.0042; cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * 0.8, -0.05, 1.15); cam.idle = -1.2; };

  // ---------- time ----------
  function skipTime() { if (!started || skipTo !== null) return; skipTo = env.clock > 0.28 && env.clock < 0.7 ? 0.95 : 0.4; audio.sfx('skip'); }
  function updateClock(dt, raw) {
    if (skipTo !== null) { const d = ((skipTo - env.clock) % 1 + 1) % 1; const st = raw * 0.24; if (d <= st || d > 0.999) { env.clock = skipTo; skipTo = null; } else env.clock += st; }
    else if (cfg.cycle && started && !boss) env.clock += dt / 420;
    eclipseT -= dt; U.uEclipse.value = damp(U.uEclipse.value, eclipseT > 0 ? 1 : 0, eclipseT > 0 ? 7 : 2.2, dt); if (U.uEclipse.value < 0.002) U.uEclipse.value = 0; applyClock();
  }

  const zones = [['arena', 'Stone Ring', 'Lv 7'], ['hollow', 'Mushroom Hollow', 'Lv 3'], ['boarfield', 'Golden Rise', 'Lv 5'], ['pond', 'Moonwater', 'Lv 2'], ['orchard', 'Apple Orchard', 'Safe'], ['slimes', 'Dewfields', 'Lv 1']]; let zone = '';
  function blips() { const b = []; for (const e of foes) if (!e.dead && dist2d(e.p.x, e.p.z, pos.x, pos.z) < 60) b.push({ x: e.p.x, z: e.p.z, kind: e.kind === 'mosshorn' ? 'boss' : 'enemy' }); for (const n of npcs) b.push({ x: n.group.position.x, z: n.group.position.z, kind: 'npc' }); for (const p of petals) if (p.g.visible) b.push({ x: p.x, z: p.z, kind: 'loot' }); const g = goalPos(); b.push({ x: g.x, z: g.z, kind: 'quest' }); return b; }
  let slowTick = 0, bl = [];
  function updateUi(raw) {
    ui.setHero({ name: TITLE, level: S.level, hp: Math.round(H.hp), maxHp: D.maxHp, mp: Math.floor(H.mp), maxMp: D.maxMp, xp: S.xp, xpNext: D.xpNext, points: S.points, coins: S.coins, hpPots: S.hpPots, mpPots: S.mpPots, twin: S.twin });
    for (const s of SKILLS) ui.skillState(s.id, { cdLeft: cds[s.id], cdMax: s.cd, locked: S.level < s.lv, usable: H.mp >= s.mp });
    if ((slowTick -= raw) < 0) { slowTick = 0.12; bl = blips(); let z = ['Larkmoon Village', 'Safe']; for (const [k, n, l] of zones) if (dist2d(pos.x, pos.z, LAYOUT[k].x, LAYOUT[k].z) < LAYOUT[k].r + 5) { z = [n, l]; break; } if (z[1] === 'Safe' && z[0][0] === 'L' && Math.hypot(pos.x, pos.z - 12) > 38) z = ['Larkmoon Fields', 'Lv 1-5']; if (z[0] !== zone) { zone = z[0]; ui.setZone(z[0], z[1]); } const h = talking || H.dead || ui.panelOpen ? null : findHot(); const pt = h ? h.text : null; if (pt !== promptOn) { promptOn = pt; ui.setPrompt(pt); } hot = h; }
    ui.minimap(world.minimap, { x: pos.x, z: pos.z, yaw: cam.yaw + Math.PI, heroYaw: H.yaw, blips: bl, night: U.uNight.value });
    for (const n of npcs) { const p = n.group.position, d = dist2d(p.x, p.z, pos.x, pos.z), s = d < 34 && d > 2 && project(p.x, p.y + 2.5, p.z), q = QUESTS[S.stage]; if (s && s.ok && !talking) ui.tag(n.id, { x: s.x, y: s.y, visible: true, text: n.name, sub: n.id === 'rowan' && q && (S.turnin || q.type === 'talk') ? n.role + '  ◆' : n.role, kind: 'npc' }); else ui.untag(n.id); }
    const g = goalPos(), gd = dist2d(g.x, g.z, pos.x, pos.z); fx.beacon.visible = gd > 13 && !boss; if (fx.beacon.visible) fx.beacon.position.set(g.x, heightAt(g.x, g.z), g.z);
  }

  // ---------- actions exposed to UI and keys ----------
  const on = {
    skill: cast, attackHold: b => { inp.held = b; if (b) cast('slash'); }, dash, interact, move: (x, y) => { inp.joy.x = x; inp.joy.y = y; }, look, zoom: d => { cam.dist = clamp(cam.dist + d, 4.5, 19); }, twin, potion, skipTime, respawn, panel,
    equip: id => { S.weapon = id; hero.setWeapon({ color: ITEMS[id].color }); audio.sfx('slash2', { vol: 0.6 }); save(); ui.openPanel('bag', data('bag')); },
    spend: k => { if (S.points > 0) { S.points--; S[k]++; audio.sfx('ui', { pitch: 1.3 }); save(); } ui.openPanel('stats', data('stats')); },
    buy: id => { const it = POTIONS[id] || ITEMS[id]; if (S.coins < it.price || S.items.includes(id)) { audio.sfx('deny'); return; } S.coins -= it.price; if (POTIONS[id]) S[id + 'Pots']++; else S.items.push(id); audio.sfx('coin'); save(); ui.openPanel('shop', data('shop')); },
    setting: (k, v) => { if (k === 'reset') { try { localStorage.removeItem(KEY); } catch {} location.reload(); return; } cfg[k] = v; applyCfg(); save(); }, close() {},
    start: () => { if (started) return; audio.unlock(); audio.sfx('open'); from.copy(camera.position); cam.yaw = 0; cam.look.set(pos.x, pos.y + 1.4, pos.z); started = true; blend = 0; ui.hideTitle(); refreshQuest(); ui.log('general', MOBILE ? 'Welcome to Larkmoon' : 'WASD to move, click to attack, Shift to dash'); if (!MOBILE) ui.log('general', 'T turns the sky from day to night'); },
  };
  function applyCfg() { audio.setSound(cfg.sound); audio.setMusic(cfg.music); game.onQuality?.(cfg.quality); }

  const game = {
    on, cfg, hero, pos, H, cam, size, foes, data, inp, applyCfg, get S() { return S; }, D, get started() { return started; }, wakeBoss, gainXp, setQuestStage(n) { S.stage = n; S.count = 0; S.turnin = false; refreshQuest(); },
    init() { ui.setSkills(SKILLS.map(skillView)); refreshQuest(); applyClock(); applyCfg(); ui.showTitle(); },
    key(code, down) {
      if (!down) { inp.keys.delete(code); return; } if (inp.keys.has(code)) return; inp.keys.add(code); if (!started) { if (code === 'Enter' || code === 'Space') { inp.keys.delete(code); on.start(); } return; }
      if (ui.dialogueOpen) { if (['KeyE', 'KeyF', 'Space', 'Enter'].includes(code)) { inp.keys.delete(code); ui.advanceDialogue(); } return; }
      const sk = { Digit1: 'ember', Digit2: 'frost', Digit3: 'bloom', Digit4: 'crescent', Digit5: 'rift', KeyQ: 'starfall', KeyR: 'cyclone', KeyZ: 'eclipse', KeyY: 'eclipse' }[code]; if (sk) return cast(sk);
      const pn = { KeyC: 'stats', KeyI: 'bag', KeyB: 'bag', KeyK: 'skills', KeyM: 'map' }[code]; if (pn) return panel(pn);
      if (code === 'Escape') return ui.panel ? ui.closePanel() : panel('settings'); if (code === 'KeyE' || code === 'KeyF') return interact(); if (code.startsWith('Shift')) return dash(); if (code === 'F2' || code === 'Tab') return twin(); if (code === 'KeyT' || code === 'Slash') return skipTime(); if (code === 'KeyG') return potion('hp'); if (code === 'KeyH') return potion('mp');
    },
    update(raw) {
      const ps = ui.panelOpen && !MOBILE ? 1 : 1; time += raw; if (slowT > 0) { slowT -= raw; if (slowT <= 0) slow = 1; } let dt = raw * slow * ps; if (stop > 0) { stop -= raw; dt *= 0.06; }
      U.uTime.value += dt; readInput(); updateClock(dt, raw);
      for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; if ((t.t -= dt) <= 0) { timers.splice(i, 1); t.f(); } }
      updateHero(dt); updateFoes(dt); updatePetals(dt); for (const n of npcs) n.update(dt, pos); wild.update(dt, pos);
      fx.updateLoot(dt, pos, k => { if (k) audio.sfx('pickup', { vol: 0.25, pitch: R(1.3, 1.7) }); else { S.coins++; audio.sfx('coin', { vol: 0.5, pitch: R(0.95, 1.1) }); } });
      fx.update(dt); updateCamera(dt, raw); camera.updateMatrixWorld(); world.setRingLit(ring = damp(ring, boss ? 1 : 0, 2, dt)); world.update(dt, pos, camera); if (started) updateUi(raw);
      audio.music({ night: U.uNight.value, combat: clamp(H.combat / 2), boss: boss ? 1 : 0 });
    },
  };
  let ring = 0;
  return game;
}
