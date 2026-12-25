// Start-up, navigation, events and actions. Pages live in pages.js, sheets in sheets.js, numbers in metrics.js and engine.js.
import { GYM } from './gym.js';
import { OFFER, limits } from './offer.js';
import * as E from './engine.js';
import * as M from './metrics.js';
import { sprite, setFigure } from './body.js';
import { setTheme } from './theme.js';
import { readTrack } from './gpx.js';
import { demo } from './demo.js';
import { PAGES, TITLES, moveList } from './pages.js';
import * as H from './sheets.js';
import { logNote } from './advice.js';
import * as Up from './ascent.js';
import { KEY, $, S, setS, load, save, ui, on, dropUndo, T, t, esc, num, fix, palms, count, exName, ICON, btn, plan, night, setNight, LIST, today } from './core.js';

const view = $('#view'), dlg = $('#sheet'), toastEl = $('#toast'), layer = $('#coach'), still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- drawing ---------- */
const sig = n => n?.dataset?.a ? `[data-a="${n.dataset.a}"]` + ['m', 'v', 'i', 'n', 'id'].filter(k => n.dataset[k]).map(k => `[data-${k}="${CSS.escape(n.dataset[k])}"]`).join('') : n?.id ? '#' + CSS.escape(n.id) : n?.dataset?.tick ? `[data-tick="${n.dataset.tick}"]` : null;
// Replaces the content but keeps focus and scroll, sideways scrolled strips included.
function put(root, html) {
  const f = root.contains(document.activeElement) ? sig(document.activeElement) : null, y = root.scrollTop, x = [...root.querySelectorAll('.scrollx')].map(n => n.scrollLeft), op = [...root.querySelectorAll('details')].map(n => n.open);
  root.innerHTML = html; root.scrollTop = y; root.querySelectorAll('.scrollx').forEach((n, i) => { n.scrollLeft = x[i] || 0; }); root.querySelectorAll('details').forEach((n, i) => { n.open = !!op[i]; });
  if (f) root.querySelector(f)?.focus({ preventScroll: true });
}
const DOCK = ['today', 'train', 'body', 'season', 'calendar', 'work', 'form', 'rest', 'food', 'moves'], PHONE = ['today', 'train', 'body', 'food', 'form'];
function draw() {
  Up.backdrop();
  document.documentElement.lang = S.lang; setTheme(S.theme); setFigure(S.fig); if (M.fillPlan(S, Date.now())) save();
  const p = PAGES[ui.tab](Date.now()), names = TITLES(), item = (k, icon, cls) => btn('tab', `${icon}<span class="tip">${names[k]}</span>`, cls, `data-v="${k}" aria-label="${names[k]}"${ui.tab === k ? ' aria-current="page"' : ''}`);
  put(view, `${ui.demo ? '' : ui.saveFailed ? `<p class="banner">${T('Ta brskalnik ne dovoli shranjevanja. Ko zapreš stran, vpisi izginejo.', 'This browser blocks saving. Your entries disappear when you close the page.')}</p>` : ''}
    <header class="page"><p class="kick"><span>${p.k}</span><span class="brand">${ui.demo ? `<em>${T('Izmišljeni podatki', 'Made-up data')}</em>${btn('demo-end', T('Začni svoje', 'Start your own'), 'try')}` : ''}${t(GYM.app)}${OFFER.beta ? '<i>Beta</i>' : ''}</span></p><h1>${p.h[0]} <span>${p.h[1]}</span></h1><p class="facts">${p.f.map(x => `<span>${x}</span>`).join('')}</p></header><div class="grid">${p.html}</div>
    ${ui.demo ? `<p class="credit">${T('Izmišljena oseba, izmišljeni podatki.', 'Made-up athlete, made-up data.')}</p>` : ''}`);
  put($('#dock'), item('me', '<b>LM</b>', 'me') + DOCK.map(k => item(k, ICON[k], PHONE.includes(k) ? '' : 'wide')).join('') + btn('more', ICON.more, `more${PHONE.includes(ui.tab) || ui.tab === 'me' ? '' : ' sel'}`, `aria-label="${T('Vse strani', 'All pages')}"`));
  document.title = `${names[ui.tab]} · ${t(GYM.app)}`;
  if (ui.sheet) put(dlg, `<div class="in">${ui.sheet()}</div>`);
  Up.render(); placeToast();
}
// Numbers count up once, when a page arrives.
function countUp() {
  const l = [...view.querySelectorAll('[data-n]')].filter(n => n.dataset.d !== undefined).map(n => [n, +n.dataset.n, +n.dataset.d, n.textContent]), from = performance.now();
  const tick = now => { const p = Math.min(1, (now - from) / 900), e = 1 - (1 - p) ** 4; for (const [n, v, d, end] of l) if (n.isConnected) n.textContent = p < 1 ? fix(v * e, d) : end; if (p < 1) requestAnimationFrame(tick); };
  if (l.length) requestAnimationFrame(tick);
}
let moving = 0;
function arrive() { view.classList.remove('leave'); view.classList.add('enter'); [...view.querySelectorAll('.card')].forEach((c, i) => c.style.setProperty('--c', Math.min(i, 8))); countUp(); clearTimeout(moving); moving = setTimeout(() => view.classList.remove('enter'), 1900); }
// The old page fades, the photo stands alone for a moment, then the new cards come in.
const clearHash = () => { if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ } };
function go(tab) {
  clearHash();
  const change = tab !== ui.tab; ui.tab = tab; if (tab !== 'rest') ui.relax = null; clearTimeout(moving);
  if (!change || still.matches) { draw(); scrollTo(0, 0); return; }
  view.classList.remove('enter'); view.classList.add('leave'); document.querySelectorAll('#dock [data-v]').forEach(b => b.dataset.v === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  moving = setTimeout(() => { draw(); scrollTo(0, 0); arrive(); }, 300);
}
function open(fn) { ui.sheet = fn; put(dlg, `<div class="in">${fn()}</div>`); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; placeToast(); }
function close() { ui.sheet = null; if (dlg.open) dlg.close(); }
let toastT;
const placeToast = () => { const home = dlg.open ? dlg : document.body; if (toastEl.parentNode !== home) home.append(toastEl); };
function toast(msg, undo) {
  clearTimeout(toastT); ui.undo = undo || null;
  toastEl.innerHTML = `<div><span>${msg}</span>${undo ? btn('undo', T('Razveljavi', 'Undo')) : ''}</div>`; placeToast();
  toastT = setTimeout(() => { toastEl.innerHTML = ''; ui.undo = null; }, undo ? 7000 : 3500);
}
const fresh = () => { if (!ui.plan?.edited) ui.plan = null; };
function change(fn, msg) {
  const before = structuredClone(S); fn(); fresh(); save(); draw();
  if (msg) toast(msg, () => { setS(before); fresh(); save(); draw(); });
}
const set = (k, v) => { S[k] = v; save(); draw(); };
Object.assign(on, { draw, open, toast });

/* ---------- timer ---------- */
let restT;
function rest(run, sec = S.rest, name = T('Odmor', 'Rest')) {
  clearInterval(restT); const b = $('#timer'); b.hidden = !run; if (!run) return;
  ui.rest = Date.now() + sec * 1e3;
  const tick = () => { const s = Math.ceil((ui.rest - Date.now()) / 1000); if (s <= 0) { rest(false); navigator.vibrate?.(200); return; } b.firstChild.textContent = `${name} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  b.innerHTML = `<span class="grow"></span>${btn('rest-more', '+30 s')}${btn('rest-skip', T('Preskoči', 'Skip'))}`; tick(); restT = setInterval(tick, 250);
}

/* ---------- helpers ---------- */
function saveSession(ses, live = null, then = null, slow = S.slow) {
  close(); ui.force = null; ui.plan = null; rest(false);
  change(() => { S.sessions.push(ses); S.live = live; S.slow = slow; }, Date.now() - ses.t < E.FEED_WINDOW ? T('Shranjeno. Mišice so zdaj lačne.', 'Saved. Your muscles are hungry now.') : T('Shranjeno.', 'Saved.')); go('body'); Up.ascend(then);
}
const read = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const inside = (v, a, z) => { const n = read(v); return n !== null && n >= a && n <= z ? n : null; };
const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); toast(ok); } catch { toast(T('Kopiranje ni uspelo. Označi besedilo in ga kopiraj ročno.', 'Copy failed. Select the text and copy it by hand.')); } };
async function give(blob, name) {   // share sheet where there is one, otherwise a download
  const file = new File([blob], name, { type: blob.type });
  try { if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  if (self !== top) return toast(T('Tu deljenje ni mogoče. Pridrži sliko in jo shrani.', 'Sharing is blocked here. Press and hold the image to save it.'));
  download(blob, name);
}
function download(blob, name) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const json = o => new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' });
const choose = (accept, multiple, fn) => { const i = Object.assign(document.createElement('input'), { type: 'file', accept, multiple }); i.onchange = () => i.files.length && fn([...i.files]); i.click(); };
export function restore(text) {
  let o; try { o = JSON.parse(text); } catch { o = null; }
  if (!o || !Array.isArray(o.sessions)) return toast(T('To ni prava kopija podatkov.', 'That is not a valid copy.'));
  if (ui.demo) { ui.demo = false; setS(ui.real); }
  close(); ui.plan = null; change(() => setS({ ...E.clean(o), ready: true }), T('Podatki obnovljeni.', 'Data restored.'));
}
const same = a => S.acts.some(x => Math.abs(x.t - a.t) < 60e3 && x.sport === a.sport);
export async function importTracks(files) {
  const got = []; let bad = 0, dup = 0;
  for (const f of files) { let a = null; try { a = f.size < 40e6 ? readTrack(await f.text()) : null; } catch { a = null; } if (!a) bad++; else if (same(a) || got.some(x => x.t === a.t)) dup++; else got.push(a); }
  if (got.length === 1) { ui.act = { ...got[0], file: true, feel: 'ok' }; open(H.shActEdit); }
  else if (got.length) { close(); change(() => S.acts.push(...got.map(a => ({ ...a, feel: 'ok' }))), T(`Uvoženo: ${got.length}.`, `Imported: ${got.length}.`)); go('work'); Up.ascend(); }
  if (!got.length) toast(dup ? T('Ta aktivnost je že vpisana.', 'This activity is already logged.') : T('V datoteki ni aktivnosti s časom in razdaljo.', 'No activity with time and distance in this file.'));
  else if (bad) toast(T(`${bad} datotek ni bilo mogoče prebrati.`, `${bad} files could not be read.`));
}
const editDay = fn => { let x = S.plan.find(y => y.d === ui.day); if (!x) { x = { d: ui.day, k: 'rest', min: 40 }; S.plan.push(x); S.plan.sort((a, b) => a.d < b.d ? -1 : 1); } fn(x); save(); draw(); };

/* ---------- rep coach ---------- */
let coach = null, past = [];   // past: the list the open coach reads its corrections from, kept current by saveSet
async function openCoach(id) {
  close(); layer.hidden = false; document.body.classList.add('locked'); layer.innerHTML = `<p class="wait">${T('Odpiram pregled ponovitev …', 'Opening the rep check …')}</p>`;
  past = [...S.form];
  try {
    const m = await import('./coach/index.js'); if (layer.hidden) return;
    layer.innerHTML = '<div class="root"></div>' + btn('coach-close', ICON.close, 'icon x', `aria-label="${T('Zapri pregled ponovitev', 'Close the rep check')}"`);
    coach = m.mountCoach(layer.firstChild, { lang: S.lang, heightCm: S.cm, setHeight: cm => { S.cm = inside(cm, 120, 230); save(); }, exerciseId: m.EXERCISES_COACHED.includes(id) ? id : undefined, onSave: saveSet, calibration: past, mark: limits().mark ? OFFER.address || t(GYM.app) : null });
  } catch (e) { console.error(e); closeCoach(); toast(T('Pregled ponovitev se ni odprl. Poskusi znova s povezavo.', 'The rep check did not open. Try again while online.')); }
}
function closeCoach() { try { coach?.destroy(); } finally { coach = null; layer.hidden = true; layer.innerHTML = ''; document.body.classList.remove('locked'); draw(); Up.ascend(); } }
const shrink = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onerror = () => ok(null); i.onload = () => { const k = Math.min(1, 200 / Math.max(i.width, i.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(i.width * k), height: Math.round(i.height * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.72)); }; i.src = src; });
// A result with the same time is an update (a correction or a new weight), so the set is logged only once.
export async function saveSet(raw) {
  const r = E.clean({ form: [{ ...raw, thumb: await shrink(raw.thumb) }] }).form[0]; if (!r) return;
  const seen = past.findIndex(x => x.t === r.t && x.exId === r.exId); if (seen >= 0) past[seen] = r; else past.push(r);
  const at = S.form.findIndex(x => x.t === r.t && x.exId === r.exId), extra = { ...(r.kg ? { kg: r.kg } : {}), ...(r.reps.length ? { reps: r.reps.length } : {}) }, ses = [...S.sessions].reverse().find(x => Math.abs(r.t - x.t) < 3 * E.H);
  if (at >= 0) { S.form[at] = r; const x = (S.live || ses)?.ex.find(y => y.id === r.exId); if (x) Object.assign(x, extra); save(); return; }
  S.form = [...S.form, r].sort((a, b) => a.t - b.t).slice(-60);
  if (S.live) { const x = S.live.ex.find(y => y.id === r.exId); if (x) Object.assign(x, extra, { done: Math.min(3, x.done + 1) }); else S.live.ex.push({ id: r.exId, m: E.EX[r.exId].main[0], sets: 3, done: 1, ...extra }); }
  else if (ses) { const x = ses.ex.find(y => y.id === r.exId); if (x) Object.assign(x, extra, { sets: Math.min(20, x.sets + 1) }); else ses.ex.push({ id: r.exId, sets: 1, ...extra }); }
  else S.sessions.push({ t: r.t, feel: 'ok', ex: [{ id: r.exId, sets: 1, ...extra }], muscles: [] });
  fresh(); save(); toast(T('Serija je v dnevniku.', 'The set is in your log.'));
}

/* ---------- actions ---------- */
const goalForm = i => { const g = S.goals[i]; return g ? { i, type: g.km ? 'race' : g.ex ? 'lift' : 'date', name: g.name, d: g.d, sport: g.sport || 'run', km: g.km ?? '', time: g.sec ? new Date(g.sec * 1e3).toISOString().slice(11, 19) : '', ex: g.ex || 'barbell-squat', kg: g.kg ?? '' } : { i: null, type: 'race', name: '', d: '', sport: 'run', km: '', time: '', ex: 'barbell-squat', kg: '' }; };
// What the mountain has shown is stored without dropping a pending undo.
const quiet = () => { if (!ui.demo) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { ui.saveFailed = true; } };
Up.setHooks({ seen: n => { S.climb.seen = n; quiet(); }, later: d => { S.climbAsk = d; quiet(); }, train: () => go('train'), set: (c, won) => { if (won) S.peaks++; S.climb = c; save(); draw(); } });
// The log: weights are kept while typing and the line under each exercise is updated in place, so a tap on the next field or button is never lost.
const liftField = (x, k, n) => { if (n > 0 && n <= 999) x[k] = k === 'reps' ? Math.max(1, Math.round(n)) : Math.max(0.5, Math.round(n * 100) / 100); else delete x[k]; };
const logNotes = () => dlg.querySelectorAll('[data-note]').forEach(n => { n.innerHTML = logNote(ui.log.ex[+n.dataset.note]); });
const pastDay = v => /^\d{4}-\d\d-\d\d$/.test(v) && v >= '2000-01-01' && v <= today(), dayChip = t => { const n = M.daysBetween(t, Date.now()); return n < 3 ? n : -1; };
const toggle = (s, v) => { s.has(v) ? s.delete(v) : s.add(v); draw(); };
const A = {
  ...Up.actions,
  tab: d => { close(); go(d.v); }, more: () => open(H.shMore), close, undo: () => { if (ui.sheet === H.shDone) close(); if (Up.isOpen()) Up.hide(false); const u = ui.undo; toastEl.innerHTML = ''; ui.undo = null; u?.(); },
  map: d => { ui.map = d.v; draw(); }, month: d => { ui.month = +d.n ? ui.month + +d.n : 0; draw(); }, all: () => { ui.all = !ui.all; draw(); },
  muscle: d => ui.sheet === H.shLog ? toggle(ui.log.m, d.m) : open(H.shMuscle(d.m)),
  palm: d => { const n = +(d.n || 1); change(() => S.meals.push({ t: Date.now(), palms: n }), T(`Dodano: ${palms(n)}.`, `Added: ${palms(n)}.`)); },
  eat: d => change(() => S.meals.push({ t: Date.now(), palms: E.MEAL[d.id].palms, id: d.id }), T(`Dober tek! Dodano: ${palms(E.MEAL[d.id].palms)}.`, `Enjoy! Added: ${palms(E.MEAL[d.id].palms)}.`)),
  fridge: d => set('fridge', S.fridge.includes(d.v) ? S.fridge.filter(f => f !== d.v) : [...S.fridge, d.v]),
  'del-meal': d => change(() => S.meals.splice(+d.i, 1), T('Obrok izbrisan.', 'Meal deleted.')),
  'del-ses': d => { close(); change(() => S.sessions.splice(+d.i, 1), T('Trening izbrisan.', 'Workout deleted.')); }, 'del-act': d => { close(); change(() => S.acts.splice(+d.i, 1), T('Aktivnost izbrisana.', 'Activity deleted.')); }, 'del-set': d => { close(); change(() => S.form.splice(+d.i, 1), T('Pregled izbrisan.', 'Check deleted.')); },
  ses: d => open(H.shSes(+d.i)), act: d => open(H.shAct(+d.i)), 'form-set': d => open(H.shSet(+d.i)),
  minutes: d => { S.minutes = +d.v; ui.plan = null; save(); draw(); }, force: d => { ui.force = d.v; ui.plan = null; draw(); scrollTo(0, 0); },
  swap: d => { ui.plan.ex[+d.i] = E.swap(S, ui.plan.ex, +d.i, Date.now()); ui.plan.edited = true; draw(); }, drop: d => { ui.plan.ex.splice(+d.i, 1); ui.plan.edited = true; draw(); },
  fig: d => set('fig', d.v), fit13: d => { S.fit13 = d.v === '1'; ui.coach.text = H.message(); save(); draw(); }, theme: d => set('theme', d.v), diet: d => set('diet', +d.v), lang: d => set('lang', d.v), rest: d => set('rest', +d.v), kit: d => { ui.plan = null; set('kit', d.v); },
  pick: () => { ui.log = { mode: 'x', act: 'pick-ex', m: new Set(), ex: (S.live?.ex || ui.plan.ex).map(x => ({ id: x.id })), q: '' }; open(H.shPick); }, 'pick-ex': d => A.add({ id: d.v }),
  send: d => { ui.send = { ids: d.i ? S.sessions[+d.i].ex.filter(x => x.id).map(x => x.id) : ui.plan.ex.map(x => x.id), title: '' }; open(H.shSend); },
  'send-copy': () => copy(H.planLink(), T('Link kopiran.', 'Link copied.')),
  'send-share': async () => { try { if (navigator.share) return await navigator.share({ title: ui.send.title || T('Trening', 'Workout'), url: H.planLink() }); } catch (e) { if (e.name === 'AbortError') return; } A['send-copy'](); },
  'plan-start': () => { const p = ui.shared; rest(false); close(); S.ready = true; change(() => { S.live = { t: Date.now(), ex: p.ids.map(id => ({ id, m: E.EX[id].main[0], sets: 3, done: 0 })) }; }); go('train'); },
  coach: d => { ui.coach = { topic: d.id ? 'form' : 'plan', id: d.id || null }; ui.coach.text = H.message(); open(H.shCoach); }, 'coach-topic': d => { ui.coach.topic = d.v; ui.coach.text = H.message(); draw(); },
  'coach-go': () => { navigator.clipboard?.writeText(ui.coach.text).then(() => toast(T('Sporočilo je kopirano. V Instagramu ga prilepi.', 'Message copied. Paste it in Instagram.')), () => toast(T('Sporočilo označi in kopiraj ročno.', 'Select the message and copy it by hand.'))); },
  sleep: d => { const x = night(); x.h = Math.min(16, Math.max(0.5, x.h + +d.n)); for (const k of ['deep', 'rem']) if (x[k] > x.h * 60) delete x[k]; setNight(x); draw(); },
  relax: () => { const l = E.relax(S, Date.now()); ui.tab === 'rest' || go('rest'); ui.relax = l; ui.stretched = new Set(); if (ui.tab === 'rest') { draw(); scrollTo(0, 0); } },
  'relax-end': () => { ui.relax = null; rest(false); draw(); scrollTo(0, 0); toast(T('Lepo. Telo ti bo hvaležno.', 'Nice. Your body will thank you.')); },
  stretch: d => { ui.stretched.add(+d.i); draw(); rest(true, 40, t(ui.relax[+d.i].name)); }, 'rest-more': () => { ui.rest += 30e3; }, 'rest-skip': () => rest(false),
  busy: d => { const { kg, reps, ...x } = E.swap(S, S.live.ex, +d.i, Date.now()); S.live.ex[+d.i] = x; save(); draw(); },
  start: () => { S.live = { t: Date.now(), ex: ui.plan.ex.map(x => ({ ...x, done: 0 })) }; save(); draw(); arrive(); scrollTo(0, 0); },
  set: d => { const x = S.live.ex[+d.i], n = +d.n, up = x.done < n; x.done = up ? n : n - 1; save(); draw(); if (up) rest(true); },
  sore: d => { const l = E.soreNow(S, Date.now()); S.live.sore = !d.v ? [] : l.includes(d.v) ? l.filter(m => m !== d.v) : [...l, d.v]; save(); draw(); },
  finish: () => open(H.shFinish), cancel: () => { rest(false); change(() => { S.live = null; }, T('Trening zavržen.', 'Workout discarded.')); },
  done: d => {
    if (!S.live) return close();
    const now = Date.now(), min = Math.min(600, Math.max(1, Math.round((now - S.live.t) / 6e4))), sore = S.live.sore || E.soreNow(S, now).filter(m => S.live.ex.some(x => x.done && E.EX[x.id].main.includes(m)));
    saveSession({ t: now, feel: d.v, min, muscles: [], ...(S.live.sore || sore.length ? { sore } : {}), ex: S.live.ex.filter(x => x.done).map(x => ({ id: x.id, sets: x.done, ...(x.kg ? { kg: x.kg } : {}), ...(x.reps ? { reps: x.reps } : {}) })) }, null, () => { ui.doneAt = now; open(H.shDone); }, E.learn(S, S.live));
    clearTimeout(toastT); toastEl.innerHTML = '';
  },
  ex: d => open(H.shEx(d.id)), post: d => H.postEx(d.id), 'share-body': () => H.postBody(), 'share-ses': d => H.postSession(S.sessions[+d.i]), 'share-set': d => H.postSet(S.form[+d.i]),
  add: d => {
    const x = { id: d.id, m: E.EX[d.id].main[0], sets: 3 };
    if (S.live) { if (S.live.sore) S.live.sore = [...new Set([...S.live.sore, ...E.EX[d.id].main.filter(m => S.skip[m] > Date.now())])]; S.live.ex.push({ ...x, done: 0 }); save(); }
    else { plan(); if (ui.plan.type === 'rest') ui.plan = { type: 'train', id: 'full', star: x.m, days: null, ex: [], at: Date.now() }; if (!ui.plan.ex.some(y => y.id === x.id)) ui.plan.ex.unshift(x); ui.plan.edited = true; }
    if (!S.ready) { S.ready = true; save(); } close(); go('train'); toast(T('Dodano v trening.', 'Added to your workout.'));
  },
  up: d => change(() => { S.lvl[d.v] = (S.lvl[d.v] || 0) + 1; }, T('Bravo! Korak više.', 'Nice! One step up.')), down: d => change(() => { S.lvl[d.v]--; }),
  skip: d => change(() => { ui.plan = null; if ((S.skip[d.m] || 0) > Date.now()) delete S.skip[d.m]; else S.skip[d.m] = Date.now() + 7 * E.DAY; if (S.live?.sore) S.live.sore = [...S.live.sore.filter(m => m !== d.m), ...(S.skip[d.m] ? [d.m] : [])]; }),
  'move-m': d => { ui.moves.m = d.v; draw(); },
  log: () => { ui.log = { mode: 'x', m: new Set(), ex: [], name: '', nm: new Set(), day: 0, date: today(), feel: 'ok', q: '', min: '', edit: 0 }; open(H.shLog); },
  'edit-ses': d => { const x = S.sessions[+d.i]; if (!x) return; ui.log = { mode: x.ex?.length ? 'x' : 'm', m: new Set(x.muscles || []), ex: (x.ex || []).map(y => ({ ...y, ...(y.m ? { m: [...y.m] } : {}) })), name: '', nm: new Set(), day: dayChip(x.t), date: M.dayKey(x.t), feel: x.feel, q: '', min: x.min ? String(x.min).replace('.', S.lang === 'en' ? '.' : ',') : '', edit: x.t, i: +d.i, both: !!(x.ex?.length && x.muscles?.length) }; open(H.shLog); },
  goalweek: d => change(() => { S.perWeek = +d.v; }),
  'log-mode': d => { ui.log.mode = d.v; draw(); }, 'log-day': d => { ui.log.day = +d.v; ui.log.date = M.dayKey(M.addDays(Date.now(), -d.v)); draw(); }, 'log-feel': d => { ui.log.feel = d.v; draw(); },
  'log-ex': d => { ui.log.ex.push({ id: d.v, sets: 3 }); ui.log.q = ''; draw(); }, 'log-old': d => { const { name, m } = H.mine()[+d.i]; ui.log.ex.push({ name, m: [...m], sets: 3 }); ui.log.q = ''; draw(); },
  'log-sets': d => { const l = ui.log.ex, x = l[+d.i]; x.sets = Math.min(20, x.sets + +d.n); if (!x.sets) l.splice(+d.i, 1); draw(); },
  'log-new': () => { ui.log.name = ui.log.q.trim(); ui.log.nm = new Set(); draw(); }, 'log-new-m': d => toggle(ui.log.nm, d.v),
  'log-new-ok': () => { const L = ui.log; L.ex.push({ name: L.name, m: [...L.nm], sets: 3 }); L.name = ''; L.q = ''; draw(); }, 'log-new-no': () => { ui.log.name = ''; draw(); },
  'log-save': () => {
    const L = ui.log, now = Date.now(), at = new Date(L.edit || now), min = inside(L.min, 1, 600), [y, m, d] = L.date.split('-').map(Number); at.setFullYear(y, m - 1, d);
    const ses = { t: Math.min(+at, now), feel: L.feel, ...(min ? { min } : {}), ex: L.mode === 'x' || L.both ? L.ex : [], muscles: L.mode === 'm' || L.both ? [...L.m] : [] };
    if (!L.edit) return saveSession(ses, S.live);
    const old = S.sessions.find(x => x.t === L.edit); if (old?.sore) ses.sore = old.sore;
    const i = S.sessions[L.i]?.t === L.edit ? L.i : S.sessions.findIndex(x => x.t === L.edit); if (i < 0) return close(); close(); change(() => { S.sessions[i] = ses; }, T('Popravljeno.', 'Updated.'));
  },

  check: () => { const c = S.checks.find(x => x.t === E.midnight(Date.now())) || {}; ui.check = { feel: 3, rhr: '', hrv: '', ...c, h: night().h }; open(H.shCheck); },
  'ck-h': d => { ui.check.h = Math.min(16, Math.max(0.5, ui.check.h + +d.n)); draw(); }, 'ck-feel': d => { ui.check.feel = +d.v; draw(); },
  'ck-save': () => { const c = ui.check, day = E.midnight(Date.now()), rhr = inside(c.rhr, 25, 150), hrv = inside(c.hrv, 3, 300); if ((c.rhr && !rhr) || (c.hrv && !hrv)) return toast(T('Preveri pulz in HRV.', 'Check the pulse and HRV values.')); close(); const x = night(); x.h = c.h; for (const k of ['deep', 'rem']) if (x[k] > x.h * 60) delete x[k];
    S.checks = [...S.checks.filter(y => y.t !== day), { t: day, feel: c.feel, ...(rhr ? { rhr } : {}), ...(hrv ? { hrv } : {}) }].slice(-400); setNight(x); draw(); toast(T('Jutranji vnos shranjen.', 'Check-in saved.')); },
  list: () => { ui.listText = LIST().join('\n'); open(H.shList); }, 'list-reset': () => { close(); set('list', null); },
  'list-save': () => { const l = [...new Set(ui.listText.split('\n').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, 10); close(); set('list', l.length ? l : null); },
  goal: d => { ui.goal = goalForm(d.i === undefined ? null : +d.i); open(H.shGoal); }, 'goal-type': d => { ui.goal.type = d.v; draw(); }, 'goal-sport': d => { ui.goal.sport = d.v; draw(); },
  'goal-save': () => {
    const g = ui.goal, km = inside(g.km, 0.1, 1000), kg = inside(g.kg, 1, 999), sec = H.readTime(g.time), name = g.name.trim();
    if (!name || !g.d || g.d < today()) return toast(T('Vpiši ime in datum v prihodnosti.', 'Enter a name and a future date.')); if (g.type === 'race' && !km) return toast(T('Vpiši razdaljo.', 'Enter the distance.')); if (g.type === 'race' && g.time.trim() && !sec) return toast(T('Čas napiši kot 1:45:00.', 'Write the time as 1:45:00.')); if (g.type === 'lift' && !kg) return toast(T('Vpiši kilograme.', 'Enter the weight.'));
    const x = { name, d: g.d, from: S.goals[g.i]?.from ?? Date.now(), ...(g.type === 'race' ? { km, sport: g.sport, ...(sec ? { sec } : {}) } : g.type === 'lift' ? { ex: g.ex, kg } : {}) };
    close(); change(() => { const past = S.goals.filter(y => M.keyTime(y.d) < E.midnight(Date.now())); if (g.i === null) { if (S.goals.length >= 5 && past.length) S.goals.splice(S.goals.indexOf(past[0]), 1); S.goals = [...S.goals, x].slice(0, 5); } else S.goals[g.i] = x; }); go('season');
  },
  'goal-del': () => { close(); change(() => S.goals.splice(ui.goal.i, 1), T('Cilj izbrisan.', 'Goal deleted.')); },
  import: () => open(H.shImport), file: () => choose('.gpx,.tcx,application/gpx+xml,application/xml,text/xml', true, importTracks),
  'act-new': () => { ui.act = { sport: 'run', day: 0, km: '', min: '', up: '', hr: '', feel: 'ok' }; open(H.shActEdit); }, 'act-sport': d => { ui.act.sport = d.v; draw(); }, 'act-day': d => { ui.act.day = +d.v; draw(); }, 'act-feel': d => { ui.act.feel = d.v; draw(); },
  'act-save': () => {
    const a = ui.act; let x; if (a.file) { const { file, day, ...y } = a; x = y; } else { const v = { km: inside(a.km, 0.01, 2000), min: inside(a.min, 1, 6000), up: inside(a.up, 0, 20000), hr: inside(a.hr, 30, 250) }; if (!v.km && !v.min) return toast(T('Vpiši razdaljo ali čas.', 'Enter a distance or a time.')); const at = new Date(); at.setDate(at.getDate() - a.day); x = { t: +at, sport: a.sport, feel: a.feel, ...Object.fromEntries(Object.entries(v).filter(y => y[1] !== null)) }; }
    for (const k of Object.keys(x)) if (x[k] === null) delete x[k]; close(); change(() => { S.acts = [...S.acts, x].sort((p, q) => p.t - q.t).slice(-400); }, T('Aktivnost shranjena.', 'Activity saved.')); go('work'); Up.ascend();
  },
  day: d => { ui.day = d.v; open(H.shDay); }, 'day-k': d => editDay(x => { x.k = d.v; if (d.v !== 'strength') delete x.f; }), 'day-min': d => editDay(x => { x.min = +d.v; }), 'day-f': d => editDay(x => { x.f = d.v; }),
  'day-go': d => { close(); if (d.v) { ui.force = d.v; ui.plan = null; } go('train'); },
  week: () => { ui.week = structuredClone(S.week) || ['strength', 'rest', 'strength', 'rest', 'strength', 'rest', 'rest'].map(k => ({ k, min: 40 })); open(H.shWeek); },
  'week-save': () => { close(); change(() => { S.week = ui.week; M.clearAhead(S, Date.now()); M.fillPlan(S, Date.now()); }, T('Plan je v koledarju.', 'The plan is in your calendar.')); go('calendar'); },
  'week-del': () => { close(); change(() => { S.week = null; M.clearAhead(S, Date.now()); }, T('Plan odstranjen.', 'Plan removed.')); },
  'coach-open': d => openCoach(d.id), 'coach-close': closeCoach,
  forget: () => change(() => S.form.forEach(x => { x.feedback = null; }), T('Popravki pozabljeni.', 'Corrections forgotten.')), 'improve-file': () => open(H.shImprove), 'improve-share': () => give(json(M.anonymous(S)), 'rep-check-numbers.json'),
  asset: () => storeCoach(),

  begin: () => { navigator.storage?.persist?.().catch(() => {}); S.ready = true; save(); close(); go('today'); draw(); arrive(); },
  demo: () => { dropUndo(); rest(false); ui.real = S; ui.demo = true; setS(demo(S)); ui.relax = null; ui.plan = null; close(); go('today'); draw(); arrive(); },
  'demo-end': () => { dropUndo(); rest(false); ui.demo = false; ui.relax = null; const lang = S.lang; setS(ui.real); S.lang = lang; ui.force = null; ui.plan = null; go('today'); draw(); if (!S.ready) open(H.shHello); },
  export: () => download(new Blob([JSON.stringify(S)], { type: 'application/json' }), `lacne-misice-${today()}.json`), backup: () => copy(JSON.stringify(S), T('Podatki kopirani.', 'Data copied.')),
  restore: () => restore($('#restore').value), 'restore-file': () => choose('.json,application/json,text/plain', false, async ([f]) => restore(await f.text())),
  'post-size': d => { ui.post = { ...ui.post, size: d.v, url: '' }; draw(); H.render(ui.post); }, 'copy-cap': () => copy($('#cap').value, T('Besedilo kopirano.', 'Caption copied.')), 'post-share': () => give(ui.post.blob, 'lacne-misice.png'),
};

/* ---------- events ---------- */
document.addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (layer.contains(e.target) && b?.dataset.a !== 'coach-close') return; if (b && !b.disabled) A[b.dataset.a]?.(b.dataset); else if (e.target === dlg && ui.sheet !== H.shHello) close(); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); A[e.target.dataset.a](e.target.dataset); } if (e.key === 'Escape' && !dlg.open) { if (!layer.hidden) closeCoach(); else if (Up.isOpen()) Up.hide(); } });
document.addEventListener('input', e => {
  const n = e.target, v = n.value;
  if (n.id === 'find') { ui.log.q = v; $('#found').innerHTML = H.found(); } if (n.id === 'move-q') { ui.moves.q = v; $('#moves').innerHTML = moveList(); }
  if (n.id === 'cap') ui.post.caption = v; if (n.id === 'msg') ui.coach.text = v; if (n.id === 'ptitle') { ui.send.title = v; $('#plink').textContent = H.planLink(); } if (n.id === 'list-text') ui.listText = v; if (n.id === 'log-min') ui.log.min = v; if (n.dataset?.lk && ui.log?.ex[+n.dataset.i]) liftField(ui.log.ex[+n.dataset.i], n.dataset.lk, read(v));
  if (n.dataset?.g) ui.goal[n.dataset.g] = v; if (n.dataset?.act) ui.act[n.dataset.act] = v; if (n.id === 'ck-rhr') ui.check.rhr = v; if (n.id === 'ck-hrv') ui.check.hrv = v;
});
document.addEventListener('focusout', e => { if (e.target.id === 'log-date') e.target.value = ui.log.date; });   // a half typed date goes back to the one that counts
// A long backup is put in directly: typing thousands of lines into a text box one by one freezes the browser.
document.addEventListener('paste', e => { if (e.target.id !== 'restore') return; const v = e.clipboardData?.getData('text'); if (v) { e.preventDefault(); e.target.value = v; } });
const LIMIT = { kg: [30, 250], cm: [120, 230], age: [12, 100], hrMax: [100, 230] };
document.addEventListener('change', e => {
  const el = e.target, d = el.dataset || {}, n = read(el.value);
  if (d.lk) { const x = ui.log?.ex[+d.i]; if (x) { liftField(x, d.lk, n); el.value = x[d.lk] ? num(x[d.lk]) : ''; logNotes(); } }
  if (el.id === 'log-date' && pastDay(el.value)) { ui.log.date = el.value; ui.log.day = dayChip(M.keyTime(el.value)); dlg.querySelectorAll('[data-a="log-day"]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === ui.log.day)); logNotes(); }
  for (const [k, max] of [['reps', 999], ['kg', 999]]) if (d[k] !== undefined) { const x = S.live?.ex[+d[k]]; if (x) { if (n > 0 && n <= max) x[k] = k === 'reps' ? Math.max(1, Math.round(n)) : n; else { delete x[k]; el.value = ''; } save(); } }
  if (d.tick !== undefined) { const x = LIST()[+d.tick], l = new Set(S.ticks[today()] || []); el.checked ? l.add(x) : l.delete(x); S.ticks[today()] = [...l]; const keep = M.dayKey(M.addDays(Date.now(), -60)); for (const k in S.ticks) if (k < keep) delete S.ticks[k]; save(); draw(); }
  if (d.w !== undefined) { const w = ui.week[+d.w]; if (d.k === 'k') { const [k, f] = el.value.split(':'); w.k = k; if (f) w.f = f; else delete w.f; } else w.min = +el.value; draw(); }
  if (el.id === 'wake' && el.value) set('wake', el.value); if (el.id === 'improve') set('improve', el.checked);
  if (el.id === 'deep' || el.id === 'rem') { const x = night(); if (n >= 1 && n <= x.h * 60) x[el.id] = Math.round(n); else { delete x[el.id]; el.value = ''; } setNight(x); draw(); }
  if (LIMIT[el.id]) { const v = inside(el.value, ...LIMIT[el.id]); S[el.id] = v && el.id !== 'kg' ? Math.round(v) : v; if (!v) el.value = ''; save(); draw(); }
});
dlg.addEventListener('close', () => {
  if (dlg.open) return;
  ui.sheet = null; if (ui.hash && location.hash === ui.hash) clearHash(); ui.hash = '';
  if (S.ready || ui.demo) draw(); else open(H.shHello);
});
dlg.addEventListener('cancel', e => { if (ui.sheet === H.shHello) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && layer.hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) draw(); });
addEventListener('storage', e => { if (e.key !== KEY) return; if (ui.demo) { ui.real = load(); return; } dropUndo(); setS(load()); ui.plan = null; if (!S.live) { rest(false); if (ui.sheet === H.shFinish) close(); } if (layer.hidden) draw(); });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { if (!layer.hidden) return; e.preventDefault(); const l = [...(e.dataTransfer?.files || [])].filter(f => /\.(gpx|tcx)$/i.test(f.name)); if (l.length) importTracks(l); });
const route = () => { ui.hash = location.hash; const id = decodeURIComponent(location.hash.slice(1)); if (Object.hasOwn(E.EX, id)) { open(H.shEx(id)); return true; } const p = E.openPlan(location.hash.slice(1)); if (p) { open(H.shPlan(p)); return true; } if (Object.hasOwn(PAGES, id)) { ui.tab = id; draw(); return 'page'; } return false; };
addEventListener('hashchange', () => { if (route() && Up.isOpen()) Up.hide(false); });

/* ---------- offline ---------- */
// The app itself is stored by sw.js. The rep check is large, so the page stores it file by file and shows how far it is.
const COACH_CACHE = 'lacne-coach-1';
async function storeCoach() {
  if (ui.asset && !ui.asset.done && !ui.asset.failed) return;
  let files; try { files = (await import('./coach/index.js')).coachFiles; } catch { return; }
  const c = await caches.open(COACH_CACHE), show = () => { if (ui.tab === 'me' && layer.hidden && !dlg.open && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) draw(); };
  ui.asset = { pct: 0 }; let n = 0, last = 0;
  try { for (const f of files) { if (!await c.match(f)) await c.add(f); const pct = Math.round(++n / files.length * 100); ui.asset = { pct, done: n === files.length }; if (pct - last > 4 || ui.asset.done) { last = pct; show(); } } } catch { ui.asset = { pct: Math.round(n / files.length * 100), failed: true }; show(); }
}
// Names of the rep checks, for the results shown outside the coach.
import('./coach/rules.js').then(m => { for (const [id, x] of Object.entries(m.COACH)) ui.checks[id] = Object.fromEntries(x.checks.map(c => [c.id, c.name])); if (['form', 'me'].includes(ui.tab)) draw(); }).catch(() => {});
document.body.insertAdjacentHTML('afterbegin', sprite());
if (new URLSearchParams(location.search).has('demo')) { ui.real = S; ui.demo = true; setS(demo(S)); }
const opened = route(); draw(); if (!still.matches) arrive();
const hello = () => { if (!S.ready && !ui.demo) open(H.shHello); };
// The mountain comes first. Not in the middle of a workout, not over a link, and "not now" holds for the day.
if (!opened && !ui.demo && !S.live && (S.climb || S.climbAsk !== today())) Up.show('view', hello); else if (!opened || opened === 'page') hello();
if (self === top && isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { ui.offline = true; if (ui.tab === 'me') draw(); return storeCoach(); }).catch(() => {});
