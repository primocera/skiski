// What to lift next, in one honest line. Used by the live workout and by the log.
import * as E from './engine.js';
import { S, ui, T, num, pl, mark } from './core.js';

const kilo = n => `${num(Math.round(n * 100) / 100)} kg`;
const weighed = x => ['db', 'gym'].includes(E.EX[x.id]?.kit);
// A weight belongs to a machine or a dumbbell, to the person's own exercise, and to anything that was already done with one (a pull-up with a plate).
export const takesKg = (x, known) => !!x.name || weighed(x) || !!x.kg || !!known;

function next(a, x, later) {
  const sec = E.timed(x), n = a.reps, kg = kilo(a.kg || 0), help = x.id === E.HELPED, D = later ? 'Naslednjič' : 'Danes', d = later ? 'next time' : 'today';
  const goal = T(sec ? `${n} s` : `${n} ${pl(n, ['ponovitev', 'ponovitvi', 'ponovitve', 'ponovitev'])}`, sec ? `${n} s` : `${n} ${n === 1 ? 'rep' : 'reps'}`), from = T(sec ? `${n} s` : `${n} ${n % 100 === 1 ? 'ponovitvi' : 'ponovitvah'}`, goal);
  const reps = T(sec ? `2 seriji po ${n} s` : `2 seriji po ${goal}`, `2 sets of ${goal}`);
  switch (a.why) {
    case 'light': return `${a.sore ? T('Mišica te še boli.', 'Still sore.') : T('Mišica še počiva.', 'Still resting.')} ${T('Danes lažje', 'Easier today')}: ${a.kg ? `${kg}, ` : ''}${reps}.`;
    case 'same': return `${T('Mišica še malo počiva.', 'Not quite rested.')} ${T('Danes brez dodajanja', 'Nothing extra today')}: ${a.kg ? `${kg}, ` : ''}${T('cilj', 'aim for')} ${goal}.`;
    case 'up': return help ? T(`${D} manj pomoči: ${kg}, začni pri ${from}.`, `Less help ${d}: ${kg}, start at ${from}.`) : T(`${D} več: ${kg}, začni pri ${from}.`, `Go up ${d}: ${kg}, start at ${from}.`);
    case 'reps': return a.kg && a.back ? T(`${D} spet ${kg}, cilj ${goal}.`, `Back to ${kg} ${d}, aim for ${goal}.`) : a.kg ? T(`${D} ista teža: ${kg}, cilj ${goal}.`, `Same weight ${d}: ${kg}, aim for ${goal}.`) : T(`${D} poskusi ${goal}.`, `Try ${goal} ${d}.`);
    case 'hold': return T(`${D} ${a.back ? 'spet' : 'ostani pri'} ${kg}, cilj ${goal}.`, `${a.back ? 'Back to' : 'Stay at'} ${kg} ${d}, aim for ${goal}.`);
    case 'down': return T(`Dvakrat je bilo pretežko. ${D} ${kg}, cilj ${goal}.`, `Too heavy twice. ${kg} ${d}, aim for ${goal}.`);
    case 'long': return T(`To je bilo že dolgo nazaj. ${D} začni pri ${a.kg ? kg : from}.`, `That was a while ago. Start at ${a.kg ? kg : from} ${d}.`);
    default: return T('Vpiši še ponovitve, pa dobiš nasvet za naslednjo težo.', 'Add the reps too and you get advice for the next weight.');
  }
}
const lastMark = (x, l) => mark({ ...x, kg: l.kg, reps: l.reps });

// Under an exercise in the live workout: last time and what to do today, or a careful way to start.
export function adviceText(x) {
  const a = E.advice(S, x); if (a) return `${T('Zadnjič', 'Last time')} ${lastMark(x, a.last)}${a.back ? T(', lažji dan', ', a lighter day') : ''}. ${next(a, x, false)}`;
  return [start(x), E.tiredNow(S, x, Date.now()) === 2 ? T('Mišica še ni spočita, zato danes le 2 lahki seriji.', 'This muscle is not rested yet, so only 2 easy sets today.') : ''].filter(Boolean).join(' ');
}
function start(x) {
  if (!weighed(x)) return '';
  if (x.id === E.HELPED) return T('Začni z več pomoči: večja utež pomeni lažjo vajo.', 'Start with more help: a bigger weight makes it easier.');
  if (E.timed(x)) return T('Začni lahko: drža naj bo ves čas čvrsta.', 'Start light: keep a firm posture the whole time.');
  const g = E.starter(S, x), then = T('To je samo izhodišče, prilagodi ga občutku.', 'Only a starting point, adjust it by feel.');
  if (!g) return T('Začni lahko: zadnji dve ponovitvi naj bosta težki, a čisti.', 'Start light: the last two reps should be hard but clean.');
  if (g.how === 'bar') return T(`Začni s prazno palico, običajno ima ${kilo(g.kg)}. Dodaj šele, ko gre čisto.`, `Start with the empty bar, usually ${kilo(g.kg)}. Add weight once it feels clean.`);
  return `${T(`Za začetek poskusi okoli ${kilo(g.kg)}${g.how === 'each' ? ' v vsaki roki' : ''}.`, `Try about ${kilo(g.kg)}${g.how === 'each' ? ' in each hand' : ''} to start.`)} ${then}`;
}

// The workout being written down, as if it were already saved.
const draftTime = L => { const [y, m, d] = L.date.split('-').map(Number), at = new Date(L.edit || Date.now()); at.setFullYear(y, m - 1, d); return Math.min(+at, Date.now()); };
const others = L => ({ ...S, sessions: S.sessions.filter(q => !L.edit || q.t !== L.edit) });
export const lastBefore = x => E.history(others(ui.log), x, draftTime(ui.log))[0];
// Under an exercise in the log: last time while the fields are empty, the next step as soon as they are filled in.
export function logNote(x) {
  const L = ui.log, l = lastBefore(x);
  if (!x.kg && !x.reps) return l ? `${T('Zadnjič', 'Last time')} ${lastMark(x, l)}.` : '';
  const s = others(L), t = draftTime(L), { sore, min } = S.sessions.find(q => q.t === L.edit) || {}, a = E.advice({ ...s, sessions: [{ t, feel: L.feel, ex: [x], sore, min }, ...s.sessions] }, x, Date.now() + 1, { rested: true });
  return a && a.last.t === t ? next(a, x, true) : '';      // a newer workout exists: advice comes from that one
}
