// The rep coach: pick or film a clip, check the tracking, see the grade, make the video. Nothing leaves the device.
import { analyze, build, quality } from './analyze.js';
import { COACH, COACHED } from './rules.js';
import { calibrate } from './calib.js';
import { openClip, trackBody, trackBar, MAX_SEC } from './track.js';
import { createPainter, loadFonts, W, H, C } from './draw.js';
import { exportVideo } from './export.js';
import { words } from './text.js';

export const EXERCISES_COACHED = COACHED;
const here = 'js/coach/', v = 'vendor/';
export const coachFiles = ['css/coach.css', ...['index', 'analyze', 'rules', 'calib', 'track', 'draw', 'export', 'text'].map(n => `${here}${n}.js`),
  v + 'mediabunny/mediabunny.min.mjs', v + 'mediapipe/vision_bundle.mjs', v + 'mediapipe/wasm/vision_wasm_internal.js', v + 'mediapipe/wasm/vision_wasm_internal.wasm', v + 'mediapipe/pose_full.task',
  ...['big-shoulders-display-latin', 'big-shoulders-display-latin-ext', 'archivo-latin', 'archivo-latin-ext'].map(n => `${v}fonts/${n}.woff2`)];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]], DOTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const DRAG = { sh: 0, el: 1, wr: 2, hip: 3, kn: 4, an: 5 };
const canShare = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };

export function mountCoach(root, { lang = 'sl', heightCm = null, setHeight = () => {}, exerciseId, onSave = () => {}, mark = null, calibration = [], prefer } = {}) {
  const L = words(lang), li = lang === 'en' ? 1 : 0, p2 = a => a[li], dec = (n, d = 0) => Number.isFinite(n) ? (lang === 'en' ? n.toFixed(d) : n.toFixed(d).replace('.', ',')) : '–';
  let exId = COACH[exerciseId] ? exerciseId : 'barbell-squat', cm = heightCm, inches = false, clip = null, track = null, bar = null, tap = null, checks = [], res = null, draw = null, vid = null, url = null, raf = 0, out = null, saved = null, stop = null, dead = false, kg = null, moved = [];
  const box = document.createElement('div'); box.className = 'rc'; root.append(box); const $ = s => box.querySelector(s), on = (s, e, f) => $(s)?.addEventListener(e, f), show = html => { cancelAnimationFrame(raf); box.innerHTML = html; box.parentElement?.scrollTo?.(0, 0); root.scrollIntoView?.({ block: 'start' }); $('h2')?.focus({ preventScroll: true }); };
  const free = () => { cancelAnimationFrame(raf); vid?.pause(); if (url) URL.revokeObjectURL(url); url = null; vid = null; clip?.close(); clip = track = bar = tap = res = draw = out = saved = null; checks = []; moved = []; };
  const exOpts = () => COACHED.map(id => `<option value="${id}"${id === exId ? ' selected' : ''}>${esc(L.ex[id])}</option>`).join('');

  function start(msg = '') {
    show(`<div class="rc-w rc-start"><h2 tabindex="-1">${L.title}</h2><p class="rc-lead">${L.lead}</p>${msg ? `<p class="rc-warn" role="alert">${msg}</p>` : ''}
      <div class="rc-two"><label>${L.exercise}<select id="rc-ex">${exOpts()}</select></label><label>${L.height}<input id="rc-cm" type="number" inputmode="numeric" min="120" max="230" value="${cm || ''}" placeholder="175"></label></div>
      <div class="rc-acts"><label class="rc-b main">${L.film}<input type="file" accept="video/*" capture="environment" hidden></label><label class="rc-b">${L.pick}<input type="file" accept="video/*" hidden></label></div>
      <ul class="rc-how">${L.how.map(x => `<li>${x}</li>`).join('')}</ul><p class="rc-note">${L.private}</p></div>`);
    on('#rc-ex', 'change', e => { exId = e.target.value; }); on('#rc-cm', 'change', e => { const n = +e.target.value; cm = n >= 120 && n <= 230 ? n : null; if (cm) setHeight(cm); else e.target.value = ''; });
    box.querySelectorAll('input[type=file]').forEach(i => i.addEventListener('change', () => i.files[0] && go(i.files[0])));
  }

  async function go(file) {
    free(); stop = new AbortController(); const { signal } = stop;
    show(`<div class="rc-w rc-run"><h2 tabindex="-1">${L.finding}</h2><canvas id="rc-live"></canvas><div class="rc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="rc-note" id="rc-say" aria-live="polite">${L.loading}</p><button class="rc-b" id="rc-stop">${L.cancel}</button></div>`);
    on('#rc-stop', 'click', () => { stop.abort(); start(); });
    try {
      clip = await openClip(file); if (signal.aborted) return; const c = $('#rc-live'), s = Math.min(1, 640 / Math.max(clip.w, clip.h)); c.width = Math.round(clip.w * s); c.height = Math.round(clip.h * s); const g = c.getContext('2d'); let beat = 0;
      track = await trackBody(clip, { signal, prefer, onFrame: (p, img, l, i) => { if (performance.now() - beat < 60 && p < 1) return; beat = performance.now(); g.drawImage(img, 0, 0, c.width, c.height); if (l) skeleton(g, k => [l[k].x * c.width, l[k].y * c.height, l[k].visibility], 1); const n = Math.round(p * 100); $('.rc-bar i').style.width = n + '%'; $('.rc-bar').setAttribute('aria-valuenow', n); $('#rc-say').textContent = L.frame(i + 1, n); } });
      const n = track.t.length; if (n < 2) throw Object.assign(new Error('unreadable'), { code: 'unreadable' }); // three check frames, spread over the clip
      const want = [0.12, 0.5, 0.85].map(q => Math.min(n - 1, Math.round(q * n))); checks = []; let k = -1;
      for await (const f of clip.frames(720, clip.start + MAX_SEC)) { if (signal.aborted) return; k++; while (checks.length < 3 && f.t >= track.t[want[checks.length]] - 1e-3) { const q = document.createElement('canvas'); q.width = f.image.width; q.height = f.image.height; q.getContext('2d').drawImage(f.image, 0, 0); checks.push({ i: want[checks.length], img: q }); } if (checks.length === 3) break; }
      if (!signal.aborted) check();
    } catch (e) { if (dead || signal.aborted) return; console.warn('coach:', e); free(); start(L.err[e.code] || L.err.other); }
  }

  function skeleton(g, at, u, only) {
    g.lineWidth = 3.4 * u; g.strokeStyle = C.green; for (const [a, b] of BONES) { const p = at(a), q = at(b); if (p[2] < 0.4 || q[2] < 0.4) continue; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    for (const a of DOTS) { const p = at(a); if (p[2] < 0.4) continue; g.beginPath(); g.arc(p[0], p[1], 4 * u, 0, 6.3); g.fillStyle = C.dark; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.7 * u; g.stroke(); }
  }
  function paintCheck(c, k) {
    const { img, i } = checks[k], K = track.crop, s = img.width / clip.w; c.width = Math.round(K.w * s); c.height = Math.round(K.h * s); const g = c.getContext('2d'), u = Math.max(1, c.width / 260); g.drawImage(img, -K.x * s, -K.y * s);
    if (track.seen[i]) skeleton(g, j => { const o = (i * 33 + j) * 3; return [(track.pts[o] - K.x) * s, (track.pts[o + 1] - K.y) * s, track.pts[o + 2]]; }, u);
    const b = bar ? [bar.x[i], bar.y[i], bar.ok[i]] : tap?.k === k ? [tap.x, tap.y, 1] : null; if (b && b[2]) { g.beginPath(); g.arc((b[0] - K.x) * s, (b[1] - K.y) * s, 11 * u, 0, 6.3); g.strokeStyle = C.blue; g.lineWidth = 3.4 * u; g.stroke(); }
  }

  function check() {
    const ex = COACH[exId], body = build(track, { heightCm: cm }), q = quality(track, body, ex.need), n = track.seen.filter(Boolean).length, load = ex.load !== 'body';
    show(`<div class="rc-w"><h2 tabindex="-1">${q.usable ? L.checkOk : L.checkBad}</h2><p class="rc-lead">${L.tracked(n, track.t.length)}${track.cut ? ' ' + L.cut60 : ''}</p>
      ${q.issues.map(x => `<p class="rc-warn${x.stop ? ' stop' : ''}">${L.issue[x.id]}</p>`).join('')}
      <div class="rc-three">${checks.map((c, k) => `<figure><canvas data-k="${k}"${load && q.usable ? ` role="button" tabindex="0" aria-label="${L.tapHere}"` : ''}></canvas><figcaption>${dec(track.t[c.i] - clip.start, 1)} s</figcaption></figure>`).join('')}</div>
      ${q.usable && load ? `<p class="rc-tap" id="rc-tap" aria-live="polite">${L.tap}</p>` : ''}
      <div class="rc-two"><label>${L.exercise}<select id="rc-ex">${exOpts()}</select></label><label>${L.height}<input id="rc-cm" type="number" inputmode="numeric" min="120" max="230" value="${cm || ''}" placeholder="175"></label></div>
      <div class="rc-acts">${q.usable ? `<button class="rc-b main" id="rc-ok">${L.measure}</button>` : ''}<button class="rc-b${q.usable ? '' : ' main'}" id="rc-new">${L.another}</button></div></div>`);
    box.querySelectorAll('.rc-three canvas').forEach(c => { paintCheck(c, +c.dataset.k); if (!load || !q.usable) return; c.addEventListener('click', e => { const r = c.getBoundingClientRect(), K = track.crop, k = +c.dataset.k; tap = { k, x: K.x + (e.clientX - r.left) / r.width * K.w, y: K.y + (e.clientY - r.top) / r.height * K.h }; bar = null; box.querySelectorAll('.rc-three canvas').forEach(d => paintCheck(d, +d.dataset.k)); $('#rc-tap').textContent = L.following;
      setTimeout(() => { if (!track || !$('#rc-tap')) return; bar = trackBar(track, tap, checks[k].i, body.side, body.torsoPx * 3.4); $('#rc-tap').textContent = bar.trusted ? L.barOk(Math.round(bar.share * 100)) : bar.share > 0.7 ? L.barStill : L.barLost(Math.round(bar.share * 100)); $('#rc-tap').classList.toggle('warn', !bar.trusted); box.querySelectorAll('.rc-three canvas').forEach(d => paintCheck(d, +d.dataset.k)); }, 30); }); });
    on('#rc-ex', 'change', e => { exId = e.target.value; bar = tap = null; check(); }); on('#rc-cm', 'change', e => { const h = +e.target.value; cm = h >= 120 && h <= 230 ? h : null; if (cm) setHeight(cm); });
    on('#rc-new', 'click', () => { free(); start(); }); on('#rc-ok', 'click', () => measure());
  }

  async function measure() {
    await loadFonts(); const cal = calibrate(COACH[exId], calibration.filter(r => r.exId === exId)); res = analyze(track, { exId, heightCm: cm, bar, barTrusted: !!bar?.trusted, cal }); res.cal = cal; res.t ||= Date.now(); out = null; if (!saved) saved = { t: Date.now() };
    paint(); saved.thumb = thumb(); result();
  }
  const thumb = () => { const k = checks[1] || checks[0], c = document.createElement('canvas'), K = track.crop, s = k.img.width / clip.w; c.width = 96; c.height = 120; const z = Math.max(96 / K.w, 120 / K.h), w = 96 / z, h = 120 / z, cx = Math.min(K.x + K.w - w, Math.max(K.x, res.body.J.hip.x[Math.min(res.body.N - 1, Math.round(res.body.N / 2))] - w / 2)); c.getContext('2d').drawImage(k.img, cx * s, (K.y + (K.h - h) / 2) * s, w * s, h * s, 0, 0, 96, 120); return c.toDataURL('image/jpeg', 0.72); };
  const paint = () => { draw = createPainter({ res, clip, track, lang, inches, mark, name: null }); };
  const pack = () => ({ t: saved.t, exId, reps: res.reps.map(r => ({ score: r.score, romCm: r1(r.m.rom, 1), peak: r1(r.m.peak, 2), avg: r1(r.m.avg, 2), sec: r1(r.m.sec, 1), knee: r.m.knee.map(x => r1(x)), elbow: r.m.elbow.map(x => r1(x)), lean: r1(r.m.lean[res.ex.first === 'down' || res.ex.joint === 'hip' ? 0 : 1]), passed: r.checks.filter(c => c.state === 'good').map(c => c.id), failed: r.checks.filter(c => c.state === 'near' || c.state === 'bad').map(c => c.id) })), score: res.score, speedLoss: res.speedLoss, kg, thumb: saved.thumb || null, ...(saved.feedback ? { feedback: saved.feedback } : {}) });
  const r1 = (x, d = 0) => Number.isFinite(x) ? +x.toFixed(d) : null;

  function result() {
    const { ex, reps, advice } = res, byId = id => ex.checks.find(c => c.id === id), u = inches ? 'in' : 'cm', ln = x => dec(inches ? x / 2.54 : x), bend = ex.joint === 'elbow' ? 'elbow' : 'knee';
    if (!reps.length) { show(`<div class="rc-w"><h2 tabindex="-1">${L.noReps}</h2><p class="rc-lead">${L.noRepsWhy}</p><div class="rc-acts"><button class="rc-b main" id="rc-back">${L.back}</button><button class="rc-b" id="rc-new">${L.another}</button></div></div>`); on('#rc-back', 'click', check); on('#rc-new', 'click', () => { free(); start(); }); return; }
    const used = res.cal.used.length ? `<p class="rc-note">${L.personal(res.cal.used.map(k => k === 'reps' ? L.repCount : p2(byId(k)?.name || ['', ''])).join(', '))}</p>` : '';
    show(`<div class="rc-w rc-res"><h2 tabindex="-1">${esc(p2(ex.name))} <b>${res.score}<small>/100</small></b></h2>
      <div class="rc-play"><canvas id="rc-c" width="${W}" height="${H}" role="img" aria-label="${L.videoAlt}"></canvas><div class="rc-ctl"><button id="rc-pp" aria-label="${L.play}">▶</button><input id="rc-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="${L.seek}"></div></div>
      <div class="rc-side"><div class="rc-acts" id="rc-out"><button class="rc-b main" id="rc-make">${L.make}</button></div>
      <section>${advice.good.map(id => `<p class="rc-pt good"><b>${L.strong}</b>${esc(p2(byId(id).good))}</p>`).join('')}${advice.fix ? `<p class="rc-pt fix"><b>${L.fix}</b>${esc(p2(byId(advice.fix).fix))}<small>${L.inReps(advice.inReps, reps.length)}</small></p>` : `<p class="rc-pt good"><b>${L.strong}</b>${L.clean}</p>`}</section>
      <section><header><h3>${L.reps}</h3>${lang === 'en' ? `<button class="rc-l" id="rc-in">${inches ? 'cm' : 'inches'}</button>` : ''}</header><div class="rc-t"><table><thead><tr><th>#</th><th>${L.score}</th><th>${L.travel}, ${u}</th><th>${L.peak}</th><th>${L.avg}</th><th>${L.time}</th><th>${L[bend]}</th><th>${L.lean}</th></tr></thead><tbody>${reps.map((r, k) => `<tr data-k="${k}"><td>${k + 1}</td><td><b>${r.score ?? '–'}</b></td><td>${ln(r.m.rom)}</td><td>${dec(r.m.peak, 2)}</td><td>${dec(r.m.avg, 2)}</td><td>${dec(r.m.sec, 1)} s</td><td>${dec(r.m[bend][0])}°/${dec(r.m[bend][1])}°</td><td>${dec(r.m.leanMax)}°</td></tr>`).join('')}</tbody><tfoot>${res.speedLoss !== null ? `<tr><td colspan="8">${res.speedLoss > 0 ? L.loss(res.speedLoss) : L.noLoss}</td></tr>` : ''}</tfoot></table></div><p class="rc-note">${L.tableNote}</p>${res.setup ? `<p class="rc-note">${L.setup}</p>` : ''}${used}</section>
      <section><h3>${L.eight}</h3><ul class="rc-ch">${ex.checks.map((c, j) => { const s = reps.map(r => r.checks[j]); return `<li><span>${esc(p2(c.name))}</span><i>${s.map(x => `<em class="${x.state}"></em>`).join('')}</i><small>${limit(c)}</small></li>`; }).join('')}</ul><details><summary>${L.sources}</summary><p class="rc-note">${L.basis}</p><ul class="rc-src">${ex.sources.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.who)}</a> ${esc(s.says)}</li>`).join('')}</ul></details></section>
      <section id="rc-fb"></section>
      <section class="rc-save"><label>${L.kg}<input id="rc-kg" type="number" inputmode="decimal" min="0" max="999" step="0.5" value="${kg ?? ''}"></label><button class="rc-b" id="rc-save">${L.save}</button></section>
      <p class="rc-note">${body0()} ${L.limits}</p><div class="rc-acts"><button class="rc-b" id="rc-new">${L.another}</button></div></div></div>`);
    player(); feedback(); if (out) ready();
    on('#rc-make', 'click', make); on('#rc-in', 'click', () => { inches = !inches; out = null; paint(); result(); }); on('#rc-new', 'click', () => { free(); start(); });
    on('#rc-kg', 'change', e => { const n = parseFloat(e.target.value); kg = n > 0 && n < 1000 ? n : null; }); on('#rc-save', 'click', () => save());
    box.querySelectorAll('tbody tr').forEach(r => r.addEventListener('click', () => { const q = reps[+r.dataset.k]; seek(res.body.t0 + q.from / res.body.fps); }));
  }
  const limit = c => { const f = x => c.unit === 'cm' ? `${dec(inches ? x / 2.54 : x)} ${inches ? 'in' : 'cm'}` : c.unit === 's' ? `${dec(x, 1)} s` : `${dec(x)}°`, lo = c.lo > -200 && !(c.unit === '°' && c.lo <= -10) && !(c.unit === 'cm' && c.lo < 0) && c.lo !== 0, hi = c.hi < 200 && c.hi < 180.5, t = lo && hi ? L.between(f(c.lo), f(c.hi)) : lo ? L.atLeast(f(c.lo)) : hi ? L.atMost(f(c.hi)) : c.lo === 0 ? L.atLeast(f(0)) : ''; return `${t}${c.id === 'depth' && c.unit === '°' && res.ex.key === 'squat' ? ' ' + L.thigh : ''}${c.basis === 'source' ? '' : ' · ' + L.ours}`; };
  const body0 = () => `${res.body.loadFrom === 'bar' ? L.fromBar : res.ex.load === 'body' ? L.fromBody : L.fromHands} ${cm ? L.scaleOk(cm) : L.scaleNo}`;
  const save = () => { saved.stored = true; onSave(pack()); const b = $('#rc-save'); if (b) { b.textContent = L.saved; } };

  // ---- player: the clip plays hidden, every frame is painted with its numbers ----
  let seek = () => {};
  function player() {
    const c = $('#rc-c'), g = c.getContext('2d', { alpha: false }), pp = $('#rc-pp'), bar = $('#rc-seek'), end = track.t.at(-1), t0 = track.t[0];
    if (!vid) { url = URL.createObjectURL(clip.blob); vid = document.createElement('video'); vid.playsInline = true; vid.preload = 'auto'; vid.src = url; vid.load(); }
    const v0 = vid, off = clip.via === 'webcodecs' ? 0 : 0, paintNow = t => { if (v0.readyState >= 2 && draw) { draw(g, v0, t); bar.value = Math.round((t - t0) / Math.max(0.01, end - t0) * 1000); } };
    const loop = (_, m) => { if (vid !== v0 || !c.isConnected) return; paintNow((m?.mediaTime ?? v0.currentTime) + off); if (v0.currentTime >= end) v0.pause(); if (!v0.paused) next(); }, next = () => v0.requestVideoFrameCallback ? v0.requestVideoFrameCallback(loop) : raf = requestAnimationFrame(() => loop());
    const icon = () => { pp.textContent = v0.paused ? '▶' : '❚❚'; pp.setAttribute('aria-label', v0.paused ? L.play : L.pause); }, toggle = () => { if (v0.paused) { if (v0.ended || v0.currentTime >= end - 0.05) v0.currentTime = t0; v0.play().then(next, () => {}); } else v0.pause(); };
    v0.onplay = v0.onpause = icon; v0.onseeked = () => { if (v0.paused) paintNow(v0.currentTime); }; v0.onloadeddata = () => { const r = res.reps[0]; if (v0.paused) seek(res.body.t0 + (r ? r.lo : 0) / res.body.fps); };
    seek = t => { v0.pause(); v0.currentTime = Math.min(end, t + 0.004); }; pp.onclick = toggle; c.onclick = toggle; bar.oninput = () => seek(t0 + bar.value / 1000 * (end - t0)); if (v0.readyState >= 2) paintNow(v0.currentTime);
  }

  async function make() {
    vid?.pause(); stop = new AbortController(); const o = $('#rc-out'), { signal } = stop; o.innerHTML = `<div class="rc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="rc-note" id="rc-say">${L.making}</p><button class="rc-b" id="rc-stop">${L.cancel}</button>`; on('#rc-stop', 'click', () => { stop.abort(); });
    try { const until = Math.min(clip.duration, clip.start + MAX_SEC); out = await exportVideo(clip, draw, { signal, until, onProgress: p => { const n = Math.round(p * 100), b = $('#rc-out .rc-bar'); if (b) { b.firstChild.style.width = n + '%'; b.setAttribute('aria-valuenow', n); $('#rc-say').textContent = `${L.making} ${n} %`; } } }); if (!dead && res) ready(); }
    catch (e) { if (dead || !$('#rc-out')) return; if (!signal.aborted) console.warn('coach:', e); $('#rc-out').innerHTML = `${signal.aborted ? '' : `<p class="rc-warn">${L.err[e.code] || L.err.export}</p>`}<button class="rc-b main" id="rc-make">${L.make}</button>`; on('#rc-make', 'click', make); }
  }
  function ready() {
    const o = $('#rc-out'); if (!o || !out) return; const file = new File([out.blob], `${res.ex.key}-${res.score}.${out.ext}`, { type: out.blob.type }), can = canShare(file), mb = dec(out.blob.size / 1048576, 1);
    o.innerHTML = `${can ? `<button class="rc-b main" id="rc-share">${L.share}</button>` : ''}<button class="rc-b${can ? '' : ' main'}" id="rc-dl">${L.saveVideo}</button><p class="rc-note">${out.kind.toUpperCase()}, 1080 × 1350, ${mb} MB.${out.kind === 'webm' ? ' ' + L.webm : ''}${out.audio === 'lost' ? ' ' + L.noSound : ''}</p>`;
    on('#rc-share', 'click', () => navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') dl(file); })); on('#rc-dl', 'click', () => dl(file));
  }
  const dl = f => { const a = document.createElement('a'), h = URL.createObjectURL(f); a.href = h; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(h), 60000); };

  // ---- was this right? ----
  function feedback(openIt = false) {
    const el = $('#rc-fb'); if (!el) return; const fb = saved.feedback, done = m => { if (saved.stored) onSave(pack()); el.innerHTML = `<p class="rc-note" role="status">${m}</p>`; };
    if (!openIt) { if (fb) { el.innerHTML = `<p class="rc-note">${L.thanks}</p>`; return; } el.innerHTML = `<div class="rc-ask"><span>${L.right}</span><button class="rc-l" id="rc-yes">${L.yes}</button><button class="rc-l" id="rc-no">${L.no}</button></div>`; on('#rc-yes', 'click', () => { saved.feedback = { repsTrue: res.reps.length, wrongChecks: [], joints: [], ok: true }; done(L.thanks); }); on('#rc-no', 'click', () => feedback(true)); return; }
    const ex = res.ex, flagged = ex.checks.filter((c, j) => res.reps.some(r => ['near', 'bad'].includes(r.checks[j].state)));
    el.innerHTML = `<h3>${L.whatWrong}</h3><label class="rc-n">${L.trueReps}<input id="rc-n" type="number" inputmode="numeric" min="0" max="60" value="${res.reps.length}"></label>${flagged.length ? `<fieldset><legend>${L.wrongChecks}</legend>${flagged.map(c => `<label><input type="checkbox" value="${c.id}">${esc(p2(c.name))}</label>`).join('')}</fieldset>` : ''}<p class="rc-note">${L.drag}</p><div class="rc-three">${checks.map((c, k) => `<figure><canvas data-k="${k}"></canvas></figure>`).join('')}</div><div class="rc-acts"><button class="rc-b" id="rc-send">${L.keep}</button></div>`;
    el.querySelectorAll('canvas').forEach(c => { const k = +c.dataset.k, i = checks[k].i, K = track.crop; paintCheck(c, k); let hold = null; const pos = e => { const r = c.getBoundingClientRect(); return [K.x + (e.clientX - r.left) / r.width * K.w, K.y + (e.clientY - r.top) / r.height * K.h, K.w / r.width]; };
      c.style.touchAction = 'pan-y'; c.onpointerdown = e => { const [x, y, z] = pos(e); let b = 26 * z; for (const j of DOTS) { const o = (i * 33 + j) * 3, d = Math.hypot(track.pts[o] - x, track.pts[o + 1] - y); if (d < b && track.pts[o + 2] > 0.4) { b = d; hold = { j, o, x0: track.pts[o], y0: track.pts[o + 1] }; } } if (hold) { c.setPointerCapture(e.pointerId); c.style.touchAction = 'none'; e.preventDefault(); } };
      c.onpointermove = e => { if (!hold) return; const [x, y] = pos(e); track.pts[hold.o] = x; track.pts[hold.o + 1] = y; paintCheck(c, k); }; c.onpointerup = c.onpointercancel = () => { if (!hold) return; const names = Object.keys(DRAG), n = names[[11, 13, 15, 23, 25, 27].indexOf(hold.j - (1 - hold.j % 2))], old = moved.find(m => m.frame === i && m.k === hold.j), dx = (track.pts[hold.o] - hold.x0) / clip.w, dy = (track.pts[hold.o + 1] - hold.y0) / clip.h; if (Math.hypot(dx, dy) > 0.002) { if (old) { old.dx += dx; old.dy += dy; } else moved.push({ frame: i, k: hold.j, joint: n, dx, dy }); } hold = null; c.style.touchAction = 'pan-y'; }; });
    on('#rc-send', 'click', () => { const n = +$('#rc-n').value, wrong = [...el.querySelectorAll('input:checked')].map(x => x.value); saved.feedback = { repsTrue: Number.isFinite(n) ? n : res.reps.length, wrongChecks: wrong, joints: moved.map(({ frame, joint, dx, dy }) => ({ frame, joint, dx: +dx.toFixed(4), dy: +dy.toFixed(4) })), ok: n === res.reps.length && !wrong.length && !moved.length };
      if (n !== res.reps.length && n > 0) { for (const s of n > res.reps.length ? [0.88, 0.78, 0.7] : [1.12, 1.22, 1.3]) { const again = analyze(track, { exId, heightCm: cm, bar, barTrusted: !!bar?.trusted, cal: { ...res.cal, sens: s } }); if (again.reps.length === n) { again.cal = res.cal; res = again; out = null; paint(); if (saved.stored) onSave(pack()); result(); $('#rc-fb')?.scrollIntoView({ block: 'center' }); return; } } }
      done(L.thanks); });
  }

  start();
  return { destroy() { dead = true; stop?.abort(); free(); box.remove(); }, _knee: () => { const K = track.crop, o = (checks[0].i * 33 + 25 + res.body.side) * 3; return [(track.pts[o] - K.x) / K.w, (track.pts[o + 1] - K.y) / K.h]; } };
}
