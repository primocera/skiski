// HUD, touch controls, talk, cooking, map and menu. DOM only.
import { CONTINENT, panel as worldPanel } from './worldmap.js';
import { ITEMS, DISHES, MUSH, BUFFS, WEAPONS } from './data.js';
import { wareIcon } from './sprites/wares.js';
import { dealerFace } from './sprites/dealer.js';
import { pumpkinFace } from './sprites/pumpkin.js';
const FACE = { dealer: dealerFace, pumpkin: pumpkinFace };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } };
const css = (e, k, v) => { const n = '_' + k; if (e[n] !== v) { e[n] = v; e.style.setProperty(k, v); } };
const cls = (e, c, b) => { const n = '$' + c; b = !!b; if (e[n] !== b) { e[n] = b; e.classList.toggle(c, b); } };
const PIX = { // little marks the sprite set does not cover
  boot: ['..xxx.......', '..xxx.......', '..xxx.......', '..xxx....o.o', '..xxx.......', '..xxxx...oo.', '..xxxxxx....', '..xxxxxxx.oo', '..yyyyyyy...'], shield: ['xxxxx.xxxxx', 'xyyyyxyyyyx', 'xyyyyxyyyyx', 'xyyyyxyyyyx', 'xxxxxoxxxxx', '.xyyyxyyyx.', '.xyyyxyyyx.', '..xyyxyyx..', '...xxxxx...', '.....x.....'],
  menu: ['xxxxxxxxx', '.........', 'xxxxxxxxx', '.........', 'xxxxxxxxx'], map: ['xx..xxx..xx', 'xyxxyyyxxyx', 'xyyxyoyxyyx', 'xyyxyyyxyyx', 'xoyxyyyxyyx', 'xyyxyyoxyyx', 'xyxxyyyxxyx', 'xx..xxx..xx'], spark: ['...x...', '..xox..', '.xoyox.', 'xoyyyox', '.xoyox.', '..xox..', '...x...'], hand: ['..xx....', '..xx....', '..xxxxx.', 'x.xxxxxx', 'xxxxxxxx', '.xxxxxxx', '..xxxxx.', '..xxxxx.'] };
const COL = { x: '#f4e6c8', y: '#c08a4a', o: '#ffb347' };
function pix(id) { const m = PIX[id] || PIX.spark, c = el('canvas'); c.width = m[0].length; c.height = m.length; const g = c.getContext('2d'); m.forEach((r, y) => [...r].forEach((k, x) => { if (COL[k]) { g.fillStyle = COL[k]; g.fillRect(x, y, 1, 1); } })); return c; }

export function createUI(root, on, { mobile, sprites }) {
  const src = {}; const raw = id => src[id] ||= (id === 'flask' ? wareIcon(id) : id.startsWith('w:') ? wareIcon(id.slice(2)) || pix('spark') : PIX[id] ? pix(id) : sprites.icon(id) || wareIcon(id) || pix('spark')); // w: the goods of Nix
  const icon = (id, c = 'ic') => { const s = raw(id), k = el('canvas', c); k.width = s.width; k.height = s.height; k.getContext('2d').drawImage(s, 0, 0); return k; };
  root.className = mobile ? 'touch' : 'desk';
  root.innerHTML = `<div class="hud"><div class="zone"></div><div class="vig"></div><div class="bars"></div><div class="words"></div><div class="mark"><i></i><b></b></div>
    <div class="me"><div class="lamp"></div><div class="hp"><u></u><i></i></div><div class="en"><i></i></div><div class="emb"><span></span></div><div class="buffs"></div></div>
    <div class="goal"><span></span><b></b></div><div class="top"><button class="bt" data-k="map" aria-label="Map"></button><button class="bt" data-k="menu" aria-label="Menu"></button></div>
    <div class="belt"></div><div class="boss" hidden><b></b><div><u></u><i></i></div><s><i></i></s></div><button class="use" hidden><kbd>E</kbd><span></span></button><div class="hint"></div><div class="gains"></div><div class="toast"></div><div class="fish" hidden></div>
    <div class="stick"><i></i></div><div class="pad"></div></div>
    <div class="logo" hidden><h1>EMBERWAKE</h1><p></p></div><div class="area"></div><div class="ban"><h2></h2><p></p></div><div class="cine"></div><div class="end" hidden><h1>EMBERWAKE</h1><p>The valley is yours to wander.</p><p>In the Kiln Court, white heat waits for the brave.</p></div><div class="black"></div><div class="layer"></div>`;
  const $ = s => root.querySelector(s), hud = $('.hud');
  document.addEventListener('contextmenu', e => e.preventDefault()); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll, .world')) e.preventDefault(); }, { passive: false });
  const press = (b, down, up) => { let id = null; b.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { b.setPointerCapture(id); } catch { /* lifted */ } b.classList.add('dn'); on.start(); down?.(); }); const end = e => { if (e.pointerId !== id) return; id = null; b.classList.remove('dn'); up?.(); }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); };

  // ---------- belt (desktop) and thumb buttons (touch) ----------
  const BT = {}; const mk = (id, ic, key, down, up, label) => { const b = el('button', 'k ' + id); b.type = 'button'; b.setAttribute('aria-label', label); b.append(icon(ic)); if (!mobile && key) b.append(el('kbd', '', key)); b.append(el('em')); press(b, down, up); BT[id] = b; return b; };
  const host = mobile ? $('.pad') : $('.belt');
  if (mobile) host.append(mk('atk', 'sword', '', () => on.attack(true), () => on.attack(false), 'Attack'), mk('par', 'shield', '', on.parry, null, 'Parry'), mk('dod', 'boot', '', on.dodge, null, 'Dodge'));
  host.append(mk('wpn', 'sword', '1-3', () => { if (!gearF) return on.weapon(); wpnT = setTimeout(() => { wpnT = 0; BT.wpn.classList.remove('dn'); gearPanel(gearF); }, 340); }, () => { if (wpnT) { clearTimeout(wpnT); wpnT = 0; on.weapon(); } }, 'Change weapon, hold to choose'), mk('eat', 'flask', 'F', () => { eatT = setTimeout(() => { eatT = 0; BT.eat.classList.remove('dn'); if (pocketF) strip(pocketF, BT.eat); else on.slot(1); }, 340); }, () => { if (eatT) { clearTimeout(eatT); eatT = 0; on.eat(); } }, 'Drink or eat, hold to change'), mk('wave', 'wave', 'Q', () => on.skill('wave'), null, 'Ember wave'), mk('burst', 'burst', 'R', () => on.skill('burst'), null, 'Lantern burst'), mk('ride', 'hare', 'H', () => { if (!ridesF) return on.mount(); rideT = setTimeout(() => { rideT = 0; BT.ride.classList.remove('dn'); strip(ridesF, BT.ride); }, 340); }, () => { if (rideT) { clearTimeout(rideT); rideT = 0; on.mount(); } }, 'Ride, hold to change'), mk('arw', 'w:plain', 'C', () => on.arrow?.(), null, 'Change arrows'), mk('sp0', 'spark', 'Z', () => pressF?.(0), null, 'First spell'), mk('sp1', 'spark', 'X', () => pressF?.(1), null, 'Second spell')); let eatT = 0, wpnT = 0, gearF = null, pressF = null, pocketF = null, ridesF = null, rideT = 0;
  const swap = (b, ic) => { if (b._i === ic) return; b._i = ic; b.querySelector('.ic').replaceWith(icon(ic)); };
  for (const b of root.querySelectorAll('.bt')) { b.append(icon(b.dataset.k)); press(b, null, () => toggle(b.dataset.k)); }
  const use = $('.use'); press(use, () => useText === 'Leave' ? on.leave() : on.use(true), () => useText === 'Leave' || on.use(false)); let useText = null;
  $('.lamp').append((c => c || pix('spark'))(sprites.portrait('wren'))); $('.emb').prepend(icon('ember'));
  // free stick: it appears where the thumb lands
  const zone = $('.zone'), stick = $('.stick'), knob = stick.firstChild; let sid = null, sx = 0, sy = 0, rod = false; // while fishing the whole screen is the rod
  zone.addEventListener('pointerdown', e => { e.preventDefault(); on.start(); if (e.pointerType === 'mouse') return; if (sid !== null) return; sid = e.pointerId; try { zone.setPointerCapture(sid); } catch { /* lifted */ } if (on.fishing) { rod = true; on.attack(true); return; } sx = e.clientX; sy = e.clientY; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; stick.classList.add('on'); });
  zone.addEventListener('pointermove', e => { if (e.pointerId !== sid || rod) return; let x = e.clientX - sx, y = e.clientY - sy, l = Math.hypot(x, y); const R = 46; if (l > R) { sx += (x / l) * (l - R) * .35; sy += (y / l) * (l - R) * .35; x *= R / l; y *= R / l; } knob.style.transform = `translate(${x}px,${y}px)`; l = Math.hypot(x, y); on.stick(l < 7 ? 0 : x / R, l < 7 ? 0 : y / R); });
  for (const t of ['pointerup', 'pointercancel']) zone.addEventListener(t, e => { if (e.pointerId !== sid) return; sid = null; if (rod) { rod = false; on.attack(false); } on.stick(0, 0); knob.style.transform = stick.style.left = stick.style.top = ''; stick.classList.remove('on'); });

  // ---------- readouts ----------
  const hp = $('.hp i'), hpg = $('.hp u'), en = $('.en i'), emb = $('.emb span'), buffs = $('.buffs');
  function hudf(s) {
    css(hp, '--v', (Math.max(0, s.hp / s.maxHp)).toFixed(3)); css(hpg, '--v', (Math.max(0, s.hp / s.maxHp)).toFixed(3)); css($me, '--w', Math.min(1.7, s.maxHp / 100).toFixed(2)); cls($me, 'low', s.hp < s.maxHp * .3); css(en, '--v', (s.en / 100).toFixed(2)); set(emb, String(s.embers)); cls(hud, 'fight', s.fight);
    gearF = s.gear || null; pocketF = s.pocket || null; ridesF = s.rides || null; pressF = s.press; { const lo = !s.wave ? 0 : -1; for (const i of [0, 1]) cls(BT['sp' + i], 'lo', i === lo); } for (let i = 0; i < 2; i++) { const b = BT['sp' + i], q = s.spells?.[i]; cls(b, 'gone', !q); if (!q) continue; swap(b, 'w:' + q.id); css(b, '--c', q.k.toFixed(2)); cls(b, 'none', q.left > 0); set(b.lastChild, q.left > 0 ? String(Math.ceil(q.left)) : ''); }
    const own = s.weapons || ['sword', s.spear && 'spear', s.bow && 'bow', s.dagger && 'dagger'].filter(Boolean), pic = w => s.violet?.includes(w) ? `w:${w}V` : w; swap(BT.wpn, pic(mobile ? own[(own.indexOf(s.weapon) + 1) % own.length] : s.weapon)); if (BT.atk) swap(BT.atk, on.fishing ? 'trout' : pic(s.weapon)); cls(BT.wpn, 'gone', own.length < 2); cls(BT.arw, 'gone', !s.arrow); if (s.arrow) { swap(BT.arw, 'w:' + s.arrow); set(BT.arw.lastChild, String(s.arrowN ?? '')); } swap(BT.eat, s.slot); set(BT.eat.lastChild, String(s.slotN)); cls(BT.eat, 'none', !s.slotN); cls(BT.wave, 'gone', !s.wave); cls(BT.burst, 'gone', !s.burst); cls(BT.wave, 'none', s.en < 35); cls(BT.burst, 'none', s.en < 60); cls(BT.ride, 'gone', !s.hare || s.fight); cls(BT.ride, 'lit', s.mount);
    const b = Object.keys(s.buffs).join(); if (buffs._b !== b) { buffs._b = b; buffs.replaceChildren(...Object.keys(s.buffs).map(k => el('span', '', BUFFS[k]))); }
  }
  const $me = $('.me'), goal = $('.goal');
  const objective = (t, n) => { if (goal._t !== t) { goal._t = t; goal.classList.remove('new'); void goal.offsetWidth; goal.classList.add('new'); } set(goal.firstChild, t); set(goal.lastChild, n); cls(goal, 'gone', !t); };
  const mark = $('.mark'); function marker(m) { if (!m) return cls(mark, 'on', false); cls(mark, 'on', m.d > 3.4); const w = innerWidth, h = innerHeight, pad = mobile ? 34 : 46, top = 96, bot = mobile ? h * .56 : h - 110; let { x, y } = m, off = x < pad || x > w - pad || y < top || y > bot; const cx = w / 2, cy = h * .45; if (off) { const dx = x - cx, dy = y - cy, k = Math.min(dx > 0 ? (w - pad - cx) / dx : dx < 0 ? (pad - cx) / dx : 9, dy > 0 ? (bot - cy) / dy : dy < 0 ? (top - cy) / dy : 9); x = cx + dx * k; y = cy + dy * k; mark.style.setProperty('--r', Math.atan2(dy, dx) + 'rad'); } cls(mark, 'off', off); mark.style.transform = `translate(${x | 0}px,${y | 0}px)`; set(mark.lastChild, m.d > 9 ? Math.round(m.d) + ' m' : ''); }
  const pool = []; const barBox = $('.bars'); function bars(l) { while (pool.length < l.length) { const b = el('div', 'fb'); b.append(el('i')); barBox.append(b); pool.push(b); } pool.forEach((b, i) => { const f = l[i]; cls(b, 'on', !!f); if (f) { b.style.transform = `translate(${f.x | 0}px,${f.y | 0}px)`; css(b.firstChild, '--v', Math.max(0, f.k).toFixed(2)); cls(b, 'stun', f.stun); } }); }
  const bb = $('.boss'); function boss(b) { bb.hidden = !b; if (!b) return; set(bb.querySelector('b'), b.name); css(bb.querySelector('div i'), '--v', Math.max(0, b.hp).toFixed(3)); css(bb.querySelector('div u'), '--v', Math.max(0, b.hp).toFixed(3)); css(bb.querySelector('s i'), '--v', b.poise.toFixed(2)); cls(bb, 'stun', b.stun); }
  function prompt(t) { if (useText === t) return; useText = t; use.hidden = !t; if (t) { set(use.querySelector('span'), t); set(use.querySelector('kbd'), t === 'Leave' ? 'Space' : 'E'); } }
  const hintE = $('.hint'); function hint(t) { hintE.textContent = t; hintE.classList.toggle('on', !!t); }
  let toastT; const toastE = $('.toast'); function toast(t, ic) { toastE.replaceChildren(...(ic ? [icon(ic)] : []), el('span', '', t)); toastE.classList.remove('on'); void toastE.offsetWidth; toastE.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastE.classList.remove('on'), 3400); }
  const gains = $('.gains'); function gain(id, name, n) { const e = el('div'); e.append(icon(id), el('span', '', n > 1 ? `${name} ×${n}` : name)); gains.append(e); setTimeout(() => e.remove(), 2600); while (gains.children.length > 4) gains.firstChild.remove(); }
  let project = null; const words = $('.words'); function word(p, t, big) { if (!project) return; const q = project(p.clone().setY(p.y + 2.5)), e = el('b', big ? 'big' : '', t); e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; words.append(e); setTimeout(() => e.remove(), 900); }
  const banE = $('.ban'); let banT; function banner(a, b) { banE.children[0].textContent = a; banE.children[1].textContent = b || ''; banE.classList.remove('on'); void banE.offsetWidth; banE.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => banE.classList.remove('on'), 3600); }
  const areaE = $('.area'); let areaT; function area(n) { areaE.textContent = n; areaE.classList.add('on'); clearTimeout(areaT); areaT = setTimeout(() => areaE.classList.remove('on'), 3000); }
  const vig = $('.vig'); function hurt(k) { vig.style.setProperty('--k', k); vig.classList.remove('on'); void vig.offsetWidth; vig.classList.add('on'); }
  const logo = $('.logo'); function title(b, back) { logo.hidden = false; root.classList.toggle('title', b); if (b) logo.children[1].textContent = back ? (mobile ? 'Tap to go on' : 'Press any key to go on') : (mobile ? 'Tap to wake the lamps' : 'Press any key to wake the lamps'); else setTimeout(() => { logo.hidden = true; }, 900); }

  // ---------- fishing dial ----------
  const fe = $('.fish'); let fk = ''; const SAY = mobile ? { ready: 'Hold to cast', power: 'Let go to cast', fly: '', wait: 'Wait for the !', bite: 'Tap now!', reel: 'Tap on gold', done: '' } : { ready: 'Hold E to cast', power: 'Let go to cast', fly: '', wait: 'Wait for the !', bite: 'Press E now!', reel: 'Press E on gold', done: '' };
  function fish(F, p) {
    fe.hidden = !F; cls(hud, 'angling', F); if (!F) { fk = ''; return; } if (fk !== F.ph) { fk = F.ph; fe.className = 'fish ' + fk; fe.$free = false; // className drops it, so the cached state must go too
      fe.innerHTML = fk === 'power' ? '<div class="pow"><i></i><u></u></div><span></span>' : fk === 'reel' ? '<svg viewBox="-50 -50 100 100"><circle class="r" r="38"/><path class="g"/><line class="n" x1="0" y1="-29" x2="0" y2="-46"/></svg><div class="pips"></div><span></span>' : fk === 'bite' ? '<h3>!</h3><span></span>' : '<span></span>'; fe.lastChild.textContent = SAY[fk]; }
    fe.style.transform = p ? `translate(${p.x | 0}px,${p.y | 0}px)` : ''; cls(fe, 'free', !p);
    if (fk === 'power') fe.querySelector('i').style.width = F.p * 100 + '%'; if (fk === 'reel') { const a = F.goal - F.size / 2, b = F.goal + F.size / 2, P = t => `${Math.sin(t) * 38} ${-Math.cos(t) * 38}`; fe.querySelector('.g').setAttribute('d', `M${P(a)}A38 38 0 0 1 ${P(b)}`); fe.querySelector('.n').setAttribute('transform', `rotate(${F.a * 57.2958})`); const k = F.hit + '/' + F.miss; if (fe._k !== k + F.need) { fe._k = k + F.need; fe.querySelector('.pips').innerHTML = '<i class="y"></i>'.repeat(F.hit) + '<i></i>'.repeat(Math.max(0, F.need - F.hit)) + '<i class="x"></i>'.repeat(F.miss); } }
  }

  // ---------- panels ----------
  const layer = $('.layer'); let panel = null, close = null, keyFn = null;
  function open(name, node, onClose, key) { shut(); panel = name; close = onClose; keyFn = key; layer.replaceChildren(node); layer.classList.add('on'); on.pause(true); }
  function shut() { if (!panel) return; const c = close; panel = close = keyFn = null; layer.classList.remove('on'); layer.replaceChildren(); on.pause(false); c?.(); }
  layer.addEventListener('pointerdown', e => { if (e.target === layer && panel !== 'talk') shut(); });
  const btn = (c, t, fn) => { const b = el('button', c, t); b.type = 'button'; b.onclick = fn; return b; };
  const head = t => { const h = el('header'); h.append(el('h2', '', t), btn('x', '×', shut)); h.lastChild.setAttribute('aria-label', 'Close'); return h; };

  function talk(who, name, lines, done) {
    const box = el('div', 'talk'), pic = FACE[who] ? FACE[who]() : sprites.portrait(who), p = el('p'); if (pic) { const f = el('div', 'pic'); f.append(pic); box.append(f); } const tx = el('div', 'tx'); tx.append(el('h3', '', name), p, el('i', 'nx')); box.append(tx); let i = 0, n = 0, T;
    const show = () => { n = 0; clearInterval(T); T = setInterval(() => { n += 2; p.textContent = lines[i].slice(0, n); if (n >= lines[i].length) clearInterval(T); }, 28); }; const next = () => { if (n < lines[i].length) { n = 999; p.textContent = lines[i]; clearInterval(T); return; } if (++i < lines.length) show(); else shut(); };
    open('talk', box, () => { clearInterval(T); done?.(); }, c => { if (['KeyE', 'Space', 'Enter', 'KeyJ'].includes(c)) next(); return true; }); const t0 = performance.now(); layer.onpointerup = () => { if (panel === 'talk' && performance.now() - t0 > 250) next(); }; show();
  }

  function cookPanel(S, make, done) {
    let how = 'grill', pot = [], busy = false; const box = el('div', 'card cook'), body = el('div', 'scroll'); box.append(head('Camp fire'), body);
    const HOW = { grill: 'Grill', boil: 'Boil', fry: 'Fry' };
    const draw = res => { body.replaceChildren();
      const tabs = el('div', 'tabs'); for (const k in HOW) { const b = btn(k === how ? 'sel' : '', HOW[k], () => { how = k; draw(); }); tabs.append(b); }
      const pan = el('div', 'pan ' + how); for (let i = 0; i < 3; i++) { const s = btn('slot', '', () => { if (pot[i]) { pot.splice(i, 1); draw(); } }); if (pot[i]) { s.append(icon(pot[i])); s.setAttribute('aria-label', 'Take out ' + ITEMS[pot[i]].name); } else s.setAttribute('aria-label', 'Empty'); pan.append(s); }
      const out = el('div', 'out'); if (res) { out.append(icon(res.id), el('b', '', res.dish.name), el('small', '', (res.isNew ? 'New dish. ' : '') + `Heals ${res.dish.heal}` + (res.dish.buff ? `. ${BUFFS[res.dish.buff]}` : ''))); if (res.isNew) out.classList.add('new'); }
      const go = btn('go', busy ? '…' : 'Cook', () => { if (busy || !pot.length) return; busy = true; box.classList.add('busy'); go.textContent = '…'; const p = pot; setTimeout(() => { const r = make(how, p); pot = []; busy = false; box.classList.remove('busy'); if (panel === 'cook') draw(r); }, 850); }); go.disabled = !pot.length;
      const list = el('div', 'items'), left = { ...S.bag }; pot.forEach(k => left[k]--); const ids = Object.keys(ITEMS).filter(k => S.bag[k] > 0); if (!ids.length) list.append(el('p', 'none', 'Your bag is empty. Herbs, berries and fish are all around.')); for (const k of ids) { const b = btn('it', '', () => { if (pot.length < 3 && left[k] > 0 && !busy) { pot.push(k); draw(); } }); b.append(icon(k), el('span', '', ITEMS[k].name), el('b', '', String(left[k]))); b.disabled = left[k] < 1 || pot.length > 2; list.append(b); }
      const book = el('div', 'book'); for (const [k, d] of Object.entries(DISHES)) { const e = el('div', S.known[k] ? '' : 'unk'); e.append(S.known[k] ? icon(k) : el('i', '', '?'), el('span', '', S.known[k] ? d.name : HOW[d.how])); if (S.food[k]) e.append(el('b', '', String(S.food[k]))); book.append(e); }
      const l = el('div', 'l'), r = el('div', 'r'); l.append(tabs, pan, out, go); r.append(list, el('h3', '', `Dishes ${Object.keys(S.known).length} of 9`), book); body.append(l, r); };
    draw(); open('cook', box, done, c => { if (c === 'Escape' || c === 'KeyE') shut(); return true; });
  }

  // the list of Nix, and of Tallow (who: 'pumpkin', slots(): the two spell places, use(good): { tag, text, fn, off } for what is already hers). o: title, goods [{title, list: [{id, cl, name, text, price, the}]}], state(good) 'buy' | 'poor' | 'own' | 'bow', embers(), buy(id), say, sold(), done()
  function shopPanel(o) {
    let sel = null, say = o.say || ''; const box = el('div', 'card shop'), body = el('div', 'scroll'), h = head(o.title), who = el('div', 'who'), t = el('div'), sum = el('small'), line = el('p', 'say'), money = el('span'); t.append(h.firstChild, sum, line); sum.append(icon('ember'), money); who.append(FACE[o.who || 'dealer'](), t); h.prepend(who); const go = btn('go', '', () => { const u = sel && o.state(sel) === 'own' && o.use?.(sel); if (u) { if (!u.off) { u.fn(); draw(); } return; } if (sel && o.buy(sel.id)) { say = o.sold(); sel = null; draw(); } }), slots = el('div', 'slots'); box.append(h, body, ...(o.slots ? [slots] : []), go);
    const draw = () => { const top = body.scrollTop; money.textContent = String(o.embers()); line.textContent = say; body.replaceChildren(); for (const s of o.goods) { body.append(el('h3', '', s.title)); for (const g of s.list) { const st = o.state(g), b = btn(`good ${g.cl}${st === 'own' ? ' own' : ''}${st === 'poor' ? ' poor' : ''}${sel === g ? ' sel' : ''}`, '', () => { sel = g; draw(); }), m = el('div'), pr = el('i'); m.append(el('b', '', g.name), el('small', '', g.text)); const u = st === 'own' && o.use?.(g); if (u && u.tag !== 'Yours') b.classList.add('act'); if (st === 'own') pr.textContent = u ? u.tag : 'Yours'; else pr.append(icon('ember'), String(g.price)); b.append(icon('w:' + g.id), m, pr); b.setAttribute('aria-pressed', sel === g); body.append(b); } }
      if (o.slots) slots.replaceChildren(el('span', '', 'Your two spells'), ...o.slots().map(id => { const d = el('div', id ? 'on' : ''); if (id) d.append(icon(id)); return d; }));
      body.scrollTop = top; const st = sel && o.state(sel), u = st === 'own' && o.use?.(sel); go.disabled = u ? !!u.off : st !== 'buy'; go.textContent = !sel ? 'Pick something' : st === 'buy' ? `Buy ${sel.the}` : u ? u.text : st === 'own' ? 'Already yours' : st === 'bow' ? 'You need a bow first' : `${sel.price - o.embers()} embers short`; };
    draw(); open('shop', box, o.done, c => { if (c === 'Escape' || c === 'KeyE') shut(); return true; });
  }
  // weapons, enchants and spells to choose from; o comes from shop.js: title, parts() [{ title, list: [{ icon, name, on, full, mark, fn }] }], done()
  // a row of things over the buttons while the game goes on: slide the finger onto one and let go, or let go and tap one
  let row = null; function strip(from, by) {
    row?.end(); if (panel) return; const box = el('div', 'strip'), end = () => { removeEventListener('pointerup', lift, true); removeEventListener('pointerdown', off, true); clearTimeout(T); box.remove(); if (row === me) row = null; }, me = { end }, under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.strip .k');
    const lift = e => { const b = under(e); if (b) { b.pick(); end(); } }, off = e => { if (e.target.closest?.('.k') && !e.target.closest('.strip')) end(); }, T = setTimeout(end, 3000), o = from();
    for (const t of o.parts()[0].list) { const b = el('button', 'k' + (t.on ? ' sel' : '')), n = /, (\d+)$/.exec(t.name); b.type = 'button'; b.setAttribute('aria-label', t.name); b.append(icon(t.icon), el('em', '', n ? n[1] : '')); b.pick = () => { t.fn(); o.done?.(); }; box.append(b); }
    { const r = by.getBoundingClientRect(), h = by.offsetParent.getBoundingClientRect(); box.style.right = h.right - r.right + (r.width - 54) / 2 + 'px'; box.style.bottom = h.bottom - r.top + 6 + 'px'; } by.parentNode.append(box); addEventListener('pointerup', lift, true); addEventListener('pointerdown', off, true); row = me;
  }
  function gearPanel(from = gearF) {
    if (panel || !from) return; const o = from(), box = el('div', 'card gear'), body = el('div', 'scroll'); box.append(head(o.title), body);
    const draw = () => { const top = body.scrollTop; body.replaceChildren(); for (const s of o.parts()) { body.append(el('h3', '', s.title)); const g = el('div', 'tiles'); for (const t of s.list) { const b = btn('tile' + (t.on ? ' sel' : '') + (t.full ? ' full' : ''), '', () => { t.fn(); draw(); }); b.append(icon(t.icon), el('span', '', t.name)); if (t.mark) b.append(icon(t.mark, 'mk')); b.setAttribute('aria-pressed', !!t.on); g.append(b); } body.append(g); } body.scrollTop = top; };
    draw(); open('gear', box, o.done, c => { if (['Escape', 'KeyV', 'KeyE'].includes(c)) shut(); return true; });
  }
  function foundPanel(o) { const box = el('div', 'card shop found'), body = el('div', 'scroll'), g = el('div', 'good'), m = el('div'); m.append(el('b', '', o.name), el('small', '', o.text)); g.append(icon('w:' + o.id), m); body.append(g, btn('go', 'Keep it', shut)); box.append(head('Found, never sold'), body); open('found', box, null, c => { if (['Escape', 'KeyE', 'Enter', 'Space'].includes(c)) shut(); return true; }); }

  function mapPanel() {
    const m = on.map(), c = m.canvas, box = el('div', 'card map'), v = el('div', 'view'), k = el('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d'); g.drawImage(c, 0, 0); v.append(k); const b = c.bounds || { x0: -60, x1: 60, z0: -220, z1: 40 }; v.style.setProperty('--ar', c.width / c.height);
    const pin = (p, cl, t) => { if (!p) return; const e = el('i', cl); e.style.left = (p.x - b.x0) / (b.x1 - b.x0) * 100 + '%'; e.style.top = (p.z - b.z0) / (b.z1 - b.z0) * 100 + '%'; if (t) e.append(el('span', '', t)); v.append(e); return e; };
    m.beacons.forEach(q => pin(q, 'bc' + (q.on ? ' lit' : ''))); pin(m.fire, 'fi', 'Camp'); pin(m.dock, 'fi', 'Dock'); (m.fish || []).forEach(q => pin(q, 'fi', 'Fish')); (m.hidden || []).forEach(q => pin(q, 'chp')); pin(m.goal, 'goalp'); const h = pin(m.hero, 'mep'); h.style.setProperty('--r', Math.atan2(m.dir[1], m.dir[0]) + 'rad'); 
    const tabs = el('div', 'tabs'), a = btn('sel', 'This zone', () => flip(0)), w = btn('', CONTINENT, () => flip(1)); let world; const title = head(m.name || 'The valley'), flip = n => { a.classList.toggle('sel', !n); w.classList.toggle('sel', !!n); v.hidden = !!n; title.firstChild.textContent = n ? CONTINENT : m.name || 'The valley'; if (n && !world) box.append(world = worldPanel({ el, btn, state: m.world, travel: l => { shut(); on.journey(l); } })); if (world) world.hidden = !n; };
    tabs.append(a, w); box.append(title, tabs, v); open('map', box, null, c => { if (['Escape', 'KeyM'].includes(c)) shut(); return true; });
  }
  function menuPanel() {
    const S = on.state, box = el('div', 'card menu'), body = el('div', 'scroll'); let sure = 0; const tog = (t, k) => { const b = btn('row', '', () => { on[k](!S[k]); b.lastChild.textContent = S[k] ? 'On' : 'Off'; }); b.append(el('span', '', t), el('b', '', S[k] ? 'On' : 'Off')); return b; };
    const again = btn('row warn', 'Begin again', () => { if (!sure++) { again.textContent = 'Erase this journey? Tap again'; return; } on.again(); });
    const keys = el('dl'); if (!mobile) for (const [a, b] of [['W A S D', 'Walk'], ['J, click', 'Strike, hold to go on'], ['K, right click', 'Parry'], ['Space', 'Dodge'], ['E', 'Use'], ['Q  R', 'Skills'], ['F  G', 'Eat, change food'], ['1 2 3 4', 'Weapons'], ['C', 'Arrows'], ...(gearF ? [['V', 'Weapons and magic'], ['Z  X', 'Spells']] : []), ['H', 'Ride'], ['M', 'Map']]) keys.append(el('dt', '', a), el('dd', '', b));
    body.append(btn('row main', 'Keep playing', shut), ...(gearF ? [btn('row', 'Weapons and magic', () => { shut(); gearPanel(); })] : []), btn('row', on.region === 'fog' ? 'Go back to the high beacon' : on.region === 'hills' ? 'Go back down the old stair' : on.region === 'deeps' ? 'Climb back up to the bell yard' : on.region === 'east' ? 'Travel home to the valley' : 'Travel to the east', () => { shut(); on.travel(); }), tog('Sounds', 'sound'), tog('Music', 'music'), tog('White flash on hit', 'flash'), ...(S.own?.cloak || S.own?.crowcloak ? [(S.cloakOn ??= true, tog('Show the cloak', 'cloakOn'))] : []), keys, again); box.append(head('Rest a moment'), body); open('menu', box, null, c => { if (c === 'Escape') shut(); return true; });
  }
  function toggle(n) { if (panel === n) return shut(); if (panel) return; on.start(); if (n === 'map') mapPanel(); else menuPanel(); }

  return { raw, icon: raw, hud: hudf, objective, marker, bars, boss, prompt, hint, toast, gain, word, banner, area, hurt, title, fish, talk, cook: cookPanel, shop: shopPanel, found: foundPanel, toggle, shut, get panel() { return panel; },
    set project(f) { project = f; }, noFocus() { const e = $('.en'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }, fade(b) { $('.black').classList.toggle('on', b); }, glide(b) { root.classList.toggle('glide', b); }, cinema(b) { root.classList.toggle('cinema', b); }, ending() { const e = $('.end'); e.hidden = false; setTimeout(() => { e.hidden = true; }, 6500); },
    key(c, d) { if (panel) { if (d) keyFn?.(c); return true; } if (d && c === 'Escape') { toggle('menu'); return true; } if (d && (c === 'KeyM' || c === 'Tab')) { toggle('map'); return true; } if (d && gearF && c === 'KeyV') { gearPanel(); return true; } if (d && (c === 'KeyZ' || c === 'KeyX')) { pressF?.(c === 'KeyZ' ? 0 : 1); return true; } return false; },
    pad(b, old) { const hit = i => b[i] && !old[i]; if (!panel) { for (const i of [0, 1]) if (hit(10 + i)) pressF?.(i); return false; } if (panel === 'talk') { if (hit(0) || hit(2)) keyFn('KeyE'); return true; } if (hit(1) || hit(9) || hit(8)) { shut(); return true; } const l = [...layer.querySelectorAll('button:not(:disabled)')]; let i = l.indexOf(document.activeElement); if (hit(13) || hit(15)) i = (i + 1) % l.length; else if (hit(12) || hit(14)) i = (i - 1 + l.length) % l.length; else { if (hit(0) && i >= 0) { l[i].click(); const m = [...layer.querySelectorAll('button:not(:disabled)')]; m[Math.min(i, m.length - 1)]?.focus(); } return true; } l[i]?.focus(); return true; } };
}
