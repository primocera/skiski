// Numbers behind the dashboard. Pure functions: no DOM, no storage. Everything comes from what the person logged or imported.
import { DAY, impact, setsOf, volume, midnight } from './engine.js';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const p2 = n => String(n).padStart(2, '0');
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const keyTime = k => { const [y, m, d] = k.split('-').map(Number); return +new Date(y, m - 1, d); };
export const addDays = (t, n) => { const d = new Date(midnight(t)); d.setDate(d.getDate() + n); return +d; };   // safe across clock changes
export const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
export const monday = t => addDays(t, -((new Date(t).getDay() + 6) % 7));
export const isoWeek = t => { const d = new Date(addDays(monday(t), 3)), y = new Date(d.getFullYear(), 0, 4); return 1 + Math.round((monday(d) - monday(y)) / (7 * DAY)); };

/* Training load: session RPE (Foster et al., 2001) = minutes x effort, divided by 10 to keep the numbers readable.
   Effort on the 0-10 scale comes from the one question after a workout: easy 4, just right 6, hard 8.
   A strength workout without a time counts 3 minutes per set, at most 90. */
const RPE = { easy: 4, ok: 6, hard: 8 };
export const minutesOf = x => x.min || (x.km ? 0 : Math.min(90, 3 * (setsOf(x) || (x.muscles?.length || 0) * 6)));
export const loadOf = x => Math.round(minutesOf(x) * RPE[x.feel || 'ok'] / 10);
export const everything = s => [...s.sessions.map(x => ({ ...x, kind: 'strength', ref: x })), ...s.acts.map(x => ({ ...x, kind: x.sport, ref: x }))].sort((a, b) => a.t - b.t);

/* Fitness, fatigue and form (Banister impulse-response in its usual exponential form):
   fitness += (load - fitness) / 42 each day, fatigue += (load - fatigue) / 7, form = yesterday's fitness - yesterday's fatigue.
   Both start at zero on the first logged day, so fitness needs about six weeks of logging to settle. */
export function fitness(s, now, days = 90) {
  const all = everything(s).filter(x => x.t <= now);
  if (!all.length) return [];
  const by = {}; for (const x of all) { const k = dayKey(x.t); by[k] = (by[k] || 0) + loadOf(x); }
  const out = []; let ctl = 0, atl = 0;
  for (let t = midnight(all[0].t); t <= now; t = addDays(t, 1)) {
    const load = by[dayKey(t)] || 0, tsb = ctl - atl;
    ctl += (load - ctl) / 42; atl += (load - atl) / 7;
    out.push({ t, load, ctl, atl, tsb });
  }
  return out.slice(-days);
}
// Average daily load of the last 7 days against the last 28. Needs three weeks of history to mean anything.
export function loadRatio(s, now) {
  const all = everything(s).filter(x => x.t <= now);
  if (!all.length || now - all[0].t < 21 * DAY) return null;
  const sum = d => all.reduce((n, x) => n + (now - x.t < d * DAY ? loadOf(x) : 0), 0) / d;
  const c = sum(28); return c ? sum(7) / c : null;
}

/* Readiness, 0-100: a weighted average of the parts that exist for that day, weights rescaled when some are missing.
   sleep 35   last night against 8 hours, 8 h or more = 100, 4 h or less = 0
   feel 25    how you feel, 1-5 = 0, 25, 50, 75, 100
   pulse 15   morning pulse against your own 28 day average: at or below = 100, each beat above costs 8
   hrv 15     against your own 28 day average: at or above = 100, each percent below costs 2.5
   load 10    7 day against 28 day load: up to 1.0 = 100, falling to 0 at 2.0
   Pulse and HRV join after five earlier mornings. Without sleep or feel for that day there is no score. An estimate, not a medical measure. */
export const NEED = 8;
const base = (s, k, t) => { const l = s.checks.filter(x => x[k] && x.t < t && t - x.t <= 28.5 * DAY).map(x => x[k]); return l.length >= 5 ? l.reduce((a, b) => a + b, 0) / l.length : null; };
export function readiness(s, t) {
  t = midnight(t);
  const night = s.nights.find(x => x.t === t), c = s.checks.find(x => x.t === t) || {}, parts = {};
  if (night) parts.sleep = [35, clamp((night.h - 4) / (NEED - 4) * 100, 0, 100)];
  if (c.feel) parts.feel = [25, (c.feel - 1) * 25];
  const rhr0 = base(s, 'rhr', t), hrv0 = base(s, 'hrv', t), ratio = loadRatio(s, t);
  if (!parts.sleep && !parts.feel) return { score: null, parts, night, check: c, rhr0, hrv0, ratio };
  if (c.rhr && rhr0) parts.rhr = [15, clamp(100 - Math.max(0, c.rhr - rhr0) * 8, 0, 100)];
  if (c.hrv && hrv0) parts.hrv = [15, clamp(100 - Math.max(0, (1 - c.hrv / hrv0) * 100) * 2.5, 0, 100)];
  if (ratio !== null) parts.load = [10, clamp((2 - ratio) * 100, 0, 100)];
  const l = Object.values(parts), w = l.reduce((a, x) => a + x[0], 0);
  return { score: Math.round(l.reduce((a, x) => a + x[0] * x[1], 0) / w), parts, night, check: c, rhr0, hrv0, ratio };
}
// Hours missing against the need over the last seven logged nights, never below zero.
export const sleepDebt = (s, now) => { const l = s.nights.filter(x => x.t > addDays(now, -7) && x.t <= now); return l.length ? Math.max(0, l.reduce((a, x) => a + NEED - x.h, 0)) : null; };

// Sets per muscle over a period; a helper muscle gets half (see impact).
export function muscleSets(s, now, days = 28) {
  const out = {}; let total = 0;
  for (const x of s.sessions) if (x.t <= now && now - x.t < days * DAY) { total += setsOf(x) + (x.muscles?.length || 0) * 6; for (const [m, n] of Object.entries(impact(x))) out[m] = (out[m] || 0) + n; }
  return { by: out, total };
}
export const heat = n => !n ? 0 : n < 8 ? 1 : n < 16 ? 2 : 3;

// Estimated one-rep max, Epley: kg x (1 + reps / 30). Only for sets of 1-12, above that it drifts.
export const e1rm = x => x.kg && x.reps >= 1 && x.reps <= 12 ? (x.reps === 1 ? x.kg : x.kg * (1 + x.reps / 30)) : null;
export function liftLines(s, now, days = 84, n = 3) {
  const l = {};
  for (const ses of s.sessions) if (ses.t <= now && now - ses.t < days * DAY) for (const x of ses.ex || []) { const v = x.id && e1rm(x); if (v) (l[x.id] ??= []).push({ t: ses.t, v }); }
  return Object.entries(l).map(([id, p]) => ({ id, p: p.sort((a, b) => a.t - b.t) })).sort((a, b) => b.p.length - a.p.length || b.p.at(-1).v - a.p.at(-1).v).slice(0, n);
}
export const bestLift = (s, id) => Math.max(0, ...s.sessions.flatMap(x => (x.ex || []).filter(e => e.id === id).map(e => e1rm(e) || 0)));

export function weeks(s, now, n, f) {
  const m = monday(now);
  return Array.from({ length: n }, (_, i) => { const a = addDays(m, -7 * (n - 1 - i)), b = addDays(a, 7), all = everything(s).filter(x => x.t >= a && x.t < b && x.t <= now); return { a, n: all.reduce((k, x) => k + f(x), 0), all }; });
}
export const lifted = x => x.kind === 'strength' ? volume(x) : 0;
export const kmOf = x => x.km || 0;

/* ---------- plan ---------- */
// The weekly template writes real days four weeks ahead. Past days never change when the template does.
export function fillPlan(s, now) {
  if (!s.week?.some(d => d.k !== 'rest')) return false;
  const have = new Set(s.plan.map(x => x.d)); let added = false;
  for (let i = 0; i < 28; i++) {
    const t = addDays(now, i), d = dayKey(t), w = s.week[(new Date(t).getDay() + 6) % 7];
    if (!have.has(d)) { s.plan.push({ d, ...w }); added = true; }
  }
  if (added) { s.plan.sort((a, b) => a.d < b.d ? -1 : 1); s.plan = s.plan.slice(-500); }
  return added;
}
export const clearAhead = (s, now) => { const d = dayKey(now); s.plan = s.plan.filter(x => x.d < d); };
export function dayInfo(s, t, now) {
  const d = dayKey(t), a = midnight(t), b = addDays(t, 1), plan = s.plan.find(x => x.d === d), did = everything(s).filter(x => x.t >= a && x.t < b);
  const planned = plan && plan.k !== 'rest', hit = planned && did.find(x => x.kind === plan.k);
  const state = !planned ? null : hit ? 'done' : a < midnight(now) ? 'missed' : 'planned';
  return { d, t: a, plan: planned ? plan : null, rest: plan?.k === 'rest', did, hit, extra: did.filter(x => x !== hit), state };
}
export function span(s, from, to, now) {
  const days = []; for (let t = midnight(from); t < to; t = addDays(t, 1)) days.push(dayInfo(s, t, now));
  const pl = days.filter(x => x.plan);
  return { days, planned: pl.length, done: pl.filter(x => x.state === 'done').length, missed: pl.filter(x => x.state === 'missed').length, extra: days.reduce((n, x) => n + x.extra.length, 0),
    due: pl.filter(x => x.state !== 'planned').length, plannedMin: pl.reduce((n, x) => n + x.plan.min, 0), min: days.reduce((n, x) => n + x.did.reduce((a, y) => a + minutesOf(y), 0), 0) };
}
export const nextPlanned = (s, now) => { for (let i = 0; i < 28; i++) { const x = dayInfo(s, addDays(now, i), now); if (x.state === 'planned') return x; } return null; };

/* ---------- goals ---------- */
export const nextGoal = (s, now) => s.goals.filter(g => keyTime(g.d) >= midnight(now)).sort((a, b) => a.d < b.d ? -1 : 1)[0] || null;
/* Suggested phases between two dates: the last week (two for a wait of 12 weeks or more) is for freshening up,
   the rest is split 45 / 35 / 20 into base, build and sharpen. Under four weeks there is only build and freshen up. */
export function phases(from, to) {
  const n = daysBetween(from, to); if (n < 7) return [];
  const taper = n >= 84 ? 14 : 7, r = n - taper, cut = n < 28 ? [['build', r]] : [['base', Math.round(r * 0.45)], ['build', Math.round(r * 0.35)], ['sharpen', r - Math.round(r * 0.45) - Math.round(r * 0.35)]];
  let at = 0; return [...cut, ['taper', taper]].map(([k, d]) => { const x = { k, a: addDays(from, at), b: addDays(from, at + d), n: d }; at += d; return x; });
}
// Best so far for a race distance: the fastest activity of that sport at least 97 % as long, at its average pace.
export function raceBest(s, g) {
  let b = null;
  for (const x of s.acts) if (x.sport === g.sport && x.km >= g.km * 0.97 && x.min) { const sec = x.min * 60 / x.km * g.km; if (!b || sec < b.sec) b = { sec, t: x.t }; }
  return b;
}
// Pulse zones as shares of the highest pulse: 50-60-70-80-90-100 %. Without a measured one: 208 - 0.7 x age (Tanaka et al., 2001).
export const maxPulse = s => s.hrMax || (s.age ? Math.round(208 - 0.7 * s.age) : null);
export const zones = max => [50, 60, 70, 80, 90].map((a, i) => ({ z: i + 1, a: Math.round(max * a / 100), b: Math.round(max * (a + 10) / 100) }));

/* ---------- rep coach ---------- */
/* What the person's own corrections add up to, per check: how often a flagged check was right and how often it was marked wrong.
   feedback = { repsTrue, wrongChecks: [ids], joints: [...], ok }. The rep count is one line for all exercises. js/coach/calib.js turns the same data into small personal limits. */
export function learned(form) {
  const out = {}, add = (ex, id, ok) => { const o = out[id === 'reps' ? 'reps' : `${ex}/${id}`] ??= { ex, id, right: 0, wrong: 0 }; ok ? o.right++ : o.wrong++; };
  for (const r of form) if (r.feedback) {
    const wrong = r.feedback.wrongChecks || [], flagged = new Set([...r.reps.flatMap(x => x.failed || []), ...wrong]);
    if (r.feedback.repsTrue != null) add(r.exId, 'reps', r.feedback.repsTrue === r.reps.length);
    for (const id of flagged) add(r.exId, id, !wrong.includes(id));
  }
  return Object.values(out).sort((a, b) => b.wrong - a.wrong || b.right - a.right);
}
// Numbers and corrections only: no pictures, names, notes or exact times.
export const anonymous = s => ({ format: 'lacne-misice-improve-1', sets: s.form.map(r => ({ week: `${new Date(r.t).getFullYear()}-W${p2(isoWeek(r.t))}`, exercise: r.exId, score: r.score, speedLoss: r.speedLoss, reps: r.reps, corrections: r.feedback || null })) });
