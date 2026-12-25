// All sound is synthesised here: short layered one-shots plus a small generative score that follows night, combat and boss.
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), hz = m => 440 * 2 ** ((m + key - 69) / 12); let key = 0; // each land sings the same tune in its own key

export function createAudio() {
  let ctx = null, master, sfxBus, wet, musicBus, duck, amb, noiseBuf, soundOn = true, musicOn = true, live = 0;
  const L = {}, lastAt = {}; // L: score layers day night combat boss
  const GAP = { step: 0.13, hit: 0.035, crit: 0.05, coin: 0.05, meteor: 0.06, enemydie: 0.05, slime: 0.12, shroom: 0.12, boar: 0.15, pickup: 0.05, hurt: 0.1, deny: 0.2, bell: 0.08, chime: 0.1, croak: 0.12, clack: 0.06, block: 0.06, flutter: 0.15, splash: 0.1, yip: 0.12 };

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
    slash1: (o, t, p) => { noise(o, t, 0.16, 0.5, 1500 * p, { f1: 5200 * p, q: 1.6, a: 0.02 }); tone(o, t, 900 * p, 0.12, 0.05, { f1: 2100 * p, type: 'triangle' }); },
    slash2: (o, t, p) => { noise(o, t, 0.17, 0.5, 4800 * p, { f1: 1300 * p, q: 1.6, a: 0.02 }); tone(o, t, 1900 * p, 0.13, 0.05, { f1: 800 * p, type: 'triangle' }); },
    slash3: (o, t, p) => { noise(o, t, 0.3, 0.6, 900 * p, { f1: 6500 * p, q: 1.2, a: 0.05 }); tone(o, t, 180 * p, 0.25, 0.3, { f1: 70 }); bell(o, t + 0.05, 1568 * p, 0.35, 0.05); },
    hit: (o, t, p) => { noise(o, t, 0.07, 0.6, 2600 * p, { f1: 700, q: 0.8 }); tone(o, t, 230 * p, 0.12, 0.5, { f1: 75, type: 'triangle' }); },
    crit: (o, t, p) => { FX.hit(o, t, p * 1.1); noise(o, t, 0.2, 0.4, 5200, { f1: 1800, q: 0.7 }); bell(o, t, 1760 * p, 0.4, 0.12); tone(o, t, 110, 0.25, 0.5, { f1: 45 }); },
    hurt: (o, t, p) => { tone(o, t, 330 * p, 0.2, 0.3, { f1: 130, type: 'sawtooth', lp: 1100 }); thud(o, t, 80, 0.2, 0.5); },
    ember: (o, t, p) => { noise(o, t, 0.75, 0.6, 350, { f1: 2600 * p, q: 0.6, a: 0.12 }); noise(o, t + 0.1, 0.6, 0.3, 160, { type: 'lowpass' }); tone(o, t, 110 * p, 0.6, 0.35, { f1: 220, type: 'sawtooth', lp: 480 }); for (let i = 0; i < 7; i++) noise(o, t + rnd(0.1, 0.8), 0.02, 0.4, rnd(2500, 6000), { q: 3 }); },
    frost: (o, t, p) => { noise(o, t, 0.5, 0.35, 7500, { f1: 2800, q: 0.9, a: 0.02 }); [0, 2, 5, 7, 9, 12, 14, 17, 19].forEach((n, i) => bell(o, t + i * 0.035 + rnd(0, 0.02), hz(84 + n) * p, 0.5, 0.07)); tone(o, t, 150, 0.3, 0.35, { f1: 60 }); },
    bloom: (o, t) => { arp(o, t, [62, 66, 69, 74, 78, 81], 0.075, 0.9, 0.1); noise(o, t, 0.9, 0.08, 3500, { f1: 7000, q: 0.7, a: 0.3 }); tone(o, t, 293.7, 1, 0.1, { a: 0.2 }); },
    crescent: (o, t, p) => { noise(o, t, 0.45, 0.55, 700 * p, { f1: 5000, q: 2.2, a: 0.06 }); tone(o, t, 440 * p, 0.45, 0.13, { f1: 1320, type: 'triangle', a: 0.03 }); tone(o, t, 443 * p, 0.45, 0.1, { f1: 1335, type: 'triangle', a: 0.03 }); },
    rift: (o, t, p) => { tone(o, t, 900 * p, 0.22, 0.25, { f1: 70, type: 'sawtooth', lp: 1600 }); noise(o, t, 0.22, 0.4, 6000, { f1: 300, q: 1.4, a: 0.05 }); tone(o, t + 0.2, 70, 0.4, 0.55, { f1: 160 }); bell(o, t + 0.21, 830 * p, 0.6, 0.09); },
    starfall: (o, t) => { arp(o, t, [93, 90, 86, 83, 81, 78, 74], 0.06, 0.6, 0.075); noise(o, t, 0.9, 0.2, 8000, { f1: 1500, a: 0.3 }); },
    meteor: (o, t, p) => { thud(o, t, 60 * p, 0.4, 0.75); noise(o, t, 0.4, 0.4, 1800, { f1: 200, type: 'lowpass' }); bell(o, t, 1318 * p, 0.35, 0.07); },
    cyclone: (o, t, p) => { for (let i = 0; i < 4; i++) noise(o, t + i * 0.38, 0.42, 0.45, 400 * p, { f1: 2100, q: 1.8, a: 0.16 }); tone(o, t, 98 * p, 1.7, 0.28, { f1: 196, type: 'triangle', a: 0.3 }); tone(o, t, 588, 1.6, 0.05, { f1: 1176, a: 0.5 }); },
    eclipse: (o, t) => { tone(o, t, 440, 0.8, 0.2, { f1: 36, type: 'sawtooth', lp: 900, a: 0.05 }); tone(o, t + 0.75, 62, 1.8, 0.9, { f1: 28 }); noise(o, t + 0.75, 1.4, 0.8, 3200, { f1: 90, type: 'lowpass' }); for (const n of [50, 57, 62, 65, 69]) tone(o, t + 0.75, hz(n), 2.2, 0.08, { type: 'sawtooth', lp: 1500, a: 0.08, det: rnd(-9, 9) }); arp(o, t + 0.9, [86, 89, 93, 98], 0.09, 1.2, 0.06); },
    dash: (o, t, p) => noise(o, t, 0.2, 0.45, 600 * p, { f1: 2800 * p, q: 0.9, a: 0.04 }),
    step: (o, t, p) => { noise(o, t, 0.055, 0.16, 900 * p, { f1: 380, q: 0.8 }); noise(o, t + 0.015, 0.06, 0.05, 4600 * p, { q: 0.7 }); },
    coin: (o, t, p) => { tone(o, t, 1318 * p, 0.07, 0.13, { type: 'triangle' }); bell(o, t + 0.06, 1976 * p, 0.35, 0.12); },
    pickup: (o, t, p) => { tone(o, t, 520 * p, 0.1, 0.2, { f1: 880 * p, type: 'triangle' }); bell(o, t + 0.07, 1174 * p, 0.25, 0.08); },
    levelup: (o, t) => { arp(o, t, [62, 66, 69, 74, 78, 81, 86], 0.08, 1.1, 0.13); for (const n of [50, 62, 66, 69, 74]) tone(o, t + 0.5, hz(n), 1.6, 0.07, { type: 'sawtooth', lp: 1900, a: 0.06 }); noise(o, t + 0.45, 1, 0.12, 9000, { q: 0.6, a: 0.05 }); },
    quest: (o, t) => { arp(o, t, [69, 74, 78], 0.11, 0.9, 0.14); arp(o, t + 0.36, [81, 86], 0, 1.3, 0.12); },
    talk: (o, t, p) => tone(o, t, 340 * p * rnd(0.9, 1.15), 0.07, 0.17, { type: 'triangle', f1: 300 * p }),
    ui: (o, t, p) => tone(o, t, 720 * p, 0.05, 0.12, { f1: 980, type: 'triangle' }),
    open: (o, t, p) => { noise(o, t, 0.1, 0.12, 1800, { f1: 4000, q: 0.8, a: 0.02 }); tone(o, t, 440 * p, 0.09, 0.12, { type: 'triangle' }); tone(o, t + 0.06, 660 * p, 0.13, 0.12, { type: 'triangle' }); },
    deny: (o, t) => { tone(o, t, 210, 0.09, 0.2, { type: 'triangle' }); tone(o, t + 0.1, 165, 0.14, 0.2, { type: 'triangle' }); },
    enemydie: (o, t, p) => { tone(o, t, 620 * p, 0.22, 0.28, { f1: 110, type: 'triangle' }); noise(o, t + 0.04, 0.25, 0.35, 1800, { f1: 500, q: 0.7 }); arp(o, t + 0.1, [86, 90, 93], 0.045, 0.35, 0.05); },
    slime: (o, t, p) => { tone(o, t, 180 * p, 0.09, 0.3, { f1: 460 * p }); tone(o, t + 0.08, 420 * p, 0.12, 0.25, { f1: 150 * p }); noise(o, t, 0.1, 0.12, 700, { q: 3 }); },
    boar: (o, t, p) => { for (const d of [0, 0.13]) { tone(o, t + d, 120 * p, 0.12, 0.35, { f1: 78, type: 'sawtooth', lp: 650 }); noise(o, t + d, 0.1, 0.3, 520, { q: 2.5 }); } },
    shroom: (o, t, p) => { noise(o, t, 0.24, 0.35, 900 * p, { f1: 2600, a: 0.05 }); tone(o, t, 260 * p, 0.12, 0.25, { f1: 520 }); },
    roar: (o, t, p) => { for (const d of [0, 42, -57]) tone(o, t, 82 * p, 1.5, 0.3, { f1: 48, type: 'sawtooth', lp: 720, a: 0.12, det: d }); noise(o, t, 1.4, 0.55, 420, { f1: 160, q: 0.9, a: 0.12 }); tone(o, t, 41, 1.5, 0.5, { a: 0.1 }); },
    slam: (o, t, p) => { tone(o, t, 120 * p, 0.8, 0.95, { f1: 30, glide: 0.35 }); noise(o, t, 0.7, 0.8, 1500, { f1: 80, type: 'lowpass' }); for (let i = 0; i < 5; i++) noise(o, t + rnd(0.08, 0.5), 0.05, 0.25, rnd(500, 1600), { q: 2 }); },
    howl: (o, t, p) => { tone(o, t, 310 * p, 0.5, 0.14, { f1: 520 * p, glide: 0.45, a: 0.2 }); tone(o, t + 0.45, 520 * p, 1.3, 0.15, { f1: 370 * p, a: 0.1 }); },
    bell: (o, t, p) => { for (const [m, v, d] of [[1, 0.42, 2.6], [2.02, 0.2, 1.7], [2.41, 0.14, 1.3], [3.01, 0.1, 0.9], [4.2, 0.06, 0.5]]) tone(o, t, 196 * p * m, d, v, { a: 0.004 }); noise(o, t, 0.05, 0.18, 2400 * p, { q: 1.2 }); },
    chime: (o, t, p) => { [0, 7, 12, 16].forEach((n, i) => bell(o, t + i * 0.06, hz(79 + n) * p, 1, 0.07)); },
    croak: (o, t, p) => { for (let i = 0; i < 5; i++) tone(o, t + i * 0.045, (150 + i * 9) * p, 0.05, 0.32, { f1: 95 * p, type: 'sawtooth', lp: 900 }); },
    yip: (o, t, p) => { tone(o, t, 620 * p, 0.1, 0.2, { f1: 980 * p, type: 'triangle' }); tone(o, t + 0.11, 820 * p, 0.12, 0.16, { f1: 520 * p, type: 'triangle' }); },
    clack: (o, t, p) => { noise(o, t, 0.045, 0.6, 1900 * p, { q: 2.4 }); tone(o, t, 520 * p, 0.07, 0.24, { f1: 240 * p, type: 'triangle' }); noise(o, t + 0.09, 0.04, 0.4, 1500 * p, { q: 2.4 }); },
    block: (o, t, p) => { bell(o, t, 1250 * p, 0.18, 0.2); noise(o, t, 0.06, 0.45, 3400 * p, { q: 1.8 }); tone(o, t, 330 * p, 0.09, 0.25, { f1: 200 * p, type: 'triangle' }); },
    flutter: (o, t, p) => { for (let i = 0; i < 6; i++) noise(o, t + i * 0.055, 0.04, 0.22, (900 + i * 60) * p, { q: 0.9, a: 0.012 }); },
    gust: (o, t, p) => noise(o, t, 0.8, 0.5, 300 * p, { f1: 1700 * p, q: 0.7, a: 0.12 }),
    splash: (o, t, p) => { noise(o, t, 0.35, 0.45, 900 * p, { f1: 3600 * p, q: 0.6, a: 0.02 }); tone(o, t, 240 * p, 0.16, 0.2, { f1: 620 * p }); },
    chest: (o, t) => { noise(o, t, 0.2, 0.25, 420, { f1: 900, q: 3, a: 0.05 }); arp(o, t + 0.18, [74, 78, 81, 86, 90], 0.07, 0.9, 0.11); },
    guard: (o, t) => { arp(o, t, [69, 76, 81], 0.05, 1.1, 0.12); tone(o, t, 220, 0.8, 0.16, { f1: 440, a: 0.12, type: 'triangle', lp: 1200 }); },
    tide: (o, t) => { for (const [m, v] of [[1, 0.5], [2.02, 0.22], [2.41, 0.16], [3.01, 0.1]]) tone(o, t, 147 * m, 2.2, v, { a: 0.004 }); tone(o, t, 73, 0.9, 0.6, { f1: 42 }); noise(o, t, 0.7, 0.3, 500, { f1: 2600, q: 0.6, a: 0.05 }); },
    echo: (o, t) => { arp(o, t, [74, 81, 86, 81, 74], 0.09, 1.2, 0.09); noise(o, t, 0.9, 0.16, 7000, { f1: 2400, a: 0.3 }); },
    skip: (o, t) => { arp(o, t, [62, 69, 74, 81, 86, 93], 0.05, 0.8, 0.08); noise(o, t, 0.8, 0.2, 500, { f1: 6000, a: 0.35 }); },
  };
  const BIG = { eclipse: 0.25, levelup: 0.4, roar: 0.35, slam: 0.45, quest: 0.5, starfall: 0.6, crit: 0.8, tide: 0.5 }, DRY = { step: 1, ui: 1, talk: 1, deny: 1, hit: 1 };
  function sfx(name, { vol = 1, pitch = 1, pan = 0 } = {}) {
    const fn = FX[name]; if (!fn || !ctx || !soundOn || ctx.state !== 'running' || vol < 0.02) return;
    const t = ctx.currentTime; if (t - (lastAt[name] ?? -9) < (GAP[name] ?? 0.025)) return; lastAt[name] = t;
    if (live > 90 && !BIG[name]) return; // phones choke before ears notice a missing hit
    const o = gain(Math.min(vol, 1.5)); let n = o;
    if (pan && ctx.createStereoPanner) { n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, pan)) * 0.8; o.connect(n); }
    n.connect(sfxBus); if (!DRY[name]) n.connect(wet);
    fn(o, t + 0.002, pitch * rnd(0.95, 1.05)); setTimeout(() => { o.disconnect(); n.disconnect(); }, 4000);
    if (BIG[name]) { const g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(BIG[name], t, 0.02); g.setTargetAtTime(1, t + 0.35, 0.5); }
  }

  // ---------- score: D major sixteenths; every layer shares the bar and chord, so crossfades always fit ----------
  const CALM = [[50, [62, 66, 69, 73]], [49, [61, 64, 69, 71]], [47, [59, 62, 66, 69]], [43, [59, 62, 67, 69]], [54, [62, 66, 69, 74]], [43, [59, 62, 66, 71]], [52, [59, 64, 67, 74]], [45, [61, 64, 69, 74]]];
  const FIGHT = [[47, [59, 62, 66, 71]], [43, [59, 62, 67, 71]], [52, [59, 64, 67, 71]], [42, [58, 61, 66, 70]]];
  const SCALE = [74, 76, 78, 81, 83, 86, 88, 90], PICK = [2, 4, 7, 10, 12, 14], BOSS_ARP = [0, 2, 3, 2, 1, 2, 3, 1], M = { day: 0, night: 0, combat: 0, boss: 0 };
  let wood = false, place = 0, step = 0, next = 0, deg = 3, motif = [], ambNext = 0;
  const pluck = (o, t, f, v, d = 0.55) => { tone(o, t, f, d, v, { type: 'triangle', a: 0.003 }); tone(o, t, f * 2, d * 0.35, v * 0.35, { a: 0.002 }); tone(o, t, f * 3, d * 0.12, v * 0.2, { a: 0.001 }); };
  const flute = (o, t, f, d, v) => { tone(o, t, f, d, v, { a: 0.07 }); tone(o, t, f * 2, d * 0.7, v * 0.14, { a: 0.09 }); noise(o, t, 0.1, v * 0.25, f * 2, { q: 4, a: 0.03 }); };
  function newMotif() { // a short wandering phrase, repeated for two bars so it reads as a tune
    motif = Array.from({ length: 16 }, (_, k) => { if (k % 2 || Math.random() > (k % 4 ? 0.28 : 0.5)) return -1; deg = Math.max(0, Math.min(7, deg + (Math.random() * 5 | 0) - 2)); return deg; });
  }
  function tick(t, s, sx) {
    const bar = Math.floor(s / 16), i = s % 16, prog = M.boss > 0.4 ? FIGHT : CALM, [root, ch] = prog[bar % prog.length], singing = bar % 8 < 6; if (i % 2) t += sx * 0.1;
    if (i === 0) key = [0, -3, -5][place] || 0; if (i === 0 && bar % 2 === 0) newMotif();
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
  // the crystal wood sings: one long soft glass note after another, in the key of the tune. No birds, no crickets
  let songNext = 0, songAt = 2; const SONG = [62, 66, 69, 73, 74, 78, 81, 85];
  function song(t, night) {
    if (t < songNext) return; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); if (p.pan) p.pan.value = rnd(-0.8, 0.8); p.connect(amb); p.connect(wet); const d = rnd(4.5, 7), a = d * 0.4; setTimeout(() => p.disconnect(), (a * 1.3 + d + 1) * 1000);
    songAt = Math.max(0, Math.min(7, songAt + (Math.random() * 5 | 0) - 2)); const f = hz(SONG[songAt]), v = 0.03 - night * 0.006; tone(p, t, f, d, v, { a }); tone(p, t, f * 1.004, d, v * 0.7, { a: a * 1.2 }); tone(p, t, f * 2.003, d * 0.7, v * 0.28, { a: a * 1.3 });
    songNext = t + rnd(1.8, 4.2);
  }
  function ambience(t, night) { // birds by day, crickets by night
    if (wood) return song(t, night);
    if (t < ambNext) return; const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); if (p.pan) p.pan.value = rnd(-0.8, 0.8); p.connect(amb); setTimeout(() => p.disconnect(), 3500);
    if (Math.random() < night) { const f = rnd(3900, 4600); for (let i = 0; i < 5; i++) tone(p, t + i * 0.055, f, 0.035, 0.035, { a: 0.01 }); ambNext = t + rnd(0.5, 1.8); }
    else { const f = rnd(2300, 3600), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) tone(p, t + i * rnd(0.09, 0.14), f * rnd(0.9, 1.15), 0.08, 0.05, { f1: f * rnd(1.05, 1.4), a: 0.012 }); ambNext = t + rnd(1.6, 5); }
  }
  function layer(k, v, t) {
    if (v === M[k] || (Math.abs(v - M[k]) <= 0.01 && v !== 0 && v !== 1)) return;
    M[k] = v; L[k].gain.setTargetAtTime(v, t, k === 'combat' || k === 'boss' ? 0.5 : 1.4);
  }
  function music({ night = 0, combat = 0, boss = 0, land = 0, sing = false } = {}) { place = land; wood = sing;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, calm = 1 - Math.max(combat * 0.35, boss * 0.85);
    layer('day', (1 - night) * calm, t); layer('night', night * calm, t); layer('combat', Math.max(combat, boss), t); layer('boss', boss, t);
    if (soundOn) ambience(t, night);
    if (!musicOn) { next = 0; return; }
    if (next < t - 0.1) next = t + 0.06; // first call, or back from a hidden tab
    const sx = 15 / (88 - night * 10 * (1 - M.combat) + M.combat * 22 + M.boss * 14);
    while (next < t + 0.22) { tick(next, step++, sx); next += sx; }
  }
  const ramp = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.08);

  return {
    unlock() { // call from a tap or key; safe to repeat, since iOS suspends audio after calls and the lock screen
      if (!ctx && !build()) return;
      if (ctx.state === 'running') return;
      ctx.resume()?.catch(() => {});
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0);
    },
    sfx, music, names: Object.keys(FX),
    setSound(b) { soundOn = !!b; if (ctx) { ramp(sfxBus, b ? 0.9 : 0); ramp(amb, b ? 0.5 : 0); ramp(wet, b ? 1 : 0); } },
    setMusic(b) { musicOn = !!b; if (ctx) { ramp(musicBus, b ? 0.5 : 0); for (const k in L) ramp(L[k].send, b ? L[k].send.amount : 0); } },
  };
}
