// Reads the clip frame by frame and finds the body in every frame. Everything runs in this browser tab.
import { IDX, follows } from './analyze.js';
export const VENDOR = new URL('../../vendor/', import.meta.url).href;
export const BACK = 14, MAX_SEC = 60;
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
let MBp; export const MB = () => MBp ||= import('../../vendor/mediabunny/mediabunny.min.mjs');

/** Opens a clip. Uses WebCodecs for exact frames and falls back to stepping a <video>. */
export async function openClip(blob) {
  if (typeof VideoDecoder !== 'undefined') try {
    const m = await MB(), input = new m.Input({ source: new m.BlobSource(blob), formats: m.ALL_FORMATS }), v = await input.getPrimaryVideoTrack();
    if (v && await v.canDecode()) {
      const w = await (v.getDisplayWidth?.() ?? v.displayWidth), h = await (v.getDisplayHeight?.() ?? v.displayHeight), start = Math.max(0, await v.getFirstTimestamp()), end = await v.computeDuration(), audio = await input.getPrimaryAudioTrack();
      if (w && h && end > start) return { blob, input, video: v, audio, w, h, start, duration: end, via: 'webcodecs',
        async *frames(maxSide = Infinity, to = Infinity) { const s = Math.min(1, maxSide / Math.max(w, h)), sink = new m.CanvasSink(v, { width: Math.round(w * s), height: Math.round(h * s), fit: 'fill', poolSize: 3 }); for await (const f of sink.canvases(start, Math.min(end, to))) yield { image: f.canvas, t: f.timestamp, d: f.duration }; },
        close() { input.dispose?.(); } };
    }
    input.dispose?.();
  } catch (e) { console.info('coach: WebCodecs path not available,', e.message); }
  return stepVideo(blob);
}
export function makeVideo(blob) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = URL.createObjectURL(blob); return v; }
async function stepVideo(blob) {
  const v = makeVideo(blob); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(Object.assign(new Error('unreadable'), { code: 'unreadable' })); v.load(); });
  if (!Number.isFinite(v.duration)) { v.currentTime = 1e7; await new Promise(r => { v.ondurationchange = r; setTimeout(r, 1500); }); v.currentTime = 0; }
  const w = v.videoWidth, h = v.videoHeight, end = v.duration, step = 1 / 30; if (!w) throw Object.assign(new Error('unreadable'), { code: 'unreadable' });
  return { blob, w, h, start: 0, duration: end, via: 'video', audio: null,
    async *frames(maxSide = Infinity, to = Infinity) { const s = Math.min(1, maxSide / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); const g = c.getContext('2d');
      for (let k = 0, n = Math.floor(Math.min(end, to) / step); k < n; k++) { const t = k * step; await new Promise(r => { const done = () => { v.removeEventListener('seeked', done); r(); }; v.addEventListener('seeked', done); v.currentTime = t + step / 2; setTimeout(done, 1500); }); g.drawImage(v, 0, 0, c.width, c.height); yield { image: c, t, d: step }; } },
    close() { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); } };
}

let poseP = null;
async function makePose(delegate) {
  const { PoseLandmarker } = await import('../../vendor/mediapipe/vision_bundle.mjs'), b = VENDOR + 'mediapipe/';
  return PoseLandmarker.createFromOptions({ wasmLoaderPath: b + 'wasm/vision_wasm_internal.js', wasmBinaryPath: b + 'wasm/vision_wasm_internal.wasm' },
    { baseOptions: { modelAssetPath: b + 'pose_full.task', delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5, outputSegmentationMasks: true });
}
/** GPU first. A one-frame rehearsal proves it, otherwise the processor does the work. */
export function loadPose(prefer = 'GPU') {
  return poseP ||= (async () => {
    for (const d of prefer === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) try {
      const lm = await makePose(d), c = document.createElement('canvas'); c.width = c.height = 64; c.getContext('2d').fillRect(0, 0, 64, 64); const r = lm.detectForVideo(c, 1); r.segmentationMasks?.forEach(m => m.close()); return { lm, delegate: d, clock: 2 };
    } catch (e) { console.info('coach: pose on', d, 'failed,', e.message || e); }
    throw Object.assign(new Error('pose'), { code: 'pose' });
  })().catch(e => { poseP = null; throw e; });
}

/** Finds the body in every frame. onFrame gets (share done, frame, landmarks) for the live preview. */
export async function trackBody(clip, { onFrame, signal, prefer } = {}) {
  const pose = await loadPose(prefer), { lm } = pose, t = [], seen = [], luma = [], P = [], Z = [], back = [], tall = [], gray = [], to = clip.start + MAX_SEC;
  const { w, h } = clip, gs = Math.min(1, 480 / Math.max(w, h)), gw = Math.round(w * gs), gh = Math.round(h * gs), gc = document.createElement('canvas'); gc.width = gw; gc.height = gh; const gg = gc.getContext('2d', { willReadFrequently: true });
  let base = pose.clock, last = -1, lean = 0, beat = performance.now();
  for await (const f of clip.frames(960, to)) {
    if (signal?.aborted) throw Object.assign(new Error('stopped'), { code: 'stopped' });
    if (last >= 0 && f.t - last < 1 / 62) continue; last = f.t; // high-speed clips: 60 a second is plenty
    const ms = Math.max(pose.clock + 1, Math.round(base + (f.t - clip.start) * 1000)); pose.clock = ms;
    const r = lm.detectForVideo(f.image, ms), l = r.landmarks?.[0], i = t.length; t.push(f.t); seen.push(!!l);
    gg.drawImage(f.image, 0, 0, gw, gh); const px = gg.getImageData(0, 0, gw, gh).data, G = new Uint8Array(gw * gh); let sum = 0; for (let k = 0, q = 0; k < G.length; k++, q += 4) sum += G[k] = (px[q] * 77 + px[q + 1] * 150 + px[q + 2] * 29) >> 8; luma.push(sum / G.length); gray.push(G);
    for (let j = 0; j < 33; j++) if (l) P.push(l[j].x * w, l[j].y * h, l[j].visibility ?? 1); else P.push(0, 0, 0);
    Z.push(l ? (l[11].z + l[23].z + l[25].z) : 0, l ? (l[12].z + l[24].z + l[26].z) : 0);
    // the back outline: from the trunk line outward until the body ends
    const row = new Float32Array(BACK * 2).fill(NaN), mask = r.segmentationMasks?.[0];
    let height = NaN;
    if (l && mask) { lean = lean * 0.9 + 0.1 * ((l[31].x - l[29].x + l[32].x - l[30].x) / 2 + l[0].x - (l[7].x + l[8].x) / 2) * w; const M = mask.getAsFloat32Array(), mw = mask.width, mh = mask.height, face = lean >= 0 ? 1 : -1, sx = (l[11].x + l[12].x) / 2 * w, sy = (l[11].y + l[12].y) / 2 * h, hx = (l[23].x + l[24].x) / 2 * w, hy = (l[23].y + l[24].y) / 2 * h, L = Math.hypot(hx - sx, hy - sy) || 1, nx = -(hy - sy) / L * face, ny = (hx - sx) / L * face;
      for (let k = 0; k < BACK; k++) { const u = 0.4 + 0.62 * k / (BACK - 1), bx = sx + (hx - sx) * u, by = sy + (hy - sy) * u; for (let d = 0; d < L * 0.7; d += L * 0.008) { const X = Math.round((bx + nx * d) / w * mw), Y = Math.round((by + ny * d) / h * mh); if (X < 0 || Y < 0 || X >= mw || Y >= mh) break; if (M[Y * mw + X] < 0.5) { if (d > L * 0.02) { row[k * 2] = bx + nx * d; row[k * 2 + 1] = by + ny * d; } break; } } }
      const scan = (x, y, d) => { const X = Math.round(x * mw); let Y = Math.round(y * mh); if (X < 0 || X >= mw || Y < 0 || Y >= mh) return NaN; while (Y > 0 && Y < mh - 1 && M[Y * mw + X] >= 0.5) Y += d; return Y <= 0 || Y >= mh - 1 ? NaN : Y / mh * h; };
      const ex = (l[7].x + l[8].x) / 2, top = Math.min(scan(ex, l[7].y, -1), scan((ex + l[0].x) / 2, l[7].y, -1)); height = Math.max(...[27, 28].map((a, q) => scan((l[a].x + l[29 + q].x) / 2, l[29 + q].y, 1))) - top; } // crown to sole, used when standing tall
    tall.push(height); r.segmentationMasks?.forEach(m => m.close()); back.push(row);
    onFrame?.(Math.min(1, (f.t + f.d - clip.start) / (Math.min(clip.duration, to) - clip.start)), f.image, l, i);
    if (performance.now() - beat > 24) { await tick(); beat = performance.now(); }
  }
  pose.clock += 1000;
  // black bars baked into the file are not part of the picture
  const rowMax = new Uint8Array(gh), colMax = new Uint8Array(gw); for (let i = 0; i < gray.length; i += Math.max(1, gray.length >> 4)) { const G = gray[i]; for (let y = 0; y < gh; y++) { let n = 0; for (let x = 0; x < gw; x++) if (G[y * gw + x] > 26) n++; if (n > gw * 0.02) rowMax[y] = 1; } for (let x = 0; x < gw; x++) { let n = 0; for (let y = 0; y < gh; y++) if (G[y * gw + x] > 26) n++; if (n > gh * 0.02) colMax[x] = 1; } }
  // edited clips: a frame unlike the one before is a cut
  let cuts = 0; for (let i = 6; i < gray.length - 3; i++) { const a = gray[i - 1], b = gray[i]; let d = 0, n = 0; for (let k = 0; k < a.length; k += 23) { d += Math.abs(a[k] - b[k]) > 30 ? 1 : 0; n++; } if (d / n > 0.45) cuts++; }
  const edge = a => { let p = 0, q = a.length; while (p < q && !a[p]) p++; while (q > p && !a[q - 1]) q--; return q - p > a.length * 0.3 ? [p ? p + 1 : 0, q < a.length ? q - 1 : q] : [0, a.length]; }, [cy0, cy1] = edge(rowMax), [cx0, cx1] = edge(colMax);
  return { w, h, t, pts: Float32Array.from(P), z: Float32Array.from(Z), seen, luma, back, tall, gray, gw, gh, gs, delegate: pose.delegate, crop: { x: cx0 / gw * w, y: cy0 / gh * h, w: (cx1 - cx0) / gw * w, h: (cy1 - cy0) / gh * h }, cuts, cut: clip.duration - clip.start > MAX_SEC + 0.1 };
}

/** Follows the tapped plate by matching its picture. at = {x, y} in clip pixels, i = frame index. side = which wrist helps to predict. */
export function trackBar(track, at, i0, side = 0, bodyPx = 300) {
  const { gray, gw, gh, gs, t } = track, n = t.length, R = Math.max(7, Math.min(20, Math.round(bodyPx * gs * 0.055))), x = new Float64Array(n), y = new Float64Array(n), ok = new Uint8Array(n), score = new Float32Array(n), D = 2 * R + 1;
  const cut = (G, cx, cy) => { const o = new Float32Array(D * D); let m = 0, k = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const X = Math.min(gw - 1, Math.max(0, cx + a)), Y = Math.min(gh - 1, Math.max(0, cy + b)); m += o[k++] = G[Y * gw + X]; } m /= k; let s = 0; for (let q = 0; q < k; q++) { o[q] -= m; s += o[q] * o[q]; } s = Math.sqrt(s) || 1; for (let q = 0; q < k; q++) o[q] /= s; return o; };
  const ncc = (G, T, cx, cy) => { if (cx < 1 || cy < 1 || cx >= gw - 1 || cy >= gh - 1) return -1; let m = 0, s = 0, d = 0, k = 0; for (let b = -R; b <= R; b++) { const Y = Math.min(gh - 1, Math.max(0, cy + b)) * gw; for (let a = -R; a <= R; a++, k++) { const v = G[Y + Math.min(gw - 1, Math.max(0, cx + a))]; m += v; s += v * v; d += v * T[k]; } } const q = Math.sqrt(s - m * m / k); return q > 1 ? d / q : 0; };
  const wid = IDX.wr[side], wr = i => { const o = (i * 33 + wid) * 3; return track.seen[i] && track.pts[o + 2] > 0.5 ? [track.pts[o] * gs, track.pts[o + 1] * gs] : null; };
  const first = cut(gray[i0], Math.round(at.x * gs), Math.round(at.y * gs)); x[i0] = at.x * gs; y[i0] = at.y * gs; ok[i0] = 1; score[i0] = 1;
  for (const dir of [1, -1]) {
    let T = first.slice(), px = x[i0], py = y[i0], vx = 0, vy = 0;
    for (let i = i0 + dir; i >= 0 && i < n; i += dir) {
      const G = gray[i], a = wr(i - dir), b = wr(i); let gx = vx, gy = vy; if (a && b) { gx = (vx + b[0] - a[0]) / 2; gy = (vy + b[1] - a[1]) / 2; }
      const cx = Math.round(px + gx), cy = Math.round(py + gy), S = Math.max(8, Math.round(R * 0.9 + Math.hypot(gx, gy) * 0.8)), f = (X, Y) => 0.55 * ncc(G, first, X, Y) + 0.45 * ncc(G, T, X, Y); let bs = -9, bx = cx, by = cy;
      for (let Y = cy - S; Y <= cy + S; Y += 2) for (let X = cx - S; X <= cx + S; X += 2) { const s = f(X, Y) - 0.08 * Math.hypot(X - cx, Y - cy) / S; if (s > bs) { bs = s; bx = X; by = Y; } }
      let top = -9, tx = bx, ty = by; for (let Y = by - 2; Y <= by + 2; Y++) for (let X = bx - 2; X <= bx + 2; X++) { const s = f(X, Y); if (s > top) { top = s; tx = X; ty = Y; } }
      score[i] = top;
      if (top > 0.45) { const L = f(tx - 1, ty), Q = f(tx + 1, ty), U = f(tx, ty - 1), V = f(tx, ty + 1), par = (l, c, r) => { const d = l - 2 * c + r; return d < -1e-6 ? Math.max(-0.5, Math.min(0.5, 0.5 * (l - r) / d)) : 0; }; const X = tx + par(L, top, Q), Y = ty + par(U, top, V); vx = X - px; vy = Y - py; px = X; py = Y; ok[i] = 1; if (top > 0.7) { const N = cut(G, tx, ty); for (let k = 0; k < T.length; k++) T[k] = T[k] * 0.88 + N[k] * 0.12; } }
      else { px += gx; py += gy; vx *= 0.8; vy *= 0.8; ok[i] = 0; }
      x[i] = px; y[i] = py;
    }
  }
  const share = ok.reduce((s, v) => s + v, 0) / n; const out = { t, x: x.map(v => v / gs), y: y.map(v => v / gs), ok, share, score }; out.moves = follows(track, out, side); out.trusted = share > 0.7 && out.moves; return out;
}
