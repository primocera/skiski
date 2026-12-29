// Regular enemies: notice, circle, take turns, show the blow, strike, rest.
import * as THREE from 'three';
import { FOES } from '../data.js';
import { FOES2, makeStatus, makeIce, makeQuake, makeAcid } from './foes2.js';
import { makeFeats } from './feats.js';
import { makeOwn } from './witches.js';
import { BASILISK, makeBasilisk } from './basilisk.js'; FOES2.basilisk = BASILISK;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export function createFoes(G) {
  const { world, sprites, fx, tells, audio } = G, list = [], shots = [];
  const V = new THREE.Vector3(); let ice = null; Object.defineProperty(G, 'ice', { get: () => ice ||= makeIce(G) }); let quake = null; let acid = null; const own = makeOwn(G); const ground = () => quake ||= makeQuake(G); // made when the first one who needs it is there
  function spawn(kind, x, z, camp, art) {
    const d = FOES[kind] || FOES2[kind], cast = kind.endsWith('*'); if (cast) kind = kind.slice(0, -1); const f = { kind, d, cast: cast || kind === 'mage' || !!d.magic, a: art || sprites.make(d.skin?.(G.S) || kind), p: new THREE.Vector3(x, 0, z), home: { x, z }, hp: d.hp, max: d.hp, poise: d.poise, st: 'idle', t: rnd(2), dx: 0, dz: 1, kx: 0, kz: 0, cool: rnd(1, 2), side: Math.random() < .5 ? -1 : 1, camp, r: d.r, h: d.h, seen: 0, ab: d.feat ? rnd(1.5, 4) : 0, air: 0, rage: 0, rest: 0 };
    world.collide(f.p, d.r); f.home.x = f.p.x; f.home.z = f.p.z; f.p.y = world.heightAt(f.p.x, f.p.z); f.a.group.position.copy(f.p); anim(f, 'idle', true); f.status = makeStatus(G, f); f.frozen = () => frozen(f); if (d.shape === 'ice' || d.ridge) G.ice.run; if (d.lava || d.move) ground(); if (d.move?.thorns) own.ready(); if (d.spit || d.vial) acid ||= makeAcid(G, shots); if (d.glow) f.a.glow = d.glow; list.push(f); return f;
  }
  function anim(f, n, loop = false, speed = 1) { if (f.an === n && loop) return; f.an = n; f.a.setAnim(n, { loop, speed }); }
  const go = (f, st) => { f.st = st; f.t = 0; };
  const bas = makeBasilisk(G, { go, anim }), nameOf = m => m?.anim || (m ? 2 : ''); // which of its drawings a blow has
  const feats = makeFeats(G, { go, anim, stagger: (f, t) => stagger(f, t), list });
  function fillCamp(c, i) { c.alive = c.kinds.length; c.clearedAt = 0; c.kinds.forEach((k, j) => { const a = j / c.kinds.length * 6.28 + i, r = c.kinds.length > 1 ? c.r * .6 : 0; spawn(k, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, c, c.art?.()); }); }
  world.camps.forEach(fillCamp);

  function hurt(f, dmg, dx, dz, o = {}) {
    if (f.st === 'die' || f.air > .5) return false; if (o.dot) return sting(f, dmg); let crit = o.crit, shell = false;
    if (f.d.shell && f.st !== 'stagger' && !o.skill && dx * f.dx + dz * f.dz < -.25) { dmg *= .3; shell = true; if (!G.once.shell) { G.once.shell = 1; G.ui.toast('Its shell is thick. Get behind it, or parry.'); } }
    const stop = f.d.shield && ['idle', 'notice', 'chase', 'back', 'feat'].includes(f.st) && !(f.status.freeze > 0) && !o.skill && dx * f.dx + dz * f.dz < -.25; if (stop) { dmg *= .1; shell = true; crit = false; }
    if (f.st === 'stagger') { dmg *= 1.6; crit = true; }
    dmg = Math.max(1, Math.round(dmg * rnd(.92, 1.08))); f.hp -= dmg; f.poise -= (o.poise || 8) * (shell ? .3 : 1); f.seen = 6; f.show = 3; alert(f);
    f.a.flash(shell ? '#ffd9a0' : '#ffffff'); V.copy(f.p); V.y += f.h * .55; fx.hit(V, { x: dx, z: dz }, !!crit); V.y += f.h * .6; fx.number(V, dmg, !!crit); audio.blow({ arm: G.S.weapon, kind: f.kind, n: shell ? 0 : f.blows = (f.blows || 0) + 1, shell, crit, skill: o.skill, pan: G.pan(f.p) });
    const k = (o.knock || 1) * (f.d.r > .7 ? .3 : 1) * (f.status.freeze > 0 ? 0 : 1) * (shell ? .3 : 1); f.kx += dx * k * 4; f.kz += dz * k * 4;
    if (f.hp <= 0) return die(f, dx, dz), true;
    if (f.status.freeze > 0) return true; if (stop) return false; if (f.d.shield && f.st === 'feat') return stagger(f, .9), true; // a blow past the shield cuts the war cry short
    if (f.d.shield && f.poise > 0) { if (f.st === 'rec' || f.flinch > 0) return true; f.flinch = 1.4; }
    if (f.poise <= 0) stagger(f, 1.1); else if (!f.d.heavy && f.st !== 'tell' && f.st !== 'act' && f.st !== 'stagger' && !f.d.shell) { go(f, 'hurt'); anim(f, 'hurt'); }
    return true;
  }
  function stagger(f, time = 1.5) { f.tell?.end(); f.tell = null; f.rest = 0; if (f.st === 'feat') feats.calm(f); f.poise = f.d.poise; go(f, 'stagger'); f.stagger = time; anim(f, 'stagger', true); audio.sfx('stagger', { pan: G.pan(f.p) }); }
  // fire and thorns go on hurting, but never throw anyone out of what they do
  function sting(f, dmg) { dmg = Math.max(1, Math.round(dmg)); f.hp -= dmg; f.seen = 6; f.show = 3; V.copy(f.p); V.y += f.h * 1.1; fx.number(V, dmg, false); if (f.hp <= 0) die(f, 0, 0); return true; }
  function frozen(f) { f.tell?.end(); f.tell = null; f.combo = 0; f.cool = Math.max(f.cool, .5); go(f, 'chase'); audio.sfx('clang', { pitch: 1.5, pan: G.pan(f.p) }); }
  function die(f, dx, dz) { f.status.clear(); f.a.rate = 1; f.tell?.end(); go(f, 'die'); anim(f, 'die'); f.kx += dx * 6; f.kz += dz * 6; audio.fell(f.kind, G.pan(f.p)); G.S.kills[f.kind] = (G.S.kills[f.kind] || 0) + 1; if (f.camp && --f.camp.alive <= 0) f.camp.clearedAt = G.T; G.drop(f.p, f.d.drop, f.d.embers); G.haggle?.fell(f); G.harpoon?.fell(f); G.hunts?.fell(f); }
  function alert(f) { for (const o of list) if (o.camp === f.camp && f.camp && o.st === 'idle' && o.p.distanceTo(f.p) < 7) { o.seen = 6; } }

  function shoot(f) { const h = G.H, dy = f.cast ? f.h * .7 : 1, n = f.d.fan || 1; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .3, dir = new THREE.Vector3(f.dx * Math.cos(a) + f.dz * Math.sin(a), 0, f.dz * Math.cos(a) - f.dx * Math.sin(a)), o = f.cast ? f.r + .2 : .5, H = f.d.hand, from = H ? new THREE.Vector3(f.p.x + f.dx * H[0] + f.dz * H[1], f.p.y + H[2], f.p.z + f.dz * H[0] - f.dx * H[1]) : new THREE.Vector3(f.p.x + dir.x * o, f.p.y + dy, f.p.z + dir.z * o); if (H) { dir.set(h.p.x - from.x, 0, h.p.z - from.z); if (dir.lengthSq() < .5 || dir.x * f.dx + dir.z * f.dz < 0) dir.set(f.dx, 0, f.dz); dir.normalize(); } const pr = fx.projectile(f.d.ball || 'wisp', from, dir); shots.push({ pr, dir, sp: f.d.bolt || 9.5, t: 0, dmg: f.d.dmg, src: f, y: h.p.y + 1 }); } audio.sfx('wisp', { pan: G.pan(f.p) }); }
  // the staff: lightning on the shown place, wherever he stands himself
  function storm(f, m) { const h = G.lure || G.H, y = world.heightAt(m.x, m.z); ground().bolt(m.x, y, m.z, new THREE.Vector3(f.p.x + f.dx * .7 - f.dz * 1.4, f.p.y + 4.6, f.p.z + f.dz * .7 + f.dx * 1.4)); V.set(m.x, y + .3, m.z); fx.dust(V); fx.pulse(V, d3(f), 3, 9); fx.flat({ x: m.x, y: y + .1, z: m.z }, m.range, 5, d3(f), .3, 0, 1, .06); audio.sfx('clang', { pitch: .5, vol: .7, pan: G.pan(m) }); audio.sfx('slam', { pitch: 1.4, pan: G.pan(m) }); G.shake(.4); if (Math.hypot(h.p.x - m.x, h.p.z - m.z) < m.range + h.r * .6) { if (G.lure) G.lure.hit(f); else G.strike(m.dmg, f); } }
  const d3 = f => f.d.light || '#58b8ff';
  function erupt(f, L) { for (const [a, b] of L.vents) { const x = f.p.x + f.dx * a - f.dz * b, z = f.p.z + f.dz * a + f.dx * b; if (Math.abs(world.heightAt(x, z) - f.p.y) < 1.6) ground().vent(x, z, L.range, L.late, L.dmg, f); } }
  function shot(o) { shots.push(o); }

  function think(f, dt) {
    if (f.a.waiting) { f.show = 0; G.sprites.pre?.(f.a.kind); return; } // its picture is still being drawn
    const h = G.lure || G.H, d = f.d, slow = f.st === 'tell' || f.st === 'act' || f.st === 'die' || f.st === 'feat' ? 1 : f.status.k; f.a.rate = slow; dt *= slow; if (!slow) { f.show = Math.max(f.show || 0, .1); f.a.group.position.copy(f.p); return; } f.t += dt; f.cool -= dt; f.show = (f.show || 0) - dt; f.ab -= dt; f.flinch = (f.flinch || 0) - dt;
    if (f.rage > 0) { f.rage -= dt; if (f.st === 'die' || f.rage <= 0) { f.rage = 0; f.a.aura('', 0); } else f.a.aura('#ff2010', .075 + .03 * Math.sin(G.T * 9)); } const hot = f.rage > 0 ? d.feat : null; if (f.cast && !hot && f.st !== 'feat' && f.lit !== (f.st === 'tell')) { f.lit = f.st === 'tell'; f.a.aura(f.lit ? d.light || '#58b8ff' : '', f.lit ? .04 : 0); } if (f.on && f.st !== 'feat') { f.on = false; if (f.air > 0) feats.calm(f); else if (!hot) f.a.aura('', 0); } // its great move is over, or something ended it
    const dx = h.p.x - f.p.x, dz = h.p.z - f.p.z, dist = Math.hypot(dx, dz) || .01, nx = dx / dist, nz = dz / dist, sees = h.st !== 'dead' && !G.calm && !G.H.buffs.ghost && Math.abs(h.p.y - f.p.y) < 2.6;
    f.p.x += f.kx * dt; f.p.z += f.kz * dt; const fr = Math.exp(-9 * dt); f.kx *= fr; f.kz *= fr;
    if (d.moves) bas.rage(f); let vx = 0, vz = 0, face = true; const m = f.m || d; // the blow it has chosen
    switch (f.st) {
      case 'idle': {
        anim(f, d.wake ? 'sleep' : 'idle', true); face = false;
        if (f.seen > 0 || (sees && dist < d.see)) { if (sees) { f.seen = 6; go(f, 'notice'); if (d.wake) { anim(f, 'wake', false, f.a.len('wake') / d.wake); f.drawn = false; f.a.flash(d.light, .6); } else anim(f, 'idle', true); f.dx = nx; f.dz = nz; audio.sfx('notice', { pan: G.pan(f.p) }); if (d.moves) audio.sfx('roarrootback', { pan: G.pan(f.p) }); /* the great ones roar as Rootback does (user, 28 Dec) */ else audio.cry(f.kind, G.pan(f.p)); G.noticed(f); } else f.seen -= dt; break; }
        if (d.wake) break; if (f.t > 3) { f.t = 0; const a = rnd(6.28); f.wx = f.home.x + Math.cos(a) * 1.6; f.wz = f.home.z + Math.sin(a) * 1.6; }
        if (f.wx !== undefined) { const wx = f.wx - f.p.x, wz = f.wz - f.p.z, wd = Math.hypot(wx, wz); if (wd > .25 && f.t < 1.8) { vx = wx / wd * 1.1; vz = wz / wd * 1.1; f.dx = wx / wd; f.dz = wz / wd; anim(f, 'run', true, .5); } }
        break; }
      case 'notice': if (d.wake && !f.drawn && f.t > d.wake * .6) { f.drawn = true; fx.dust(f.p); audio.sfx('clang', { pitch: .8, pan: G.pan(f.p) }); if (d.cracks) { G.ice.burst(f.p.x, f.p.z, d.cracks, 16); audio.sfx('slam', { pitch: 1.2, pan: G.pan(f.p) }); G.shake(.4); } } if (f.t > (d.wake || .35)) go(f, 'chase'); f.dx = nx; f.dz = nz; break;
      case 'chase': {
        if (!sees || Math.hypot(f.p.x - f.home.x, f.p.z - f.home.z) > 20) { f.seen -= dt * (G.H.buffs.ghost ? 30 : sees ? 3 : 2); if (f.seen <= 0) { go(f, 'back'); break; } } else f.seen = 6;
        if (d.crab && dist > d.reach + 1.6) follow(f, nz * f.side, -nx * f.side, dt); else if (d.turn) follow(f, nx, nz, dt); else { f.dx = nx; f.dz = nz; } const busy = list.filter(o => o !== f && (o.st === 'tell' || o.st === 'act' || o.st === 'feat')).length, ready = f.cool <= 0 && busy < (d.turns && !hot ? 1 : 2); // `turns`: one after the other, until the war cry
        if (d.moves && ready) { const n = bas.pick(f, dist, nx * f.dx + nz * f.dz); if (n !== false) { f.m = n; begin(f); break; } }
        if (d.feat && f.ab <= 0 && ready && feats.start(f, dist)) break;
        if (d.shot) { // keep a good distance
          const want = dist < 5 ? -1 : dist > d.reach ? 1 : 0; vx = nx * want - nz * f.side * .45; vz = nz * want + nx * f.side * .45; if (ready && dist < d.reach + 2 && dist > 2.5) { f.m = d.move && Math.random() < d.move.chance ? { ...d.move, x: h.p.x, z: h.p.z } : null; begin(f); break; }
        } else { const s = d.spit; if (s && ready && dist > s.from && dist < s.to && G.T > (f.spat || 0)) { f.spat = G.T + s.cool; f.m = { ...s, x: h.p.x, z: h.p.z }; begin(f); break; } const near = ready ? d.reach * .92 : 3.6; if (dist > near + .3) { vx = nx; vz = nz; } else if (!ready) { const b = dist < 2.6 ? -.7 : 0; vx = -nz * f.side * .5 + nx * b; vz = nx * f.side * .5 + nz * b; } if (ready && !d.moves && dist <= d.reach + .35) { const n = d.near; f.m = n && dist < n.dist && Math.random() < n.chance ? n : null; begin(f); break; } }
        for (const o of list) if (o !== f && o.st !== 'die') { const ex = f.p.x - o.p.x, ez = f.p.z - o.p.z, ed = Math.hypot(ex, ez) || .01, m = f.r + o.r + .5; if (ed < m) { vx += ex / ed * (m - ed) * 2; vz += ez / ed * (m - ed) * 2; } }
        const sp = d.speed * (dist > 6 ? 1.15 : 1) * (hot ? hot.speed : 1) * (f.mad ? d.mad.speed : 1); vx *= sp; vz *= sp; const mv = Math.hypot(vx, vz); if (mv > sp * 1.2) { vx *= sp * 1.2 / mv; vz *= sp * 1.2 / mv; } anim(f, mv > .3 ? 'run' : 'idle', true, Math.min(1.2, mv / 3)); break; }
      case 'tell': {
        if (d.ring && f.t <= dt) audio.sfx(d.ring, { pan: G.pan(f.p) });
        if (f.t < f.tt * .6 && !m.back) { if (d.moves) follow(f, nx, nz, dt * 1.5); else { f.dx = nx; f.dz = nz; } } const ah = m.ahead || 0, bk = m.back ? -1 : 1; if (f.tell && m.shape !== 'storm' && !m.burst) f.tell.place(f.p.x + f.dx * ah, f.p.z + f.dz * ah, f.dx * bk, f.dz * bk);
        if (f.t >= f.tt) { go(f, 'act'); anim(f, 'atk' + nameOf(f.m)); f.hitDone = !!m.gaze; f.tell = null; if (m.burst) { f.p.x = m.x - (m.own ? f.dx * .3 : 0); f.p.z = m.z - (m.own ? f.dz * .3 : 0); f.p.y = world.heightAt(m.x, m.z); } if (m.pool) { f.hitDone = true; acid.spit(f, m); } else if (m.vents) own.fire(f, m, ground()); else if (m.shape === 'storm') storm(f, m); else if (d.shot && !m.own) shoot(f); else if (m.shape === 'dash') { f.run = { x: f.p.x, z: f.p.z, y: f.p.y, s: 0 }; fx.dust(f.p); audio.sfx('bossswing', { pitch: 1.3, vol: .7, pan: G.pan(f.p) }); } else if (m.shape === 'ice') { f.hitDone = true; audio.sfx('slam', { pitch: 1.15, pan: G.pan(f.p) }); G.shake(.35); (m.thorns ? own : G.ice).run({ x: f.p.x, z: f.p.z, dx: f.dx, dz: f.dz, len: m.range, width: m.width, dmg: m.dmg, src: f }); } else if (m.wail) own.wail(f, m); else if (m.gaze) bas.look(f, m); else if (m.flames) audio.sfx('basfire', { pan: G.pan(f.p) }); else if (m.back) { audio.sfx('bastail', { pan: G.pan(f.p) }); fx.dust(V.set(f.p.x - f.dx * 5, f.p.y, f.p.z - f.dz * 5)); G.shake(.2); } else { const big = d.moves || f.kind === 'husk' || f.kind === 'brute'; audio.sfx(m.shape === 'circle' ? d.moves ? 'basslam' : 'slam' : big ? 'bossswing' /* the swing of the winter dragon (user, 29 Dec) */ : 'swipe', { pan: G.pan(f.p), pitch: big && f.kind === 'brute' ? .85 : 1 }); V.copy(f.p); V.y += .7; m.shape === 'circle' ? (fx.dust(ah ? V.set(f.p.x + f.dx * ah, f.p.y, f.p.z + f.dz * ah) : f.p), G.shake(ah ? .55 : .35), d.lava && erupt(f, d.lava)) : fx.slash(V, { x: f.dx, z: f.dz }, 'claw'); } } break; }
      case 'feat': d.moves ? bas.roar(f) : feats.step(f, dt); break;
      case 'act':
        if (m.shape === 'dash') { // along the line, until its end or something in the way
          const R = f.run, a = (h.p.x - R.x) * f.dx + (h.p.z - R.z) * f.dz, b = Math.abs((h.p.x - R.x) * -f.dz + (h.p.z - R.z) * f.dx), v = (m.range - 1) / m.act, was = (f.p.x - R.x) * f.dx + (f.p.z - R.z) * f.dz;
          if (!f.hitDone && a > -.3 && a < m.range + h.r && Math.abs(a - was - .7) < 1.1 && b < m.width / 2 + h.r * .5) { f.hitDone = true; if (G.lure) G.lure.hit(f); else G.strike(m.dmg, f); if (f.st !== 'act') break; }
          if (d.daze) { f.a.setAnim('atk', { loop: true }); if (f.t <= m.act && (R.to && Math.hypot(f.p.x - f.kx * dt - R.to[0], f.p.z - f.kz * dt - R.to[1]) > R.step * .5 || Math.abs(world.heightAt(f.p.x + f.dx * .5, f.p.z + f.dz * .5) - f.p.y) > 1.1)) { fx.dust(f.p); G.shake(.3); audio.sfx('slam', { pitch: 1.5, vol: .7, pan: G.pan(f.p) }); stagger(f, d.daze); break; } R.step = v * dt; R.to = [f.p.x + f.dx * R.step, f.p.z + f.dz * R.step]; } // it is not where it should be: run into something
          if (f.t > m.act || R.s - was > .6 || Math.abs(world.heightAt(f.p.x + f.dx * .5, f.p.z + f.dz * .5) - f.p.y) > 1.1) { go(f, 'rec'); fx.dust(f.p); break; } vx = f.dx * v; vz = f.dz * v; R.s = was + v * dt; break; }
        if (m.ridge && !f.hitDone && !f.ran && f.t > .07) { f.ran = true; G.ice.run({ x: f.p.x, z: f.p.z, dx: f.dx, dz: f.dz, len: m.range + m.ridge.len, width: m.ridge.width, dmg: m.ridge.dmg, src: f, s: m.range, last: m.range - .5 }); } // where the claw came down the ice goes on
        if (m.flames && f.t < m.act * .8) bas.blow(f, m);
        if (d.lunge) { vx = f.dx * d.lunge / d.act * .6; vz = f.dz * d.lunge / d.act * .6; }
        if ((!d.shot || m.own) && !f.hitDone && (m.ahead ? Math.hypot(dx - f.dx * m.ahead, dz - f.dz * m.ahead) : dist) < m.range + h.r && (m.shape === 'circle' || (nx * f.dx + nz * f.dz) * (m.back ? -1 : 1) > Math.cos(m.arc * Math.PI / 360 + .12))) { f.hitDone = true; if (G.lure) G.lure.hit(f); else G.strike(m.dmg * (hot ? hot.dmg : 1), f); }
        if (f.t > (m.act ?? d.act)) { if (d.second && !f.combo && dist < 4 && f.st === 'act') { f.combo = 1; begin(f, d.second); } else { f.combo = 0; go(f, 'rec'); } } break;
      case 'rec': if (f.t > .25) anim(f, f.rest ? 'stagger' : 'idle', true); if (f.t > (f.rest || (m.rec ?? d.rec) * (hot ? hot.quick : 1) * (f.mad ? d.mad.quick : 1))) { f.rest = 0; f.cool = rnd(.6, 1.5); f.side *= Math.random() < .4 ? -1 : 1; go(f, 'chase'); } face = false; break;
      case 'hurt': if (d.turn) follow(f, nx, nz, dt); if (f.t > .26) go(f, 'chase'); break;
      case 'stagger': face = false; if (f.t > f.stagger) { f.cool = .4; go(f, 'chase'); } break;
      case 'back': { const bx = f.home.x - f.p.x, bz = f.home.z - f.p.z, bd = Math.hypot(bx, bz); f.hp = Math.min(f.max, f.hp + 30 * dt); if (bd < .4 || f.t > 9) { if (f.t > 9) { f.p.x = f.home.x; f.p.z = f.home.z; } go(f, 'idle'); f.seen = 0; } else { f.dx = bx / bd; f.dz = bz / bd; vx = f.dx * d.speed; vz = f.dz * d.speed; anim(f, 'run', true); if (sees && dist < d.see * .6 && f.t > 1) { f.seen = 6; go(f, 'chase'); } } break; }
      case 'die': f.p.y = world.heightAt(f.p.x, f.p.z); if (d.moves && !f.down && f.t > .62) { f.down = true; fx.plume(f.p); audio.sfx('basslam', { pitch: .7, vol: 1.4, pan: G.pan(f.p) }); G.shake(1); } if (f.t > 1.1) { f.a.remove(); f.gone = true; } break;
    }
    f.p.x += vx * dt; f.p.z += vz * dt; world.collide(f.p, f.r); f.p.y += (world.heightAt(f.p.x, f.p.z) - f.p.y) * Math.min(1, dt * 14);
    f.a.group.position.copy(f.p); f.a.group.position.y += f.air; f.a.face(f.dx, f.dz);
  }
  function follow(f, x, z, dt) { const a = Math.atan2(f.dx, f.dz), q = Math.atan2(x, z) - a, w = Math.atan2(Math.sin(q), Math.cos(q)), m = f.d.turn * dt, b = a + Math.max(-m, Math.min(m, w)); f.dx = Math.sin(b); f.dz = Math.cos(b); }
  function begin(f, time) { const d = f.d, m = f.m || d; f.rest = 0; go(f, 'tell'); f.tt = (time || m.tell) * (f.rage > 0 ? d.feat.quick : f.mad ? d.mad.quick : 1); anim(f, 'tell' + nameOf(f.m), false, 1 / Math.max(.4, f.tt)); audio.sfx('tell', { vol: .5, pan: G.pan(f.p) }); if (m.gaze) f.tell = null; else if (m.shape === 'storm' || m.burst) f.tell = tells.circle(m.x, m.z, m.range, f.tt + (m.fly || 0), { red: !!m.pool || !!m.vents }); else if (!d.shot || m.own) f.tell = m.shape === 'ice' || m.shape === 'dash' ? tells.line(f.p.x, f.p.z, f.dx, f.dz, m.range, m.width, f.tt) : m.shape === 'circle' ? tells.circle(f.p.x + f.dx * (m.ahead || 0), f.p.z + f.dz * (m.ahead || 0), m.range, f.tt) : tells.cone(f.p.x, f.p.z, f.dx * (m.back ? -1 : 1), f.dz * (m.back ? -1 : 1), m.range, m.arc, f.tt); if (m.ridge) { f.ran = false; const a = f.tell, r = m.ridge, b = tells.line(f.p.x + f.dx * m.range, f.p.z + f.dz * m.range, f.dx, f.dz, r.len, r.width, f.tt); f.tell = { place(x, z, dx, dz) { a.place(x, z, dx, dz); b.place(x + dx * m.range, z + dz * m.range, dx, dz); }, end() { a.end(); b.end(); } }; } }

  function update(dt) {
    const h = G.H; let fight = 0; own.update(dt); ice?.update(dt); quake?.update(dt); acid?.update(dt); feats.update(dt); bas.update(dt);
    const B = G.boss; if (B?.on && !B.ownStatus) { const s = B.status ||= makeStatus(G, B, true); s.update(dt); B.k = B.now || B.extra?.length || B.waves?.length || B.st !== 'fight' ? 1 : s.k; } // the old bosses burn too
    for (let i = list.length; i--;) { const f = list[i], far = Math.abs(f.p.z - h.p.z) > 34 || Math.abs(f.p.x - h.p.x) > 34; f.a.group.visible = !far; if (far && f.st === 'idle') continue; if (f.status.on) f.status.update(dt); think(f, dt); if (f.gone) list.splice(i, 1); else if (f.st !== 'idle' && f.st !== 'die' && f.st !== 'back') fight++; }
    for (let i = shots.length; i--;) { const s = shots[i], p = s.pr.pos; s.t += dt; p.x += s.dir.x * s.sp * dt; p.z += s.dir.z * s.sp * dt; p.y += (s.y - p.y) * Math.min(1, dt * 3); let end = s.t > (s.life || 2.2) || p.y < world.heightAt(p.x, p.z) - .2;
      if (s.mine) { for (const f of G.targets()) if (!(f.air > .5) && Math.hypot(f.p.x - p.x, f.p.z - p.z) < f.r + (s.r || .35) && !(s.hit ||= new Set()).has(f)) { s.hit.add(f); f.hurt(s.dmg, s.dir.x, s.dir.z, s.o); if (!s.pierce) { end = true; break; } } }
      else if (Math.hypot(h.p.x - p.x, h.p.z - p.z) < h.r + .3) { const r = G.strike(s.dmg, s.src, s); if (r === 'perfect') { s.mine = true; s.dir.set(s.src.p.x - p.x, 0, s.src.p.z - p.z).normalize(); s.sp *= 1.7; s.t = 0; s.dmg *= 2.4; s.y = s.src.p.y + s.src.h * .5; s.o = { crit: true, poise: 30 }; } else if (r !== 'evade') end = true; }
      if (end) { s.pr.remove(); shots.splice(i, 1); } }
    world.camps.forEach((c, i) => { if (c.alive <= 0 && c.clearedAt && G.T - c.clearedAt > 150 && Math.hypot(c.x - h.p.x, c.z - h.p.z) > 40) fillCamp(c, i); });
    return fight;
  }
  const wrap = f => (f.hurt ||= (a, b, c, o) => hurt(f, a, b, c, o), f);
  // foes of the land one leaves wait where they are; camps of a new land are filled the first time
  function swap(bank) { own.clear(); ice?.clear(); quake?.clear(); acid?.clear(); feats.clear(); bas.clear(); const old = list.splice(0); for (const f of old) { f.tell?.end(); f.tell = null; if (f.d.feat) feats.calm(f); if (f.st !== 'idle' && f.st !== 'die') { go(f, 'back'); f.seen = 0; } f.a.group.visible = false; } if (bank) list.push(...bank); else { world.camps.forEach(fillCamp); list.forEach(wrap); } return old; }
  return { swap, feats, list, get quake() { return quake; }, shots, spawn, update, hurt, stagger, shot, wrap, get acid() { return acid; }, clearShots() { quake?.clear(); acid?.clear(); for (const s of shots) s.pr.remove(); shots.length = 0; }, reset() { for (const f of list) { f.tell?.end(); f.a.remove(); } list.length = 0; world.camps.forEach(fillCamp); }, removeSummons() { for (let i = list.length; i--;) if (!list[i].camp) { list[i].tell?.end(); list[i].a.remove(); list.splice(i, 1); } } };
}
