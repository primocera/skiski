// Pure rules: no DOM, no storage. Times are epoch ms.
import { MUSCLES, TEMPLATES, EXERCISES, MEALS, LADDERS, STRETCHES } from './data.js';

export const H = 3600e3, DAY = 24 * H;
export const EX = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const MEAL = Object.fromEntries(MEALS.map(m => [m.id, m]));
export const FEED_WINDOW = 24 * H;   // how long after training a muscle asks for food
const FEED_BEFORE = 2 * H;           // a meal shortly before training counts too
const FED = 0.8;                     // share of the target that counts as a fed workout
const MIN_SETS = 1.5;                // less than this does not count as training the muscle
// What each setup can use, preferred kit first.
const KIT = { bar: ['bar', 'bw'], bw: ['bw'], db: ['db', 'bw'], gym: ['gym', 'db', 'bar', 'bw'] };
export const RUNG = {};              // exercise id -> [ladder, step]
for (const [k, l] of Object.entries(LADDERS)) l.steps.forEach((x, i) => { RUNG[x.id] = [k, i]; });
const FEEL = { easy: 0.85, ok: 1, hard: 1.2 };
export const SPORTS = ['run', 'ride', 'swim', 'hike', 'other'], PLAN = ['rest', 'strength', 'run', 'ride', 'swim', 'hike'];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export const blank = () => ({ v: 1, sessions: [], meals: [], fridge: [], skip: {}, lvl: {}, kg: null, kit: 'gym', diet: 0, rest: 90, theme: 'green', nights: [], wake: '07:00', fit13: null, fig: 'm', lang: 'sl', minutes: 40, live: null, ready: false,
  acts: [], checks: [], plan: [], week: null, goals: [], perWeek: null, list: null, ticks: {}, form: [], cm: null, age: null, hrMax: null, improve: false, climb: null, climbAsk: '', peaks: 0, slow: {} });

// Daily protein portions. About 1.6 g per kg, one palm is about 25 g.
export const target = s => s.kg ? clamp(Math.round(s.kg * 1.6 / 25), 3, 7) : 4;

// Sets per muscle; a helper muscle gets half. Quick logs count as six sets.
export function impact(ses) {
  const out = {};
  const add = (m, n) => { out[m] = (out[m] || 0) + n; };
  for (const m of ses.muscles || []) add(m, 6);
  for (const x of ses.ex || []) {
    if (x.name) { x.m.forEach(m => add(m, x.sets)); continue; }   // the person's own exercise
    const e = EX[x.id];
    if (!e) continue;
    e.main.forEach(m => add(m, x.sets));
    e.also.forEach(m => add(m, x.sets / 2));
  }
  return out;
}

export const restMs = (m, sets, feel) =>
  Math.min(72, clamp(20 + sets * 5, 24, 60) * (FEEL[feel] || 1) * MUSCLES[m].rest) * H;
// Typical range for a muscle: from three easy sets to eight hard ones.
export const restRange = (m, slow = 1) => [restMs(m, 3, 'easy'), restMs(m, 8, 'hard')].map(x => Math.round(x * slow / H));

// Short nights after training stretch the estimate a little. No sleep logged means no change.
export function sleepFactor(s, from, to) {
  const n = s.nights.filter(x => x.t + 12 * H > from && x.t <= to);
  if (!n.length) return 1;
  const h = n.reduce((a, x) => a + x.h, 0) / n.length;
  return h < 6 ? 1.2 : h < 7 ? 1.1 : 1;
}

// When a muscle is rested after one workout. slow: what the app has learned about this person, 1 to 1.5.
const restedAt = (s, m, ses, sets, now) => ses.t + restMs(m, sets, ses.feel) * sleepFactor(s, ses.t, now) * (s.slow?.[m] || 1);

export function palmsBetween(s, from, to) {
  return s.meals.reduce((n, x) => x.t >= from && x.t <= to ? n + x.palms : n, 0);
}
export const midnight = now => new Date(now).setHours(0, 0, 0, 0);
export const palmsToday = (s, now) => palmsBetween(s, midnight(now), now);

export const fuelOf = (s, ses, now) =>
  clamp(palmsBetween(s, ses.t - FEED_BEFORE, Math.min(now, ses.t + FEED_WINDOW)) / target(s), 0, 1);

// mood: ready | hungry | sleep
export function status(s, m, now) {
  let last = null, until = 0, fed = 0, week = 0;
  for (const ses of s.sessions) {
    if (ses.t > now) continue;
    const sets = impact(ses)[m] || 0;
    if (now - ses.t < 7 * DAY) week += sets;
    if (sets < MIN_SETS) continue;
    if (!last || ses.t > last.t) last = ses;
    until = Math.max(until, restedAt(s, m, ses, sets, now));
    if (fuelOf(s, ses, now) >= FED) fed++;
  }
  const days = last ? (now - last.t) / DAY : null;
  const fuel = last ? fuelOf(s, last, now) : 1;
  const eating = !!last && now - last.t < FEED_WINDOW;
  const resting = until > now;
  const mood = eating && fuel < 1 ? 'hungry' : resting ? 'sleep' : 'ready';
  return { m, mood, last, days, until, resting, fuel, fed, week, hoursLeft: resting ? Math.ceil((until - now) / H) : 0,
    feedLeft: eating ? Math.ceil((last.t + FEED_WINDOW - now) / H) : 0, skip: (s.skip[m] || 0) > now };
}
export const allStatus = (s, now) => Object.fromEntries(Object.keys(MUSCLES).map(m => [m, status(s, m, now)]));

export const usable = (e, kit) => KIT[kit].includes(e.kit);

function lastUse(s) {
  const seen = {};
  for (const ses of s.sessions) for (const x of ses.ex || []) seen[x.id] = Math.max(seen[x.id] || 0, ses.t);
  return seen;
}
// On a skill ladder only the current step and its easier neighbour are offered (the first two at the start).
export const onLevel = (s, id) => {
  if (id === 'dip') return (s.lvl.push || 0) >= 2;
  const g = RUNG[id];
  if (!g) return true;
  const at = s.lvl[g[0]] || 0;
  return g[1] === at || g[1] === at - 1 || (at === 0 && g[1] === 1);
};
const offStep = (s, id) => RUNG[id] ? Math.abs(RUNG[id][1] - (s.lvl[RUNG[id][0]] || 0)) : 0;
// Exercises for one muscle, best first: longest unused, then preferred kit, then the current step.
export function options(s, m) {
  const seen = lastUse(s);
  return EXERCISES.filter(e => e.main.includes(m) && usable(e, s.kit) && onLevel(s, e.id))
    .sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0) || KIT[s.kit].indexOf(a.kit) - KIT[s.kit].indexOf(b.kit) || offStep(s, a.id) - offStep(s, b.id));
}

const score = x => x.skip ? -3 : x.resting || x.mood === 'hungry' ? -1.5
  : Math.min(x.days ?? 10, 10) / 7 + (1 - Math.min(x.week, 8) / 8) * 0.6;

export function suggest(s, now, { force = null } = {}) {
  const st = allStatus(s, now);
  const free = m => !st[m].skip && (force || (!st[m].resting && st[m].mood !== 'hungry'));
  const recent = s.sessions.filter(x => x.t <= now && now - x.t < 14 * DAY);
  const rank = Object.entries(TEMPLATES).map(([id, t]) => {
    let n = t.m.reduce((a, m) => a + score(st[m]), 0) / t.m.length;
    if (id === 'full') n += recent.length < 3 && t.m.every(free) ? 0.5 : -0.15;
    return { id, n, m: t.m.filter(free) };
  }).sort((a, b) => b.n - a.n);
  const nextAt = Math.min(...Object.values(st).filter(x => x.until > now).map(x => x.until), Infinity);
  const count = { 20: 3, 40: 5, 60: 7 }[s.minutes] || 5;
  const tries = force ? rank.filter(r => r.id === force) : [...rank.filter(r => r.m.length > 1), ...rank.filter(r => r.m.length === 1)];
  for (const { id, m } of tries) {
    const order = TEMPLATES[id].m;
    const muscles = [...m].sort((a, b) => score(st[b]) - score(st[a]) || order.indexOf(a) - order.indexOf(b));
    const lists = Object.fromEntries(muscles.map(x => [x, options(s, x).filter(e => e.main.every(free) && spares(st, e))]));
    const ex = [];
    for (let round = 0; ex.length < count && round < 6; round++)
      for (const x of muscles) {
        if (ex.length >= count) break;
        const e = lists[x].find(o => !ex.some(y => y.id === o.id));
        if (e) ex.push({ id: e.id, m: x, sets: 3 });
      }
    if (!ex.length) continue;
    ex.sort((a, b) => EX[b.id].also.length - EX[a.id].also.length || order.indexOf(a.m) - order.indexOf(b.m));
    const star = muscles[0];
    return { type: 'train', id, ex, star, days: st[star].days, first: !s.sessions.length };
  }
  // The weekly streak never pushes a workout onto tired muscles: this appears when nothing is fresh, or the chosen muscles are left out.
  return { type: 'rest', nextAt, left: !!force || nextAt === Infinity };
}

// A muscle marked as sore is spared completely, also as a helper.
const spares = (st, e) => ![...e.main, ...e.also].some(m => st[m].skip);

export function swap(s, plan, i, now) {
  const st = allStatus(s, now), tired = st[plan[i].m].resting;
  const list = options(s, plan[i].m).filter(e => e.id === plan[i].id || (spares(st, e) && (tired || !e.main.some(m => st[m].resting))));
  const at = list.findIndex(e => e.id === plan[i].id);
  for (let k = 1; k <= list.length; k++) {
    const e = list[(at + k) % list.length];
    if (!plan.some(x => x.id === e.id)) return { ...plan[i], id: e.id };
  }
  return plan[i];
}

// Six stretches for a rest day: the most tired muscles first, sore ones left alone.
export function relax(s, now, n = 6) {
  const st = allStatus(s, now), tired = m => Math.max(0, st[m].until - now) / H;
  return STRETCHES.filter(x => !x.m.some(m => st[m].skip)).map(x => ({ x, p: tired(x.m[0]) * 2 + x.m.reduce((a, m) => a + tired(m), 0) / x.m.length }))
    .sort((a, b) => b.p - a.p).slice(0, n).map(o => o.x);
}

// ---- tired and sore muscles
const mainOf = x => EX[x.id]?.main || x.m || [], WEEK = 7 * DAY;
// Sore right now: what the person said in this workout, otherwise the muscles left out for a week. The time a mark was made is known, so it says nothing about older workouts.
export const soreNow = (s, now) => s.live?.sore || Object.keys(MUSCLES).filter(m => s.skip[m] > now && s.skip[m] - WEEK <= now);
export const isSore = (s, x, now) => mainOf(x).some(m => soreNow(s, now).includes(m));
// 0 rested, 1 a bit tired, 2 tired: more than half of the rest still ahead, or sore.
export function tired(s, x, now, sore = soreNow(s, now)) {
  const main = mainOf(x); if (main.some(m => sore.includes(m))) return 2;
  let share = 0;
  for (const ses of s.sessions) if (ses.t < now && now - ses.t < WEEK) {
    const sets = impact(ses);
    for (const m of main) if (sets[m] >= MIN_SETS) { const until = restedAt(s, m, ses, sets[m], now); share = Math.max(share, (until - now) / (until - ses.t)); }
  }
  return share > 0.5 ? 2 : share > 0 ? 1 : 0;
}
// During a workout its start decides, so the advice does not change halfway through; soreness counts the moment it is marked.
export const tiredNow = (s, x, now) => tired(s, x, s.live ? Math.max(s.live.t, now - 10 * H) : now, soreNow(s, now));
// Still sore although the app called the muscle rested: its rest gets a tenth longer, never more than half longer. Soreness more than five days after training has another cause.
export function learn(s, live) {
  const slow = { ...s.slow };
  for (const m of live.sore || []) { const x = status(s, m, live.t); if (x.last && !x.resting && x.days <= 5) slow[m] = Math.min(1.5, Math.round(((slow[m] || 1) + 0.1) * 10) / 10); }
  return slow;
}

// ---- what to lift next: first more repetitions, then more weight ("double progression")
const LEGS = ['quads', 'hams', 'glutes', 'calves', 'adductors'], plain = n => n.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const HELPED = 'assisted-pullup';   // more weight on this machine makes the exercise easier
const same = (a, b) => a.name || b.name ? !!a.name && !!b.name && plain(a.name) === plain(b.name) : a.id === b.id;
export const timed = x => / s$/.test(EX[x.id]?.reps || '');
export const range = x => { const m = /^(\d+)\D+(\d+)/.exec(EX[x.id]?.reps || ''); return m ? [+m[1], +m[2]] : [8, 12]; };
// Every time this exercise was written down with a weight or repetitions, newest first.
export const history = (s, x, before = Infinity) => s.sessions.filter(q => q.t < before)
  .flatMap(q => (q.ex || []).filter(y => same(x, y) && (y.kg || y.reps)).map(y => ({ t: q.t, min: q.min, sore: q.sore, feel: q.feel, kg: y.kg, reps: y.reps, sets: y.sets }))).sort((a, b) => b.t - a.t);
// The next weight up, in steps a gym really has.
function stepOf(x, kg) {
  const e = EX[x.id], legs = (x.name ? x.m || [] : e?.main || []).some(m => LEGS.includes(m));
  if (e?.kit === 'db' || x.id === 'incline-db') return kg < 10 ? 1 : 2;
  return kg < 10 && x.name ? 1 : kg < 20 ? 1.25 : legs && kg >= 60 ? 5 : 2.5;
}
const quarter = n => Math.round(n * 4) / 4;
const more = (x, kg) => quarter(kg + (x.id === HELPED ? -1 : 1) * stepOf(x, kg));
// About a tenth easier, on a weight that exists. Very light weights stay as they are.
function easier(x, kg) {
  if (x.id === HELPED) return quarter(kg + Math.max(1, Math.round(kg * 0.1 / 2.5)) * 2.5);
  const n = kg * 0.9, step = stepOf(x, n), to = quarter(Math.round(n / step) * step);
  return to >= kg * 0.8 && to < kg ? to : kg;
}
// The workouts that say how strong the person is, newest first. A weaker one done with tired muscles is left out; the very first one always counts, but not as a miss.
function solid(s, x, all) {
  const [lo] = range(x), load = e => (x.id === HELPED ? -1 : 1) * (e.kg || 0), out = [];
  for (const e of [...all].reverse()) {
    const b = out[0], poor = e.reps < lo, from = e.t - (e.min || 0) * 6e4;   // how tired the muscles were at the start, just as in the live workout
    const weak = poor || b && (load(e) < load(b) || load(e) === load(b) && (e.reps || 0) < (b.reps || 0));
    const light = weak && tired({ ...s, live: null }, x, from, e.sore) === 2;
    if (!b || !light) out.unshift({ ...e, light });
  }
  return out;
}
// { last, kg, reps, why: up | reps | hold | down | tell | long | same | light } or null when nothing is known yet.
// back: the last workout was a lighter one, the advice goes on from the one before it. rested: advice for a later day, with fresh muscles.
export function advice(s, x, now = Date.now(), { rested = false } = {}) {
  const all = history(s, x, now), last = all[0]; if (!last) return null;
  const h = solid(s, x, all), base = h[0], { kg, reps } = base, [lo, hi] = range(x), one = timed(x) ? 5 : 1;
  const a = { ...step(x, h, now - last.t > 21 * DAY), last, ...(base.t !== last.t ? { back: true } : {}) };
  const how = rested ? 0 : tiredNow(s, x, now);
  if (how === 2) return { ...a, why: 'light', sets: 2, sore: isSore(s, x, now),
    ...(kg ? { kg: easier(x, kg), reps: Math.max(one, Math.min(lo, (reps || hi) - one)) } : { reps: Math.max(one, Math.min(reps - one, Math.round(reps * 0.8 / one) * one)) }) };
  if (how === 1 && ['up', 'reps', 'hold'].includes(a.why)) return { ...a, kg, reps, why: reps ? 'same' : 'tell' };
  return a;
}
function step(x, h, long) {
  const last = h[0], [lo, hi] = range(x), { kg, reps, feel } = last, one = timed(x) ? 5 : 1;
  if (!kg) return long ? { last, reps, why: 'long' } : { last, reps: reps + one, why: 'reps' };
  if (long) return { last, kg: easier(x, kg), reps: lo, why: 'long' };
  const up = more(x, kg) > 0 ? { last, kg: more(x, kg), reps: lo, why: 'up' } : { last, kg, reps: (reps || hi) + one, why: 'reps' };
  if (!reps) return feel === 'easy' ? up : { last, kg, why: 'tell' };
  if (reps >= hi && feel !== 'hard' || reps >= hi + 2 * one) return up;
  if (reps < lo) {
    const small = easier(x, kg), less = small !== kg ? small : quarter(kg - stepOf(x, kg));
    return h[1] && !h[1].light && h[1].kg === kg && h[1].reps < lo && less > 0 ? { last, kg: less, reps: lo, why: 'down' } : { last, kg, reps: lo, why: 'hold' };
  }
  return { last, kg, reps: Math.min(hi, reps + one), why: 'reps' };
}
// Where to start with no history: the empty bar, or a small rounded share of body weight for the big lifts. Null means there is no honest number.
const START = { 'leg-press': [0.5, 5], pulldown: [0.3, 5], 'cable-row': [0.25, 5], 'machine-row': [0.25, 5], 'machine-press': [0.2, 5],
  'db-bench': [0.07, 1, 'each'], 'incline-db': [0.06, 1, 'each'], rdl: [0.1, 2, 'each'], 'db-row': [0.1, 2, 'one'], goblet: [0.1, 2, 'one'] };
export function starter(s, x) {
  if (['barbell-bench', 'barbell-squat', 'deadlift'].includes(x.id)) return { kg: 20, how: 'bar' };
  const g = START[x.id]; if (!g || !s.kg) return null;
  return { kg: Math.max(g[1], Math.floor(clamp(s.kg, 40, 100) * g[0] / g[1]) * g[1]), how: g[2] || 'one' };
}

// ---- weeks in a row in which the person trained as often as they said they would. This week counts as soon as it is full and never breaks the row before Sunday is over.
const weekStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d; }, plus = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return +d; };
// From the climb at most six, so that one day a week stays free unless the person asked for all seven.
export const weekGoal = s => s.perWeek || (s.climb ? clamp(Math.round(s.climb.n * 7 / 30), 1, 6) : 2);
export function streak(s, now) {
  const need = weekGoal(s), days = new Set([...s.sessions, ...(s.acts || [])].filter(x => x.t <= now).map(x => midnight(x.t)));
  const daysOf = a => Array.from({ length: 7 }, (_, i) => days.has(plus(a, i))), full = a => daysOf(a).filter(Boolean).length >= need;
  const w = weekStart(now), week = daysOf(w), done = week.filter(Boolean).length, today = (new Date(now).getDay() + 6) % 7;
  let n = full(w) ? 1 : 0; for (let a = plus(w, -7); full(a); a = plus(a, -7)) n++;
  let best = 0, run = 0; for (let a = weekStart([...days].reduce((x, y) => Math.min(x, y), now)); a <= w; a = plus(a, 7)) { run = full(a) ? run + 1 : 0; best = Math.max(best, run); }
  return { n, best, need, done, week, today, left: Math.max(0, need - done), daysLeft: 7 - today - (week[today] ? 1 : 0) };   // daysLeft: days that can still count, today too if it is free
}

export const slot = now => { const h = new Date(now).getHours(); return h < 10 ? 'b' : h < 15 ? 'l' : h < 18 ? 's' : h < 22 ? 'd' : 's'; };

export function meals(s, now, n = 4) {
  const when = slot(now), have = new Set(s.fridge);
  const trained = s.sessions.some(x => x.t <= now && now - x.t < 6 * H);
  const ate = new Set(s.meals.filter(x => now - x.t < 20 * H).map(x => x.id));
  return MEALS.filter(x => x.diet >= s.diet).map(x => {
    const missing = x.ing.filter(i => !have.has(i));
    let p = x.when.includes(when) ? 2 : 0;
    if (have.size) p += 4 * (1 - missing.length / x.ing.length) + (missing.length ? 0 : 1.5);
    if (trained) p += x.carb * 0.6 + x.palms * 0.4;
    if (ate.has(x.id)) p -= 2;
    return { ...x, missing, p: p - x.min / 60 };
  }).sort((a, b) => b.p - a.p).slice(0, n);
}

// Accept only well-formed data from a pasted backup.
export function clean(raw) {
  const b = blank(), o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const arr = x => Array.isArray(x) ? x.filter(y => y && typeof y === 'object') : [];
  const num = (x, a, z) => typeof x === 'number' && x >= a && x <= z;
  const one = (x, list, d) => list.includes(x) ? x : d;
  const own = x => typeof x.name === 'string' && x.name.trim() && Array.isArray(x.m) && x.m.some(m => Object.hasOwn(MUSCLES, m));
  const lift = x => ({ ...(num(x.kg, 0.5, 999) ? { kg: x.kg } : {}), ...(num(x.reps, 1, 999) ? { reps: x.reps } : {}) });
  const sore = x => Array.isArray(x.sore) ? { sore: [...new Set(x.sore)].filter(m => Object.hasOwn(MUSCLES, m)) } : {};   // an empty list means: asked, nothing hurts
  const exs = list => arr(list).filter(x => (own(x) || Object.hasOwn(EX, x.id)) && num(x.sets, 1, 20))
    .map(x => own(x) ? { name: x.name.trim().slice(0, 60), m: x.m.filter(m => Object.hasOwn(MUSCLES, m)), sets: x.sets, ...lift(x) } : ({ id: x.id, sets: x.sets, ...lift(x) }));
  b.sessions = arr(o.sessions).filter(x => num(x.t, 1, 4e12)).map(x => ({ t: x.t, feel: one(x.feel, ['easy', 'ok', 'hard'], 'ok'), ex: exs(x.ex),
    muscles: (Array.isArray(x.muscles) ? x.muscles : []).filter(m => Object.hasOwn(MUSCLES, m)), ...(num(x.min, 1, 600) ? { min: x.min } : {}), ...sore(x) })).filter(x => x.ex.length || x.muscles.length);
  b.meals = arr(o.meals).filter(x => num(x.t, 1, 4e12) && num(x.palms, 0.5, 10)).map(x => ({ t: x.t, palms: x.palms, ...(Object.hasOwn(MEAL, x.id) ? { id: x.id } : {}) }));
  b.fridge = (Array.isArray(o.fridge) ? o.fridge : []).filter(f => MEALS.some(m => m.ing.includes(f)));
  for (const m in MUSCLES) if (num(o.skip?.[m], 1, 4e12)) b.skip[m] = o.skip[m];
  for (const m in MUSCLES) if (num(o.slow?.[m], 1, 1.5)) b.slow[m] = o.slow[m];
  b.nights = arr(o.nights).filter(x => num(x.t, 1, 4e12) && num(x.h, 0.5, 16)).map(x => ({ t: x.t, h: x.h, ...(num(x.deep, 1, 600) ? { deep: x.deep } : {}), ...(num(x.rem, 1, 600) ? { rem: x.rem } : {}) }));
  b.wake = typeof o.wake === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.wake) ? o.wake : '07:00'; b.fit13 = typeof o.fit13 === 'boolean' ? o.fit13 : null;
  b.kg = num(o.kg, 30, 250) ? o.kg : null;
  b.kit = one(o.kit, Object.keys(KIT), 'gym'); b.theme = one(o.theme, ['green', 'beige', 'sweet', 'rose'], 'green'); b.rest = one(o.rest, [60, 90, 120, 180], 90); b.diet = one(o.diet, [0, 1, 2], 0);
  b.fig = one(o.fig, ['m', 'f'], 'm'); b.lang = one(o.lang, ['sl', 'en'], 'sl'); b.minutes = one(o.minutes, [20, 40, 60], 40);
  for (const k in LADDERS) if (Number.isInteger(o.lvl?.[k]) && num(o.lvl[k], 0, LADDERS[k].steps.length)) b.lvl[k] = o.lvl[k];
  b.ready = !!o.ready; b.perWeek = Number.isInteger(o.perWeek) && num(o.perWeek, 1, 7) ? o.perWeek : null;
  // Added with the combined app. Older copies simply do not have these.
  const day = x => typeof x === 'string' && /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(x), text = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
  const nums = (x, spec) => Object.fromEntries(Object.entries(spec).filter(([k, [a, z]]) => num(x[k], a, z)).map(([k]) => [k, x[k]]));
  b.acts = arr(o.acts).filter(x => num(x.t, 1, 4e12) && SPORTS.includes(x.sport) && (num(x.km, 0.01, 2000) || num(x.min, 1, 6000))).slice(-400)
    .map(x => ({ t: x.t, sport: x.sport, feel: one(x.feel, ['easy', 'ok', 'hard'], 'ok'), ...nums(x, { km: [0.01, 2000], min: [0.1, 6000], up: [0, 20000], hr: [30, 250] }),
      ...(Array.isArray(x.pts) && x.pts.length > 1 ? { pts: x.pts.filter(p => Array.isArray(p) && p.length === 3 && p.every(n => num(n, 0, 1e7))).slice(0, 400) } : {}) }));
  b.checks = arr(o.checks).filter(x => num(x.t, 1, 4e12)).slice(-400).map(x => ({ t: x.t, ...nums(x, { feel: [1, 5], rhr: [25, 150], hrv: [3, 300] }) }));
  const slotOf = x => ({ k: one(x?.k, PLAN, 'rest'), min: num(x?.min, 5, 600) ? x.min : 40, ...(Object.hasOwn(TEMPLATES, x?.f) ? { f: x.f } : {}) });
  b.week = Array.isArray(o.week) && o.week.length === 7 ? o.week.map(slotOf) : null;
  b.plan = arr(o.plan).filter(x => day(x.d)).slice(-500).map(x => ({ d: x.d, ...slotOf(x) }));
  // the climb: n workouts in 30 days from a day, and how many of them the person has already seen on the mountain
  if (Number.isInteger(o.climb?.n) && num(o.climb.n, 1, 31) && num(o.climb.from, 1, 4e12)) b.climb = { n: o.climb.n, from: o.climb.from, seen: Number.isInteger(o.climb.seen) && num(o.climb.seen, 0, 31) ? o.climb.seen : 0 };
  b.climbAsk = day(o.climbAsk) ? o.climbAsk : ''; b.peaks = Number.isInteger(o.peaks) && num(o.peaks, 0, 9999) ? o.peaks : 0;
  b.goals = arr(o.goals).filter(x => day(x.d) && text(x.name, 60)).slice(0, 5).map(x => ({ name: text(x.name, 60), d: x.d, from: num(x.from, 1, 4e12) ? x.from : Date.now(),
    ...(num(x.km, 0.1, 1000) ? { km: x.km, sport: one(x.sport, SPORTS, 'run'), ...(num(x.sec, 10, 4e5) ? { sec: x.sec } : {}) } : {}), ...(Object.hasOwn(EX, x.ex) && num(x.kg, 1, 999) ? { ex: x.ex, kg: x.kg } : {}) }));
  b.list = Array.isArray(o.list) ? o.list.filter(x => typeof x === 'string' && x.trim()).slice(0, 10).map(x => x.trim().slice(0, 60)) : null;
  if (o.ticks && typeof o.ticks === 'object') for (const [k, v] of Object.entries(o.ticks)) if (day(k) && Array.isArray(v)) b.ticks[k] = v.filter(x => typeof x === 'string').slice(0, 10).map(x => x.slice(0, 60));
  const vec = x => Array.isArray(x) ? x.slice(0, 2).map(n => num(n, 0, 360) ? n : null) : [], strs = x => Array.isArray(x) ? x.filter(y => typeof y === 'string').slice(0, 12).map(y => y.slice(0, 60)) : [];
  b.form = arr(o.form).filter(x => num(x.t, 1, 4e12) && Object.hasOwn(EX, x.exId)).slice(-60).map(x => ({ t: x.t, exId: x.exId, score: num(x.score, 0, 100) ? x.score : null, speedLoss: num(x.speedLoss, -100, 100) ? x.speedLoss : null, kg: num(x.kg, 0.5, 999) ? x.kg : null,
    reps: arr(x.reps).slice(0, 60).map(r => ({ ...nums(r, { score: [0, 100], romCm: [0, 400], peak: [0, 20], avg: [0, 20], sec: [0, 600], lean: [-180, 180] }), knee: vec(r.knee), elbow: vec(r.elbow), passed: strs(r.passed), failed: strs(r.failed) })),
    feedback: x.feedback && typeof x.feedback === 'object' && !Array.isArray(x.feedback) ? { repsTrue: num(x.feedback.repsTrue, 0, 60) ? x.feedback.repsTrue : null, wrongChecks: strs(x.feedback.wrongChecks).filter(id => /^\w{1,20}$/.test(id)), ok: x.feedback.ok === true,
      joints: arr(x.feedback.joints).slice(0, 40).filter(j => /^\w{1,6}$/.test(j.joint)).map(j => ({ joint: j.joint, ...nums(j, { frame: [0, 1e5], dx: [-1, 1], dy: [-1, 1] }) })) } : null,
    thumb: typeof x.thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(x.thumb) && x.thumb.length < 60000 ? x.thumb : null }));
  b.cm = num(o.cm, 120, 230) ? o.cm : null; b.age = num(o.age, 12, 100) ? o.age : null; b.hrMax = num(o.hrMax, 100, 230) ? o.hrMax : null; b.improve = o.improve === true;
  const L = o.live;
  if (L && typeof L === 'object' && num(L.t, 1, 4e12)) {
    const ex = arr(L.ex).filter(x => Object.hasOwn(EX, x.id) && Object.hasOwn(MUSCLES, x.m) && num(x.done, 0, 3))
      .map(x => ({ id: x.id, m: x.m, sets: 3, done: x.done, ...(num(x.kg, 0.5, 999) ? { kg: x.kg } : {}), ...(num(x.reps, 1, 999) ? { reps: x.reps } : {}) }));
    if (ex.length) b.live = { t: L.t, ex, ...sore(L) };
  }
  return b;
}

// Workouts travel inside a link: #t-pullup.dip~Title. Only known exercises come back out.
export const packPlan = (ids, title = '') => 't-' + ids.filter(id => Object.hasOwn(EX, id)).slice(0, 12).join('.') + (title.trim() ? '~' + encodeURIComponent(title.trim().slice(0, 50)) : '');
export function openPlan(hash) {
  if (!hash.startsWith('t-')) return null;
  const [list, raw = ''] = hash.slice(2).split('~');
  const ids = [...new Set(list.split('.'))].filter(id => Object.hasOwn(EX, id)).slice(0, 12);
  let title = ''; try { title = decodeURIComponent(raw).trim().slice(0, 50); } catch { /* broken link text */ }
  return ids.length ? { ids, title } : null;
}

// When to switch the light off for a number of hours, with 15 minutes to fall asleep.
export function bedtime(wake, hours) {
  const [h, m] = wake.split(':').map(Number), x = (h * 60 + m - hours * 60 - 15 + 2880) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
}

// Lifted in one workout: sets x reps x kg, where both were entered.
export const volume = ses => Math.round((ses.ex || []).reduce((n, x) => n + (x.kg && x.reps ? x.sets * x.reps * x.kg : 0), 0));
export const setsOf = ses => (ses.ex || []).reduce((n, x) => n + x.sets, 0);
// Personal records: most weight, or most reps (seconds) where no weight is used. The first time sets the mark, beating it is a record.
export function records(s) {
  const best = {}, at = new Map();
  for (const ses of [...s.sessions].sort((a, b) => a.t - b.t)) for (const x of ses.ex || []) {
    if (!x.id || !(x.kg || x.reps)) continue;
    const old = best[x.id], more = !old || (x.kg || 0) > (old.kg || 0) || ((x.kg || 0) === (old.kg || 0) && (x.reps || 0) > (old.reps || 0));
    if (!more) continue;
    if (old) at.set(ses.t, [...(at.get(ses.t) || []), x.id]);
    best[x.id] = { id: x.id, kg: x.kg, reps: x.reps, t: ses.t, times: (old?.times || 0) + (old ? 1 : 0) };
  }
  return { best, at };
}
export function since(s, from, now) {
  const l = s.sessions.filter(x => x.t >= from && x.t <= now);
  return { n: l.length, kg: l.reduce((a, x) => a + volume(x), 0), min: l.reduce((a, x) => a + (x.min || 0), 0), sets: l.reduce((a, x) => a + setsOf(x) + (x.muscles?.length || 0) * 6, 0) };
}
