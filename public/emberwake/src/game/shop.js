// Nix and what he sells. The list is only data: a new thing is one more line in GOODS, and what it does hangs on S.own[id].
import * as THREE from 'three';
import { wareIcon } from '../sprites/wares.js';
import { ENCHANTS, createEnchants } from './enchants.js';
import { wornIn } from '../sprites/cape.js'; import { CAPES, createCapes } from './capes.js';
import { SPELLS, SLOTS, createSpells } from './spells.js';
import { WEAPONS, DISHES, ITEMS } from '../data.js';
import { createToys } from './toys.js';
import { createEyes } from './eyes.js'; import { createHarpoon } from './harpoon.js';
export const GOODS = [
  { title: 'Arrows, 8 in a bundle', list: [
    { id: 'fire', cl: 'f', name: 'Fire arrows', text: 'Burns on for 4 seconds', price: 60, pack: 8, the: 'fire arrows', bow: 1 },
    { id: 'frost', cl: 's', name: 'Frost arrows', text: 'Slows, the third one freezes', price: 60, pack: 8, the: 'frost arrows', bow: 1 },
    { id: 'thorn', cl: 'n', name: 'Thorn arrows', text: 'Nature harm that spreads', price: 60, pack: 8, the: 'thorn arrows', bow: 1 }] },
  { title: 'Weapons', list: [
    { id: 'swordV', cl: 'vi', name: 'Violet blade', text: 'Every third hit strikes twice', price: 600, the: 'the violet blade' },
    { id: 'dagger', cl: 'r', name: 'Blood dagger', text: 'Fast stabs that give back health', price: 600, the: 'the blood dagger' },
    { id: 'bowV', cl: 'vi', name: 'Violet bow', text: 'Every third hit strikes twice', price: 600, the: 'the violet bow' }] },
  { title: 'One of a kind', list: [
    { id: 'cloak', cl: '', name: 'Fog cloak', text: 'Dodge leaves a fog double behind', price: 500, the: 'the fog cloak' },
    { id: 'map', cl: '', name: "Nix's map", text: 'Shows every chest in this land', price: 150, the: 'the map' }] }];
// Tallow, the pumpkin head in the hollow stump of the Glowing Wood. `ench` sits on a weapon, `spell` is cast with a button
export const MAGIC = [
  { title: 'Spells, two at a time', list: [
    { id: 'wisps', spell: 1, cl: 'g', name: 'Wisp lights', text: 'Three lights fly at whoever is near', price: 700, the: 'wisp lights' },
    { id: 'roots', spell: 1, cl: 'n', name: 'Grasping roots', text: 'Holds everyone in a circle fast', price: 700, the: 'grasping roots' },
    { id: 'star', spell: 1, cl: 'vi', name: 'Falling star', text: 'Comes down hard on one place', price: 700, the: 'the falling star' }] },
  { title: 'Enchants for the weapon in your hand', list: [
    { id: 'witch', ench: 1, cl: 'm', name: 'Witchfire', text: 'Every fourth hit burns on', price: 500, the: 'witchfire' },
    { id: 'spark', ench: 1, cl: 'y', name: 'Storm spark', text: 'Every fifth hit leaps on', price: 500, the: 'the storm spark' }] },
  { title: 'Weapons', list: [
    { id: 'scythe', arm: 1, cl: 's', name: 'Moon scythe', text: 'Wide cuts at all in front of you', price: 800, the: 'the moon scythe' },
    { id: 'maul', arm: 1, cl: 'g', name: 'Stump maul', text: 'Slow, heavy, breaks a stand', price: 800, the: 'the stump maul' }] },
  { title: 'Arrows, 8 in a bundle', list: [
    { id: 'storm', cl: 'y', name: 'Storm arrows', text: 'Lightning leaps to two more', price: 80, pack: 8, the: 'storm arrows', bow: 1 },
    { id: 'ghost', cl: 'g', name: 'Ghost arrows', text: 'Fly through all in the way', price: 80, pack: 8, the: 'ghost arrows', bow: 1 }] },
  { title: 'Potions, 2 at a time', list: [
    { id: 'pSwift', toy: 2, cl: 'g', name: 'Swift potion', text: 'You run faster for 20 seconds', price: 60, pack: 2, the: 'the swift potion' },
    { id: 'pBig', cl: 'm', name: 'Big flask', text: 'Your flasks heal 75, not 45', price: 800, the: 'the big flask' }] },
  { title: 'To throw and to set down', list: [
    { id: 'bomb', toy: 3, cl: 'm', name: 'Pumpkin bomb', text: 'Two to throw, turquoise fire', price: 80, pack: 2, the: 'the pumpkin bombs' },
    { id: 'scare', toy: 1, cl: 'y', name: 'Scarecrow', text: 'They attack it and not you', price: 60, pack: 1, the: 'the scarecrow' },
    { id: 'wasps', toy: 2, cl: 'g', name: 'Wasps in a bottle', text: 'Two to throw, they sting all in the ring', price: 80, pack: 2, the: 'the wasps' }] },
  { title: 'One of a kind', list: [
    { id: 'crowcloak', cl: '', name: 'Crow cloak', text: 'With the scythe in hand you dodge as crows', price: 700, the: 'the crow cloak' },
    { id: 'frog', ride: 1, cl: 'g', name: 'Lantern frog', text: 'To ride, green or blue. Hops a long way', price: 1200, the: 'the lantern frog' }] }];
// The three who sell the capes, each in another land: who stands there, what they say, what they have
export const SELLERS = {
  pale: { name: 'The Pale Weigher', at: 'skyland', hello: ['Stand still. I am weighing you.', 'Lighter than you look. Good.'], again: ['Everything has a weight.', 'Put it on the scale.'], sold: ['Now we are even.', 'It weighs the same as you.'], goods: [{ title: 'Weighed and found', list: [
    { id: 'voidcape', cape: 1, cl: 's', name: 'Void cape', text: 'With the dagger, a dodge puts you further on at once', price: 900, the: 'the void cape' },
    { id: 'void', ench: 1, cl: 'vi', name: 'Void', text: 'Every fifth hit strikes twice', price: 700, the: 'the void' },
    { id: 'king', spell: 1, cl: 'y', name: "King's Law", text: 'Hold: up to 8 weapons gather. Let go: they fly', price: 1500, the: "the King's Law" },
    { id: 'counter', cl: 'vi', name: 'Counter spell', text: 'Any parry sends a shot back', price: 600, the: 'the counter spell' },
    { id: 'veil', spell: 1, cl: 's', name: 'Moon veil', text: 'Takes the next blow for you', price: 700, the: 'the moon veil' },
    { id: 'pGhost', toy: 2, cl: '', name: 'Ghost potion', text: 'Unseen for 5 seconds. Bosses still see you', price: 100, pack: 2, the: 'the ghost potion' } ] }] },
  debt: { name: 'The Debt Keeper', at: 'ash', hello: ['Everybody owes me. You only do not know it yet.', 'Do not touch the chest. It bites.'], again: ['Ah. A paying one.', 'The chest remembers you.'], sold: ['Paid. How rare.', 'Your name is off the list.'], goods: [{ title: 'Out of the chest', list: [
    { id: 'embercape', cape: 1, cl: 'y', name: 'Ember cape', text: 'With the sword, a dodge leaves a trail of fire', price: 900, the: 'the ember cape' },
    { id: 'blood', ench: 1, cl: 'm', name: 'Blood', text: 'Every fourth hit heals you a little', price: 700, the: 'the blood' },
    { id: 'venom', ench: 1, cl: 'g', name: 'Venom', text: 'Every fifth hit holds him fast', price: 600, the: 'the venom' },
    { id: 'pRage', toy: 2, cl: 'm', name: 'Rage potion', text: 'You hit harder for 20 seconds', price: 80, pack: 2, the: 'the rage potion' },
    { id: 'pStone', toy: 2, cl: 's', name: 'Stone potion', text: 'Half the damage for 15 seconds', price: 80, pack: 2, the: 'the stone potion' } ] }] },
  rime: { name: 'The Rime Broker', at: 'lake', hello: ['You are warm. That will pass.', 'I trade in cold things. They keep.'], again: ['Mind the ice.', 'Still warm, I see.'], sold: ['Keep it cold.', 'It will not melt.'], goods: [{ title: 'Kept on ice', list: [
    { id: 'ghostcape', cape: 1, cl: 's', name: 'Ghost cape', text: 'With the ghost wolf, he leaps ahead and bites', price: 900, the: 'the ghost cape' },
    { id: 'rime', ench: 1, cl: 's', name: 'Rime', text: 'Every fourth hit slows', price: 500, the: 'rime' },
    { id: 'mana', spell: 1, cl: 's', name: 'Mana shield', text: 'Blows cost energy, not health', price: 700, the: 'the mana shield' },
    { id: 'pMana', toy: 2, cl: 'g', name: 'Mana potion', text: 'Fills your energy at once', price: 60, pack: 2, the: 'the mana potion' } ] }] } };
const TALLOW = { hello: ['A candle walks into my wood. No, wait. That one is me.', 'Tallow. I sell magic, for embers. Spells, weapons, things to rub on a blade.', 'Two spells at a time, no more. Third one, your head goes like mine.'], again: ['Mind the wax.', 'Back so soon? My light has hardly burned down.', 'Look, touch, pay. In that order.'], sold: ['Ha! It likes you.', 'Warm little embers.', 'Do not point it at yourself.'] };
export const FOUND = {
  scale: { name: 'Serpent scale', text: 'A blow that would kill you leaves you standing, once until you rest.', ask: 'Take the scale' },
  lens: { name: 'Beacon lens', text: 'Your Ember wave flies twice as far and comes back to you.', ask: 'Take the lens' } };
const HELLO = ['Closer. I only bite those who owe me.', 'Embers. I take nothing else. Do not ask where it all comes from.', 'Look inside the coat. Touch nothing you cannot pay.'], AGAIN = ['Still breathing. Good for business.', 'You again. Bring embers?', 'Keep your voice down.'], SOLD = ['Never saw you.', 'No returns.', 'It was never yours. Now it is.', 'Mind the edge.'];
// two more, for the jungle and the desert. A land names them: trader: { x, z, npc, face, who: 'moss' } or who: 'sand'. Apart from the cape they sell what others sell too
{ const from = [...GOODS, ...MAGIC, ...Object.values(SELLERS).flatMap(s => s.goods)].flatMap(g => g.list), have = (...ids) => ids.map(id => from.find(g => g.id === id));
  SELLERS.moss = { name: 'The Moss Peddler', at: 'jungle', hello: ['Do not step on that. It is for sale.', 'Everything here grows. Some of it grows on me.'], again: ['The frog says you can pay.', 'Do not water the top basket. It bites.'], sold: ['Keep it damp.', 'The frog approves.'], goods: [{ title: 'Out of the baskets', list: have('roots', 'venom', 'thorn', 'wasps', 'pSwift', 'pMana') }] };
  SELLERS.sand = { name: 'The Dust Merchant', at: 'desert', hello: ['Shake your boots out first. That is my sand.', 'I sold a man his own shadow once. He was pleased.'], again: ['The wind brought you back. It brings everything back.', 'No, the carpets do not fly. People keep asking.'], sold: ['Spend it before the wind does.', 'It was heavy. Thank you.'], goods: [{ title: 'Rolled up in the carpets', list: [
    { id: 'sandcape', cape: 1, cl: 'y', name: 'Shifting Sands', text: 'With the scythe, a dodge sends small sand storms out', price: 700, the: 'the Shifting Sands' }, ...have('spark', 'fire', 'storm', 'pStone', 'pRage')] }] }; }
const pick = l => l[Math.random() * l.length | 0], ALL = [...GOODS, ...MAGIC, ...Object.values(SELLERS).flatMap(s => s.goods)].flatMap(g => g.list);
const HEAL = .015, HEALMAX = .08, HEALTIME = 3; // of her full health: each stab, and the most within these seconds
export function createShop(G) {
  const { S, H, fx, ui, audio, sprites, foes, world, scene } = G; S.own ||= {}; S.found ||= {}; const hero = sprites.hero, V = new THREE.Vector3(), save = () => G.save?.(), hearts = [], echo = []; const ench = G.enchants = createEnchants(G), spells = G.spells = createSpells(G), rope = G.harpoon = createHarpoon(G); for (const k of ['wandW', 'wandE']) if (S.own[k]) { delete S.own[k]; delete S[k]; S.embers += 800; if (S.weapon === k) S.weapon = 'sword'; } /* wands are gone: who had bought one gets the embers back */ let news = null, nix = null, nixAt = null, count = 0, ghost = null, was = '', wave = null, things = {}, T = 0;
  const worn = () => wornIn(S.own, S.cape);
  const has = g => g.spell ? spells.own(g.id) : !!S.own[g.id], need = g => has(g) && !g.pack ? 'own' : g.bow && !S.bow ? 'bow' : S.embers < g.price ? 'poor' : 'buy';
  // the sheets of what she owns are drawn a little every frame, long before they are needed
  const SHEET = { swordV: ['swordV'], bowV: ['bowV'], dagger: ['dagger'], scythe: ['scythe'], maul: ['maul'], harpoon: ['harpoon'] }, want = ks => { if (sprites.want) sprites.want(...ks); else for (const k of ks) sprites.make(k).remove(); };
  const own = Object.keys(SHEET).filter(k => S.own[k]); if (own.length) want(own.flatMap(k => SHEET[k])); if (Object.keys(S.own).some(k => k === 'frost' || k === 'thorn')) want(['ice', 'vines']);
  const look = id => id === 'sword' && S.own.swordV ? 'swordV' : id === 'bow' && S.own.bowV ? 'bowV' : id, set0 = hero.setWeapon; hero.setWeapon = id => set0(look(id));
  // the pumpkin man sits in the Glowing Wood, or wherever a trader has `who: 'pumpkin'`
  const pumpkin = sp => !!sp.trader && (sp.trader.who ? sp.trader.who === 'pumpkin' : G.region === 'grove'), onto = w => (WEAPONS[w]?.name || w).toLowerCase();
  // what one can do with a thing of his that is already hers
  const use = g => g.spell ? spells.on(g.id) ? { tag: 'Ready', text: 'Put it away', fn: () => spells.toggle(g.id) } : { tag: 'Yours', text: S.spells.on.length >= SLOTS ? `Take it, ${spells.name(S.spells.on[0]).toLowerCase()} goes` : 'Make it ready', fn: () => spells.toggle(g.id) }
    : g.ench ? ench.of(S.weapon) === g.id ? { tag: 'On it', text: `Take it off the ${onto(S.weapon)}`, fn: () => ench.put('') } : { tag: 'Yours', text: `Put it on the ${onto(S.weapon)}`, fn: () => ench.put(g.id) }
    : g.arm ? S.weapon === g.id ? { tag: 'In hand', text: 'In your hand', off: 1 } : { tag: 'Yours', text: 'Take it in hand', fn: () => G.on.weapon(g.id) } : g.ride ? G.ride.use(g.id) : CAPES[g.id] ? worn() === CAPES[g.id] ? { tag: 'Worn', text: 'On your shoulders', off: 1 } : { tag: 'Yours', text: 'Put it on', fn: () => { S.cape = g.id; } } : null;
  // things that belong together: worn at once they light up her eyes
  const EYES = { void: { e: 1, c: ['#0a7c9c', '#20c8e8', '#60ecff', '#a0f8ff', '#d8ffff', '#ffffff'] }, ember: { e: 1, c: ['#c83808', '#ff6a10', '#ff9a30', '#ffc060', '#ffe4a0', '#ffffff'] }, sands: { e: 1, c: ['#a05c10', '#e09830', '#ffc458', '#ffdc90', '#fff0c8', '#ffffff'] }, ghost: { e: 1, c: ['#5c94b8', '#b8ecff', '#d4f6ff', '#e8fcff', '#ffffff', '#ffffff'] } }, capes = createCapes(G);
  const SETS = [{ weapon: 'scythe', worn: 'crow', eyes: { e: 1, c: ['#5a18c8', '#8a34ff', '#b060ff', '#cc8cff', '#e4c0ff', '#ffffff'] } }]; const eyes = () => S.eyesOn === false || S.cloakOn === false ? null : SETS.find(s => s.weapon === S.weapon && worn() === s.worn)?.eyes || (capes.match(worn()) ? EYES[worn()] : null), blaze = createEyes(G);
  const toys = createToys(G, () => ghost); if (toys.any) want(['scare']); if (S.own.crowcloak) want(['crow']); const crows = []; let pale = false;
  const left = g => !g.pack ? null : g.bow ? G.arrows?.left(g.id) || 0 : toys.left(g.id); // how many of a thing that is bought by the pack she still has
  // first the hello, then the hunt he asks for, if there is one here; after that the goods
  const meet = (who, name, met, hello, go) => { const hunt = G.hunts?.say(who) || [], l = [...(S.f[met] ? [] : hello), ...hunt]; if (!l.length) return go(); ui.talk(who, name, l, () => { S.f[met] = 1; if (hunt.length) G.hunts.take(); setTimeout(go, 0); }); };
  // the Shifting Sands: the numbers of the crows, but she stays to be seen. One whirl stays where she was, and they go for it; five run ahead of her over the ground
  const grains = (p, n, h = 1.4) => { for (let i = 0; i < n; i++) fx.bit({ x: p.x + fx.rnd(-.4, .4), y: p.y + fx.rnd(.05, h), z: p.z + fx.rnd(-.2, .3), vx: fx.rnd(-2, 2), vy: fx.rnd(.2, 1.6), vz: fx.rnd(-1, 1), life: fx.rnd(.25, .6), size: fx.rnd(.05, .14), c: fx.c3(['#a8622a', '#e0b06c', '#ffe6b0'][i % 3]), cells: [4], drag: 2 }); }, whirl = (p, scale) => { const c = sprites.make('twister'); c.scale = scale; c.setAnim('idle', { loop: true }); c.group.position.copy(p); return c; };
  function whirls() { fx.dust(H.p); grains(H.p, 14); for (let i = 0; i < 5; i++) { const a = Math.atan2(H.rx, H.rz) + (i - 2) * .28; crows.push({ c: whirl(H.p, .62 + i % 3 * .1), t: 0, x: Math.sin(a) * (8 + i % 3), z: Math.cos(a) * (8 + i % 3), y: 0, sand: 1 }); } if (ghost) return; ghost = { a: whirl(H.p, .95), t: 2.4, puff: 0, sand: 1 }; G.lure = { p: H.p.clone(), r: .35, st: 'free', hit() { if (ghost) ghost.t = Math.min(ghost.t, .05); } }; }
  // what she has gathered and cooked, under the weapons: the things for the pan are only shown, a dish goes to the flask button
  const bagged = () => { const list = [...Object.keys(ITEMS).filter(k => S.bag[k] > 0).map(id => ({ id, icon: id, name: ITEMS[id].name + ', ' + S.bag[id], fn() {} })), ...Object.keys(S.food).filter(k => S.food[k] > 0).map(id => ({ id, icon: id, name: (DISHES[id]?.name || 'Mushy stew') + ', ' + S.food[id], on: S.slot === id, fn: () => { S.slot = id; audio.sfx('ui'); } }))]; return list.length ? [{ title: 'In your bag', list }] : []; };
  const api = { /* the blink and the crows are heard only with the weapon of the set */ get dodgeSound() { const w = worn(); return (w === 'void' || w === 'crow' || w === 'sands') && capes.match(w) ? 'cape' + w : 'dodge'; }, GOODS, MAGIC, SELLERS, FOUND, toys, look, need, use, enchants: ench, spells, swing: (s, k) => s.magic === 'rope' ? rope.swing(s, k) : ench.swing(s, k),
    // everything she can choose: weapons, what is on the one in her hand, and two spells
    // whom she rides
    rides: () => ({ title: 'To ride', parts: () => [{ title: 'Tap one to take it along', list: G.ride.list() }], done: save }),
    // what the flask button uses
    pocket: () => ({ title: 'In your pocket', parts: () => [{ title: 'Tap one to take it', list: [{ id: 'flask', icon: 'flask', name: 'Flask, ' + S.flask }, ...Object.keys(S.food).filter(k => S.food[k] > 0).map(id => ({ id, icon: id, name: (DISHES[id]?.name || 'Mushy stew') + ', ' + S.food[id] })), ...toys.list().map(id => ({ id, icon: 'w:' + id, name: ALL.find(g => g.id === id).name + ', ' + toys.left(id) }))].map(t => ({ ...t, on: S.slot === t.id, fn: () => { S.slot = t.id; } })) }], done: save }),
    gear: () => ({ title: 'Weapons and magic', parts: () => [
      { title: 'In your hand', list: api.weapons().map(id => ({ id, icon: S.own[id + 'V'] ? 'w:' + id + 'V' : ['sword', 'spear', 'bow'].includes(id) ? id : 'w:' + id, name: S.own[id + 'V'] ? id === 'sword' ? 'Violet blade' : 'Violet bow' : WEAPONS[id].name, on: S.weapon === id, mark: ench.of(id) && 'w:' + ench.of(id), fn: () => G.on.weapon(id) })) },
      ...(Object.keys(ENCHANTS).some(k => S.own[k]) ? [{ title: 'On the ' + onto(S.weapon), list: Object.keys(ENCHANTS).filter(k => S.own[k]).map(id => ({ id, icon: 'w:' + id, name: ENCHANTS[id].name, on: ench.of(S.weapon) === id, fn: () => ench.put(ench.of(S.weapon) === id ? '' : id) })) }] : []),
      ...(spells.list.length ? [{ title: `Spells, ${S.spells.on.length} of ${SLOTS} ready`, list: spells.list.map(id => ({ id, icon: spells.icon(id), name: spells.name(id), on: spells.on(id), fn: () => spells.toggle(id) })) }] : []),
      ...(Object.keys(CAPES).filter(k => S.own[k]).length > 1 ? [{ title: 'On your shoulders', list: Object.keys(CAPES).filter(k => S.own[k]).map(id => ({ id, icon: 'w:' + id, name: ALL.find(g => g.id === id).name, on: worn() === CAPES[id], fn: () => { S.cape = id; audio.sfx('ui'); } })) }] : []),
      ...(G.ride.list().length > 1 ? [{ title: 'To ride', list: G.ride.list().map(t => ({ ...t, fn: () => { t.fn(); audio.sfx('ui'); } })) }] : []),
      ...bagged()], done: save }),
    buy(id) { const g = ALL.find(g => g.id === id); if (!g || need(g) !== 'buy') { audio.sfx('deny'); return false; } S.embers -= g.price; if (g.spell) spells.learn(id); else S.own[id] = 1; if (g.ench) ench.put(id); if (g.arm || g.spell || g.ench) news = g; if (id === 'dagger' || g.arm) S[id] = true; if (id === 'bowV') S.bow = true; if (SHEET[id]) want(SHEET[id]); if (g.bow) { G.arrows?.add(id, g.pack); S.arrow = id; want(['ice', 'vines']); } if (g.toy) { toys.add(id, g.pack); S.slot = id; want(['scare']); if (!S.f.toy) { S.f.toy = 1; ui.toast(G.mobile ? 'Hold the flask button to change what is in it' : 'It is in your pocket, with the flask', 'w:' + id); } } if (CAPES[id]) S.cape = id; if (id === 'crowcloak') want(['crow']); if (g.ride) { if (!S.hare) { S.hare = true; S.f.stoneOnly = 1; } S.ride = id; G.saddle(); } audio.sfx('buy'); fx.ember(H.p); save(); return true; },
    open() { const m = SELLERS[world.spots?.trader?.who]; if (m) return api.openSeller(world.spots.trader.who, m); if (pumpkin(world.spots || {})) return api.openMagic(); const go = () => ui.shop({ title: "Nix's wares", goods: GOODS, state: need, left, embers: () => S.embers, say: pick(AGAIN), sold: () => pick(SOLD), buy: api.buy, done() { nix?.setAnim('idle', { loop: true }); save(); } }); nix?.setAnim('talk', { loop: true }); audio.sfx('ui'); meet('dealer', 'Nix', 'nix', HELLO, go); },
    openSeller(who, m) { const go = () => { nix?.setAnim('talk', { loop: true }); ui.shop({ who, title: m.name, goods: m.goods, state: need, left, use, ...(m.goods[0].list.some(g => g.spell) ? { slots: () => [0, 1].map(i => S.spells.on[i] ? spells.icon(S.spells.on[i]) : '') } : {}), embers: () => S.embers, say: pick(m.again), sold: () => pick(m.sold), buy: api.buy, done() { nix?.setAnim('idle', { loop: true }); news = null; save(); } }); };
      nix?.setAnim('talk', { loop: true }); audio.sfx('ui'); meet(who, m.name, 'met_' + who, m.hello, go); },
    openMagic() { const done = () => { nix?.setAnim('idle', { loop: true }); save(); if (news && !S.f.gear) { S.f.gear = 1; ui.toast(G.mobile ? 'Hold the weapon button to choose' : 'V to choose weapons and magic'); } news = null; }, go = () => { nix?.setAnim('talk', { loop: true }); /* he speaks once, as the shop opens: the line that is written there */ const i = Math.random() * 3 | 0; audio.sfx('tallow' + i); ui.shop({ who: 'pumpkin', title: "Tallow's magic", goods: MAGIC, state: need, left, use, slots: () => [0, 1].map(i => S.spells.on[i] ? spells.icon(S.spells.on[i]) : ''), embers: () => S.embers, say: TALLOW.sold[i], sold: () => pick(TALLOW.sold), buy: api.buy, done }); };
      nix?.setAnim('talk', { loop: true }); audio.sfx('ui'); meet('pumpkin', 'Tallow', 'tallow', TALLOW.hello, go); },
    take(id) { S.found[id] = 1; things[id]?.removeFromParent(); audio.sfx('treasure'); fx.ember(H.p); ui.found({ id, ...FOUND[id] }); save(); },
    // for the game's list of things to do: spots.trader {x, z, npc?}, spots.scale, spots.lens
    spots(sp, add) { rope.spots(add); if (sp.trader && !G.fight) add(sp.trader, 2.6, 'Trade', api.open, .6); for (const id in FOUND) if (sp[id] && !S.found[id]) add(sp[id], 2, FOUND[id].ask, () => api.take(id), .4); },
    weapons: () => ['sword', S.spear && 'spear', S.bow && 'bow', S.dagger && 'dagger', ...['scythe', 'maul', 'harpoon'].filter(k => S.own[k] && S[k])].filter(Boolean),
    hud: () => ({ weapons: api.weapons(), spells: spells.hud(), pocket: api.pocket, rides: G.ride.list().length > 1 ? api.rides : null, press: spells.press, lift: spells.release, gear: (S.own.harpoon || ALL.some(g => (g.spell || g.ench || g.arm || g.ride || CAPES[g.id] || MAGIC.some(p => p.list.includes(g))) && !g.bow && has(g))) && api.gear, dagger: !!S.dagger, violet: [S.own.swordV && 'sword', S.own.bowV && 'bow'].filter(Boolean), arrow: S.weapon === 'bow' && G.arrows?.any ? S.arrow || 'plain' : '', arrowN: S.arrow ? G.arrows?.left(S.arrow) : '' }),
    chests: (all, opened) => S.own.map ? all.filter((c, i) => !c.secret && !opened.includes(i)) : [],
    // a blow of hers has landed (melee or arrow): the violet echo and the dagger's gift
    onHit(f, dmg, dx, dz) { ench.onHit(f, dx, dz); const violet = S.weapon === 'sword' ? S.own.swordV : S.weapon === 'bow' && S.own.bowV;
      if (violet && ++count >= 3) { count = 0; echo.push({ t: .13, f, dmg, dx, dz }); }
      if (S.weapon === 'dagger' && f.st !== 'die') { while (hearts.length && T - hearts[0].t > HEALTIME) hearts.shift(); const max = S.maxHp, room = max * HEALMAX - hearts.reduce((a, h) => a + h.n, 0), n = Math.min(max * HEAL, room, max - H.hp); fx.drops(V.set(f.p.x, f.p.y + f.h * .5, f.p.z), { x: H.p.x, y: H.p.y + 1, z: H.p.z }, n > 0 ? 5 : 2); if (n > .01) { H.hp += n; hearts.push({ t: T, n }); } } },
    // true: the scale takes the blow. She is left with a tenth of her health
    onDeath() { if (!S.found.scale || S.scaleUsed) return false; S.scaleUsed = 1; H.hp = Math.max(1, Math.round(S.maxHp * .1)); H.inv = 1.6; fx.land('frost', H.p, 2); ui.banner('The scale holds', 'Rest to mend it'); audio.sfx('perfect'); G.slow?.(.35, .5); save(); return true; },
    onRest() { S.scaleUsed = 0; spells.onRest(); },
    // the cloak: for a moment they go for the fog and not for her. foes.js reads G.lure in place of G.H
    onDodge() { const on = worn(); if (['void', 'ember', 'ghost'].includes(on)) { if (capes.match(on)) capes.dodge(on); return; } const dark = on === 'crow' && S.weapon === 'scythe'; if (dark) { hero.alpha = 0; fx.crows(H.p, 14); for (let i = 0; i < 5; i++) { const c = sprites.make('crow'), a = Math.atan2(H.rx, H.rz) + (i - 2) * .28; c.scale = 1.25; c.setAnim('run', { loop: true }); c.face(Math.sin(a), Math.cos(a)); c.group.position.copy(H.p); crows.push({ c, t: 0, x: Math.sin(a) * (8 + i % 3), z: Math.cos(a) * (8 + i % 3), y: .5 + i % 3 * .35 }); } }
      if (on === 'sands') { if (S.weapon === 'scythe') whirls(); return; } if (!dark && !S.own.cloak || ghost) return; if (dark) { const a = sprites.make(look('sword')); a.group.position.copy(H.p); a.face(H.dx, H.dz); a.setAnim('idle', { loop: true }); a.aura('#0b0d18', .8); ghost = { a, t: 2.4, puff: 0, dark }; G.lure = { p: H.p.clone(), r: .35, st: 'free', hit() { if (ghost) ghost.t = Math.min(ghost.t, .05); } }; return; } fx.fog(H.p, 16); const a = sprites.make(look('sword')); a.group.position.copy(H.p); a.face(H.dx, H.dz); a.setAnim('idle', { loop: true }); a.alpha = .5; ghost = { a, t: 1.8, puff: 0 }; G.lure = { p: H.p.clone(), r: .35, st: 'free', hit() { if (ghost) ghost.t = Math.min(ghost.t, .05); } }; },
    onWave(s) { if (S.found.lens) { wave = { s, back: false }; s.life = 9; } return s; },
    // sets up Nix and the things that lie about in the land she is in
    place(sp) { if (nixAt === sp) return; nixAt = sp; spells.clear(); toys.clear(); capes.clear(); nix?.remove(); nix = null; for (const k in things) { things[k].removeFromParent(); delete things[k]; } },
    update(dt, sp = world.spots || {}) { T += dt; api.place(sp); sprites.wear(S.cloakOn === false ? '' : worn(), !!S.own.hood && S.hoodOn !== false); { set0(look(S.weapon)); const e = eyes(); ench.paint(look, e); blaze.update(dt, e); } ench.update(dt); rope.update(dt); spells.update(dt); fx.hand = S.weapon === 'dagger' ? 'dagger' : S.weapon === 'sword' && S.own.swordV ? 'violet' : '';
      const near = q => Math.hypot(q.x - H.p.x, q.z - H.p.z); if (sp.trader && near(sp.trader) < 26 && !nix) { const kind = SELLERS[sp.trader.who] ? sp.trader.who : pumpkin(sp) ? 'pumpkin' : 'dealer'; if (SELLERS[kind]) sprites.pre(kind); else want([kind]); if (!sprites.want || sprites.ready(kind)) { const q = sp.trader.npc || sp.trader; nix = sprites.make(kind); if (kind === 'pumpkin') nix.scale = 1.42; /* the stump is built for this size */ if (SELLERS[kind]) nix.scale = kind === 'moss' || kind === 'sand' ? .95 : 1.15; nix.group.position.set(q.x, world.heightAt(q.x, q.z), q.z); nix.setAnim('idle', { loop: true }); nix.glow = .3; nix.p = q; } } if (nix?.waiting) sprites.pre(sp.trader.who); if (nix) { const c = sp.trader?.face || { x: 0, z: 1 }, x = H.p.x - nix.p.x, z = H.p.z - nix.p.z, l = Math.hypot(x, z) || 1; nix.face(c.x + x / l * .8, c.z + z / l * .8); } // out of his stall, and a little towards her
      for (const id in FOUND) if (sp[id] && !S.found[id]) { if (!things[id]) { const t = new THREE.CanvasTexture(wareIcon(id)); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; const m = things[id] = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: .4 })); m.scale.setScalar(1); scene.add(m); } things[id].position.set(sp[id].x, (sp[id].y ?? world.heightAt(sp[id].x, sp[id].z)) + .75 + Math.sin(T * 2.4) * .08, sp[id].z); things[id].visible = near(sp[id]) < 26; }
      if (H.st === 'dodge' && was !== 'dodge') api.onDodge(); was = H.st; if (H.st !== 'dodge' && !hero.alpha) { hero.alpha = 1; fx.crows(H.p, 8); } if (H.buffs.ghost && hero.alpha) { hero.alpha = .4; pale = true; } else if (pale) { pale = false; hero.alpha = 1; } toys.update(dt); capes.update(dt); if (worn() === 'sands') sprites.pre('twister');
      for (let i = crows.length; i--;) { const o = crows[i], p = o.c.group.position; o.t += dt; p.x += o.x * dt; p.z += o.z * dt; if (o.sand) { p.y = world.heightAt(p.x, p.z); if (Math.random() < dt * 14) grains(p, 1, .5); } else p.y += (o.y + o.t * 2.6) * dt; for (const f of G.targets()) if (!(o.hit ||= new Set()).has(f) && !(f.air > .5) && Math.hypot(f.p.x - p.x, f.p.z - p.z) < f.r + .5) { o.hit.add(f); const l = Math.hypot(o.x, o.z); f.hurt(8, o.x / l, o.z / l, { knock: .5, poise: 6, skill: true }); o.sand ? grains(p, 5) : fx.crows(p, 3); } o.c.alpha = Math.min(1, (1.1 - o.t) * 2.4); if (o.t > 1.1) { o.c.remove(); crows.splice(i, 1); } }
      if (ghost) { ghost.t -= dt; if ((ghost.puff -= dt) < 0) { ghost.puff = .12; if (ghost.sand) grains(ghost.a.group.position, 1, .6); else if (ghost.dark) fx.crows(ghost.a.group.position, 1); else { ghost.a.flash('#bcd2f0', .75); fx.fog(ghost.a.group.position, 1); } } if (ghost.t <= 0) { ghost.sand ? grains(ghost.a.group.position, 12) : fx[ghost.dark ? 'crows' : 'fog'](ghost.a.group.position, 12); ghost.a.remove(); ghost = null; G.lure = toys.lure; } }
      for (let i = echo.length; i--;) { const e = echo[i]; if ((e.t -= dt) > 0) continue; echo.splice(i, 1); if (e.f.st === 'die' || e.f.gone) continue; fx.violet(V.set(e.f.p.x, e.f.p.y + e.f.h * .5, e.f.p.z), { x: e.dx || 0, z: e.dz || 1 }); e.f.hurt(e.dmg, e.dx, e.dz, { knock: .6, poise: 6 }); audio.sfx('sword1', { pitch: 1.4 }); }
      if (wave) { const s = wave.s, p = s.pr.pos; if (!foes.shots.includes(s)) wave = null; else if (!wave.back && s.t > 1.4) { wave.back = true; s.hit?.clear(); } if (wave) { const g = world.heightAt(p.x, p.z), g2 = world.heightAt(p.x + s.dir.x * .7, p.z + s.dir.z * .7); if (!wave.back && g2 > g + .9) { wave.back = true; s.hit?.clear(); } s.y = g + .8; p.y = Math.max(p.y, g + .4, wave.back ? g2 + .4 : -99); } /* follows the ground, and turns at a wall */ if (wave?.back) { const x = H.p.x - p.x, z = H.p.z - p.z, l = Math.hypot(x, z) || 1; s.dir.set(x / l, 0, z / l); s.y = H.p.y + .8; if (l < .9 || s.t > 5) { s.life = 0; H.en = Math.min(100, H.en + 4); wave = null; } } }
    } };
  const shot = foes.shot; foes.shot = s => shot(s.mine && s.pierce && s.pr.kind === 'cinder' ? api.onWave(s) : s); return api;
}
