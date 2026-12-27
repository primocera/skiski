// Night trade at Hobb's, in the first land (never on the giant): once he trades with her she can wait there for the night, and then the three witches and the two ghosts come one at a time and want something that mobs have dropped. She may sell, ask for more (up to what they are ready to pay; they say when it is their last word, and once past that they go), or say no.
// createHaggle({ S, G, H, ui, sprites, audio, save }): enter(land), spots(add), update(dt), called by village.js; fell(foe), called by foes.js when one dies. S.loot counts what she has
import { still } from '../sprites/raster.js'; import * as W from '../sprites/witches.js';
// what mobs leave behind for them: price, chance, whose it is
export const LOOT = {
  tooth: { name: 'Imp tooth', price: 8, chance: .3, of: ['imp'] }, light: { name: 'Dead light', price: 14, chance: .3, of: ['husk'] }, flame: { name: 'Bottled blue flame', price: 14, chance: .3, of: ['archer'] }, snail: { name: 'Shell snail', price: 26, chance: .5, of: ['brute'] },
  horn: { name: 'Ice horn', price: 32, chance: .4, of: ['rimehorn'] }, feather: { name: 'Golden feather', price: 30, chance: .4, of: ['griffin'] }, frozen: { name: 'Frozen eye', price: 40, chance: .45, of: ['ogre'] }, finger: { name: 'Finger that still moves', price: 32, chance: .4, of: ['hand'] },
  armour: { name: 'Piece of golden armour', price: 48, chance: .5, of: ['suit', 'suitbig'], land: 'skyland' }, head: { name: 'Golem head', price: 42, chance: .45, of: ['firegolem'] }, thread: { name: 'Thread of nothing', price: 32, chance: .4, of: ['robe'] }, tear: { name: 'Stone tear', price: 42, chance: .45, of: ['gargoyle'] } };
const PLACE = { x: 11.6, z: 13.4 }, FROM = { x: 4.5, z: 15.5 };
// eager: how far over the first offer they go at most; likes: what they pay a third more for
const WHO = {
  briar: { name: 'The Bramble Witch', eager: 1.35, likes: ['finger', 'snail'], hi: 'I smell {it}. Let me have it.', more: 'Greedy little lamp. {n}, then.', last: '{n}. My thorns are getting bored.', no: 'Then rot with it.', yes: 'It will scream nicely in the pot.' },
  candlew: { name: 'The Candle Witch', eager: 1.6, likes: ['flame', 'head'], hi: '{it}! Quick, before I burn down.', more: 'Time is wax. {n}.', last: '{n}, and not a drop more.', no: 'You waste my light.', yes: 'Lovely. It will glow.' },
  raven: { name: 'The Raven Witch', eager: 1.45, likes: ['tooth', 'feather'], hi: 'My birds want {it}. All of them do.', more: 'They say {n}. They are never wrong.', last: '{n}. They are already leaving.', no: 'We will find another window.', yes: 'They will remember you.' },
  bride: { name: 'The Drowned Bride', eager: 1.75, likes: ['horn', 'frozen', 'thread'], hi: 'He used to bring me {it}...', more: 'For him, {n}.', last: '{n}. It is all he left me.', no: 'He said no too.', yes: 'Thank you. It is still cold.' },
  gaoler: { name: 'The Gaoler', eager: 1.25, likes: ['light', 'armour', 'tear'], hi: '{it}. For the prisoners.', more: '{n}. Do not try me.', last: '{n}, or the hook.', no: 'I know where you live.', yes: 'They will be pleased. Both of them.' } };
const heads = {}, face = k => { const n = 60, c = document.createElement('canvas'), d = W[k]; c.width = c.height = n; heads[k] ||= still(d, { w: n, h: n, cx: n / 2, cy: n / 2 + 66, scale: .66, view: .2, yaw: .2, anim: 'idle', t: 0 }); c.getContext('2d').putImageData(new ImageData(heads[k], n, n), 0, 0); return c; };
export function createHaggle({ S, G, H, ui, sprites, audio, save }) {
  const goods = LOOT;
  let here = false, c = null, wait = 5, turn = Math.random() * 5 | 0; const { el, btn, head, icon, open: show, shut } = ui.kit, loot = S.loot ||= {}, night = () => S.time === 1, open = () => S.f.vill && night(), have = () => Object.keys(goods).filter(k => loot[k] > 0);
  const gone = () => { c?.a.remove(); c = null; };
  function come() {
    const L = have(); if (!L.length) { wait = 4; return; } const k = W.WITCHES[turn++ % 5], w = WHO[k], liked = L.filter(i => w.likes.includes(i)), it = (liked.length ? liked : L)[Math.random() * (liked.length || L.length) | 0], n = Math.min(loot[it], 1 + (Math.random() * 3 | 0)), houses = S.built?.length || 0;
    const first = Math.ceil(goods[it].price * n * (1.3 + houses * .12) * (liked.length ? 1.33 : 1)); c = { k, w, it, n, price: first, top: first * (1 + (w.eager - 1) * (.45 + Math.random() * .55)), over: 0, st: 'come', x: FROM.x, z: FROM.z, an: '', a: sprites.make(k) }; c.a.scale = .9; c.a.glow = .8; put(); }
  const put = () => c.a.group.position.set(c.x, G.world.heightAt(c.x, c.z), c.z), anim = n => { if (c.an !== n) c.a.setAnim(c.an = n, { loop: true }); };
  // she sits down by his hut and the sky turns
  const turnTime = () => { S.time = night() ? 2 : 1; G.world.setTime(S.time); audio.sfx('rest'); ui.banner(night() ? 'Night falls' : 'Morning', night() ? 'Somebody will want to trade' : ''); wait = 5; save(); };
  const leave = () => { c.st = 'go'; wait = 14; };
  function talk() {
    const o = c, box = el('div', 'card shop haggle'), h = head(o.w.name), who = el('div', 'who'), t = el('div'), sum = el('small'), money = el('span'), line = el('p', 'say'), body = el('div', 'scroll'), name = `${o.n > 1 ? o.n + ' ' : ''}${goods[o.it].name}`, say = s => { line.textContent = s.replace('{it}', name).replace('{n}', o.price); }; let done = false;
    sum.append(icon('ember'), money); t.append(h.firstChild, sum, line); who.append(face(o.k), t); h.prepend(who); say(o.said || o.w.hi);
    const yes = btn('go', '', () => { if (done || !(loot[o.it] >= o.n)) return; done = true; loot[o.it] -= o.n; if (loot[o.it] <= 0) delete loot[o.it]; S.embers += o.price; audio.sfx('sell'); save(); say(o.w.yes); leave(); draw(); });
    const more = btn('go more', 'Ask for more', () => { if (done) return; const p = Math.ceil(o.price * 1.14); if (!o.over && p <= o.top) { o.price = p; say(o.said = o.w.more); } else if (!o.over) { o.over = 1; say(o.said = o.w.last); } else { done = true; say(o.w.no); leave(); } audio.sfx('tap'); draw(); });
    const no = btn('go more', 'No', () => { shut(); if (!done) leave(); });
    const draw = () => { money.textContent = String(S.embers); const row = el('div', 'good ok'), m = el('div'), i = el('i'); m.append(el('b', '', name), el('small', '', `You have ${loot[o.it] || 0}`)); i.append(icon('ember'), String(o.price)); row.append(icon(o.it), m, i); body.replaceChildren(...(done ? [] : [row])); yes.textContent = `Sell for ${o.price}`; yes.hidden = more.hidden = done; no.textContent = done ? 'Good night' : 'No'; };
    box.append(h, body, yes, more, no); draw(); show('haggle', box, null, k => { if (k === 'Escape' || k === 'KeyE') shut(); return true; }); }
  return { fell(f) { for (const k in LOOT) { const g = LOOT[k]; if (g.of.includes(f.kind) && (!g.land || G.region === g.land) && Math.random() < g.chance) { loot[k] = (loot[k] || 0) + 1; ui.gain(k, g.name, 1); audio.sfx('pickup'); } } }, get guest() { return c; }, come() { gone(); come(); },
    enter(id) { const v = id === ''; gone(); here = v; wait = 5; if (v && open()) sprites.pre(W.WITCHES[turn % 5]); },
    spots(add) { if (here && S.f.vill && S.won && !G.fight && !c) add({ x: 16.6, z: 11 }, 1.7, night() ? 'Wait for morning' : 'Wait for night', turnTime); if (c?.st === 'wait' && !c.a.waiting && !G.fight) add(c, 2.6, 'Trade', talk, .5); },
    update(dt) { if (!here) return; if (!open() || G.fight) { if (c) gone(); return; }
      if (!c) { if ((wait -= dt) < 0) come(); return; } if (c.a.waiting) { sprites.pre(c.k); return; } /* the land's own creatures may have thrown the drawing away */ const to = c.st === 'go' ? FROM : PLACE, x = to.x - c.x, z = to.z - c.z, l = Math.hypot(x, z);
      if (c.st === 'wait') { anim('idle'); const hx = H.p.x - c.x, hz = H.p.z - c.z, d = Math.hypot(hx, hz) || 1; c.a.face(d < 7 ? hx / d : 0, d < 7 ? hz / d : 1); return; }
      if (l < .15) { if (c.st === 'go') { gone(); sprites.pre(W.WITCHES[turn % 5]); } else c.st = 'wait'; return; } anim('run'); const v = Math.min(l, 1.9 * dt); c.x += x / l * v; c.z += z / l * v; c.a.face(x / l, z / l); put(); } }; }
