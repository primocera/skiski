// The anatomy figure. A trained muscle is empty and fills up with colour as you eat.
import { ANATOMY } from './anatomy.js';
import { SHELL } from './theme.js';

let sex = 'm';
export const setFigure = s => { sex = s === 'f' ? 'f' : 'm'; };
const has = side => m => !!ANATOMY.m[side].m[m];
export const sideOf = m => has('front')(m) ? 'front' : 'back';
// The fewest views that show every listed muscle, main side first.
export const sidesOf = ms => { const one = ['front', 'back'].find(s => ms.every(has(s))); return one ? [one] : has('front')(ms[0]) ? ['front', 'back'] : ['back', 'front']; };
const full = side => { const [x, y, X, Y] = ANATOMY[sex][side].box; return [x - 10, y - 10, X - x + 20, Y - y + 20]; };

// Paths live once in the page and are reused, so lists with many small figures stay light.
export function sprite() {
  const one = (id, d) => `<path id="${id}" d="${d}"/>`;
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ANATOMY).map(([s, v]) => Object.entries(v).map(([side, a]) => ['skin', 'hair'].map(k => a[k] ? one(`${s}-${side}-${k}`, a[k]) : '').join('') + Object.entries(a.m).map(([m, g]) => one(`${s}-${side}-${m}`, g.d) + (g.line ? one(`${s}-${side}-${m}-line`, g.line) : '')).join('')).join('')).join('')}</defs></svg>`;
}

let uid = 0;
// st: status per muscle. main/also: show an exercise instead. picked: a Set being chosen. tap: muscles are buttons.
// heat: a colour per muscle. pal: other colours than the dashboard's.
// whole: write the paths out in full, for a picture that leaves the page.
export function bodySvg({ side, st = {}, main = null, also = [], tap = false, picked = null, label = m => m, title = '', view = null, whole = false, heat = null, pal: C = SHELL }) {
  const a = ANATOMY[sex][side], id = 'b' + ++uid;
  const part = (k, d, attrs) => whole ? `<path d="${d}" ${attrs}/>` : `<use href="#${sex}-${side}-${k}" ${attrs}/>`;
  let defs = '', out = '';
  for (const [m, g] of Object.entries(a.m)) {
    const x = st[m] || { mood: 'ready', fuel: 1 };
    const fixed = heat ? heat[m] || C.idle : main ? (main.includes(m) ? C.main || C.ready : also.includes(m) ? C.also || C.rest : C.idle) : picked ? (picked.has(m) ? C.ready : C.idle) : null;
    const empty = !fixed && x.mood === 'hungry';
    let fill = fixed || (empty ? C.empty : x.mood === 'sleep' ? C.rest : C.ready);
    if (empty && x.fuel > 0) {
      // The level rises from the bottom of the muscle.
      const at = (1 - x.fuel).toFixed(3);
      defs += `<linearGradient id="${id}-${m}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${g.box[1]}" y2="${g.box[3]}"><stop offset="${at}" stop-color="${C.empty}"/><stop offset="${at}" stop-color="${C.ready}"/></linearGradient>`;
      fill = `url(#${id}-${m})`;
    }
    const attrs = tap ? ` role="button" tabindex="0" data-a="muscle" data-m="${m}" aria-label="${label(m)}"${picked ? ` aria-pressed="${picked.has(m)}"` : ''}` : '';
    out += `<g class="m${heat && heat[m] ? ' hot' : ''}" style="--i:${Math.round(g.box[1] / 90)}${heat && heat[m] ? `;--h:${heat[m]}` : ''}"${attrs}>${part(m, g.d, `class="edge" fill="${fill}" ${empty ? `stroke="${C.outline}" stroke-width="5"` : ''}`)}${g.line ? part(m + '-line', g.line, `class="line-in" fill="none" stroke="${C.line2 || C.skin}" stroke-width="2.6" stroke-linecap="round"`) : ''}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(view || full(side)).join(' ')}" class="body" ${tap ? 'role="group"' : 'role="img"'} aria-label="${title}"><defs>${defs}</defs>${part('skin', a.skin, `fill="${C.skin}" stroke="${C.rim}" stroke-width="3"`)}${out}${a.hair ? part('hair', a.hair, `fill="${C.hair}"`) : ''}</svg>`;
}

// A crop around the muscles that work. shape = width / height.
export function crop(ms, side, shape = 1, room = 1.25) {
  const a = ANATOMY[sex][side], here = ms.filter(m => a.m[m]);
  let l = here.map(m => a.m[m].box), wide = Math.max(...l.map(b => b[2])) - Math.min(...l.map(b => b[0]));
  if (wide > 380) l = here.map(m => a.m[m].one);       // arms: show one side, large
  const x = Math.min(...l.map(b => b[0])), y = Math.min(...l.map(b => b[1])), X = Math.max(...l.map(b => b[2])), Y = Math.max(...l.map(b => b[3]));
  const h = Math.max(300, (Y - y) * room, (X - x) * room / shape), w = h * shape;
  return [(x + X) / 2 - w / 2, (y + Y) / 2 - h / 2, w, h];
}
export const closeUp = (main, also) => { const side = sideOf(main[0]); return bodySvg({ side, main, also, view: crop([main[0]], side) }); };
