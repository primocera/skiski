// Kitchen sounds are short recordings from sound/ (until they are loaded, or if they cannot be, the made-up ones below play); small signals and the score that follows day and evening are synthesised.
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), hz = m => 440 * 2 ** ((m - 69) / 12);

const FILES = ['chop1', 'chop2', 'chop3', 'pan', 'flip', 'plate', 'bell', 'coin', 'pick', 'water', 'sizzle', 'boil', 'pour'], TAKES = { chop: ['chop1', 'chop2', 'chop3'] };

export function createAudio() {
  const REC = {}; // recordings by name, filled after the first tap
  let ctx = null, master, sfxBus, wet, musicBus, duck, amb, noiseBuf, soundOn = true, musicOn = true, live = 0;
  const L = {}, lastAt = {}; // L: score layers day night combat boss
  const GAP = { step: 0.13, coin: 0.05, munch: 0.2, splash: 0.12, deny: 0.2, place: 0.05, order: 0.1 };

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
    for (const k of ['day', 'night', 'combat', 'boss']) { L[k] = gain(0, musicBus); L[k].send = gain(0, conv); L[k].send.amount = k === 'night' ? 0.35 : 0.15; L[k].connect(L[k].send); L[k].send.gain.value = musicOn ? L[k].send.amount : 0; }
    for (const n of FILES) fetch(new URL(`../sound/${n}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((y, x) => ctx.decodeAudioData(b, y, x))).then(b => { REC[n] = b; }).catch(() => {});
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

  // o output, t time, p pitch factor
  const FX = {
    chop: (o, t, p) => { noise(o, t, 0.05, 0.55, 2100 * p, { f1: 700, q: 0.9 }); tone(o, t, 330 * p, 0.07, 0.4, { f1: 150, type: 'triangle' }); noise(o, t + 0.01, 0.09, 0.16, 5200, { q: 0.6 }); },
    thunk: (o, t, p) => { tone(o, t, 210 * p, 0.08, 0.3, { f1: 110, type: 'triangle' }); noise(o, t, 0.04, 0.2, 900); },
    good: (o, t, p) => arp(o, t, [81, 86].map(n => n + Math.round(12 * Math.log2(p))), 0.05, 0.4, 0.1),
    perfect: (o, t) => arp(o, t, [81, 86, 90, 93], 0.05, 0.7, 0.11),
    flip: (o, t, p) => { noise(o, t, 0.22, 0.3, 700 * p, { f1: 2600, q: 1, a: 0.06 }); noise(o, t + 0.34, 0.35, 0.4, 4200, { f1: 2600, q: 0.5 }); tone(o, t + 0.34, 180, 0.08, 0.2, { f1: 100, type: 'triangle' }); },
    pan: (o, t) => { noise(o, t, 0.6, 0.5, 5200, { f1: 3000, q: 0.5, a: 0.02 }); tone(o, t, 520, 0.1, 0.12, { f1: 380, type: 'triangle' }); },
    plop: (o, t, p) => { tone(o, t, 240 * p, 0.1, 0.35, { f1: 520 * p }); tone(o, t + 0.05, 620 * p, 0.07, 0.12, { f1: 300 }); },
    plate: (o, t, p) => { bell(o, t, 1244 * p, 0.35, 0.09); tone(o, t, 260 * p, 0.05, 0.2, { type: 'triangle' }); },
    grab: (o, t, p) => { noise(o, t, 0.08, 0.2, 1500 * p, { f1: 2600, q: 0.8 }); tone(o, t + 0.02, 440 * p, 0.09, 0.15, { f1: 660 * p, type: 'triangle' }); },
    bell: (o, t) => { bell(o, t, 1568, 0.9, 0.1); bell(o, t + 0.13, 1318, 1.1, 0.1); },
    order: (o, t, p) => { tone(o, t, 660 * p, 0.09, 0.14, { type: 'triangle' }); tone(o, t + 0.09, 880 * p, 0.14, 0.14, { type: 'triangle' }); },
    ready: (o, t) => { bell(o, t, 2093, 0.6, 0.12); bell(o, t + 0.12, 2093, 0.7, 0.1); },
    burn: (o, t) => { noise(o, t, 0.8, 0.35, 900, { f1: 300, q: 0.7, a: 0.05 }); tone(o, t, 196, 0.3, 0.14, { f1: 130, type: 'triangle' }); },
    heart: (o, t, p) => arp(o, t, [74, 78, 81].map(n => n + 12), 0.06, 0.5, 0.08),
    munch: (o, t, p) => { noise(o, t, 0.05, 0.14, 1300 * p, { q: 1.4 }); noise(o, t + 0.1, 0.05, 0.1, 1100 * p, { q: 1.4 }); },
    place: (o, t, p) => { tone(o, t, 190 * p, 0.1, 0.45, { f1: 90, type: 'triangle' }); noise(o, t, 0.06, 0.25, 800, { f1: 300 }); bell(o, t + 0.03, 988 * p, 0.25, 0.05); },
    lift: (o, t, p) => tone(o, t, 330 * p, 0.1, 0.18, { f1: 560 * p, type: 'triangle' }),
    turn: (o, t, p) => { noise(o, t, 0.06, 0.2, 1700 * p, { q: 1.2 }); tone(o, t, 500 * p, 0.05, 0.12, { type: 'triangle' }); },
    paint: (o, t) => { noise(o, t, 0.3, 0.25, 1200, { f1: 3400, q: 0.7, a: 0.08 }); arp(o, t + 0.1, [74, 81], 0.07, 0.4, 0.08); },
    splash: (o, t, p) => { noise(o, t, 0.12, 0.3, 1200 * p, { f1: 500, q: 1.2 }); tone(o, t, 300 * p, 0.08, 0.2, { f1: 620 }); },
    step: (o, t, p) => { noise(o, t, 0.045, 0.09, 700 * p, { f1: 320, q: 0.8 }); tone(o, t, 150 * p, 0.03, 0.07, { type: 'triangle' }); },
    coin: (o, t, p) => { tone(o, t, 1318 * p, 0.07, 0.13, { type: 'triangle' }); bell(o, t + 0.06, 1976 * p, 0.35, 0.12); },
    star: (o, t, p) => { arp(o, t, [74, 81, 86], 0.06, 0.9, 0.12); noise(o, t, 0.3, 0.08, 8000, { q: 0.6 }); },
    fanfare: (o, t) => { arp(o, t, [62, 66, 69, 74, 78, 81, 86], 0.08, 1.1, 0.13); for (const n of [50, 62, 66, 69, 74]) tone(o, t + 0.5, hz(n), 1.6, 0.07, { type: 'sawtooth', lp: 1900, a: 0.06 }); },
    ui: (o, t, p) => tone(o, t, 720 * p, 0.05, 0.12, { f1: 980, type: 'triangle' }),
    open: (o, t, p) => { noise(o, t, 0.1, 0.12, 1800, { f1: 4000, q: 0.8, a: 0.02 }); tone(o, t, 440 * p, 0.09, 0.12, { type: 'triangle' }); tone(o, t + 0.06, 660 * p, 0.13, 0.12, { type: 'triangle' }); },
    pick: (o, t, p) => FX.grab(o, t, p), water: (o, t, p) => FX.splash(o, t, p),
    deny: (o, t) => { tone(o, t, 210, 0.09, 0.2, { type: 'triangle' }); tone(o, t + 0.1, 165, 0.14, 0.2, { type: 'triangle' }); },
  };
  let takeN = 0;
  const rec = name => { const l = TAKES[name]; return REC[l ? l[takeN++ % l.length] : name]; };
  const BIG = { fanfare: 0.35, star: 0.6 }, DRY = { step: 1, ui: 1, deny: 1, chop: 1, thunk: 1, munch: 1 };
  function sfx(name, { vol = 1, pitch = 1, pan = 0 } = {}) {
    const fn = FX[name]; if (!fn || !ctx || !soundOn || ctx.state !== 'running' || vol < 0.02) return;
    const t = ctx.currentTime; if (t - (lastAt[name] ?? -9) < (GAP[name] ?? 0.025)) return; lastAt[name] = t;
    if (live > 90 && !BIG[name]) return; // phones choke before ears notice a missing hit
    const o = gain(Math.min(vol, 1.5)); let n = o;
    if (pan && ctx.createStereoPanner) { n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, pan)) * 0.8; o.connect(n); }
    n.connect(sfxBus); if (!DRY[name]) n.connect(wet);
    const p = pitch * rnd(0.95, 1.05), b = LOOPS[name] ? null : rec(name); if (b) { const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = p; s.connect(o); s.start(t + 0.002); live++; s.onended = () => { live--; }; } else fn(o, t + 0.002, p); setTimeout(() => { o.disconnect(); n.disconnect(); }, 4000);
    if (BIG[name]) { const g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(BIG[name], t, 0.02); g.setTargetAtTime(1, t + 0.35, 0.5); }
  }

  // ---------- score: D major sixteenths; every layer shares the bar and chord, so crossfades always fit ----------
  const CALM = [[50, [62, 66, 69, 73]], [49, [61, 64, 69, 71]], [47, [59, 62, 66, 69]], [43, [59, 62, 67, 69]], [54, [62, 66, 69, 74]], [43, [59, 62, 66, 71]], [52, [59, 64, 67, 74]], [45, [61, 64, 69, 74]]];
  const FIGHT = [[47, [59, 62, 66, 71]], [43, [59, 62, 67, 71]], [52, [59, 64, 67, 71]], [42, [58, 61, 66, 70]]];
  const SCALE = [74, 76, 78, 81, 83, 86, 88, 90], PICK = [2, 4, 7, 10, 12, 14], BOSS_ARP = [0, 2, 3, 2, 1, 2, 3, 1], M = { day: 0, night: 0, combat: 0, boss: 0 };
  let step = 0, next = 0, deg = 3, motif = [], ambNext = 0;
  const pluck = (o, t, f, v, d = 0.55) => { tone(o, t, f, d, v, { type: 'triangle', a: 0.003 }); tone(o, t, f * 2, d * 0.35, v * 0.35, { a: 0.002 }); tone(o, t, f * 3, d * 0.12, v * 0.2, { a: 0.001 }); };
  const flute = (o, t, f, d, v) => { tone(o, t, f, d, v, { a: 0.07 }); tone(o, t, f * 2, d * 0.7, v * 0.14, { a: 0.09 }); noise(o, t, 0.1, v * 0.25, f * 2, { q: 4, a: 0.03 }); };
  function newMotif() { // a short wandering phrase, repeated for two bars so it reads as a tune
    motif = Array.from({ length: 16 }, (_, k) => { if (k % 2 || Math.random() > (k % 4 ? 0.28 : 0.5)) return -1; deg = Math.max(0, Math.min(7, deg + (Math.random() * 5 | 0) - 2)); return deg; });
  }
  function tick(t, s, sx) {
    const bar = Math.floor(s / 16), i = s % 16, prog = M.boss > 0.4 ? FIGHT : CALM, [root, ch] = prog[bar % prog.length], singing = bar % 8 < 6; if (i % 2) t += sx * 0.1;
    if (i === 0 && bar % 2 === 0) newMotif();
    if (M.day > 0.03) { const o = L.day;
      if (i % 8 === 0) pluck(o, t, hz(i ? root + 7 : root), 0.22, 0.9);
      if (PICK.includes(i) && Math.random() < 0.88) pluck(o, t, hz(ch[(i * 3 + bar) % 4]), rnd(0.07, 0.12));
      if (singing && motif[i] >= 0) { const f = hz(SCALE[motif[i]]); if (bar % 16 < 8) pluck(o, t, f, 0.15, 0.8); else flute(o, t, f, 0.55, 0.13); }
      if (i % 4 === 2) noise(o, t, 0.03, 0.03, 8000, { type: 'highpass' });
    }
    if (M.night > 0.03) { const o = L.night;
      if (i === 0) { tone(o, t, hz(root), sx * 19, 0.09, { type: 'triangle', a: sx * 5, lp: 900 }); ch.forEach((n, k) => tone(o, t, hz(n), sx * 19, 0.045, { type: 'triangle', a: sx * 5, lp: 900, det: k % 2 ? 7 : -7 })); }
      if (i % 4 === 0 && Math.random() < 0.6) bell(o, t, hz(ch[(i / 4 + bar) % 4] + 12), 1.6, 0.07);
      if (singing && i % 4 === 0 && motif[i] >= 0) { const f = hz(SCALE[motif[i]] + 12); bell(o, t, f, 2.2, 0.075); bell(o, t + sx * 3, f, 1.4, 0.025); }
    }
    if (M.combat > 0.03) { const o = L.combat;
      if (i === 0 || i === 6 || i === 8 || i === 14 || (i === 11 && bar % 2)) thud(o, t, i ? 58 : 48, 0.28, i ? 0.4 : 0.6);
      if (i === 4 || i === 12) { noise(o, t, 0.12, 0.26, 1900, { q: 0.7 }); tone(o, t, 190, 0.09, 0.2, { f1: 120 }); }
      if (i % 2 === 0) noise(o, t, i % 4 ? 0.05 : 0.025, 0.08, 7500, { type: 'highpass' });
      tone(o, t, hz(root - 12 + (i % 8 === 6 ? 12 : i % 8 === 3 ? 7 : 0)), sx * 0.9, i % 4 ? 0.12 : 0.2, { type: 'sawtooth', lp: 420 });
    }
    if (M.boss > 0.03) { const o = L.boss;
      if (i === 0 || i === 10) for (const n of [root, root + 7, ch[1], ch[2]]) tone(o, t, hz(n), sx * (i ? 5 : 9), 0.085, { type: 'sawtooth', lp: 1300, a: 0.03, det: rnd(-8, 8) });
      if (i % 2 === 0) tone(o, t, hz(ch[BOSS_ARP[i / 2]] + 12), sx * 1.6, 0.06, { type: 'square', lp: 1700 });
      if (i === 0 && bar % 4 === 0) { thud(o, t, 38, 0.9, 0.7); noise(o, t, 1.2, 0.14, 6000, { type: 'highpass' }); }
    }
  }
  function ambience(t, night) { // birds by day, crickets by night
    if (t < ambNext) return; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); if (p.pan) p.pan.value = rnd(-0.8, 0.8); p.connect(amb); setTimeout(() => p.disconnect(), 3500);
    if (Math.random() < night) { const f = rnd(3900, 4600); for (let i = 0; i < 5; i++) tone(p, t + i * 0.055, f, 0.035, 0.035, { a: 0.01 }); ambNext = t + rnd(0.5, 1.8); }
    else { const f = rnd(2300, 3600), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) tone(p, t + i * rnd(0.09, 0.14), f * rnd(0.9, 1.15), 0.08, 0.05, { f1: f * rnd(1.05, 1.4), a: 0.012 }); ambNext = t + rnd(1.6, 5); }
  }
  function layer(k, v, t) {
    if (v === M[k] || (Math.abs(v - M[k]) <= 0.01 && v !== 0 && v !== 1)) return;
    M[k] = v; L[k].gain.setTargetAtTime(v, t, k === 'combat' || k === 'boss' ? 0.5 : 1.4);
  }
  function music({ night = 0, combat = 0, boss = 0 } = {}) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, calm = 1 - Math.max(combat * 0.35, boss * 0.85);
    layer('day', (1 - night) * calm, t); layer('night', night * calm, t); layer('combat', Math.max(combat, boss), t); layer('boss', boss, t);
    if (soundOn) ambience(t, night);
    if (!musicOn) { next = 0; return; }
    if (next < t - 0.1) next = t + 0.06; // first call, or back from a hidden tab
    const sx = 15 / (88 - night * 10 * (1 - M.combat) + M.combat * 22 + M.boss * 14);
    while (next < t + 0.22) { tick(next, step++, sx); next += sx; }
  }
  // kitchen loops: filtered noise whose level follows what is cooking
  const LOOPS = { sizzle: [4600, 0.5, 'bandpass', 0.16], boil: [420, 1.6, 'bandpass', 0.5], pour: [1500, 1.1, 'bandpass', 0.3], fire: [260, 0.7, 'lowpass', 0.16] }, PERIOD = { sizzle: 1.15, boil: 3, pour: 1.1 }, run2 = {};
  function loops(levels) {
    if (!ctx || ctx.state !== 'running') return;
    for (const k in LOOPS) { const v = soundOn ? levels[k] || 0 : 0; let n = run2[k]; if (!n && v >= 0.01 && REC[k]) { const s = ctx.createBufferSource(), g = gain(0, sfxBus); s.buffer = REC[k]; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + PERIOD[k]; s.connect(g); s.start(0, 0.15); n = run2[k] = { g, amt: 0.8, rec: true }; } if (!n) { if (v < 0.01) continue; const [f, q, type, amt] = LOOPS[k], s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), w = ctx.createOscillator(), wg = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; w.frequency.value = k === 'boil' ? 9 : 5; wg.gain.value = f * 0.3; w.connect(wg).connect(b.frequency); const g = gain(0, sfxBus); s.connect(b).connect(g); s.start(); w.start(); n = run2[k] = { g, amt }; }
      n.g.gain.setTargetAtTime((n.rec ? Math.min(v, 1) : v) * n.amt, ctx.currentTime, 0.09); }
  }
  const ramp = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);

  return {
    unlock() { // call from a tap or key; safe to repeat, since iOS suspends audio after calls and the lock screen
      if (!ctx && !build()) return;
      if (ctx.state === 'running') return;
      ctx.resume()?.catch(() => {});
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    },
    sfx, music, loops, names: Object.keys(FX), recorded: () => Object.keys(REC), looping: () => Object.keys(run2).filter(k => run2[k].rec),
    setSound(b) { soundOn = !!b; if (ctx) { ramp(sfxBus, b ? 0.9 : 0); ramp(amb, b ? 0.5 : 0); ramp(wet, b ? 1 : 0); } },
    setMusic(b) { musicOn = !!b; if (ctx) { ramp(musicBus, b ? 0.5 : 0); for (const k in L) ramp(L[k].send, b ? L[k].send.amount : 0); } },
  };
}
