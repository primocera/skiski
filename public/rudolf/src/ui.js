// HUD, touch controls, speech and the end card. DOM only; the game gets callbacks through `on`.
import { MOBILE, clamp } from './shared.js';
const S = (b, v = 24) => `<svg viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const star = 'M12 2.6l2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5L2.7 9.4l6.5-.8z';
export const ICON = {
  runner: S('<path d="M2 17h13c4 0 6-2 6-5.500S18 7 16.500 9"/><path d="M6 17v-5M12 17v-5M3 12h11"/>'), bells: S('<path fill="currentColor" d="M12 3c-3.600 0-5.400 2.600-5.400 6 0 4-2 5.200-2 7h14.800c0-1.800-2-3-2-7 0-3.400-1.800-6-5.400-6z"/><path d="M10 20h4"/>'), engine: S(`<path fill="currentColor" d="${star}"/>`),
  deer: S('<path d="M8.500 9C6 8.500 4.500 7 4.500 4M5 6.500H2.500M15.500 9c2.500-.5 4-2 4-5M19 6.500h2.500"/><path fill="currentColor" d="M12 21c-3 0-4.500-2.500-4.700-6.500C7.200 11 9 8.500 12 8.500s4.800 2.500 4.700 6C16.500 18.500 15 21 12 21z"/>'), gift: S('<path d="M4 11h16v9H4zM3 7.500h18V11H3zM12 7.500V20"/><path d="M12 7.500C9 7.500 7 6.500 7 4.800S10.500 2.500 12 7.500c1.500-5 5-4.400 5-2.700s-2 2.700-5 2.700z"/>'),
  sleigh: S('<path d="M3 19h14c3 0 4.500-1.500 4.500-4"/><path fill="currentColor" d="M4 6c0 6 2 9 6 9h6c2.500 0 3.500-3 3.500-6-3 0-3.500 2.500-6 2.500C9 11.500 8 6 4 6z"/>'), jump: S('<path stroke-width="3" d="M5 13l7-8 7 8M12 5.500V20"/>'), nose: S('<circle cx="12" cy="12" r="4.600" fill="#fff" stroke="none"/><path stroke="#fff" d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/>'),
  sound: S('<path fill="currentColor" d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.500a8 8 0 0 1 0 11"/>'), mute: S('<path fill="currentColor" d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'), starC: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffd34d" stroke="#b4691a" stroke-width="1.500" stroke-linejoin="round" d="${star}"/></svg>`,
};
const MED = { 3: ['#ffd95e', '#e79a1c', '#fff3c0'], 2: ['#e4ebf7', '#94a4c4', '#ffffff'], 1: ['#e9a06a', '#a85c2c', '#ffd9b8'], 0: ['#d7cdbf', '#a89b8a', '#efe7da'] };
export const medal = n => { const [a, b, c] = MED[n]; return `<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M12 2h10l5 20H17zM36 2H26l-5 20h10z" fill="#cf2433"/><path d="M12 2h5l5 20h-5zM36 2h-5l-5 20h5z" fill="#fff" opacity=".35"/><circle cx="24" cy="39" r="18" fill="${b}"/><circle cx="24" cy="38" r="15.500" fill="${a}"/><path transform="translate(9.600 23.600) scale(1.200)" fill="${b}" d="${star}"/><path d="M13 32a13 13 0 0 1 9-7" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`; };
const make = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; if (t === 'button') e.type = 'button'; return e; };

export function createUI(root, on) {
  if (MOBILE) root.classList.add('touch'); root.classList.add('titled');
  root.innerHTML = `<div class="zl"></div><div class="zr"></div><div class="stick idle"><i></i></div><div class="marks"></div><div class="hud"><div class="trk" hidden></div><div class="top"><div class="cnt" hidden>${ICON.starC}<span>0</span></div><button type="button" class="snd" aria-label="Sound">${ICON.sound}</button></div>
    <button type="button" class="act" hidden><span></span><kbd>E</kbd></button><div class="pad"><button type="button" class="b2" aria-label="Glow">${'<u></u>' + ICON.nose}<kbd>F</kbd></button><button type="button" class="b1" aria-label="Jump">${ICON.jump}<kbd>Space</kbd></button></div></div><div class="layer"></div>`;
  const $ = s => root.querySelector(s), layer = $('.layer'), stop = e => e.cancelable && e.preventDefault();
  for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'touchmove']) document.addEventListener(t, stop, { passive: false }); root.addEventListener('contextmenu', stop);
  const grab = (e, id) => { try { e.setPointerCapture(id); } catch { /* finger already lifted */ } };
  function press(el, down, up) { let pid = null; el.addEventListener('pointerdown', e => { if (e.button || pid !== null) return; e.preventDefault(); e.stopPropagation(); pid = e.pointerId; grab(el, pid); el.classList.add('press'); on.any(); down(); }); const end = e => { if (e.pointerId !== pid) return; pid = null; el.classList.remove('press'); up?.(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end); el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { e.stopPropagation(); down(); up?.(); } }); }
  press($('.b1'), () => on.jump(true), () => on.jump(false)); press($('.b2'), () => on.nose(true), () => on.nose(false)); press($('.act'), () => on.act()); press($('.snd'), () => on.sound());

  // floating stick on the left, look on the right
  const Z = $('.zl'), Rz = $('.zr'), st = $('.stick'), nub = st.firstElementChild, M = 44; let sid = null, cx = 0, cy = 0, lid = null, lx = 0, ly = 0;
  const place = () => { st.style.transform = `translate(${cx}px,${cy}px)`; }, rest = () => { cx = 84; cy = innerHeight - 92; place(); nub.style.transform = ''; }; rest(); addEventListener('resize', () => sid === null && rest());
  const mv = e => { if (e.pointerId !== sid) return; let dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1; const F = M * 1.8; if (d > F) { const k = (d - F) / d; cx += dx * k; cy += dy * k; place(); dx = e.clientX - cx; dy = e.clientY - cy; d = F; } const k = Math.min(1, M / d); nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; const f = d < 6 ? 0 : Math.min(1, d / M) / d; on.move(dx * f, -dy * f); };
  Z.addEventListener('pointerdown', e => { on.any(); if (e.pointerType === 'mouse') { lid = e.pointerId; lx = e.clientX; ly = e.clientY; grab(Z, lid); return; } if (sid !== null) return; sid = e.pointerId; grab(Z, sid); cx = Math.max(60, e.clientX); cy = Math.min(innerHeight - 60, e.clientY); place(); st.classList.add('on'); st.classList.remove('idle'); mv(e); }); Z.addEventListener('pointermove', mv);
  const up = e => { if (e.pointerId === lid) lid = null; if (e.pointerId !== sid) return; sid = null; st.classList.remove('on'); st.classList.add('idle'); rest(); on.move(0, 0); }; for (const t of ['pointerup', 'pointercancel']) Z.addEventListener(t, up);
  Rz.addEventListener('pointerdown', e => { on.any(); if (lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; grab(Rz, lid); on.tap?.(); }); const look = e => { if (e.pointerId !== lid) return; on.look(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; }; Rz.addEventListener('pointermove', look); Z.addEventListener('pointermove', look); for (const t of ['pointerup', 'pointercancel']) Rz.addEventListener(t, up);

  // tracker
  const trk = $('.trk'); let tk = '';
  function track(items, text) { const key = JSON.stringify([items, text]); if (key === tk) return; const old = tk ? JSON.parse(tk)[0] : null; tk = key; trk.hidden = !items; trk.innerHTML = ''; (items || []).forEach((it, i) => { const s = make('span', it.on ? 'on' : it.now ? 'now' : '', ICON[it.icon]); if (it.on && old?.[i] && !old[i].on && old[i].icon === it.icon) s.classList.add('pop'); if (it.name) s.title = it.name; trk.append(s); }); if (text) trk.append(make('b', '', text)); }
  // world markers, kept on screen
  const marks = new Map(), host = $('.marks');
  function mark(list) { // [{id, icon, x, y, behind}] in pixels
    const seen = new Set(); for (const m of list) { seen.add(m.id); let e = marks.get(m.id); if (!e) { e = make('div', 'mk', `<i></i>${ICON[m.icon]}`); host.append(e); marks.set(m.id, e); } const W = innerWidth, H = innerHeight, t = 84, b = MOBILE ? 215 : 90, s = 34; let { x, y } = m, edge = false; const ax = x - W / 2, ay = y - H / 2; if (m.behind || x < s || x > W - s || y < t || y > H - b) { edge = true; const k = Math.min((W / 2 - s) / Math.max(1, Math.abs(ax)), (ay > 0 ? H / 2 - b : H / 2 - t) / Math.max(1, Math.abs(ay))); x = W / 2 + ax * k; y = H / 2 + ay * k; } e.classList.toggle('edge', edge); if (edge) e.style.setProperty('--a', `${Math.atan2(ay, ax)}rad`); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    for (const [id, e] of marks) if (!seen.has(id)) { e.remove(); marks.delete(id); }
  }
  // speech
  let sayQ = null, el = null, typed = 0, full = '', done = null;
  function line() { const [who, text] = sayQ[0]; el?.remove(); el = make('div', 'say', '<h2></h2><p></p>'); el.firstChild.textContent = who; full = text; typed = 0; el.addEventListener('pointerdown', e => { e.preventDefault(); on.any(); next(); }); layer.append(el); }
  function say(lines, cb) { sayQ = lines.slice(); done = cb; root.classList.add('quiet'); on.move(0, 0); line(); }
  function next() { if (!sayQ) return; if (typed < full.length) { typed = full.length; el.lastChild.textContent = full; return; } sayQ.shift(); on.blip('ui'); if (sayQ.length) line(); else { el.remove(); el = null; sayQ = null; root.classList.remove('quiet'); const f = done; done = null; f?.(); } }
  let ec = -1; const act = $('.act'), b1 = $('.b1'), b2 = $('.b2'); let actT = null, mode = 'jump';
  return {
    say, next, track, mark, get talking() { return !!sayQ; }, get speaker() { return sayQ?.[0]?.[0]; }, get typing() { return !!sayQ && typed < full.length; },
    tick(dt) { if (sayQ && typed < full.length) { const a = typed; typed = Math.min(full.length, typed + dt * 46); if (Math.floor(typed / 3) !== Math.floor(a / 3)) on.blip('talk'); el.lastChild.textContent = full.slice(0, Math.floor(typed)); } },
    prompt(t) { if (t === actT) return; actT = t; act.hidden = !t; if (t) { act.firstElementChild.textContent = t; act.style.animation = 'none'; void act.offsetWidth; act.style.animation = ''; } },
    mode(m) { if (m === mode) return; mode = m; b1.hidden = m === 'none' || m === 'steer'; b2.hidden = m === 'none' || m === 'steer'; b1.querySelector('svg').outerHTML = m === 'drop' ? ICON.gift : ICON.jump; b1.setAttribute('aria-label', m === 'drop' ? 'Drop' : 'Jump'); st.hidden = m === 'none'; },
    energy(v) { v = Math.round(clamp(v) * 50) / 50; if (v !== ec) { ec = v; b2.style.setProperty('--e', v); } },
    stars(n) { const c = $('.cnt'); c.hidden = n == null; if (n != null) c.lastElementChild.textContent = n; },
    banner(t, sub, med) { layer.querySelector('.ban')?.remove(); const b = make('div', 'ban', med != null ? medal(med) : ''); if (t) b.append(t); if (sub) { const s = make('small'); s.textContent = sub; b.append(s); } layer.append(b); setTimeout(() => b.remove(), 2850); },
    pop(x, y, t, bad) { const e = make('div', 'pt' + (bad ? ' bad' : '')); e.textContent = t; e.style.left = x + 'px'; e.style.top = y + 'px'; layer.append(e); setTimeout(() => e.remove(), 960); },
    title(cont, fn) { const l = make('div', 'logo', '<h1>Rud<em>o</em>lf</h1>'), s = make('div', 'start'), b = make('span', '', cont ? 'Continue' : 'Play'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', cont ? 'Continue' : 'Play'); s.tabIndex = 0; s.append(b); layer.append(l, s); const go = () => { if (!s.isConnected) return; s.remove(); l.classList.add('out'); setTimeout(() => l.remove(), 800); root.classList.remove('titled'); on.any(); fn(); }; s.addEventListener('pointerup', go); s.addEventListener('click', go); this.start = go; },
    start: null,
    end(places, stars, total, cb) { const e = make('div', 'end', `<h2>Merry Christmas!</h2><div class="meds">${places.map(p => `<div>${medal(p.m)}${p.name}</div>`).join('')}</div><p>${ICON.starC} ${stars} of ${total}</p><div class="row" style="margin-top:14px"></div>`); const r = e.querySelector('.row'); [['Fly again', 'fly', ''], ['Stay a while', 'stay', 'alt']].forEach(([t, k, c]) => { const b = make('button', c); b.textContent = t; b.onclick = () => { e.remove(); on.any(); cb(k); }; r.append(b); }); layer.append(e); },
    quiet(b) { root.classList.toggle('quiet', b); }, sound(b) { $('.snd').innerHTML = b ? ICON.sound : ICON.mute; $('.snd').classList.toggle('off', !b); }, clear() { layer.innerHTML = ''; sayQ = null; root.classList.remove('quiet'); },
  };
}
