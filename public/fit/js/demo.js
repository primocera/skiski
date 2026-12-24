// A made-up athlete to look around with. It lives only in memory: nothing here is ever saved or mixed with the person's own data.
import * as E from './engine.js';
import * as M from './metrics.js';
import { climbInfo } from './climb.js';
const LIFT = { 'barbell-squat': [92.5, 5], deadlift: [120, 5], 'barbell-bench': [72.5, 6], 'cable-row': [55, 10], pulldown: [55, 10], 'shoulder-machine': [35, 10], 'hip-thrust': [100, 8], 'db-curl': [12, 10] };
export function demo(keep, now = Date.now()) {
  const s = E.blank(), at = (t, h, m = 0) => new Date(M.addDays(t, 0)).setHours(h, m, 0, 0); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const start = M.addDays(M.monday(now), -7 * 15), last = M.daysBetween(start, now), id = x => E.EX[x] ? x : null;
  const DAYS = [['strength', 'legs', 50], ['run', '', 45], ['strength', 'push', 45], ['run', '', 40], ['strength', 'pull', 45], ['rest', '', 40], ['run', '', 75]];
  const EXS = { legs: ['barbell-squat', 'hip-thrust', 'lunge', 'calf'], push: ['barbell-bench', 'shoulder-machine', 'dip', 'plank'], pull: ['deadlift', 'pullup', 'cable-row', 'db-curl'] };
  for (let d = 0; d <= last; d++) {
    const t = M.addDays(start, d), [k, f, min] = DAYS[d % 7], w = Math.floor(d / 7), easy = w % 4 === 3, skip = rnd() < 0.08 && d !== last;
    if (d > last - 60) s.plan.push({ d: M.dayKey(t), k, min, ...(f ? { f } : {}) });
    if (k === 'rest' || skip || d === last) continue;
    if (k === 'strength') s.sessions.push({ t: at(t, 17, 30), feel: easy ? 'easy' : rnd() < 0.3 ? 'hard' : 'ok', min: min + Math.round(rnd() * 8), muscles: [], ex: EXS[f].filter(id).map(x => { const l = LIFT[x]; return { id: x, sets: easy ? 2 : 3 + (rnd() < 0.3 ? 1 : 0), ...(l ? { kg: Math.round((l[0] * (0.88 + 0.12 * w / 15)) / 2.5) * 2.5, reps: l[1] } : { reps: / s$/.test(E.EX[x].reps) ? 35 + w : 8 + Math.floor(w / 4) }) }; }) });
    else { const long = d % 7 === 6, km = Math.round(((long ? 11 + w * 0.4 : 6.5 + w * 0.15) * (easy ? 0.7 : 1) + rnd()) * 100) / 100, sec = (long ? 335 : d % 7 === 1 ? 292 : 325) - w * 2; s.acts.push({ t: at(t, long ? 9 : 7, 10), sport: 'run', feel: long && !easy ? 'hard' : d % 7 === 1 ? 'ok' : 'easy', km, min: Math.round(km * sec / 6) / 10, up: Math.round(20 + rnd() * 60), hr: long ? 151 : 143 + Math.round(rnd() * 8) }); }
  }
  // One half marathon in autumn: the time to beat.
  const half = s.acts.find(x => x.t > M.addDays(now, -52) && x.km > 11); if (half) Object.assign(half, { km: 21.1, min: 101.4, feel: 'hard', hr: 164 });
  // Today: an easy run, so the first page has a route to show.
  if (new Date(now).getHours() >= 8) s.acts.push({ t: at(now, 7, 10), sport: 'run', feel: 'easy', km: 9.86, min: 49.8, up: 74, hr: 141 });
  const a = s.acts.at(-1); a.pts = Array.from({ length: 150 }, (_, i) => { const p = i / 149 * 5.75 + 0.35, r = 1000 + 260 * Math.sin(p * 2 + 1) + 130 * Math.sin(p * 5) + 40 * Math.sin(p * 13); return [Math.round(1500 + r * 1.25 * Math.sin(p)), Math.round(1300 - r * Math.cos(p)), Math.round((0.2 + i / 149 * (a.km - 0.4)) * 100) / 100]; });
  const x0 = Math.min(...a.pts.map(p => p[0])), y0 = Math.min(...a.pts.map(p => p[1])); a.pts = a.pts.map(([x, y, d]) => [x - x0, y - y0, d]);
  for (let i = 40; i >= 0; i--) { const t = M.addDays(now, -i), h = i ? Math.round((6.9 + rnd() * 1.4) * 2) / 2 : 7.5; s.nights.push({ t, h, deep: Math.round(h * 11), rem: Math.round(h * 13) }); s.checks.push({ t, feel: i === 0 ? 4 : 3 + Math.round(rnd() * 1.6), rhr: 47 + Math.round(rnd() * 5), hrv: 52 + Math.round(rnd() * 12) }); }
  for (let i = 0; i < 6; i++) s.meals.push({ t: at(M.addDays(now, -i), 8), palms: 1.5, id: 'eggs-toast' }, { t: at(M.addDays(now, -i - 1), 13), palms: 1.5, id: 'chicken-rice' }, { t: at(M.addDays(now, -i - 1), 19), palms: 1.5, id: 'tuna-pasta' });
  s.meals = s.meals.filter(m => m.t <= now);
  s.week = DAYS.map(([k, f, min]) => ({ k, min, ...(f ? { f } : {}) }));
  const race = M.dayKey(M.addDays(now, 101)), lift = M.dayKey(M.addDays(now, 158)), en = keep.lang === 'en';
  s.goals = [{ name: en ? 'Spring half marathon' : 'Pomladni polmaraton', d: race, from: +start, km: 21.1, sport: 'run', sec: 5940 }, { name: en ? 'Squat 120 kg' : 'Počep 120 kg', d: lift, from: +start, ex: 'barbell-squat', kg: 120 }];
  for (const [i, sc] of [68, 74, 79, 83, 88].entries()) s.form.push({ t: M.addDays(now, -28 + i * 6) + 18 * E.H, exId: 'barbell-squat', score: sc, speedLoss: 22 - i * 2, kg: 80 + i * 2.5, thumb: null, feedback: null, reps: Array.from({ length: 5 }, (_, r) => ({ score: Math.min(100, sc + 4 - r * 2), romCm: 58 + i, peak: 0.92 - r * 0.03, avg: 0.51 - r * 0.02, sec: 2.6 + r * 0.1, lean: 34 - i, knee: [96 - i * 3, 174], elbow: [null, null], passed: [], failed: [] })) });
  Object.assign(s, { lang: keep.lang, theme: keep.theme, fig: keep.fig, fit13: null, kit: 'gym', kg: 78, cm: 181, age: 31, lvl: { pull: 4, push: 2, hand: 1, legs: 2, core: 2 }, fridge: ['skuta', 'eggs', 'berries', 'nuts', 'bread', 'veg'], ready: true });
  s.climb = { n: 24, from: M.addDays(now, -19), seen: 0 }; s.peaks = 2;
  s.sessions.sort((a, b) => a.t - b.t); s.acts.sort((a, b) => a.t - b.t); M.fillPlan(s, now); s.climb.seen = climbInfo(s, now).at; return s;
}
