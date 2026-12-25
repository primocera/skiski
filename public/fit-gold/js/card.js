// Draws the story (9:16) and post (4:5) images people share.
import { bodySvg, crop } from './body.js';
import { GYM } from './gym.js';
import { C } from './theme.js';
import { OFFER } from './offer.js';
import qrcode from './qrcode.js';

const svgImage = (svg, w, h) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${Math.round(w)}" height="${Math.round(h)}" `));
});
function wrap(g, text, max) {
  const out = ['']; 
  for (const w of text.split(' ')) {
    const n = out.at(-1) ? out.at(-1) + ' ' + w : w;
    if (g.measureText(n).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = n;
  }
  return out;
}
// o: { title, a: [label, text], b: [label, text], body: options for bodySvg, sides, zoom: muscles to crop to, size }
export async function drawCard(o) {
  await Promise.all([document.fonts.load('700 100px "Barlow Condensed"', 'Ačšž'), document.fonts.load('600 40px Barlow', 'Ačšž')]);
  const qr = o.size === 'qr', story = o.size === 'story', W = qr ? 1240 : 1080, Hh = qr ? 1754 : story ? 1920 : 1350, foot = qr ? 560 : story ? 470 : 330;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: Hh }), g = cv.getContext('2d');
  g.fillStyle = C.ground; g.fillRect(0, 0, W, Hh);
  const top = story ? 210 : 90, big = o.title.toUpperCase();
  let size = story ? 210 : 170, lines;
  do { size -= 6; g.font = `700 ${size}px "Barlow Condensed"`; lines = wrap(g, big, W - 140); }
  while (size > 70 && (lines.length > 2 || lines.some(l => g.measureText(l).width > W - 140)));
  g.fillStyle = C.hink; g.textBaseline = 'alphabetic';
  lines.forEach((l, i) => g.fillText(l, 70, top + size * 0.8 + i * size * 0.92));
  const y0 = Math.round(top + size * 0.92 * lines.length + 40), h = Hh - foot - y0;
  if (o.zoom) {
    // One exercise: the working muscles fill the picture edge to edge.
    g.drawImage(await svgImage(bodySvg({ pal: C, ...o.body, side: o.sides[0], view: crop(o.zoom, o.sides[0], W / h, 1.5), whole: true }), W, h), 0, y0, W, h);
  } else {
    const figs = o.sides.map(side => bodySvg({ pal: C, ...o.body, side, whole: true })), r = 0.51, dh = h - 40, dw = dh * r;
    for (const [i, f] of figs.entries()) g.drawImage(await svgImage(f, dw, dh), W / 2 + (i - figs.length / 2) * (dw + 24) + 12, y0, dw, dh);
  }
  g.fillStyle = C.white; g.fillRect(0, Hh - foot, W, foot);
  if (qr) {
    // Poster for the gym: the code opens this exercise in the app.
    const code = qrcode(0, 'M'); code.addData(o.link); code.make();
    const n = code.getModuleCount(), px = Math.floor(420 / n), x0 = W - 70 - px * n, y1 = Hh - foot + (foot - px * n) / 2;
    g.fillStyle = '#000000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (code.isDark(r, c)) g.fillRect(x0 + c * px, y1 + r * px, px, px);
    let y = Hh - foot + 130;
    g.fillStyle = C.ink; g.font = '700 84px "Barlow Condensed"'; for (const l of wrap(g, o.scan[0], x0 - 130)) { g.fillText(l, 70, y); y += 84; }
    g.font = '600 38px Barlow'; g.fillStyle = C.muted; y += 4; for (const l of wrap(g, o.scan[1], x0 - 130)) { g.fillText(l, 70, y); y += 50; }
    g.fillStyle = C.deep; g.fillText(`@${GYM.instagram} · ${GYM.name}`, 70, Hh - 70);
    return cv;
  }
  let y = Hh - foot + 78;
  for (const [label, text] of [o.a, o.b].filter(Boolean)) {
    g.fillStyle = C.deep; g.font = '600 34px Barlow'; g.fillText(label, 70, y);
    g.fillStyle = C.ink; let s = 66;
    do { s -= 2; g.font = `700 ${s}px "Barlow Condensed"`; } while (g.measureText(text).width > W - 140 && s > 34);
    g.fillText(text, 70, y + 62); y += 124;
  }
  g.fillStyle = C.deep; g.font = '600 34px Barlow'; g.textAlign = 'right';
  g.fillText(OFFER.address || '@' + GYM.instagram, W - 70, Hh - foot + 78);
  return cv;
}
