// All sound is synthesised here: short layered one-shots and an original score with bells whose layers follow the story.
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), hz = m => 440 * 2 ** ((m - 69) / 12);

export function createAudio() {
  let ctx = null, master, sfxBus, wet, musicBus, duck, amb, noiseBuf, soundOn = true, musicOn = true, live = 0;
  const L = {}, lastAt = {}; // L: score layers hub task fly dawn
  const GAP = { step: 0.09, star: 0.04, hammer: 0.1 };

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16;
    master = ctx.createGain(); master.gain.value = 0.85; master.connect(comp).connect(ctx.destination);
    sfxBus = gain(soundOn ? 0.9 : 0, master); duck = gain(1, master); musicBus = gain(musicOn ? 0.5 : 0, duck); amb = gain(soundOn ? 0.5 : 0, master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = ctx.sampleRate * 1.8 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate); // soft open-air tail
    for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (Math.random() * 2 - 1 - lp) * (0.7 - t * 0.55); a[i] = lp * (1 - t) ** 2.8; } }
    const conv = ctx.createConvolver(); conv.buffer = ir; conv.connect(gain(0.35, master));
    wet = gain(soundOn ? 1 : 0, conv);
    for (const k of ['hub', 'task', 'fly', 'dawn']) { L[k] = gain(0, musicBus); L[k].send = gain(0, conv); L[k].send.amount = k === 'hub' ? 0.32 : 0.2; L[k].connect(L[k].send); L[k].send.gain.value = musicOn ? L[k].send.amount : 0; }
    return true;
  }
  function gain(v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function run(src, t0, t1, g, off) { if (off === undefined) src.start(t0); else src.start(t0, off); src.stop(t1); live++; src.onended = () => { live--; g.disconnect(); }; }

  // One tone: pitch glides f0 -> f1, quick attack, exponential fall.
  function tone(out, t, f0, dur, vol, { f1 = f0, type = 'sine', a = 0.004, glide = dur, lp = 0, det = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.detune.value = det;
    o.frequency.setValueAtTime(Math.max(20, f0), t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + glide);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    let n = o; if (lp) { n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = lp; o.connect(n); }
    n.connect(g).connect(out); run(o, t, t + a + dur + 0.02, g);
  }
  function noise(out, t, dur, vol, f0, { f1 = f0, type = 'bandpass', q = 1, a = 0.003 } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    s.connect(f).connect(g).connect(out); run(s, t, t + a + dur + 0.02, g, rnd(0, 1.5));
  }
  const bell = (o, t, f, dur, v) => { tone(o, t, f, dur, v); tone(o, t, f * 2.76, dur * 0.4, v * 0.3); tone(o, t, f * 5.4, dur * 0.15, v * 0.14); };
  const arp = (o, t, notes, step, dur, v) => notes.forEach((n, i) => bell(o, t + i * step, hz(n), dur, v));
  const thud = (o, t, f, dur, v) => { tone(o, t, f * 2.4, dur, v, { f1: f * 0.7, glide: dur * 0.5 }); noise(o, t, dur * 0.35, v * 0.5, 500, { f1: 120, type: 'lowpass' }); };


  const jing = (o, t, v = 0.2, n = 3) => { for (let i = 0; i < n; i++) { noise(o, t + i * 0.012, 0.09, v * 0.5, 7600 + i * 900, { q: 5 }); tone(o, t + i * 0.012, 4300 + i * 610, 0.12, v * 0.07); } };
  // o output, t time, p pitch factor
  const FX = {
    step: (o, t, p) => { noise(o, t, 0.05, 0.16, 1500 * p, { f1: 600, q: 0.7 }); noise(o, t + 0.02, 0.06, 0.07, 5200 * p, { q: 0.8 }); },
    ice: (o, t, p) => { noise(o, t, 0.05, 0.1, 5200 * p, { f1: 2600, q: 2 }); tone(o, t, 1900 * p, 0.05, 0.04, { f1: 1200 }); },
    jump: (o, t, p) => { tone(o, t, 300 * p, 0.18, 0.2, { f1: 640 * p, type: 'triangle' }); jing(o, t + 0.02, 0.2, 2); },
    land: (o, t, p) => { thud(o, t, 70 * p, 0.14, 0.4); noise(o, t, 0.16, 0.2, 2600, { f1: 700, q: 0.6 }); },
    glide: (o, t, p) => noise(o, t, 0.5, 0.16, 900 * p, { f1: 2400, q: 0.8, a: 0.12 }),
    nose: (o, t, p) => { tone(o, t, 330 * p, 0.5, 0.2, { f1: 660 * p, a: 0.05 }); bell(o, t + 0.05, 1320 * p, 0.6, 0.08); noise(o, t, 0.4, 0.1, 1200, { f1: 4000, a: 0.1 }); },
    ping: (o, t, p) => { bell(o, t, 1568 * p, 0.35, 0.12); },
    dig: (o, t, p) => { noise(o, t, 0.16, 0.5, 1300 * p, { f1: 420, q: 0.7, a: 0.01 }); noise(o, t + 0.05, 0.12, 0.18, 4200, { q: 0.8 }); tone(o, t, 150 * p, 0.09, 0.25, { f1: 80 }); },
    bells: (o, t) => { for (let i = 0; i < 6; i++) jing(o, t + i * 0.09, 0.42, 3); arp(o, t, [79, 83, 86, 91], 0.09, 0.9, 0.12); },
    star: (o, t, p) => { bell(o, t, 1568 * p, 0.45, 0.13); tone(o, t, 784 * p, 0.1, 0.09, { type: 'triangle', f1: 1568 * p }); },
    get: (o, t) => { arp(o, t, [67, 71, 74, 79, 83], 0.07, 1, 0.14); jing(o, t + 0.3, 0.4, 3); for (const n of [55, 67, 71, 74]) tone(o, t + 0.33, hz(n), 1.2, 0.07, { type: 'sawtooth', lp: 1900, a: 0.05 }); },
    fanfare: (o, t) => { [[67, 0], [67, 0.16], [71, 0.32], [74, 0.48], [79, 0.72]].forEach(([n, d]) => { tone(o, t + d, hz(n), 0.32, 0.12, { type: 'sawtooth', lp: 2300, a: 0.015 }); tone(o, t + d, hz(n - 12), 0.32, 0.09, { type: 'sawtooth', lp: 1500, a: 0.015 }); }); for (const n of [55, 62, 67, 71, 74, 79]) tone(o, t + 0.74, hz(n), 1.8, 0.07, { type: 'sawtooth', lp: 2200, a: 0.04 }); for (let i = 0; i < 8; i++) jing(o, t + 0.72 + i * 0.11, 0.36, 3); arp(o, t + 0.8, [83, 86, 91, 95], 0.08, 1.4, 0.09); },
    hammer: (o, t, p) => { bell(o, t, 1100 * p, 0.12, 0.14); noise(o, t, 0.04, 0.3, 2400, { q: 1 }); },
    fit: (o, t) => { thud(o, t, 90, 0.2, 0.7); bell(o, t + 0.02, 880, 0.7, 0.16); jing(o, t + 0.05, 0.4, 3); },
    crystal: (o, t, p) => { bell(o, t, 1046 * p, 0.7, 0.13); bell(o, t + 0.03, 1572 * p, 0.6, 0.07); },
    pad: (o, t, p) => { bell(o, t, 523 * p, 0.7, 0.24); tone(o, t, 261 * p, 0.4, 0.14, { type: 'triangle' }); },
    wrong: (o, t) => { tone(o, t, 262, 0.16, 0.2, { f1: 208, type: 'triangle' }); tone(o, t + 0.14, 208, 0.25, 0.2, { f1: 150, type: 'triangle' }); },
    whoosh: (o, t, p) => noise(o, t, 0.45, 0.45, 500 * p, { f1: 3600 * p, q: 0.8, a: 0.12 }),
    giggle: (o, t, p) => { for (let i = 0; i < 5; i++) tone(o, t + i * 0.085, (680 + (i % 2) * 150 - i * 18) * p, 0.06, 0.14, { type: 'triangle', f1: 560 * p }); },
    pop: (o, t, p) => { tone(o, t, 240 * p, 0.09, 0.32, { f1: 900 * p }); noise(o, t, 0.12, 0.25, 2600, { f1: 900, q: 0.7 }); },
    thump: (o, t, p) => { thud(o, t, 60 * p, 0.3, 0.8); noise(o, t, 0.2, 0.3, 900, { f1: 200, type: 'lowpass' }); },
    catch: (o, t, p) => { tone(o, t, 392 * p, 0.09, 0.24, { f1: 784 * p, type: 'triangle' }); bell(o, t + 0.05, 1175 * p, 0.3, 0.12); },
    drop: (o, t, p) => tone(o, t, 900 * p, 0.6, 0.12, { f1: 320 * p, a: 0.02 }),
    deliver: (o, t, p) => { noise(o, t, 0.2, 0.2, 700, { f1: 200, type: 'lowpass' }); arp(o, t, [74, 79, 83, 86], 0.055, 0.7, 0.13 * Math.min(1.3, p)); jing(o, t + 0.12, 0.34, 3); },
    zap: (o, t) => { noise(o, t, 0.35, 0.8, 3000, { f1: 200, type: 'lowpass' }); tone(o, t, 420, 0.3, 0.25, { f1: 60, type: 'sawtooth', lp: 1400 }); thud(o, t + 0.05, 45, 0.6, 0.8); },
    launch: (o, t) => { noise(o, t, 2.4, 0.5, 200, { f1: 5200, q: 0.5, a: 1.2 }); for (const n of [43, 55, 62, 67, 71, 74]) tone(o, t + 0.9, hz(n), 2.6, 0.075, { type: 'sawtooth', lp: 2400, a: 0.4, det: rnd(-8, 8) }); for (let i = 0; i < 16; i++) jing(o, t + i * 0.12, 0.3, 2); arp(o, t + 1.2, [67, 71, 74, 79, 83, 86, 91, 95], 0.075, 1.4, 0.1); },
    talk: (o, t, p) => tone(o, t, 380 * p * rnd(0.9, 1.15), 0.06, 0.13, { type: 'triangle', f1: 320 * p }),
    ho: (o, t) => { for (let i = 0; i < 3; i++) { tone(o, t + i * 0.24, 196, 0.18, 0.28, { f1: 138, type: 'sawtooth', lp: 700, a: 0.02 }); noise(o, t + i * 0.24, 0.08, 0.1, 900, { q: 1 }); } },
    ui: (o, t, p) => tone(o, t, 720 * p, 0.05, 0.12, { f1: 980, type: 'triangle' }),
  };
  const BIG = { fanfare: 0.35, launch: 0.3, get: 0.55, zap: 0.55 }, DRY = { step: 1, ui: 1, talk: 1, ice: 1 };
  function sfx(name, { vol = 1, pitch = 1, pan = 0 } = {}) {
    const fn = FX[name]; if (!fn || !ctx || !soundOn || ctx.state !== 'running' || vol < 0.02) return;
    const t = ctx.currentTime; if (t - (lastAt[name] ?? -9) < (GAP[name] ?? 0.025)) return; lastAt[name] = t;
    if (live > 90 && !BIG[name]) return;
    const o = gain(Math.min(vol, 1.5)); let n = o;
    if (pan && ctx.createStereoPanner) { n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, pan)) * 0.8; o.connect(n); }
    n.connect(sfxBus); if (!DRY[name]) n.connect(wet);
    fn(o, t + 0.002, pitch); setTimeout(() => { o.disconnect(); n.disconnect(); }, 5000);
    if (BIG[name]) { const g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(BIG[name], t, 0.02); g.setTargetAtTime(1, t + 0.5, 0.6); }
  }

  // ---------- score: an original sixteen bar carol in G, written in eighths; every layer shares bar and chord ----------
  const CH = [[43, [59, 62, 67, 71]], [40, [59, 64, 67, 71]], [48, [60, 64, 67, 72]], [50, [57, 62, 66, 69]], [43, [59, 62, 67, 71]], [47, [59, 62, 66, 71]], [48, [60, 64, 66, 69]], [43, [59, 62, 67, 71]],
    [48, [60, 64, 67, 72]], [43, [59, 62, 67, 74]], [45, [60, 64, 69, 72]], [50, [57, 62, 66, 69]], [40, [59, 64, 67, 71]], [48, [60, 64, 67, 72]], [50, [57, 62, 66, 69]], [50, [60, 62, 66, 69]]];
  const TUNE = ('74 . 71 . 74 76 74 .|71 . 67 . 71 72 71 .|72 . 76 . 79 . 76 .|74 . . 72 69 . 66 .|74 . 71 . 74 76 79 .|78 . 74 . 71 . 74 .|72 71 69 . 66 . 69 .|67 . . . 67 . . .|' +
    '76 . 76 79 76 . 72 .|74 . 74 79 74 . 71 .|72 . 72 76 72 . 69 .|78 . 76 . 74 . 72 .|71 . 74 . 79 . 78 76|76 . 72 . 76 . 79 .|81 . 79 . 78 . 76 .|74 . . . 74 76 78 .').split('|').map(b => b.split(' ').map(n => +n || 0));
  const M = { hub: 0, task: 0, fly: 0, dawn: 0 }; let step = 0, next = 0, windNext = 0;
  const celesta = (o, t, f, v, d = 0.9) => { tone(o, t, f, d, v, { a: 0.002 }); tone(o, t, f * 4, d * 0.25, v * 0.22, { a: 0.001 }); tone(o, t, f * 2, d * 0.5, v * 0.2, { a: 0.001 }); };
  const pizz = (o, t, f, v) => { tone(o, t, f, 0.3, v, { type: 'triangle', a: 0.003 }); tone(o, t, f * 2, 0.1, v * 0.3); };
  const str = (o, t, f, d, v, lp = 1500) => { for (const x of [-7, 6]) tone(o, t, f, d, v, { type: 'sawtooth', lp, a: 0.09, det: x }); };
  const horn = (o, t, f, d, v) => { tone(o, t, f, d, v, { type: 'sawtooth', lp: 1500, a: 0.03 }); tone(o, t, f / 2, d, v * 0.7, { type: 'triangle', a: 0.03 }); };
  function tick(t, s, ex) { // s counts eighths
    const bar = Math.floor(s / 8) % 16, i = s % 8, [root, ch] = CH[bar], mel = TUNE[bar][i], rep = Math.floor(s / 128) % 2;
    if (M.hub > 0.03) { const o = L.hub;
      if (i % 4 === 0) pizz(o, t, hz(root + (i ? 7 : 0)), 0.2);
      if (i % 2) celesta(o, t, hz(ch[(i * 3 + bar) % 4] + 12), 0.035, 0.7);
      if (mel && (rep === 0 || i % 2 === 0)) celesta(o, t, hz(mel + 12), 0.1, 1.3);
      if (i === 0) ch.forEach((n, k) => tone(o, t, hz(n), ex * 9, 0.03, { type: 'triangle', a: ex * 2.5, lp: 1100, det: k % 2 ? 6 : -6 }));
      if (i % 2 === 0) jing(o, t, i % 4 ? 0.05 : 0.09, 2);
    }
    if (M.task > 0.03) { const o = L.task;
      pizz(o, t, hz([root + 12, ch[1], ch[2], ch[1], root + 19, ch[2], ch[3], ch[1]][i]), i % 2 ? 0.1 : 0.17);
      if (i === 2 || i === 6) { noise(o, t, 0.05, 0.12, 2600, { q: 1 }); jing(o, t, 0.12, 2); }
      if (i === 0 || i === 4) thud(o, t, 56, 0.16, 0.25);
    }
    if (M.fly > 0.03) { const o = L.fly;
      if (i === 0 || i === 3 || i === 4) thud(o, t, i ? 60 : 48, 0.24, i ? 0.35 : 0.6);
      if (i === 2 || i === 6) noise(o, t, 0.1, 0.16, 2100, { q: 0.7 });
      jing(o, t, i % 2 ? 0.09 : 0.2, 3); pizz(o, t, hz(root + (i % 2 ? 12 : 0)), 0.2);
      if (i === 0) ch.forEach(n => str(o, t, hz(n), ex * 6.5, 0.028)); if (i % 2 === 0) str(o, t, hz(ch[(i / 2) % 4] + 12), ex * 0.8, 0.02, 2400);
      if (mel) { horn(o, t, hz(mel - (rep ? 0 : 12)), ex * 1.7, 0.09); if (rep) celesta(o, t, hz(mel + 12), 0.06); }
    }
    if (M.dawn > 0.03) { const o = L.dawn;
      if (i === 0) { ch.forEach(n => str(o, t, hz(n), ex * 8, 0.032, 1300)); tone(o, t, hz(root), ex * 7, 0.2, { a: 0.04 }); }
      if (mel) { celesta(o, t, hz(mel + 12), 0.1, 1.4); str(o, t, hz(mel), ex * 2, 0.03, 1900); }
      if (i % 2 === 0) jing(o, t, 0.12, 3); celesta(o, t, hz(ch[(i * 3 + bar) % 4] + 12), 0.03, 0.6);
    }
  }
  function layer(k, v, t) { if (v === M[k] || (Math.abs(v - M[k]) <= 0.01 && v !== 0 && v !== 1)) return; M[k] = v; L[k].gain.setTargetAtTime(v, t, 0.7); }
  function music({ hub = 0, task = 0, fly = 0, dawn = 0, wind = 0 } = {}) {
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; layer('hub', hub, t); layer('task', task, t); layer('fly', fly, t); layer('dawn', dawn, t);
    if (soundOn && t > windNext) { windNext = t + rnd(0.9, 1.5); noise(amb, t, 2.6, 0.045 + wind * 0.3, rnd(260, 520), { f1: rnd(300, 900 + wind * 700), q: 1.1, a: 1 }); }
    if (!musicOn) { next = 0; return; } if (next < t - 0.1) next = t + 0.06;
    const ex = 30 / (102 + M.task * 10 + M.fly * 34 - M.dawn * 6); while (next < t + 0.22) { tick(next, step++, ex); next += ex; }
  }
  const ramp = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);
  return {
    unlock() { if (!ctx && !build()) return; if (ctx.state === 'running') return; ctx.resume()?.catch(() => {}); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); },
    sfx, music, names: Object.keys(FX), get state() { return ctx?.state; }, restart() { step = 0; },
    setSound(b) { soundOn = !!b; if (ctx) { ramp(sfxBus, b ? 0.9 : 0); ramp(amb, b ? 0.5 : 0); ramp(wet, b ? 1 : 0); } },
    setMusic(b) { musicOn = !!b; if (ctx) { ramp(musicBus, b ? 0.5 : 0); for (const k in L) ramp(L[k].send, b ? L[k].send.amount : 0); } },
    quiet(b) { if (ctx) (b ? ctx.suspend() : ctx.resume())?.catch?.(() => {}); },
  };
}
