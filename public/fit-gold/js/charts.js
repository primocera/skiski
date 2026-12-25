// Small charts as plain HTML and SVG. Labels are real text, so they stay sharp and readable at any size.
import { esc, T } from './core.js';
// items: [{ v, label, on }]. nil: draw empty days as a thin line.
export const bars = (items, color, title, { h = 96, show = Math.round, base = 0 } = {}) => { const top = Math.max(1e-6, ...items.map(x => x.v || 0)); return `<div class="bars ${color}" style="--h:${h}px" role="img" aria-label="${esc(title)}: ${items.map(x => x.v ? show(x.v) : 0).join(', ')}">${items.map((x, i) => `<div${x.on ? ' class="on"' : ''}><i style="height:${x.v ? Math.max(3, (x.v - base) / (top - base) * 100) : 0}%;--i:${i}"${x.v ? '' : ' class="nil"'}></i><span>${x.label || ''}</span></div>`).join('')}</div>`; };
// lines: [{ color, p: [[x, y]] }], x and y in data units
export function lines(ls, { h = 130, y0, y1, xl = [], title = '', goal = null, goalText = '' } = {}) {
  const all = ls.flatMap(l => l.p); if (!all.length) return '';
  const xs = all.map(p => p[0]), ys = [...all.map(p => p[1]), ...(goal === null ? [] : [goal])], x0 = Math.min(...xs), x1 = Math.max(...xs);
  let a = y0 ?? Math.min(...ys), b = y1 ?? Math.max(...ys); if (b - a < 1) { a -= 1; b += 1; } const pad = (b - a) * 0.1; if (y0 === undefined) a -= pad; if (y1 === undefined) b += pad;
  const X = x => x1 === x0 ? 500 : (x - x0) / (x1 - x0) * 1000, Y = y => 100 - (y - a) / (b - a) * 100, r = n => Math.round(n * 10) / 10, neg = n => String(Math.round(n) || 0).replace('-', '−');
  return `<div class="plot" style="--h:${h}px" role="img" aria-label="${esc(title)}"><div class="yl"><span>${neg(b)}</span><span>${neg((a + b) / 2)}</span><span>${neg(a)}</span></div>
  <div class="area"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path class="gridl" d="M0 .3H1000M0 50H1000M0 99.700H1000"/>${goal === null ? '' : `<path class="goal" d="M0 ${r(Y(goal))}H1000"/>`}${ls.map(l => l.p.length > 1 ? `<path class="ln ${l.color}" pathLength="1" d="M${l.p.map(p => `${r(X(p[0]))} ${r(Y(p[1]))}`).join('L')}"/>` : '').join('')}</svg>${ls.map(l => l.p.length === 1 ? `<i class="dot ${l.color}" style="left:${r(X(l.p[0][0])) / 10}%;top:${r(Y(l.p[0][1]))}%"></i>` : '').join('')}${goalText && goal !== null ? `<em style="top:${r(Y(goal))}%">${goalText}</em>` : ''}</div><div class="xl">${xl.map(x => `<span>${x}</span>`).join('')}</div></div>`;
}
export const legend = l => `<p class="legend">${l.map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join('')}</p>`;
export const ring = (v, sub, color = 'green') => `<div class="ring ${color}" role="img" aria-label="${v ?? '–'} ${esc(sub)}"><svg viewBox="0 0 148 148"><circle cx="74" cy="74" r="69"/>${v === null ? '' : `<circle class="v" cx="74" cy="74" r="69" pathLength="100" stroke-dasharray="${v} 100"/>`}</svg><p><b${v === null ? '' : ` data-n="${v}" data-d="0"`}>${v ?? '–'}</b><span>${sub}</span></p></div>`;
// parts: [{ v, color }]
export function donut(parts, title) {
  const sum = parts.reduce((a, x) => a + x.v, 0) || 1; let at = 0;
  return `<svg class="donut" viewBox="0 0 104 104" role="img" aria-label="${esc(title)}">${parts.map(x => { const n = x.v / sum * 100, gap = parts.length > 1 ? 0.8 : 0, s = `<circle class="${x.color}" cx="52" cy="52" r="44" pathLength="100" stroke-dasharray="${Math.max(0.4, n - gap)} 100" stroke-dashoffset="${-at}"/>`; at += n; return s; }).join('')}</svg>`;
}
// The route as a shape: kilometre dots, start, finish and a scale. pts: [[x, y, km]] in metres.
export function route(pts) {
  const w = Math.max(1, ...pts.map(p => p[0])), h = Math.max(1, ...pts.map(p => p[1])), k = Math.min(560 / w, 216 / h), ox = (690 - w * k) / 2, oy = (264 - h * k) / 2, P = p => [Math.round((ox + p[0] * k) * 10) / 10, Math.round((oy + p[1] * k) * 10) / 10];
  const d = 'M' + pts.map(p => P(p).join(' ')).join('L'), total = pts.at(-1)[2], step = total > 24 ? 5 : total > 12 ? 2 : 1, dots = []; let n = Math.ceil(pts[0][2] / step) * step || step;
  for (const p of pts) if (p[2] >= n) { dots.push([P(p), n]); n += step; }
  const m = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find(x => x * k > 44) || 50000, a = P(pts[0]), z = P(pts.at(-1));
  return `<div class="map"><p class="legend"><span><i class="white"></i>${T('Začetek', 'Start')}</span><span><i class="cyan"></i>${T('Konec', 'Finish')}</span></p><svg viewBox="0 0 690 264" role="img" aria-label="${T('Oblika poti', 'Shape of the route')}"><path class="fill" d="${d}Z"/><path class="way" pathLength="1" d="${d}"/>${dots.map(([p, i]) => `<g><circle cx="${p[0]}" cy="${p[1]}" r="7.500"/><text x="${p[0]}" y="${p[1] + 3}">${i}</text></g>`).join('')}<circle class="s" cx="${a[0]}" cy="${a[1]}" r="5"/><circle class="e" cx="${z[0]}" cy="${z[1]}" r="5"/><path class="scale" d="M14 250v5h${Math.round(m * k)}v-5"/><text class="sl" x="${20 + Math.round(m * k)}" y="256">${m < 1000 ? m + ' m' : m / 1000 + ' km'}</text></svg></div>`;
}
export const meter = (v, color = 'blue') => `<span class="meter ${color}"><i style="width:${Math.min(100, Math.max(0, v))}%"></i></span>`;
