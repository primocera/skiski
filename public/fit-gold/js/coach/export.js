// Turns the painted frames into a video file, in this browser tab.
import { MB, makeVideo } from './track.js';
import { W, H, loadFonts } from './draw.js';

/** -> { blob, ext, kind:'mp4'|'webm', frames, audio:'copied'|'converted'|'none'|'lost' } */
export async function exportVideo(clip, draw, { onProgress, signal, until = clip.duration } = {}) {
  await loadFonts(); const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d', { alpha: false });
  let ok = false, m; try { m = await MB(); ok = typeof VideoEncoder !== 'undefined' && await m.canEncodeVideo('avc', { width: W, height: H, bitrate: 9e6 }); } catch {}
  return ok ? encode(m, clip, draw, canvas, g, { onProgress, signal, until }) : record(clip, draw, canvas, g, { onProgress, signal, until });
}
const stopped = () => Object.assign(new Error('stopped'), { code: 'stopped' });

async function encode(m, clip, draw, canvas, g, { onProgress, signal, until }) {
  const out = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() }), src = new m.CanvasSource(canvas, { codec: 'avc', bitrate: 9e6, keyFrameInterval: 2 }); out.addVideoTrack(src, { frameRate: undefined });
  // sound: AAC goes across untouched, anything else is converted when the browser can
  let audio = 'none', put = null; const a = clip.audio;
  if (a) try {
    const codec = await (a.getCodec?.() ?? a.codec);
    if (codec === 'aac') { const s = new m.EncodedAudioPacketSource('aac'), cfg = await a.getDecoderConfig(); out.addAudioTrack(s); audio = 'copied'; put = async () => { let first = true; for await (const p of new m.EncodedPacketSink(a).packets()) { if (p.timestamp >= until) break; const q = p.timestamp < clip.start ? null : p.clone({ timestamp: p.timestamp - clip.start }); if (!q) continue; await s.add(q, first ? { decoderConfig: cfg } : undefined); first = false; } s.close(); }; }
    else if (await a.canDecode() && await m.canEncodeAudio('aac')) { const s = new m.AudioSampleSource({ codec: 'aac', bitrate: 128e3 }); out.addAudioTrack(s); audio = 'converted'; put = async () => { for await (const x of new m.AudioSampleSink(a).samples(clip.start, until)) { x.setTimestamp(Math.max(0, x.timestamp - clip.start)); await s.add(x); x.close(); } s.close(); }; }
    else audio = 'lost';
  } catch (e) { audio = 'lost'; put = null; console.info('coach: sound', e.message); }
  await out.start(); let n = 0, next = -1; const sound = put?.().catch(e => { audio = 'lost'; console.info('coach: sound', e.message); });
  try {
    let pend = null; const flush = async (t, d) => { await src.add(t, d); n++; };
    for await (const f of clip.frames(Infinity, until)) {
      if (signal?.aborted) throw stopped(); const t = Math.max(0, f.t - clip.start); if (t < next - 0.004) continue; // at most 30 a second, what Instagram plays
      if (pend !== null) await flush(pend, Math.max(0.001, t - pend)); draw(g, f.image, f.t); pend = t; next = t + 1 / 30; onProgress?.(Math.min(0.99, t / (until - clip.start)));
      if (n % 6 === 0) await new Promise(r => setTimeout(r));
    }
    if (pend !== null) await flush(pend, Math.max(0.001, until - clip.start - pend));
    src.close(); await sound; await out.finalize();
  } catch (e) { await out.cancel?.().catch(() => {}); throw e; }
  onProgress?.(1); return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), ext: 'mp4', kind: 'mp4', frames: n, audio };
}

/** No encoder: play the clip once and record the canvas. Takes as long as the clip. */
async function record(clip, draw, canvas, g, { onProgress, signal, until }) {
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) throw Object.assign(new Error('noexport'), { code: 'noexport' });
  const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!type) throw Object.assign(new Error('noexport'), { code: 'noexport' });
  const v = makeVideo(clip.blob); await new Promise((ok, no) => { v.oncanplay = ok; v.onerror = no; v.load(); }); draw(g, v, clip.start);
  // the sound goes into the recording, not to the speaker
  const stream = canvas.captureStream(30); let sound = 'none', ac = null; if (clip.audio !== null || clip.via === 'video') try { ac = new AudioContext(); await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]); if (ac.state === 'running') { const d = ac.createMediaStreamDestination(); v.muted = false; ac.createMediaElementSource(v).connect(d); d.stream.getAudioTracks().forEach(t => stream.addTrack(t)); sound = 'converted'; } else sound = 'lost'; } catch { sound = 'lost'; v.muted = true; }
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 9e6 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); const end = new Promise(r => { rec.onstop = r; }); let n = 0;
  await v.play(); rec.start(); await new Promise((ok, no) => { const step = () => { if (signal?.aborted) return no(stopped()); draw(g, v, v.currentTime); n++; onProgress?.(Math.min(0.99, v.currentTime / until)); v.ended || v.currentTime >= until ? ok() : requestAnimationFrame(step); }; step(); }).finally(() => rec.stop()); await end; URL.revokeObjectURL(v.src); ac?.close();
  const mp4 = type.startsWith('video/mp4'); onProgress?.(1); return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: mp4 ? 'mp4' : 'webm', kind: mp4 ? 'mp4' : 'webm', frames: n, audio: sound };
}
