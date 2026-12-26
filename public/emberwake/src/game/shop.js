// Nix and what he sells. The list is only data: a new thing is one more line in GOODS, and what it does hangs on S.own[id].
import * as THREE from 'three';
import { wareIcon } from '../sprites/wares.js';
export const GOODS = [
  { title: '8 of each, full again when you rest', list: [
    { id: 'fire', cl: 'f', name: 'Fire arrows', text: 'Burns on for 4 seconds', price: 300, the: 'fire arrows', bow: 1 },
    { id: 'frost', cl: 's', name: 'Frost arrows', text: 'Slows, the third one freezes', price: 300, the: 'frost arrows', bow: 1 },
    { id: 'thorn', cl: 'n', name: 'Thorn arrows', text: 'Nature harm that spreads', price: 300, the: 'thorn arrows', bow: 1 }] },
  { title: 'Weapons', list: [
    { id: 'swordV', cl: 'vi', name: 'Violet blade', text: 'Every third hit strikes twice', price: 600, the: 'the violet blade' },
    { id: 'dagger', cl: 'r', name: 'Blood dagger', text: 'Fast stabs that give back health', price: 600, the: 'the blood dagger' },
    { id: 'bowV', cl: 'vi', name: 'Violet bow', text: 'Every third hit strikes twice', price: 600, the: 'the violet bow' }] },
  { title: 'One of a kind', list: [
    { id: 'cloak', cl: '', name: 'Fog cloak', text: 'Dodge leaves a fog double behind', price: 500, the: 'the fog cloak' },
    { id: 'map', cl: '', name: "Nix's map", text: 'Shows every chest in this land', price: 150, the: 'the map' }] }];
export const FOUND = {
  scale: { name: 'Serpent scale', text: 'A blow that would kill you leaves you standing, once until you rest.', ask: 'Take the scale' },
  lens: { name: 'Beacon lens', text: 'Your Ember wave flies twice as far and comes back to you.', ask: 'Take the lens' } };
const HELLO = ['Closer. I only bite those who owe me.', 'Embers. I take nothing else. Do not ask where it all comes from.', 'Look inside the coat. Touch nothing you cannot pay.'], AGAIN = ['Still breathing. Good for business.', 'You again. Bring embers?', 'Keep your voice down.'], SOLD = ['Never saw you.', 'No returns.', 'It was never yours. Now it is.', 'Mind the edge.'];
const pick = l => l[Math.random() * l.length | 0], ALL = GOODS.flatMap(g => g.list);
const HEAL = .015, HEALMAX = .08, HEALTIME = 3; // of her full health: each stab, and the most within these seconds
export function createShop(G) {
  const { S, H, fx, ui, audio, sprites, foes, world, scene } = G; S.own ||= {}; S.found ||= {}; const hero = sprites.hero, V = new THREE.Vector3(), save = () => G.save?.(), hearts = [], echo = []; let nix = null, nixAt = null, count = 0, ghost = null, was = '', wave = null, things = {}, T = 0;
  const need = g => S.own[g.id] ? 'own' : g.bow && !S.bow ? 'bow' : S.embers < g.price ? 'poor' : 'buy';
  // the sheets of what she owns are drawn a little every frame, long before they are needed
  const SHEET = { swordV: ['swordV'], bowV: ['bowV'], dagger: ['dagger'] }, want = ks => { if (sprites.want) sprites.want(...ks); else for (const k of ks) sprites.make(k).remove(); };
  const own = Object.keys(SHEET).filter(k => S.own[k]); if (own.length) want(own.flatMap(k => SHEET[k])); if (Object.keys(S.own).some(k => k === 'frost' || k === 'thorn')) want(['ice', 'vines']);
  const look = id => id === 'sword' && S.own.swordV ? 'swordV' : id === 'bow' && S.own.bowV ? 'bowV' : id, set0 = hero.setWeapon; hero.setWeapon = id => set0(look(id));
  const api = { GOODS, FOUND, look, need,
    buy(id) { const g = ALL.find(g => g.id === id); if (!g || need(g) !== 'buy') { audio.sfx('deny'); return false; } S.embers -= g.price; S.own[id] = 1; if (id === 'dagger') S.dagger = true; if (id === 'bowV') S.bow = true; if (SHEET[id]) want(SHEET[id]); if (g.bow) { G.arrows?.fill(id); S.arrow = id; want(['ice', 'vines']); } audio.sfx('treasure'); fx.ember(H.p); save(); return true; },
    open() { const go = () => ui.shop({ title: "Nix's wares", goods: GOODS, state: need, embers: () => S.embers, say: pick(AGAIN), sold: () => pick(SOLD), buy: api.buy, done() { nix?.setAnim('idle', { loop: true }); save(); } }); nix?.setAnim('talk', { loop: true }); audio.sfx('ui'); if (S.f.nix) return go(); ui.talk('dealer', 'Nix', HELLO, () => { S.f.nix = 1; setTimeout(go, 0); }); },
    take(id) { S.found[id] = 1; things[id]?.removeFromParent(); audio.sfx('treasure'); fx.ember(H.p); ui.found({ id, ...FOUND[id] }); save(); },
    // for the game's list of things to do: spots.trader {x, z, npc?}, spots.scale, spots.lens
    spots(sp, add) { if (sp.trader && !G.fight) add(sp.trader, 2.6, 'Trade', api.open, .6); for (const id in FOUND) if (sp[id] && !S.found[id]) add(sp[id], 2, FOUND[id].ask, () => api.take(id), .4); },
    weapons: () => ['sword', S.spear && 'spear', S.bow && 'bow', S.dagger && 'dagger'].filter(Boolean),
    hud: () => ({ dagger: !!S.dagger, violet: [S.own.swordV && 'sword', S.own.bowV && 'bow'].filter(Boolean), arrow: S.weapon === 'bow' && G.arrows?.any ? S.arrow || 'plain' : '', arrowN: S.arrow ? G.arrows?.left(S.arrow) : '' }),
    chests: (all, opened) => S.own.map ? all.filter((c, i) => !opened.includes(i)) : [],
    // a blow of hers has landed (melee or arrow): the violet echo and the dagger's gift
    onHit(f, dmg, dx, dz) { const violet = S.weapon === 'sword' ? S.own.swordV : S.weapon === 'bow' && S.own.bowV;
      if (violet && ++count >= 3) { count = 0; echo.push({ t: .13, f, dmg, dx, dz }); }
      if (S.weapon === 'dagger' && f.st !== 'die') { while (hearts.length && T - hearts[0].t > HEALTIME) hearts.shift(); const max = S.maxHp, room = max * HEALMAX - hearts.reduce((a, h) => a + h.n, 0), n = Math.min(max * HEAL, room, max - H.hp); fx.drops(V.set(f.p.x, f.p.y + f.h * .5, f.p.z), { x: H.p.x, y: H.p.y + 1, z: H.p.z }, n > 0 ? 5 : 2); if (n > .01) { H.hp += n; hearts.push({ t: T, n }); } } },
    // true: the scale takes the blow. She is left with a tenth of her health
    onDeath() { if (!S.found.scale || S.scaleUsed) return false; S.scaleUsed = 1; H.hp = Math.max(1, Math.round(S.maxHp * .1)); H.inv = 1.6; fx.land('frost', H.p, 2); ui.banner('The scale holds', 'Rest to mend it'); audio.sfx('perfect'); G.slow?.(.35, .5); save(); return true; },
    onRest() { S.scaleUsed = 0; G.arrows?.onRest(); },
    // the cloak: for a moment they go for the fog and not for her. foes.js reads G.lure in place of G.H
    onDodge() { if (!S.own.cloak || ghost) return; fx.fog(H.p, 16); const a = sprites.make(look('sword')); a.group.position.copy(H.p); a.face(H.dx, H.dz); a.setAnim('idle', { loop: true }); a.alpha = .5; ghost = { a, t: 1.8, puff: 0 }; G.lure = { p: H.p.clone(), r: .35, st: 'free', hit() { if (ghost) ghost.t = Math.min(ghost.t, .05); } }; },
    onWave(s) { if (S.found.lens) { wave = { s, back: false }; s.life = 9; } return s; },
    // sets up Nix and the things that lie about in the land she is in
    place(sp) { if (nixAt === sp) return; nixAt = sp; nix?.remove(); nix = null; for (const k in things) { things[k].removeFromParent(); delete things[k]; } },
    update(dt, sp = world.spots || {}) { T += dt; api.place(sp); set0(look(S.weapon)); fx.hand = S.weapon === 'dagger' ? 'dagger' : S.weapon === 'sword' && S.own.swordV ? 'violet' : '';
      const near = q => Math.hypot(q.x - H.p.x, q.z - H.p.z); if (sp.trader && near(sp.trader) < 26 && !nix) { want(['dealer']); if (!sprites.want || sprites.ready('dealer')) { const q = sp.trader.npc || sp.trader; nix = sprites.make('dealer'); nix.group.position.set(q.x, world.heightAt(q.x, q.z), q.z); nix.setAnim('idle', { loop: true }); nix.glow = .3; nix.p = q; } } if (nix) { const c = sp.trader?.face || { x: 0, z: 1 }, x = H.p.x - nix.p.x, z = H.p.z - nix.p.z, l = Math.hypot(x, z) || 1; nix.face(c.x + x / l * .8, c.z + z / l * .8); } // out of his stall, and a little towards her
      for (const id in FOUND) if (sp[id] && !S.found[id]) { if (!things[id]) { const t = new THREE.CanvasTexture(wareIcon(id)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; const m = things[id] = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: .4 })); m.scale.setScalar(1); scene.add(m); } things[id].position.set(sp[id].x, (sp[id].y ?? world.heightAt(sp[id].x, sp[id].z)) + .75 + Math.sin(T * 2.4) * .08, sp[id].z); things[id].visible = near(sp[id]) < 26; }
      if (H.st === 'dodge' && was !== 'dodge') api.onDodge(); was = H.st;
      if (ghost) { ghost.t -= dt; if ((ghost.puff -= dt) < 0) { ghost.puff = .12; ghost.a.flash('#bcd2f0', .75); fx.fog(G.lure.p, 1); } if (ghost.t <= 0) { fx.fog(G.lure.p, 12); ghost.a.remove(); ghost = null; G.lure = null; } }
      for (let i = echo.length; i--;) { const e = echo[i]; if ((e.t -= dt) > 0) continue; echo.splice(i, 1); if (e.f.st === 'die' || e.f.gone) continue; fx.violet(V.set(e.f.p.x, e.f.p.y + e.f.h * .5, e.f.p.z), { x: e.dx || 0, z: e.dz || 1 }); e.f.hurt(e.dmg, e.dx, e.dz, { knock: .6, poise: 6 }); audio.sfx('sword1', { pitch: 1.4 }); }
      if (wave) { const s = wave.s, p = s.pr.pos; if (!foes.shots.includes(s)) wave = null; else if (!wave.back && s.t > 1.4) { wave.back = true; s.hit?.clear(); } if (wave) { const g = world.heightAt(p.x, p.z), g2 = world.heightAt(p.x + s.dir.x * .7, p.z + s.dir.z * .7); if (!wave.back && g2 > g + .9) { wave.back = true; s.hit?.clear(); } s.y = g + .8; p.y = Math.max(p.y, g + .4, wave.back ? g2 + .4 : -99); } /* follows the ground, and turns at a wall */ if (wave?.back) { const x = H.p.x - p.x, z = H.p.z - p.z, l = Math.hypot(x, z) || 1; s.dir.set(x / l, 0, z / l); s.y = H.p.y + .8; if (l < .9 || s.t > 5) { s.life = 0; H.en = Math.min(100, H.en + 4); wave = null; } } }
    } };
  const shot = foes.shot; foes.shot = s => shot(s.mine && s.pierce && s.pr.kind === 'cinder' ? api.onWave(s) : s); return api;
}
