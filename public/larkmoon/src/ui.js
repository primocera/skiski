// HUD, panels, dialogue and touch controls. DOM only; the game tells it what to show and gets callbacks in `on`.
import { MOBILE, regionOf, QUALITY, clamp } from './shared.js';
import { DEFS, skillIcon, glyph, swordIcon, charmIcon, matIcon, portrait } from './ui-icons.js';

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pic = (cls, svg) => { const e = make('div', cls); e.innerHTML = svg; return e; };
const setText = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } };
const setScale = (e, v) => { v = Math.round(clamp(v) * 500) / 500; if (e._s !== v) { e._s = v; e.style.transform = `scaleX(${v})`; } };
const btn = (cls, text, fn) => { const b = make('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const iconBtn = (cls, svg, label, fn) => { const b = btn(cls, null, fn); b.innerHTML = svg; b.setAttribute('aria-label', label); return b; };
const PANELS = { stats: 'Stats', bag: 'Bag', skills: 'Skills', map: 'Map', settings: 'Settings', shop: "Tilda's stall", journal: 'Journal', forge: "Bram's forge" };
const TRAY = [['journal', 'J'], ['stats', 'C'], ['bag', 'I'], ['skills', 'K'], ['map', 'M'], ['settings', 'Esc']];
const PLACES = { // names on the big map: [name, layout key or point]
  meadow: [['Windmill', 'windmill'], ['Orchard', 'orchard'], ['Moon Pond', 'pond'], ['Shroom Hollow', 'hollow'], ['Boar Field', 'boarfield'], ['Standing Stones', 'arena'], ['Village', { x: -12, z: 0 }], ['To the Toadstool Wood', { x: -10, z: -112 }]],
  toad: [['To the Fields', { x: 0, z: 100 }], ['The brook', 'brook'], ['Spore Glen', 'glen'], ['Wisp Ring', 'ring'], ['The Pink House', 'pink'], ['To the castle', { x: 4, z: -100 }]],
  hang: [['To the Toadstool Wood', { x: 0, z: 100 }], ['West Meadow', 'west'], ['East Meadow', 'east'], ['Courtyard', 'court'], ['The castle, above', 'lake']],
  mere: [['Camp', { x: 0, z: 72 }], ['Shell Beach', 'beach'], ['Croaker Pools', 'den'], ['Willow Grove', 'grove'], ['Lotus Bay', 'lotus'], ['Royal Pool', 'king'], ['Moon Well', 'well'], ['Shrine', 'shrine'], ['Moon gate', 'gate']],
  heights: [['Star Camp', 'camp'], ['Fox Hollow', 'hollow'], ['Star Field', 'starfield'], ['Four Stones', 'choir'], ['Old Court', 'court'], ['Garden', 'garden'], ['Observatory', 'arena'], ['Moon gate', 'gate']],
};
const BLIP = { enemy: '#ff5a3c', boss: '#b25cff', npc: '#fff4c4', quest: '#ffc928', loot: '#5ff0e4', gate: '#8fdcff' };
const BLIP_SIZE = { boss: 1.7, loot: 0.7, npc: 1.1, gate: 1.5 };

export function createUI(root, handlers = {}) {
  const on = new Proxy(handlers, { get: (t, k) => t[k] || (() => {}) });
  const touch = MOBILE;
  if (touch) root.classList.add('touch');
  root.innerHTML = `${DEFS}
  <div class="hud">
    <div class="vig hurt"></div><div class="vig lowhp"></div>
    <div class="zoneL"></div><div class="zoneR"></div>
    <div class="tags"></div><div class="dmgs"></div><div class="stick"><i></i></div>
    <div class="hero card"><div class="face">${portrait.hero}</div><div class="lvl">1</div>
      <div class="nm fr"><span class="name"></span><span class="pts"></span></div>
      <div class="bar hp"><u></u><i></i><b></b></div><div class="bar mp"><i></i><b></b></div><div class="xpmini"><i></i></div></div>
    <div class="pots"><button type="button" class="pot" data-p="hp" aria-label="Health potion">${glyph.hp}<span></span></button><button type="button" class="pot" data-p="mp" aria-label="Mana potion">${glyph.mp}<span></span></button><button type="button" class="twt" aria-label="Twin swords">${glyph.twin}</button></div>
    <div class="mini"><canvas></canvas><div class="n">N</div></div>
    <div class="zone card fr"><span></span><small></small></div>
    <div class="qcard free"><h3>Free roam</h3><p></p><div class="pgs"></div><div class="keys"><span><b>J</b>Journal</span><span><b>C</b>Stats</span><span><b>I</b>Bag</span><span><b>M</b>Map</span><span><b>K</b>Skills</span><span><b>T</b>Sky</span></div><button type="button" class="twin"><kbd>F2</kbd><span></span></button></div>
    <button type="button" class="menu card" aria-label="Menu">${glyph.menu}</button>
    <div class="tray card">${TRAY.map(([n, k]) => `<button type="button" data-n="${n}" aria-label="${PANELS[n]}">${glyph[n]}<small>${k}</small></button>`).join('')}</div>
    <div class="log"><div class="tabs"><button type="button" class="on" data-t="general">General</button><button type="button" data-t="loot">Loot</button></div><div class="lines"></div></div>
    <div class="skills card"></div><div class="xp"><div><i></i></div><span></span></div>
    <div class="pad"></div>
    <div class="bossbar" hidden><h3></h3><div class="bar"><u></u><i></i></div></div>
    <button type="button" class="prompt" hidden><kbd>E</kbd><span></span></button>
    <div class="toasts"></div><div class="bans"></div>
  </div>
  <div class="flash"></div><div class="layer"></div>`;
  const $ = s => root.querySelector(s);

  // ---------- guards against iOS zoom, selection and scroll ----------
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, stop, { passive: false });
  document.addEventListener('touchmove', e => { if (!e.target.closest?.('.body')) stop(e); }, { passive: false });
  root.addEventListener('contextmenu', stop);

  const grab = (el, id) => { try { el.setPointerCapture(id); } catch { /* finger already lifted */ } };
  // Fires on pointerdown so a thumb never waits for a click; one pointer per button, so many fingers work at once.
  function press(el, down, up) {
    let pid = null;
    el.addEventListener('pointerdown', e => {
      if (e.button || pid !== null) return;
      e.preventDefault(); e.stopPropagation(); pid = e.pointerId; el.classList.add('press');
      grab(el, pid);
      down(e);
    });
    const end = e => { if (pid !== e.pointerId) return; pid = null; el.classList.remove('press'); up?.(e); };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { down(e); up?.(e); } });
    return () => pid;
  }

  // ---------- hero ----------
  const H = { name: $('.name'), pts: $('.pts'), lvl: $('.lvl'), hp: $('.hp i'), ghost: $('.hp u'), hpT: $('.hp b'), mp: $('.mp i'), mpT: $('.mp b'), xp: $('.xp i'), xpT: $('.xp span'), xpm: $('.xpmini i'), pots: [...root.querySelectorAll('.pot')], twin: $('.twin span'), twt: $('.twt'), low: $('.lowhp'), dots: [$('.tray [data-n=stats]'), $('.menu')] };
  let last = {};
  function setHero(s) {
    Object.assign(last, s); s = last;
    const hp = s.hp / s.maxHp, x = clamp(s.xp / s.xpNext), flags = `${s.level}|${s.points}|${s.hpPots}|${s.mpPots}|${s.twin}|${s.name}|${s.hp > 0 && hp < 0.3}`;
    setScale(H.hp, hp); setScale(H.ghost, hp); setText(H.hpT, `${Math.ceil(s.hp)} / ${Math.round(s.maxHp)}`);
    setScale(H.mp, s.mp / s.maxMp); setText(H.mpT, `${Math.floor(s.mp)} / ${Math.round(s.maxMp)}`);
    setScale(H.xp, x); setScale(H.xpm, x); setText(H.xpT, `Lv ${s.level} · ${Math.floor(x * 100)}% to ${s.level + 1}`);
    if (H.flags === flags) return; H.flags = flags;
    setText(H.name, s.name ?? 'Swordsman'); setText(H.lvl, s.level); setText(H.pts, s.points ? `+${s.points} point${s.points > 1 ? 's' : ''}` : '');
    [s.hpPots, s.mpPots].forEach((n, i) => { setText(H.pots[i].lastElementChild, `×${n ?? 0}`); H.pots[i].classList.toggle('none', !n); });
    setText(H.twin, s.twin ? 'Single sword  ›' : 'Twin swords  ›'); H.twt.classList.toggle('on', !!s.twin);
    H.low.classList.toggle('low', s.hp > 0 && hp < 0.3); H.dots.forEach(d => d.classList.toggle('dot', !!s.points));
  }
  H.pots.forEach(b => press(b, () => on.potion(b.dataset.p)));
  press($('.qcard .twin'), () => on.twin()); press(H.twt, () => on.twin());

  // ---------- skills ----------
  let skills = []; const slots = {};
  const RING = [[151, 92], [115, 92], [79, 92], [186, 147], [161.5, 147], [137, 147], [112.5, 147], [88, 147]], FAR = [[88, 202, 186], [104.5, 202, 168.5], [121, 202, 153]]; // the last three: portrait angle, reach, landscape angle
  function setSkills(list) {
    skills = list;
    const host = touch ? $('.pad') : $('.skills'); host.textContent = ''; root.classList.toggle('more', list.length > 9);
    const at = (el, deg, r) => { const a = deg * Math.PI / 180; el.style.setProperty('--x', `${(Math.cos(a) * r).toFixed(1)}px`); el.style.setProperty('--y', `${(-Math.sin(a) * r).toFixed(1)}px`); };
    list.forEach((s, i) => {
      if (!touch && i === 6) host.append(make('span', 'gap'));
      const b = make('button', 's'); b.type = 'button'; b.dataset.id = s.id; b.setAttribute('aria-label', s.name); if (!touch) b.title = s.name;
      b.innerHTML = `<div class="tile">${skillIcon(s.icon || s.id)}</div><div class="cd"></div><div class="num"></div><div class="lk">${glyph.lock}<span></span></div><kbd></kbd>`;
      b.lastElementChild.textContent = s.key; b.querySelector('.lk span').textContent = s.unlockLevel ? `Lv ${s.unlockLevel}` : '';
      if (s.id === 'slash') { at(b, 0, 0); attack(b); } else if (touch && i > 8) { const [p, d, l] = FAR[i - 9]; at(b, l, d); b.style.setProperty('--lx', b.style.getPropertyValue('--x')); b.style.setProperty('--ly', b.style.getPropertyValue('--y')); b.classList.add('far'); at(b, p, d); press(b, () => on.skill(s.id)); }
      else { at(b, ...RING[(i - 1) % 8]); press(b, () => on.skill(s.id)); }
      host.append(b);
      slots[s.id] = { b, cd: b.querySelector('.cd'), num: b.querySelector('.num'), c: -1, locked: null, cool: false, dim: null };
      skillState(s.id, { cdMax: s.cdMax, locked: s.locked });
    });
    if (touch) { const d = make('button', 'dash'); d.type = 'button'; d.innerHTML = glyph.dash; d.setAttribute('aria-label', 'Dash'); at(d, 188, 92); press(d, () => on.dash()); host.append(d); }
  }
  function attack(b) { // the attack thumb can also turn the camera without lifting
    let x = 0, y = 0;
    const pid = press(b, e => { x = e.clientX; y = e.clientY; on.attackHold(true); }, () => on.attackHold(false));
    if (touch) b.addEventListener('pointermove', e => { if (pid() !== e.pointerId) return; on.look(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; });
  }
  const pulse = (el, c, ms) => { el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); };
  function skillState(id, { cdLeft = 0, cdMax = 1, locked = false, usable = true }) {
    const s = slots[id]; if (!s) return; locked = !!locked;
    if (s.locked !== locked) { if (s.locked) pulse(s.b, 'open', 900); s.locked = locked; s.b.classList.toggle('locked', locked); }
    const cool = cdLeft > 0.02, long = cdMax > 0.9; // short swings do not deserve a sweep
    if ((cool && long) !== s.cool) { s.cool = cool && long; s.b.classList.toggle('cool', s.cool); if (!s.cool) pulse(s.b, 'ready', 500); }
    if (s.cool) { const c = Math.round((1 - cdLeft / cdMax) * 100) / 100; if (c !== s.c) { s.c = c; s.cd.style.setProperty('--c', c); } }
    setText(s.num, s.cool ? (cdLeft < 1 ? cdLeft.toFixed(1) : Math.ceil(cdLeft)) : '');
    const dim = !usable && !locked; if (dim !== s.dim) { s.dim = dim; s.b.classList.toggle('dim', dim); }
  }

  // ---------- touch stick and look ----------
  const tray = $('.tray');
  if (touch) {
    const Z = $('.zoneL'), R = $('.zoneR'), st = $('.stick'), nub = st.firstElementChild; let sid = null, cx = 0, cy = 0; const M = 46, FAR = M * 1.9;
    const place = () => { st.style.transform = `translate(${cx}px,${cy}px)`; };
    const rest = () => { st.style.transform = `translate(calc(84px + var(--sl)),calc(${innerHeight - 92}px - var(--sb)))`; nub.style.transform = ''; };
    rest(); addEventListener('resize', () => sid === null && rest());
    for (const e of [Z, R, $('.pad')]) e.addEventListener('touchstart', stop, { passive: false });
    const move = e => {
      if (e.pointerId !== sid) return; let dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1;
      if (d > FAR) { const k = (d - FAR) / d; cx += dx * k; cy += dy * k; place(); dx = e.clientX - cx; dy = e.clientY - cy; d = FAR; } // the base trails a far thumb
      const k = Math.min(1, M / d); nub.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      const f = d < 7 ? 0 : Math.min(1, d / M) / d; on.move(dx * f, -dy * f);
    };
    Z.addEventListener('pointerdown', e => { if (sid !== null) return; sid = e.pointerId; grab(Z, sid); tray.classList.remove('on'); cx = Math.max(64, e.clientX); cy = Math.min(innerHeight - 64, e.clientY); place(); st.classList.add('on'); move(e); });
    Z.addEventListener('pointermove', move);
    const up = e => { if (e.pointerId !== sid) return; sid = null; st.classList.remove('on'); rest(); on.move(0, 0); };
    Z.addEventListener('pointerup', up); Z.addEventListener('pointercancel', up);
    const pts = new Map(); let pinch = 0; const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    R.addEventListener('pointerdown', e => { tray.classList.remove('on'); grab(R, e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) pinch = gap(); });
    R.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) on.look(dx, dy); else if (pts.size === 2) { const g = gap(); on.zoom((pinch - g) * 0.03); pinch = g; }
    });
    const off = e => pts.delete(e.pointerId); R.addEventListener('pointerup', off); R.addEventListener('pointercancel', off);
  }

  // ---------- zone, quest, prompt, boss, log ----------
  const zone = $('.zone'), quest = $(".qcard"), prompt = $('.prompt'), boss = $('.bossbar'), bossI = $('.bossbar i'), bossU = $('.bossbar u');
  const setZone = (n, sub = '') => { setText(zone.firstElementChild, n); setText(zone.lastElementChild, sub); };
  let qKey = '';
  function setQuest(q) {
    let key = q ? q.title + '|' + q.text : ''; for (const p of q?.progress || []) key += '|' + p.n + '/' + p.of + p.label; if (key === qKey) return; qKey = key;
    quest.classList.toggle('free', !q); quest.children[0].textContent = q ? q.title : 'Free roam'; quest.children[1].textContent = q?.text || '';
    const box = quest.children[2]; box.textContent = '';
    for (const p of q?.progress || []) {
      const r = make('div', p.n >= p.of ? 'pg ok' : 'pg'), i = make('i'); i.style.setProperty('--p', `${clamp(p.n / p.of) * 100}%`);
      r.append(make('span', '', p.label), make('span', '', `${Math.min(p.n, p.of)}/${p.of}`), i); box.append(r);
    }
  }
  let pText = null;
  function setPrompt(t) { t = t || null; if (pText === t) return; pText = t; prompt.hidden = !t; if (t) prompt.lastElementChild.textContent = t; }
  press(prompt, () => on.interact());
  function setBoss(b) { if (boss.hidden === !!b) { boss.hidden = !b; root.classList.toggle('bossing', !!b); } if (!b) return; setText(boss.firstElementChild, b.name); setScale(bossI, b.hp / b.max); setScale(bossU, b.hp / b.max); }
  const logs = { general: [], loot: [] }, lines = $('.lines'), tabs = [...root.querySelectorAll('.tabs button')]; let tab = 'general';
  const drawLog = () => lines.replaceChildren(...logs[tab].slice(-3).map(t => make('div', '', t)));
  function log(t, text) { const l = logs[t] || logs.general; l.push(text); if (l.length > 40) l.shift(); if (l === logs[tab]) drawLog(); }
  tabs.forEach(b => b.onclick = () => { tab = b.dataset.t; tabs.forEach(o => o.classList.toggle('on', o === b)); drawLog(); b.blur(); });
  const askPanel = n => { tray.classList.remove('on'); if (handlers.panel) handlers.panel(n); else togglePanel(n); };
  tray.querySelectorAll('button').forEach(b => b.onclick = () => { b.blur(); askPanel(b.dataset.n); });
  $('.menu').onclick = () => tray.classList.toggle('on');
  press(quest, () => { if (touch) askPanel('journal'); });
  if (touch) $('.mini').onclick = () => askPanel('map');

  // ---------- toasts, banner, flashes ----------
  const toasts = $('.toasts'), bans = $('.bans'), fl = $('.flash'), hurtEl = $('.hurt');
  function toast(text, kind = 'info') { const t = make('div', `toast ${kind}`, text); toasts.append(t); while (toasts.children.length > 3) toasts.firstChild.remove(); setTimeout(() => t.remove(), 2950); }
  /** the picture goes black and comes back, under the buttons; resolves when it is there */
  const shade = make('div', 'shade'); root.prepend(shade); const dark = b => new Promise(r => { shade.classList.toggle('on', b); setTimeout(r, 340); });
  function banner(title, sub = '') { const b = make('div', 'banner'); b.append(make('h2', '', title)); if (sub) b.append(make('p', '', sub)); bans.replaceChildren(b); setTimeout(() => b.remove(), 3000); }
  const flash = (color = '#fff', ms = 250) => { fl.style.background = color; fl.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); };
  const hurt = (k = 1) => hurtEl.animate([{ opacity: clamp(0.35 + k * 0.65) }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });

  // ---------- world tags and damage numbers ----------
  const tags = new Map(), tagHost = $('.tags');
  function newTag(id) {
    const e = make('div', 'tag enemy'), inner = make('div'), line = make('div', 't'), name = make('span'), sub = make('span', 'sub'), hb = make('div', 'hb'), bar = make('i');
    line.append(name, sub); hb.append(bar); inner.append(line, hb); e.append(inner); tagHost.append(e);
    const t = { e, name, sub, hb, bar, vis: true, kind: 'enemy', sv: '', hp: true }; tags.set(id, t); return t;
  }
  function tag(id, o) {
    const t = tags.get(id) || newTag(id), vis = o.visible !== false;
    if (vis !== t.vis) { t.vis = vis; t.e.style.display = vis ? '' : 'none'; }
    if (!vis) return;
    const kind = o.kind || 'enemy'; if (t.kind !== kind) { t.kind = kind; t.e.className = `tag ${kind}`; }
    const x = Math.round(o.x * 2) / 2, y = Math.round(o.y * 2) / 2; if (x !== t.x || y !== t.y) { t.x = x; t.y = y; t.e.style.transform = `translate3d(${x}px,${y}px,0)`; }
    setText(t.name, o.text || ''); const sub = o.sub || ''; if (t.sv !== sub) { t.sv = sub; t.sub.textContent = sub; t.sub.style.marginLeft = sub ? '8px' : ''; }
    const show = o.max > 0; if (show !== t.hp) { t.hp = show; t.hb.style.display = show ? '' : 'none'; } if (show) setScale(t.bar, o.hp / o.max);
  }
  const untag = id => { const t = tags.get(id); if (t) { t.e.remove(); tags.delete(id); } };
  const pool = [], dmgHost = $('.dmgs'); let di = 0;
  for (let i = 0; i < 36; i++) { const e = make('div', 'dm'), b = make('b'); e.append(b); dmgHost.append(e); pool.push({ e, b, run: null }); }
  const pose = (x, y, k) => `translate(-50%,-50%) translate(${x}px,${y}px) scale(${k})`;
  function damage(x, y, text, kind = 'hit') {
    const p = pool[di++ % pool.length], dx = (di % 2 ? 1 : -1) * (10 + Math.random() * 26), big = kind === 'crit' ? 1.6 : 1.3, calm = kind === 'heal' || kind === 'xp';
    p.e.className = `dm ${kind}`; p.e.style.transform = `translate3d(${x}px,${y}px,0)`; p.b.textContent = text; p.run?.cancel();
    p.run = p.b.animate(calm
      ? [{ transform: pose(0, 6, 0.6), opacity: 0 }, { transform: pose(0, -12, 1.1), opacity: 1, offset: 0.2 }, { transform: pose(0, -58, 1), opacity: 0 }]
      : [{ transform: pose(0, 0, big * 1.3), opacity: 0 }, { transform: pose(dx * 0.3, -14, big), opacity: 1, offset: 0.1 }, { transform: pose(dx * 0.6, -32, 1), opacity: 1, offset: 0.3 }, { transform: pose(dx, -38, 1), opacity: 1, offset: 0.65 }, { transform: pose(dx * 1.15, -20, 0.7), opacity: 0 }],
    { duration: kind === 'crit' ? 1000 : 800, easing: 'ease-out' });
  }

  // ---------- maps ----------
  // Yaw is a heading like rotation.y: forward = (sin yaw, cos yaw), so north (-Z) is PI.
  const mc = $('.mini canvas'), mg = mc.getContext('2d'), nEl = $('.mini .n'); let frame = 0, css = 0;
  addEventListener('resize', () => { css = 0; });
  function blip(g, x, y, kind, s, t) {
    g.fillStyle = BLIP[kind] || '#fff'; g.strokeStyle = '#2b1d20'; g.lineWidth = s * 0.5; g.beginPath();
    if (kind === 'quest') { const k = s * (1.45 + Math.sin(t / 220) * 0.2); g.moveTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.lineTo(x - k, y); g.closePath(); }
    else g.arc(x, y, s * (BLIP_SIZE[kind] || 0.9), 0, 7);
    g.stroke(); g.fill();
  }
  function arrow(g, x, y, a, s) {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.7, s * 0.8); g.lineTo(0, s * 0.42); g.lineTo(-s * 0.7, s * 0.8); g.closePath();
    g.lineWidth = s * 0.35; g.lineJoin = 'round'; g.strokeStyle = '#173f4c'; g.stroke(); g.fillStyle = '#d8fffb'; g.fill(); g.restore();
  }
  function drawMaps(g, maps) { for (const m of maps) { const y = (m.z0 - m.z + 128) * 2, h = (m.z1 - m.z0) * 2; g.drawImage(m.canvas, 0, y, 512, h, m.x - 128, m.z0 - 0.2, 256, m.z1 - m.z0 + 0.4); } } // each land draws only the strip that is its own
  function minimap(maps, { x, z, yaw, heroYaw, blips = [], night = 0 }) {
    if (touch && frame++ % 2) return;
    css ||= mc.clientWidth || 100; const D = Math.round(css * Math.min(devicePixelRatio || 1, 2)); if (mc.width !== D) mc.width = mc.height = D;
    const c = D / 2, k = c / (touch ? 28 : 36), rot = yaw - Math.PI, cr = Math.cos(rot), sr = Math.sin(rot);
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#5b8f55'; mg.fillRect(0, 0, D, D);
    mg.translate(c, c); mg.rotate(rot); mg.scale(k, k); mg.translate(-x, -z);
    drawMaps(mg, maps);
    mg.setTransform(1, 0, 0, 1, 0, 0);
    if (night > 0.01) { mg.globalCompositeOperation = 'multiply'; mg.globalAlpha = night; mg.fillStyle = '#4a5fd0'; mg.fillRect(0, 0, D, D); mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; }
    const s = D * (touch ? 0.034 : 0.023), rim = c - s * 2.6, now = performance.now();
    for (const b of blips) {
      const dx = (b.x - x) * k, dz = (b.z - z) * k, d = Math.hypot(dx, dz); let px = dx * cr - dz * sr, py = dx * sr + dz * cr;
      if (d > rim) { if (b.kind !== 'quest' && b.kind !== 'boss' && b.kind !== 'gate') continue; px *= rim / d; py *= rim / d; } // goals stick to the rim
      blip(mg, c + px, c + py, b.kind, s, now);
    }
    arrow(mg, c, c, yaw - heroYaw, D * (touch ? 0.08 : 0.056));
    const r = css / 2 - 3; nEl.style.transform = `translate(${(sr * r).toFixed(1)}px,${(-cr * r).toFixed(1)}px)`;
  }
  function drawBigMap(cv, d) {
    const S = cv.width = cv.height = 900, g = cv.getContext('2d'), k = S / 256, mid = d.mid || { x: 0, z: 0 }, X = v => (v - mid.x + 128) * k, Z = v => (v - mid.z + 128) * k;
    g.fillStyle = '#6a9d5c'; g.fillRect(0, 0, S, S); g.save(); g.scale(k, k); g.translate(128 - mid.x, 128 - mid.z); drawMaps(g, d.maps || []); g.restore();
    for (const b of d.blips || []) { const x = X(b.x), y = Z(b.z); if (x > 0 && y > 0 && x < S && y < S) blip(g, x, y, b.kind, 10, 0); }
    g.font = '600 30px Fredoka,Nunito,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#2b2430d9'; g.fillStyle = '#fff6df';
    for (const [n, at] of PLACES[d.region] || PLACES.meadow) { const p = typeof at === 'string' ? regionOf(d.region || 'meadow').layout[at] : at, x = clamp((p.x + 128) * k, 125, S - 125), y = clamp((p.z + 128) * k - 20, 34, S - 16); g.strokeText(n, x, y); g.fillText(n, x, y); }
    if (d.x != null) arrow(g, X(d.x), Z(d.z), Math.PI - (d.heroYaw || 0), 22);
  }

  // ---------- panels ----------
  const layer = $('.layer'), cache = { settings: { sound: true, music: true, shake: true, quality: QUALITY, cycle: true } }; let open = null, veil = null, body = null, coinEl = null, sure = false;
  const row = (icon, icls, name, em, desc, cls = '') => {
    const r = make('div', `row ${cls}`), m = make('div', 'mid'), b = make('b', '', name); if (em) b.append(make('em', '', em)); m.append(b); if (desc) m.append(make('span', '', desc));
    if (icon) r.append(pic(`ic ${icls}`, icon)); r.append(m); return r;
  };
  const rarity = i => `r-${String(i.rarity || 'common').toLowerCase().replace(/[^a-z]/g, '')}`;
  const shopIcon = i => /hp|health/i.test(i.id) ? glyph.hp : /mp|mana/i.test(i.id) ? glyph.mp : swordIcon(i.color);
  const render = {
    stats(d) {
      if (d.points) body.append(make('p', 'pointsline', `${d.points} point${d.points > 1 ? 's' : ''} to spend`));
      for (const [k, n, t] of [['str', 'Strength', 'Hits harder'], ['vit', 'Vitality', 'More health'], ['spi', 'Spirit', 'More mana, stronger magic'], ['agi', 'Agility', 'Faster, more critical hits']]) {
        const r = row(null, '', n, '', t), b = iconBtn('plus', glyph.plus, `Raise ${n}`, () => on.spend(k)); b.disabled = !d.points; r.append(make('div', 'val', d[k] ?? 0), b); body.append(r);
      }
      const g = make('div', 'der'); for (const [l, v] of d.derived || []) { const c = make('div'); c.append(make('span', '', l), make('b', '', v)); g.append(c); } body.append(g);
    },
    bag(d) {
      if (d.charms?.length) { body.append(make('h4', '', 'Charm, one at a time')); for (const c of d.charms) { const r = row(charmIcon(c.id, c.color), 'sw', c.name, '', c.desc, c.on ? 'r-legendary' : ''), b = btn(`btn${c.on ? ' alt' : ''}`, c.on ? 'Take off' : 'Wear', () => on.charm(c.id)); r.append(b); body.append(r); } }
      body.append(make('h4', '', 'Swords'));
      for (const i of d.items || []) { const r = row(swordIcon(i.color), 'sw', i.name, i.atk != null ? `+${i.atk} attack` : '', i.desc, rarity(i)), b = btn('btn', i.equipped ? 'In hand' : 'Equip', () => on.equip(i.id)); b.disabled = !!i.equipped; r.append(b); body.append(r); }
      if (d.mats?.length) { body.append(make('h4', '', 'For the forge')); const g = make('div', 'mats'); for (const m of d.mats) { const c = make('div'); c.append(pic('ic', matIcon(m.id, m.color)), make('b', '', m.n), make('span', '', m.name)); g.append(c); } body.append(g); }
    },
    forge(d) {
      if (d.ups.length) body.append(make('h4', '', 'Make it sharper'));
      for (const i of d.ups) { const r = row(swordIcon(i.color), 'sw', i.name, `+${i.atk} to +${i.to}`, `${i.coinsNeed} coins and any ${i.low} finds (you have ${i.have})`, rarity(i)), b = btn('btn', 'Sharpen', () => on.upgrade(i.id)); b.disabled = !i.ok; r.append(b); body.append(r); }
      if (d.make.length) body.append(make('h4', '', 'New swords'));
      for (const i of d.make) { const r = row(swordIcon(i.color), 'sw', i.name, `+${i.atk} attack`, i.desc, rarity(i)), m = r.querySelector('.mid'), b = btn('btn', 'Forge', () => on.craft(i.id)); for (const c of i.cost) m.append(make('small', c.have >= c.n ? 'need ok' : 'need', `${c.name} ${Math.min(c.have, c.n)}/${c.n}${c.have >= c.n ? '' : ', from ' + c.from.toLowerCase()}`)); m.append(make('small', d.coins >= i.price ? 'need ok' : 'need', `${i.price} coins`)); b.disabled = !i.ok; r.append(b); body.append(r); }
      if (!d.make.length && !d.ups.length) body.append(make('p', '', 'Nothing left to improve. Bram is almost sad about it.'));
    },
    journal(d) {
      for (const q of d.quests) { const r = row(null, '', q.title, q.kind === 'Main' ? 'Main story' : q.kind, q.text, `jq${q.on ? ' on' : ''}${q.kind === 'Done' ? ' lockd' : ''}`); if (q.of) r.querySelector('.mid').append(make('small', 'need', `${Math.min(q.n || 0, q.of)} of ${q.of}`)); if (q.kind === 'Main' || q.can) { const b = btn(`btn${q.on ? ' alt' : ''}`, q.on ? 'Shown' : 'Show me', () => on.track(q.id)); b.disabled = !!q.on; r.append(b); } body.append(r); }
      body.append(make('h4', '', 'Found so far')); const g = make('div', 'der'); for (const [l, n, of] of d.counts) { const c = make('div'); c.append(make('span', '', l), make('b', '', `${n}/${of}`)); g.append(c); } body.append(g);
      body.append(make('h4', '', 'Creatures')); for (const f of d.foes) { const r = row(null, '', f.n ? f.name : '???', f.n ? `met ${f.n}` : '', f.n ? f.note : 'Not met yet', f.n ? '' : 'lockd'); body.append(r); }
    },
    shop(d) {
      for (const i of d.items || []) { const r = row(shopIcon(i), 'sw', i.name, '', i.desc, rarity(i)), b = btn('btn', i.owned ? 'Owned' : `${i.price} coins`, () => on.buy(i.id)); b.disabled = !!i.owned || d.coins < i.price; r.append(b); body.append(r); }
    },
    skills(d) {
      for (const s of Array.isArray(d) ? d : skills) { const r = row(skillIcon(s.icon || s.id), '', s.name, s.locked ? (s.from ? s.from : `Unlocks at Lv ${s.unlockLevel}`) : [s.mp ? `${s.mp} mana` : '', s.cdMax > 0.9 ? `${s.cdMax}s` : ''].filter(Boolean).join(' · '), s.desc, s.locked ? 'lockd' : ''); if (!touch) r.append(make('div', 'val', s.key)); body.append(r); }
    },
    map(d) { const c = make('canvas', 'bigmap'); body.append(c); drawBigMap(c, d); },
    settings(d) {
      const put = (k, v) => { d[k] = v; on.setting(k, v); if (open === 'settings') refresh(); };
      for (const [k, n] of [['sound', 'Sound'], ['music', 'Music'], ['shake', 'Camera shake'], ['cycle', 'Day and night cycle']]) { const r = row(null, '', n), b = btn(`sw-t${d[k] ? ' on' : ''}`, null, () => put(k, !d[k])); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!d[k]); b.setAttribute('aria-label', n); r.append(b); body.append(r); }
      const q = row(null, '', 'Graphics'), seg = make('div', 'seg'); [['Light', 0], ['Full', 1]].forEach(([n, v]) => seg.append(btn(+d.quality === v ? 'on' : '', n, () => put('quality', v)))); q.append(seg);
      const t = row(null, '', 'Time of day'); t.append(btn('btn', 'Skip ahead', () => on.skipTime()));
      const z = row(null, '', 'Progress', '', 'Saved on this device'); z.append(btn(`btn ${sure ? 'sure' : 'alt'}`, sure ? 'Tap again to erase' : 'Start over', () => { if (!sure) { sure = true; refresh(); } else { sure = false; on.setting('reset', true); if (open === 'settings') refresh(); } }));
      body.append(q, t, z);
    },
  };
  function refresh() { const top = body.scrollTop, d = cache[open] || {}; body.textContent = ''; render[open](d); coinEl.hidden = d.coins == null; if (d.coins != null) coinEl.lastElementChild.textContent = d.coins; body.scrollTop = top; }
  function openPanel(name, data) {
    if (!render[name]) return; if (data) cache[name] = name === 'settings' ? { ...cache.settings, ...data } : data;
    if (open === name) return refresh(); // same panel: new numbers, no entrance, same scroll
    veil?.remove(); open = name; sure = false; tray.classList.remove('on');
    veil = make('div', 'veil'); const p = make('div', `panel card${name === 'map' ? ' wide' : ''}`), h = make('header'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', PANELS[name]);
    coinEl = pic('coins', glyph.coin + '<span></span>'); h.append(make('h2', '', PANELS[name]), coinEl, iconBtn('x', glyph.close, 'Close', () => closePanel()));
    body = make('div', 'body'); p.append(h, body); veil.append(p); veil.addEventListener('pointerdown', e => { if (e.target === veil) closePanel(); }); layer.append(veil); refresh();
  }
  function closePanel(silent) { if (!open) return; const was = open; open = null; veil.remove(); veil = body = null; if (silent !== true) on.close(was); }
  function togglePanel(name, data) { if (open === name) closePanel(); else openPanel(name, data); }

  // ---------- dialogue ----------
  let dlg = null;
  function dialogue({ who, role = '', lines: say = [], choices = [] }) {
    closeDialogue(); closePanel(true); root.classList.add('talking');
    return new Promise(resolve => {
      const e = make('div', 'dlg card'), h = make('h3', '', who), p = make('p'), ch = make('div', 'ch'), nx = make('div', 'nx', '▾'), born = performance.now();
      if (role) h.append(make('small', '', role)); e.append(pic('pic', portrait[String(who).toLowerCase()] || portrait.hero), h, p, ch, nx); layer.append(e);
      let li = 0, n = 0, timer = 0, full = '';
      const finish = id => { if (dlg !== me) return; clearInterval(timer); e.remove(); dlg = null; root.classList.remove('talking'); resolve(id); };
      const isLast = () => li >= say.length - 1;
      const done = () => { clearInterval(timer); n = full.length; p.textContent = full; nx.hidden = isLast() && choices.length > 0; if (isLast() && !ch.children.length) choices.forEach((c, i) => ch.append(btn(`btn${i ? ' alt' : ''}`, c.label, ev => { ev.stopPropagation(); finish(c.id); }))); };
      const type = () => { full = String(say[li] ?? ''); n = 0; nx.hidden = true; clearInterval(timer); timer = setInterval(() => { n += 2; if (n >= full.length) done(); else p.textContent = full.slice(0, n); }, 28); };
      const next = tap => { if (performance.now() - born < 180) return; if (n < full.length) done(); else if (!isLast()) { li++; type(); } else if (!tap || !choices.length) finish(choices[0]?.id); };
      e.onclick = () => next(true); const me = dlg = { next, finish }; type();
    });
  }
  const closeDialogue = () => dlg?.finish(undefined);

  // ---------- title and death ----------
  let title = null, dead = null;
  function showTitle() {
    if (title) return; root.classList.add('titled'); title = make('div', 'title');
    title.innerHTML = `<div class="logo" role="heading" aria-level="1" aria-label="Larkmoon Fields"><span>Larkm<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="19.500" fill="#ffc83d"/><circle cx="20" cy="20" r="12" fill="#fff0b0"/></svg><svg viewBox="0 0 40 40"><path d="M29 2.500A19.500 19.500 0 1 0 38 28 16.500 16.500 0 0 1 29 2.500Z" fill="#dff8ff"/></svg>n</span><span class="f">Fields</span></div>`;
    title.append(btn('big', 'Play', () => on.start())); layer.append(title);
  }
  function hideTitle() { if (!title) return; const t = title; title = null; t.classList.add('out'); t.querySelector('button').disabled = true; root.classList.remove('titled'); setTimeout(() => t.remove(), 650); }
  function death(b) {
    root.classList.toggle('dead', !!b);
    if (b && !dead) { closePanel(true); closeDialogue(); dead = make('div', 'death'); dead.append(make('h2', '', 'You fell'), btn('big', 'Get up', () => on.respawn())); layer.append(dead); } else if (!b && dead) { dead.remove(); dead = null; }
  }

  return {
    dark, setHero, setSkills, skillState, setZone, setQuest, setPrompt, setBoss, toast, banner, log, tag, untag, damage, dialogue, closeDialogue,
    advanceDialogue: () => dlg?.next(false), openPanel, togglePanel, closePanel, minimap, showTitle, hideTitle, death, hurt, flash, mobile: touch,
    get panel() { return open; }, get dialogueOpen() { return !!dlg; }, get panelOpen() { return !!(open || dlg); },
  };
}
