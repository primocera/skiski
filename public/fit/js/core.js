// State, language and small building blocks shared by every page.
import { MUSCLES, TEMPLATES as TEMPL } from './data.js';
import * as E from './engine.js';
import * as M from './metrics.js';

export const KEY = 'lacne-misice', $ = s => document.querySelector(s);
export const load = () => { try { return E.clean(JSON.parse(localStorage.getItem(KEY))); } catch { return E.blank(); } };
export let S = load();                       // live binding: other modules always see the current state
export const setS = v => { S = v; };
export const ui = { tab: 'today', sheet: null, plan: null, force: null, demo: false, log: null, post: null, rest: 0, undo: null, map: 'sets', month: 0, saveFailed: false, moves: { q: '', m: '' }, asset: null, checks: {} };
// Set by app.js, so pages and sheets can ask for a redraw without knowing about each other.
export const on = { draw() {}, open() {}, toast() {} };
// Any later change drops a pending undo, because undo puts back the whole state.
export const dropUndo = () => { if (ui.undo) { ui.undo = null; $('#toast').innerHTML = ''; } };
export const save = () => { dropUndo(); if (ui.demo) return; try { localStorage.setItem(KEY, JSON.stringify(S)); ui.saveFailed = false; } catch { ui.saveFailed = true; } };

export const T = (sl, en) => S.lang === 'en' ? en : sl, t = p => T(p[0], p[1]);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const loc = () => S.lang === 'en' ? 'en-GB' : 'sl-SI';
export const num = n => String(n).replace('.', S.lang === 'en' ? '.' : ',');
export const fix = (n, d = 0) => new Intl.NumberFormat(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
export const signed = (n, d = 1) => (Math.abs(n) < 0.05 ? '' : n > 0 ? '+' : '−') + fix(Math.abs(n), d);
export const date = (ts, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(loc(), o).format(ts);
export const cap = s => s.replace(/^./, c => c.toUpperCase());
// Slovenian has four number forms: 1, 2, 3-4, everything else.
export const pl = (n, f) => { const h = n % 100; return n % 1 ? f[2] : h === 1 ? f[0] : h === 2 ? f[1] : h === 3 || h === 4 ? f[2] : f[3]; };
export const count = (n, sl, en) => T(`${num(n)} ${pl(n, sl)}`, `${n} ${n === 1 ? en[0] : en[1]}`);
export const hours = n => count(n, ['uro', 'uri', 'ure', 'ur'], ['hour', 'hours']);
export const daysN = n => count(n, ['dan', 'dneva', 'dnevi', 'dni'], ['day', 'days']);
export const weeksN = n => count(n, ['teden', 'tedna', 'tedni', 'tednov'], ['week', 'weeks']);
export const setsN = n => count(n, ['serija', 'seriji', 'serije', 'serij'], ['set', 'sets']);
export const palms = n => n === 0.5 ? T('pol dlani', 'half a palm') : T(`${num(n)} ${n === 1 ? 'dlan' : 'dlani'}`, `${n} ${n === 1 ? 'palm' : 'palms'}`);
export const mName = m => t(MUSCLES[m].name);
export const names = ms => ms.map((m, i) => i ? mName(m).toLowerCase() : mName(m)).join(', ');
export const few = ms => ms.length > 4 ? names(ms.slice(0, 3)) + T(` in še ${ms.length - 3}`, ` and ${ms.length - 3} more`) : names(ms);
export const exName = id => t(E.EX[id].name);
export const unit = e => / s$/.test(e.reps) ? 's' : T('ponov.', 'reps');
export const mins = n => { n = Math.round(n); return n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ' ' + n % 60 + ' min' : ''}`; };
export const hm = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
export const pace = sec => { const s = Math.round(sec); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const clockTime = sec => { const s = Math.round(sec), h = Math.floor(s / 3600); return h ? `${h}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : pace(s); };
export const when = ts => date(ts, { weekday: 'short', day: 'numeric', month: 'numeric' });
export const clock = ts => date(ts, { weekday: 'long', hour: '2-digit', minute: '2-digit' });
export const KIND = () => ({ strength: T('Moč', 'Strength'), run: T('Tek', 'Run'), ride: T('Kolo', 'Ride'), swim: T('Plavanje', 'Swim'), hike: T('Pohod', 'Hike'), other: T('Drugo', 'Other'), rest: T('Počitek', 'Rest') });
export const TINT = { strength: 'violet', run: 'cyan', ride: 'amber', swim: 'blue', hike: 'green', other: 'pink' };

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  today: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>'),
  train: svg('<path d="M8 12h8M8 7.500v9M16 7.500v9M4.500 9.500v5M19.500 9.500v5"/>'),
  body: svg('<circle cx="12" cy="4.800" r="2.200"/><path d="M5.500 9.500c2 .7 4.300 1 6.500 1s4.500-.3 6.500-1M12 10.500V14M12 14l-2.700 6.500M12 14l2.700 6.500"/>'),
  season: svg('<path d="M6 21V4M6 5h11.500l-2.200 3.500 2.200 3.500H6"/>'),
  calendar: svg('<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>'),
  work: svg('<path d="M3 12h4l2.500-6 4.500 12 2.500-6H21"/>'),
  form: svg('<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5M7.500 10.500h1.300l1.200-2.300 1.400 4 1-1.700h1.100"/>'),
  rest: svg('<path d="M12 20S4 15.200 4 9.500A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20Z"/>'),
  food: svg('<path d="M8 3.500v17M5.500 3.500V8a2.500 2.500 0 0 0 5 0V3.500M16.500 20.500v-7M16.500 13.500c-2 0-2.500-2-2.500-4.500s1-5.500 2.500-5.500Z"/>'),
  moves: svg('<rect x="4.500" y="4.500" width="6" height="6" rx="1.300"/><rect x="13.500" y="4.500" width="6" height="6" rx="1.300"/><rect x="4.500" y="13.500" width="6" height="6" rx="1.300"/><rect x="13.500" y="13.500" width="6" height="6" rx="1.300"/>'),
  me: svg('<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.8-3.600 3.600-5.500 7-5.500s6.200 1.900 7 5.500"/>'),
  more: svg('<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'), swap: svg('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'), bin: svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'),
  prev: svg('<path d="M14.500 6 8.500 12l6 6"/>'), next: svg('<path d="m9.500 6 6 6-6 6"/>'),
};
export const palmIcon = f => `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M11 24V11a2.7 2.7 0 0 1 5.4 0V7a2.7 2.7 0 0 1 5.4 0v3a2.7 2.7 0 0 1 5.4 0v4a2.7 2.7 0 0 1 5.4 0v14c0 8-5 13-11.5 13-5 0-8-2-10.500-6L5.500 27a2.800 2.800 0 0 1 4.500-3.300Z" fill="${f === 1 ? 'var(--cyan)' : f ? 'rgb(25 194 255/.45)' : 'none'}" stroke="${f ? 'var(--cyan)' : 'rgb(255 255 255/.55)'}" stroke-width="1.700" stroke-linejoin="round"/></svg>`;
export const btn = (a, text, cls = '', data = '') => `<button type="button" class="${cls}" data-a="${a}" ${data}>${text}</button>`;
export const chips = (a, list, sel, multi) => `<div class="seg">${list.map(([v, l]) => btn(a, l, 'chip', `data-v="${v}" aria-pressed="${multi ? sel.includes(v) : sel === v}"`)).join('')}</div>`;
export const field = (label, inner) => `<div class="field"><span>${label}</span>${inner}</div>`;
export const input = (id, label, value, attrs = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" value="${value ?? ''}" ${attrs}></div>`;

// A glass card: title and small tag on top, a large thin number, content, one quiet line at the bottom.
export const card = (w, title, tag, body, { foot = '', cls = '' } = {}) => `<section class="card c${w} ${cls}"><header><h2>${title}</h2>${tag ? (tag.startsWith('<') ? tag : `<span class="tag">${tag}</span>`) : ''}</header>${body}${foot ? `<p class="foot">${foot}</p>` : ''}</section>`;
export const big = (v, after = '', d = 0) => `<p class="big"><b${typeof v === 'number' ? ` data-n="${v}" data-d="${d}"` : ''}>${typeof v === 'number' ? fix(v, d) : v}</b>${after ? `<span>${after}</span>` : ''}</p>`;
export const empty = (text, action = '') => `<div class="empty"><p>${text}</p>${action}</div>`;
export const pill = (a, text, data = '') => btn(a, text, 'tag tap', data);
export const kv = l => `<dl class="kv">${l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

export function worked(ses) { const l = Object.entries(E.impact(ses)).sort((a, b) => b[1] - a[1]), top = l[0]?.[1] || 0; return { main: l.filter(x => x[1] >= top * 0.6).map(x => x[0]), also: l.filter(x => x[1] < top * 0.6).map(x => x[0]) }; }
export const titleOf = ses => { const m = worked(ses).main; return m.length > 5 ? T('Celo telo', 'Full body') : m.slice(0, 2).map((x, i) => i ? mName(x).toLowerCase() : mName(x)).join(T(' in ', ' and ')); };
export const nameOf = x => x.sport ? KIND()[x.sport] : titleOf(x);
// 62,5 kg × 8, 12 ponov. or 40 s, also for the person's own exercise.
export const mark = r => { const e = E.EX[r.id], u = e ? unit(e) : T('ponov.', 'reps'); return r.kg ? `${num(r.kg)} kg${r.reps ? ' × ' + r.reps + (u === 's' ? ' s' : '') : ''}` : `${r.reps} ${r.reps === 1 && u === 'reps' ? 'rep' : u}`; };
export const speed = x => x.km && x.min ? x.sport === 'ride' ? `${fix(x.km / (x.min / 60), 1)} km/h` : x.sport === 'swim' ? `${pace(x.min * 6 / x.km)} /100 m` : `${pace(x.min * 60 / x.km)} /km` : '';
export const statsOf = x => (x.sport ? [x.km && [`${fix(x.km, 1)} km`, T('razdalja', 'distance')], x.min && [mins(x.min), T('čas', 'time')], speed(x) && [speed(x), x.sport === 'ride' ? T('hitrost', 'speed') : T('tempo', 'pace')], x.up >= 1 && [`${x.up} m`, T('vzpon', 'climb')], x.hr && [x.hr, T('pulz', 'pulse')]]
  : [x.min && [mins(x.min), T('čas', 'time')], (E.setsOf(x) || x.muscles.length) && [E.setsOf(x) || x.muscles.length, E.setsOf(x) ? T(pl(E.setsOf(x), ['serija', 'seriji', 'serije', 'serij']), E.setsOf(x) === 1 ? 'set' : 'sets') : T(pl(x.muscles.length, ['mišica', 'mišici', 'mišice', 'mišic']), x.muscles.length === 1 ? 'muscle' : 'muscles')], E.volume(x) && [fix(E.volume(x)) + ' kg', T('dvignjeno', 'lifted')]]).filter(Boolean);
export const stats = l => `<dl class="stats">${l.map(([v, k]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

export const plan = () => ui.plan ??= { ...E.suggest(S, Date.now(), { force: ui.force }), at: Date.now() };
export const planName = p => p.k === 'strength' && p.f ? t(TEMPL[p.f].name) : KIND()[p.k];

export const night = () => ({ ...(S.nights.find(x => x.t === E.midnight(Date.now())) || { t: E.midnight(Date.now()), h: 7.5 }) });
export const setNight = x => { S.nights = [...S.nights.filter(n => n.t !== x.t), x].sort((a, b) => a.t - b.t).slice(-400); if (!ui.plan?.edited) ui.plan = null; save(); };
export const LIST = () => S.list || [T('Trening opravljen', 'Training done'), T('Dovolj beljakovin', 'Enough protein'), T('10 min gibljivosti', '10 min mobility'), T('Sprehod', 'A walk'), T(`Luč ugasnjena do ${E.bedtime(S.wake, 8)}`, `Lights out by ${E.bedtime(S.wake, 8)}`)];
export const today = () => M.dayKey(Date.now());
