// The first thing you see: your goal as a mountain. Choose it, see where you stand, and climb after every workout.
import { S, T, $, ui, pl, fix, btn, ICON, today } from './core.js';
import { climbInfo, newClimb, height, mountClimb, DAYS } from './climb.js';

const layer = typeof document === 'undefined' ? null : $('#climb'), under = ['#view', '#dock'], WORK = ['trening', 'treninga', 'treningi', 'treningov'], DAY = ['dan', 'dneva', 'dnevi', 'dni'];
let scene = null, mode = '', pick = 5, next = null, shown = 0, busy = false, hooks = {};
export const setHooks = h => { hooks = h; };
export const isOpen = () => !layer.hidden;
const info = () => climbInfo(S, Date.now());
export const works = n => T(`${n} ${pl(n, WORK)}`, `${n} ${n === 1 ? 'workout' : 'workouts'}`);
export const daysLeft = d => d > 1 ? T(`še ${d} ${pl(d, DAY)}`, `${d} days left`) : T('zadnji dan', 'last day');
const gems = (n, at) => n > 16 ? `<span class="bar"><i style="width:${at / n * 100}%"></i></span>` : `<span class="gems">${Array.from({ length: n }, (_, i) => `<i class="${i < at ? 'on' : ''}"></i>`).join('')}</span>`;

function body() {
  const i = info(), lang = `<span class="seg2">${['sl', 'en'].map(l => btn('lang', l.toUpperCase(), '', `data-v="${l}" aria-pressed="${S.lang === l}"`)).join('')}</span>`;
  if (mode === 'pick') return [`<div class="top"><span class="nm">${T('Tvoj cilj', 'Your goal')}</span>${lang}</div><h1 tabindex="-1">${T('Koliko treningov v 30 dneh?', 'How many workouts in 30 days?')}</h1><p>${T('Vsak trening te dvigne višje. Na vrhu je tvoj cilj.', 'Every workout takes you higher. Your goal is the summit.')}</p><div class="set5"><div class="step5">${btn('climb-n', '<span>−</span>', '', `data-n="-1" aria-label="${T('En manj', 'One less')}"${pick <= 1 ? ' disabled' : ''}`)}<output><b>${pick}</b><span>${T(pl(pick, WORK), pick === 1 ? 'workout' : 'workouts')}</span></output>${btn('climb-n', '<span>+</span>', '', `data-n="1" aria-label="${T('En več', 'One more')}"${pick >= 31 ? ' disabled' : ''}`)}</div><div class="seg mid">${[5, 8, 12, 16].map(n => btn('climb-n', String(n), 'chip', `data-v="${n}" aria-pressed="${pick === n}"`)).join('')}</div></div>`,
    `${btn('climb-set', S.climb && !i.top && !i.over ? T('Shrani cilj', 'Save goal') : T('Začni vzpon', 'Start the climb') + '<i>→</i>', 'btn gold')}${btn(S.climb ? 'climb-back' : 'climb-later', S.climb ? T('Nazaj', 'Back') : T('Ne zdaj', 'Not now'), 'quiet')}`];
  if (!i) return ['', ''];
  const at = Math.round(shown), h = i.over && !i.top ? [T('30 dni je mimo.', '30 days are over.'), T(`Vzpon se je ustavil pri ${i.at} od ${i.n}. Gora te počaka.`, `This climb stopped at ${i.at} of ${i.n}. The mountain will wait.`)]
    : at >= i.n ? [T('Na vrhu si!', 'You made the summit!'), T(`${i.n} od ${i.n}. Cilj je dosežen.`, `${i.n} of ${i.n}. Goal reached.`)]
    : mode === 'moved' ? [T('Višje si.', 'You are higher.'), T(`Do vrha še ${works(i.n - at)}, ${daysLeft(i.days)}.`, `${works(i.n - at)} to the summit, ${daysLeft(i.days)}.`)]
    : [at ? T(`Še ${works(i.n - at)} do vrha.`, `${works(i.n - at)} to the summit.`) : T('Pot se začne tukaj.', 'The trail starts here.'), at ? T(`Do konca vzpona ${daysLeft(i.days)}.`, `For this climb: ${daysLeft(i.days)}.`) : T(`${works(i.n)} v ${DAYS} dneh. Prvi trening te dvigne na pot.`, `${works(i.n)} in ${DAYS} days. The first one gets you moving.`)];
  const end = i.over || at >= i.n, go = busy ? '' : end ? btn('climb-new', T('Naslednji vzpon', 'Next climb'), 'btn gold') + btn('climb-next', mode === 'moved' ? T('Naprej', 'Continue') : T('Odpri aplikacijo', 'Open the app'), 'btn light')
    : mode === 'moved' ? btn('climb-next', T('Naprej', 'Continue') + '<i>→</i>', 'btn gold') : btn('climb-train', T('Na trening', 'Go to workout') + '<i>→</i>', 'btn gold') + `<span class="two5">${btn('climb-next', T('Odpri aplikacijo', 'Open the app'), 'btn light')}${btn('climb-edit', T('Spremeni cilj', 'Change the goal'), 'quiet')}</span>`;
  return [`<div class="top">${gems(i.n, at)}<span class="m"><b id="metres">${fix(height(shown / i.n))}</b> M</span></div><p class="cnt"><span class="box">${T('Vzpon', 'Climb')}</span><span>${T('30 dni', '30 days')}</span><span class="of"><b>${at}</b> / ${i.n}</span></p><h1 tabindex="-1">${h[0]}</h1><p>${h[1]}</p>`, go];
}
export function render() {
  if (layer.hidden) return; const [a, b] = body(), f = document.activeElement?.closest?.('#climb [data-a]'), sel = f && `[data-a="${f.dataset.a}"]${f.dataset.n ? `[data-n="${f.dataset.n}"]` : ''}${f.dataset.v ? `[data-v="${f.dataset.v}"]` : ''}`;
  layer.children[1].innerHTML = a; layer.children[2].innerHTML = b; layer.setAttribute('aria-label', T('Tvoj vzpon', 'Your climb')); if (sel) layer.querySelector(sel)?.focus({ preventScroll: true });
}
// the whole mountain behind every page, drawn once and again only when something changed
let peak = null, was = '';
export function backdrop() { const i = info(), id = `${i?.n} ${i?.at}`; if (id === was) return; was = id; peak?.destroy(); peak = mountClimb($('#peak'), { n: i?.n || 5, at: i ? Math.min(i.at, i.n) : 0, out: 1, once: true, still: true }); }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// what: 'view' when the app opens, 'moved' after a workout, 'pick' to choose a goal. then runs after the person goes on.
export async function show(what, then = null, near = false) {
  const i = info(); next = then; mode = i ? what : 'pick'; busy = false; pick = i?.n || 5; shown = i ? Math.min(i.seen, i.at) : 0;
  layer.hidden = false; layer.classList.remove('out', 'leave'); document.body.classList.add('climbing'); for (const q of under) $(q).inert = true;
  layer.innerHTML = '<canvas aria-hidden="true"></canvas><div class="say" aria-live="polite"></div><div class="do"></div>';
  scene?.destroy(); scene = mountClimb(layer.firstChild, { n: mode === 'pick' ? pick : i.n, at: mode === 'pick' ? Math.min(i?.at || 0, pick) : shown, out: near ? 1 : 0, still: still() }); const mine = scene;
  const moves = i && i.at > shown && mode !== 'pick'; if (moves) { busy = true; hooks.seen(i.at); }
  render(); layer.querySelector('h1')?.focus({ preventScroll: true });
  if (near) await mine.zoomOut(0, 1500); else if (what !== 'moved') await mine.look(mode === 'pick' ? 3400 : 2200); if (mine !== scene) return;
  if (moves) { await mine.to(i.at, k => { if (mine !== scene) return; const was = Math.floor(shown + 1e-6); shown = k * i.n; const m = $('#metres'); if (m) m.textContent = fix(height(k)); if (Math.floor(shown + 1e-6) !== was) { shown = Math.floor(shown + 1e-6); render(); navigator.vibrate?.(30); } }); if (mine !== scene) return; shown = i.at; busy = false; render(); }
}
// leaving: the words fade, the camera steps back until the whole mountain is there, then the app comes in over it
export function hide(run = true) {
  if (layer.hidden || !scene) return; const f = next, old = scene; next = null; scene = null; document.body.classList.remove('climbing'); for (const q of under) $(q).inert = false;
  backdrop(); layer.classList.add('leave'); if (run) f?.();
  old.zoomOut(1, 900).then(() => { if (scene) return old.destroy(); layer.classList.add('out'); setTimeout(() => { old.destroy(); if (!scene) { layer.hidden = true; layer.innerHTML = ''; } }, still() ? 0 : 320); });
}
// After anything that may count as a workout: climb first, then go on.
export function ascend(then) { const i = info(); if (!i || i.over || i.at <= i.seen) return then?.(); show('moved', then); }
export const actions = {
  'climb-open': () => show('view', null, true), 'climb-next': () => hide(), 'climb-train': () => { next = null; hide(false); hooks.train(); }, 'climb-later': () => { hooks.later(today()); hide(); },
  'climb-edit': () => { mode = 'pick'; pick = info().n; render(); }, 'climb-new': () => { mode = 'pick'; pick = info().n; scene.goal(pick, 0); render(); }, 'climb-back': () => { const i = info(); mode = 'view'; shown = i.at; scene.goal(i.n, i.at); render(); },
  'climb-n': d => { const i = info(); pick = Math.min(31, Math.max(1, d.v ? +d.v : pick + +d.n)); scene.goal(pick, i && !i.top && !i.over ? Math.min(i.at, pick) : 0); render(); },
  'climb-set': () => { const i = info(), again = !i || i.top || i.over; hooks.set(again ? newClimb(pick, Date.now()) : { ...S.climb, n: pick, seen: Math.min(i.at, pick) }, !!i?.top && again);
    const j = info(); mode = 'view'; shown = again ? 0 : j.at; scene.goal(j.n, shown); render(); if (again && j.at) show('view', next); },
};
