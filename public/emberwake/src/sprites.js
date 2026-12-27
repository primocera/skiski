// All characters in one draw call: one shared pixel atlas, one instanced card per actor, lit by the world.
import * as THREE from 'three';
import { bake, bakeGen, palette } from './sprites/raster.js';
import { HERO2 as HERO } from './sprites/hero2.js';
import { imp, husk, archer, brute, boss } from './sprites/foes.js';
import { gravewarden, rootback } from './sprites/cast.js';
import { hobb, keeper, fish, crow, frog } from './sprites/critters.js';
import { bird } from './sprites/bird.js';
import { icon, portrait } from './sprites/icons.js';
import { dealer } from './sprites/dealer.js';
import { dagger } from './sprites/dagger.js';
import { violet, ice, vines } from './sprites/wares.js';
import { pumpkin } from './sprites/pumpkin.js';
import { scare } from './sprites/tallow.js';
import { caped, wornIn } from './sprites/cape.js';
import { wandW, wandE, scytheM, maulS } from './sprites/hero-arms.js';
const DEFS = { dealer, dagger, swordV: violet('sword'), bowV: violet('bow'), ice, vines, sword: HERO.sword, spear: HERO.spear, bow: HERO.bow, imp, husk, archer, brute, boss, hare: bird, hobb, keeper, fish, crow, frog, rootback, gravewarden, pumpkin, wandW, wandE, scythe: scytheM, maul: maulS, scare }, SAME = { wandE: 'wandW' } /* one sheet, two rows of colours */, SLOW = ['keeper', 'rootback', 'gravewarden', 'boss'], HOME = { dealer: 2, ice: 2, vines: 2, dagger: 3, swordV: 3, bowV: 3, keeper: 3, boss: 1, rootback: 2, gravewarden: 3, pumpkin: 4, wandW: 4, scythe: 4, maul: 4, scare: 4 }, ROW = Object.fromEntries(Object.keys(DEFS).map((k, i) => [k, i]));
const look = { plain: false };
const SIZE = 2048, LAYERS = 6, ROWS = 96, MAX = 48, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// default length in seconds where the game stretches an animation, and [strike time given by the game, strike time in the drawing]
const DUR = { atk1: .4, atk2: .4, atk3: .4, bow: .4, dodge: .4, tell: 1, tell2: 1, tell3: 1 }, WARP = { atk1: [.22, .36], atk2: [.2, .34], atk3: [.25, .5], bow: [.48, .72] };
const ALT = { tell2: 'tell', tell3: 'tell', atk2: 'atk', atk3: 'atk', atk1: 'atk', roar: 'tell', walk: 'run', windup: 'tell', cut: 'slam', sweep_w: 'windup', sweep: 'cut', plant_w: 'windup', plant: 'cut', swipe_w: 'windup', swipe: 'slam', charge_w: 'windup', charge: 'walk', call_w: 'windup', call: 'slam', stun: 'idle', sleep: 'idle', wake: 'idle', stagger: 'hurt', talk: 'idle', sit: 'idle', climb: 'idle' };

// `aura(colour, strength)` on an actor is a glow that stays until it is set to 0.
// chapter 2: each creature has its own small atlas, drawn when `north('rimehorn')` asks for it and gone again with `south()`, or when `north('orc')` asks for others. Height, then layer and row of each part (sizes: test/ch2/build-size.mjs, build-new-size.mjs). `by`: comes and goes with that one
const NORTH = { rimehorn: { h: 704, at: [[0, 0]] }, skaldra: { h: 2016, at: [[0, 0], [1, 0], [1, 1056]], by: 'rimehorn' }, griffin: { h: 1024, at: [[0, 0]], file: 'wilds' }, orc: { h: 720, at: [[0, 0]], file: 'wilds' }, ogre: { h: 1472, at: [[0, 0]], file: 'wilds' }, mage: { h: 360, at: [[0, 0]], file: 'wilds' }, firegolem: { h: 1872, at: [[0, 0]], file: 'wilds' }, shaman: { h: 848, at: [[0, 0]], file: 'wilds' }, stonebig: { h: 1240, at: [[0, 0]], file: 'wilds' }, stone: { h: 512, at: [[0, 0]], file: 'wilds' }, wolfbig: { h: 1136, at: [[0, 0]], file: 'wilds' }, wolf: { h: 392, at: [[0, 0]], file: 'wilds' }, ghostbig: { h: 1144, at: [[0, 0]], file: 'wilds' }, ghost: { h: 456, at: [[0, 0]], file: 'wilds' }, lockefolk: { h: 648, at: [[0, 0]], file: 'wilds', heads: { vane: 64, harl: 52, pim: 58, wick: 33 } }, tock: { h: 144, at: [[0, 0]], file: 'wilds', heads: { tock: 46 } }, cairn: { h: 424, at: [[0, 0]], file: 'wilds' }, cairnB: { h: 440, at: [[0, 0]], file: 'wilds' }, cairnC: { h: 440, at: [[0, 0]], file: 'wilds' }, dog: { h: 420, at: [[0, 0]], file: 'wilds' }, dogB: { h: 420, at: [[0, 0]], file: 'wilds' }, pups: { h: 264, at: [[0, 0]], file: 'wilds' }, vat: { h: 1312, at: [[0, 0]], file: 'wilds' }, robe: { h: 936, at: [[0, 0]], file: 'wilds' }, gate: { h: 1432, at: [[0, 0]], file: 'wilds' }, gargoyle: { h: 1072, at: [[0, 0]], file: 'wilds' }, masked: { h: 136, at: [[0, 0]], file: 'wilds' }, stump: { h: 400, at: [[0, 0]], file: 'wilds' }, stag: { h: 992, at: [[0, 0]], file: 'wilds' }, hand: { h: 920, at: [[0, 0]], file: 'wilds' }, moon: { h: 376, at: [[0, 0]], file: 'wilds' }, pale: { h: 128, at: [[0, 0]], file: 'wilds' }, debt: { h: 232, at: [[0, 0]], file: 'wilds' }, rime: { h: 144, at: [[0, 0]], file: 'wilds' }, briar: { h: 552, at: [[0, 0]], file: 'wilds' }, candlew: { h: 504, at: [[0, 0]], file: 'wilds' }, raven: { h: 584, at: [[0, 0]], file: 'wilds' }, bride: { h: 608, at: [[0, 0]], file: 'wilds' }, gaoler: { h: 568, at: [[0, 0]], file: 'wilds' }, rot: { h: 384, at: [[0, 0]], file: 'wilds' }, roller: { h: 192, at: [[0, 0]], file: 'wilds' }, mantis: { h: 976, at: [[0, 0]], file: 'wilds' }, worm: { h: 736, at: [[0, 0]], file: 'wilds' }, burner: { h: 1184, at: [[0, 0]], file: 'wilds' }, grave: { h: 752, at: [[0, 0]], file: 'wilds' }, bearer: { h: 776, at: [[0, 0]], file: 'wilds' }, long: { h: 1176, at: [[0, 0]], file: 'wilds' }, frog: { h: 1224, at: [[0, 0]], file: 'wilds' }, frogB: { h: 1224, at: [[0, 0]], file: 'wilds' }, maskman: { h: 136, at: [[0, 0]], file: 'wilds', heads: { nemo: 38 } }, orsevar: { h: 1984, at: [[0, 0], [1, 0]], file: 'wilds' }, nythera: { h: 1832, at: [[0, 0], [1, 0]], file: 'wilds' }, thorn: { h: 1168, at: [[0, 0], [1, 0]], file: 'wilds' }, widow: { h: 736, at: [[0, 0]], file: 'wilds' }, caller: { h: 728, at: [[0, 0]], file: 'wilds' }, binder: { h: 920, at: [[0, 0]], file: 'wilds' }, dancer: { h: 840, at: [[0, 0]], file: 'wilds' }, astronomer: { h: 888, at: [[0, 0]], file: 'wilds' } }, PACK = { firegolem: ['firegolem', 'roller', 'mantis', 'worm', 'burner', 'grave'], shaman: ['shaman', 'bearer', 'long'], vat: ['vat', 'masked', 'stonebig', 'stone', 'stump', 'stag', 'hand', 'moon', 'rot'], lockefolk: ['lockefolk', 'maskman', 'tock'] }; // PACK: whoever asks for the first gets them all (the Twisted Treeline, Locke Town)
 for (const k in NORTH) ROW[k] = Object.keys(ROW).length;

const COMMON = `attribute vec4 aPos, aRect, aOff, aFx, aTint; varying vec3 vTexel; varying float vW; flat varying vec4 vRect; flat varying vec4 vFx; flat varying vec4 vTint; flat varying float vLayer, vMir;
void card(out vec2 l) { float b = -aOff.y, t = aRect.w - aOff.y, m = clamp(0., b, t); l.x = (position.x * aRect.z - aOff.x) * aOff.z; l.y = position.y < .5 ? b : position.y < 1.5 ? m : t; vRect = aRect; vFx = aFx; vTint = aTint; vLayer = aOff.w; vMir = aOff.z; vTexel = vec3(position.x * aRect.z, l.y + aOff.y, 1.); vW = 1.; }`;
const FETCH = `uniform highp sampler2DArray uAtlas; uniform sampler2D uPal; varying vec3 vTexel; varying float vW; flat varying vec4 vRect; flat varying vec4 vFx; flat varying vec4 vTint; flat varying float vLayer, vMir;
vec2 texel(ivec2 p) { ivec2 s = ivec2(vRect.zw); if (p.x < 0 || p.y < 0 || p.x >= s.x || p.y >= s.y) return vec2(0.); return texelFetch(uAtlas, ivec3(ivec2(vRect.xy) + p, int(vLayer)), 0).rg; }`;

export function createSprites(scene, world, { mobile = false, renderer = null } = {}) {
  // ---- atlas: allocated once, each character uploaded as a block when it is first needed
  const tex = new THREE.DataArrayTexture(new Uint8Array(0), SIZE, SIZE, LAYERS); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.internalFormat = 'RG8'; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.unpackAlignment = 1; tex.source.dataReady = false; tex.needsUpdate = true;
  const palData = new Uint8Array(256 * ROWS * 4), pal = new THREE.DataTexture(palData, 256, ROWS, THREE.RGBAFormat); pal.colorSpace = THREE.SRGBColorSpace; for (const k in DEFS) palData.set(palette(DEFS[k].mats), ROW[k] * 1024); pal.needsUpdate = true;
  const books = {}, pend = [], used = Array.from({ length: LAYERS }, () => ({ y: 0, l: 0, r: 0 }));
  const free = [], room = (b, l) => { const u = used[l]; return (b.W > 1024 ? Math.max(u.y, u.l, u.r) : u.l ? Math.min(u.l, u.r) : u.y) + b.H <= SIZE; }; // free: places whose picture was drawn anew somewhere else
  function place(k, b) {
    const home = HOME[k] || 0, F = free.filter(f => f.W >= b.W && f.H >= b.H).sort((p, q) => p.H - q.H)[0]; let x = 0, y, layer = F ? F.layer : [home, 5, 4, 3, 2, 1, 0].find(l => room(b, l)) ?? home; const u = used[layer]; if (F) { free.splice(free.indexOf(F), 1); x = F.x; y = F.y; b.room = [F.W, F.H]; } else if (b.W > 1024) { y = Math.max(u.y, u.l || 0, u.r || 0); u.y = u.l = u.r = y + b.H; } // a wide one goes below everything already there
    else { if (!u.l) u.l = u.r = u.y; if (u.l <= u.r) { y = u.l; u.l += b.H; } else { x = 1024; y = u.r; u.r += b.H; } }
    if (y + b.H > SIZE) throw new Error('sprite atlas full: ' + k); books[k] = { x, y, layer, anims: b.anims, W: b.room ? b.room[0] : b.W, H: b.room ? b.room[1] : b.H }; const src = new THREE.DataTexture(b.data, b.W, b.H, THREE.RGFormat); src.unpackAlignment = 1; pend.push({ src, x, y, layer }); for (const a in SAME) if (SAME[a] === k) books[a] = books[k]; return books[k];
  }
  const gens = {}; const book = k => { if (books[k]) return books[k]; if (SAME[k]) return book(SAME[k]); if (gens[k]) { let r; do r = gens[k].next(); while (!r.done); delete gens[k]; return place(k, r.value); } return place(k, bake(DEFS[k])); };
  const pushUp = r => { while (pend.length) { const p = pend.shift(), v = new THREE.Vector3(p.x, p.y, p.layer); r.copyTextureToTexture(p.src, tex, null, v); p.src.dispose(); } };
  // what she wears is drawn into her pictures: read from the saved game before the first one, drawn anew bit by bit when she buys it
  const HERS = ['sword', 'spear', 'bow', 'swordV', 'bowV', 'dagger', 'wandW', 'scythe', 'maul'], bare = {}, redo = []; let worn = '', looks = 0; for (const k of HERS) bare[k] = DEFS[k];
  function wear(kind, now) { if (kind === worn) return; worn = kind; redo.length = 0; for (const k of HERS) { delete gens[k]; DEFS[k] = caped(bare[k], kind); if (books[k]) redo.push(k); } }
  const dress = () => { const k = redo[0], g = gens['+' + k] ||= bakeGen(DEFS[k]), e = performance.now() + (mobile ? 5 : 6); let r; do r = g.next(); while (!r.done && performance.now() < e); if (!r.done) return; delete gens['+' + k]; redo.shift(); const old = books[k]; try { place(k, r.value); } catch (e) { console.warn(e); books[k] = old; return; } if (old) free.push({ layer: old.layer, x: old.x, y: old.y, W: old.W, H: old.H }); palData.set(palette(DEFS[k].mats), ROW[k] * 1024); pal.needsUpdate = true; looks++; dressed(); };
  try { wear((s => s.cloakOn === false ? '' : wornIn(s.own, s.cape))(JSON.parse(localStorage.getItem('emberwake1') || '{}'))); for (const k of HERS) palData.set(palette(DEFS[k].mats), ROW[k] * 1024); } catch { /* no saved game */ }
  book('sword'); book('spear'); book('bow');

  // ---- the north: k creature, tex its atlas, strips what still has to go up to the card (one strip a frame)
  // Whoever asks for one before the drawing is there gets an actor that is not seen yet (`waiting`) and appears by itself
  const vaults = {}, blank = () => ({ idle: { n: 1, fps: 4, loop: true, rects: Array(5).fill([{ x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0 }]) } }), fill = (k, anims, empty) => { const b = books[k] ||= { x: 0, y: 0, layer: 0 }; b.anims = anims; b.empty = empty; for (const a of actors) if (a.kind === k) a.again(); };
  function load(k) {
    if (vaults[k]) return vaults[k].ready; const N = NORTH[k], layers = Math.max(...N.at.map(a => a[0])) + 1, nt = new THREE.DataArrayTexture(new Uint8Array(0), SIZE, N.h, layers); nt.format = THREE.RGFormat; nt.type = THREE.UnsignedByteType; nt.internalFormat = 'RG8'; nt.magFilter = nt.minFilter = THREE.NearestFilter; nt.generateMipmaps = false; nt.unpackAlignment = 1; nt.source.dataReady = false; nt.needsUpdate = true;
    let ok, no; const v = vaults[k] = { tex: nt, strips: [], left: N.at.length, worker: null }, book = { anims: {} }, alive = () => vaults[k] === v; v.ready = new Promise((a, b) => { ok = a; no = b; }); v.ready.catch(e => { console.warn(e); if (alive()) drop(k); }); deck(k).tex.value = nt;
    const take = m => { if (!alive()) return; const [layer, y] = N.at[m.i]; if (y + m.H > N.h || m.W > SIZE) return no(new Error('north atlas full: ' + k)); palData.set(m.pal, ROW[k] * 1024); pal.needsUpdate = true; if (N.heads) v.sheet = m; for (const a in m.anims) { m.anims[a].bk = { x: 0, y, layer }; book.anims[a] = m.anims[a]; }
      for (let y0 = 0; y0 < m.H; y0 += 208) { const h = Math.min(208, m.H - y0), src = new THREE.DataTexture(m.data.subarray(y0 * m.W * 2, (y0 + h) * m.W * 2), m.W, h, THREE.RGFormat); src.unpackAlignment = 1; v.strips.push({ src, y: y + y0, layer }); }
      v.strips.at(-1).then = () => { if (--v.left === 0) { fill(k, book.anims, false); ok(); } }; };
    let got = 0; const slow = async () => { const [d, q] = await Promise.all([NORTH[k].file ? import('./sprites/wilds.js') : import('./sprites/north.js'), import('./sprites/raster.js')]), D = d[k]; for (let i = got; i < N.at.length; i++) { const g = q.bakeGen(D, D.parts?.[i]); let o; for (;;) { if (!alive()) return; const e = performance.now() + 5; do o = g.next(); while (!o.done && performance.now() < e); if (o.done) break; await new Promise(f => setTimeout(f, 12)); } take({ i, ...o.value, pal: q.palette(D.mats) }); } };
    try { const w = v.worker = new Worker(new URL('./sprites/bake-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { take(e.data); if (++got === N.at.length) { w.terminate(); v.worker = null; } }; w.onerror = e => { e.preventDefault?.(); w.terminate(); v.worker = null; slow().catch(no); }; N.at.forEach((_, i) => w.postMessage({ k, i })); } catch { slow().catch(no); }
    return v.ready;
  }
  function drop(k) { const v = vaults[k]; if (!v) return; v.worker?.terminate(); for (const s of v.strips) s.src.dispose(); v.tex.dispose(); delete vaults[k]; }
  const held = new Set(); // what she rides goes with her into every land
  function south(...keep) { for (const k in vaults) { if (keep.includes(k) || held.has(k)) continue; drop(k); fill(k, blank(), true); decks[k].tex.value = null; decks[k].mesh.visible = false; } }
  // the kinds of the land one is in: north('griffin'), north('orc', 'ogre'). All others give their memory back. Skaldra comes on top of the Rimehorns of her land
  function north(...ks) { ks = ks.flatMap(k => PACK[k] || k); if (!ks.length || !ks.every(k => NORTH[k]?.by)) south(...ks, ...Object.keys(NORTH).filter(k => ks.includes(NORTH[k].by))); const all = Promise.all(ks.map(load)); all.catch(() => {}); return all; }
  const pushNorth = r => { for (const k in vaults) { const v = vaults[k], s = v.strips.shift(); if (!s) continue; r.copyTextureToTexture(s.src, v.tex, null, new THREE.Vector3(0, s.y, s.layer)); s.src.dispose(); s.then?.(); return; } };

  // heads: a picture for the talk box, cut out of the sheet of a town; the number says how high the head sits
  const cuts = {}; function cut(id) { if (cuts[id]) return cuts[id]; for (const k in NORTH) { const h = NORTH[k].heads?.[id], m = vaults[k]?.sheet, n = 44; if (!h || !m) continue; const r = m.anims[id].rects[0][0], c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = r.ox - n / 2 + x, w = r.oy + h + n / 2 - y; if (u < 0 || w < 0 || u >= r.w || w >= r.h) continue; const p = m.data[((r.y + w) * m.W + r.x + u) * 2] * 4; if (p) im.data.set([m.pal[p], m.pal[p + 1], m.pal[p + 2], 255], (y * n + x) * 4); } g.putImageData(im, 0, 0); c.style.imageRendering = 'pixelated'; return cuts[id] = c; } return null; }

  // ---- one mesh for everybody
  const U0 = { uPal: { value: pal }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uNight: { value: 0 } }, U = U0;
  const decks = {}; function deck(q) { if (decks[q]) return decks[q];
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0, 1, 2, 0], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
  const A = {}; for (const n of ['aPos', 'aRect', 'aOff', 'aFx', 'aTint']) { A[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, A[n]); } geo.instanceCount = 0;
  const U = { ...U0, uAtlas: { value: q ? null : tex } };
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun;\n' + COMMON).replace('#include <begin_vertex>', `vec2 l; card(l); float px = aPos.w; vec3 base = aPos.xyz, R3 = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U3 = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), F3 = normalize(vec3(viewMatrix[0][2], 0., viewMatrix[2][2]));
      vec3 Q = base + R3 * l.x * px + U3 * l.y * px, D = Q - cameraPosition; float t = l.y < -.01 ? (base.y + .03 - cameraPosition.y) / D.y : dot(base - cameraPosition, F3) / dot(D, F3); vec3 P = cameraPosition + D * t; P -= normalize(D) * aFx.y; vec3 transformed = P;`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition; vW = gl_Position.w; vTexel.xy *= vW;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(base + vec3(0., .25 + max(l.y, 0.) * px * .8, 0.) + uSun * .55, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun, uSunC; uniform float uNight; vec3 sN; float sE;\n' + FETCH)
      .replace('#include <map_fragment>', `vec2 tp = vTexel.xy / vW, fw = clamp(fwidth(tp), vec2(1e-4), vec2(1.)), fr = fract(tp - .5), bl = clamp((fr - .5) / fw + .5, 0., 1.); ivec2 ip = ivec2(floor(tp - .5)); vec4 acc = vec4(0.); vec2 nn = vec2(0.); float ee = 0.;
        for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { float w = (i == 0 ? 1. - bl.x : bl.x) * (j == 0 ? 1. - bl.y : bl.y); if (w < .004) continue; vec2 q = texel(ip + ivec2(i, j)) * 255.; if (q.x < .5) continue; vec4 c = texelFetch(uPal, ivec2(int(q.x + .5), int(vFx.x + .5)), 0); acc += vec4(c.rgb, 1.) * w; ee += c.a * w; nn += (vec2(floor(q.y / 16.), mod(floor(q.y + .5), 16.)) / 7. - 1.) * w; }
        if (acc.a < .5) discard; if (vFx.z < .999) { float d = fract(sin(dot(floor(tp), vec2(12.99, 78.23))) * 43758.5); if (d > vFx.z) discard; }
        diffuseColor.rgb = acc.rgb / acc.a; sE = ee / acc.a; nn = nn / acc.a * vec2(vMir, 1.); sN = vec3(nn, sqrt(max(.04, 1. - dot(nn, nn))));`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(mix(sN, vec3(0., .25, 1.), .3)); nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (sE * mix(1.15, 1.9, uNight) + mix(vec3(.24, .2, .17), vec3(.05, .07, .1), uNight));')
      .replace('#include <opaque_fragment>', `vec3 sv = (viewMatrix * vec4(uSun, 0.)).xyz; float rim = smoothstep(.62, .95, length(sN.xy)) * smoothstep(-.1, .7, dot(normalize(sN.xy + 1e-4), normalize(sv.xy + 1e-4)));
        outgoingLight = outgoingLight * (1. - sE * .7) + (diffuseColor.rgb + .06) * uSunC * rim * .3; outgoingLight += diffuseColor.rgb * vFx.w * vec3(1., .66, .36) * smoothstep(-.9, .6, -sN.y + sN.z * .5) * uNight; outgoingLight = mix(outgoingLight, vTint.rgb * 1.6, vTint.a);\n#include <opaque_fragment>`);
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COMMON).replace('#include <begin_vertex>', 'vec2 l; card(l); float px = aPos.w; vec3 R3 = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]); R3 = length(R3) < .05 ? vec3(1., 0., 0.) : normalize(R3); vec3 transformed = aPos.xyz + R3 * l.x * px + vec3(0., max(l.y, 0.) * px * 1.08, 0.);').replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FETCH).replace('#include <map_fragment>', 'if (texel(ivec2(floor(vTexel.xy / vW))).x < .002 || vFx.z < .6) discard;');
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.name = q ? 'sprites north' : 'sprites'; mesh.visible = !q; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = depth; mesh.matrixAutoUpdate = false; scene.add(mesh); return decks[q] = { A, geo, mesh, n: 0, tex: U.uAtlas }; }
  const { mesh } = deck('');

  // ---- actors
  const actors = [], tmp = new THREE.Color(), wp = new THREE.Vector3(); let sun = null, hemi = null, age = 0;
  function actor(kind) {
    const isHero = kind === 'hero', main = isHero ? 'sword' : kind; if (!DEFS[main] && !NORTH[main]) throw new Error('no sprite: ' + kind); if (NORTH[main]) { deck(main); load(main); if (!books[main]) fill(main, blank(), true); } else book(main); const D = decks[NORTH[kind] ? kind : ''], A = D.A;
    const group = new THREE.Group(); scene.add(group); let weapon = 'sword', bk = books[main], row = ROW[main], an = null, name = '', t = 0, dur = 1, speed = 1, loop = true, done = false, dir = 0, mir = 1, ang = 0; const fl = { c: new THREE.Color(), k: 0 }, au = { c: new THREE.Color(), k: 0 };
    const find = n => { for (let i = 0, m = n; i < 3 && m; i++, m = ALT[m]) if (bk.anims[m]) return m; return null; };
    const pick = n => { if (isHero) { const w = books[weapon].anims[n] ? weapon : 'sword'; bk = books[w]; row = ROW[w]; } return find(n) || 'idle'; };
    const api = {
      group, kind, deck: D, rate: 1, alpha: 1, glow: isHero ? .5 : 0, scale: 1, get done() { return done; }, get anim() { return name; }, get k() { return dur ? t / dur % 1 : 0; }, len: n => { const r = pick(n); return bk.anims[r].n / bk.anims[r].fps; }, has: n => isHero ? !!books.sword.anims[n] : !!bk.anims[n],
      setAnim(n, o = {}) { if (typeof o !== 'object') o = { loop: !!o }; const r = pick(n), L = o.loop ?? bk.anims[r].loop; speed = o.speed ?? 1; if (n === name && L && loop) return api; name = n; an = bk.anims[r]; loop = L; t = 0; done = false; dur = (isHero || n.startsWith('tell')) && DUR[n] && r === n ? DUR[n] : an.n / an.fps; api.warp = isHero ? WARP[n] : null; if (!isHero && !L && n.startsWith('atk') && an.hit) t = an.hit * .55; return api; },
      face(dx, dz) { if (dx * dx + dz * dz < 1e-6) return; ang = Math.atan2(dx, dz); const cur = dir * Math.PI / 4 * mir, d = Math.atan2(Math.sin(ang - cur), Math.cos(ang - cur)); if (Math.abs(d) < .5) return; const k = Math.round(ang / (Math.PI / 4)); dir = Math.min(4, Math.abs(k)); if (dir > 0 && dir < 4) mir = k < 0 ? -1 : 1; },
      get waiting() { return !!bk.empty; }, again() { const n = name || 'idle', l = loop; name = ''; api.setAnim(n, { loop: l, speed }); }, get side() { return dir; }, get mirror() { return mir; }, flash(hex = '#ffffff', k = .85) { if (look.plain && (hex === '#ffffff' || hex === '#ffd9a0')) return; fl.c.set(hex); fl.k = k; }, aura(hex, k = 0) { if (hex) au.c.set(hex); au.k = k; }, setWeapon(id) { if (books[id] && id !== weapon) { weapon = id; if (name) { const r = pick(name); an = bk.anims[r]; } } return api; }, remove() { const i = actors.indexOf(api); if (i >= 0) actors.splice(i, 1); group.removeFromParent(); },
      step(dt) { if (!done) { t += dt * api.rate * speed / dur; if (loop) t %= 1; else if (t >= 1) { t = 1; done = true; } } fl.k = Math.max(0, fl.k - dt * 7); },
      write(i) {
        let u = t; if (api.warp) { const [g, h] = api.warp; u = t < g ? t / g * h : h + (t - g) / (1 - g) * (1 - h); } const c = an.rects[dir][Math.min(an.n - 1, Math.floor(u * an.n + (loop ? 0 : .001)))], j = i * 4, P = an.bk || bk; api.now = c; group.getWorldPosition(wp);
        A.aPos.array.set([wp.x, wp.y, wp.z, api.scale / 28.2], j); A.aRect.array.set([P.x + c.x, P.y + c.y, c.w, c.h], j); A.aOff.array.set([c.ox, c.oy, mir, P.layer], j); A.aFx.array.set([row, name === 'ride' ? .9 : .3, api.alpha, api.glow], j); const q = fl.k > au.k ? fl : au; A.aTint.array.set([q.c.r, q.c.g, q.c.b, q.k], j);
      }
    };
    if (isHero) api.eyes = () => { const e = api.now?.eyes; if (!e) return null; group.getWorldPosition(wp); return { at: e.map(q => [q[0] * mir, q[1]]), p: wp, px: api.scale / 28.2 }; }; // where her eyes are just now
    if (isHero) api.edge = () => { const e = api.now?.edge; if (!e) return null; group.getWorldPosition(wp); return { at: [e[0] * mir, e[1], e[2] * mir, e[3]], front: e[4] > -1, p: wp, px: api.scale / 28.2, lift: name === 'ride' ? .9 : .3 }; }; // where the blade is just now
    actors.push(api); api.setAnim('idle', { loop: true }); api.face(0, 1); return api;
  }
  const dressed = () => hero.again(), hero = actor('hero'), seen = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  if (renderer) renderer.domElement.addEventListener('webglcontextrestored', () => { const ks = Object.keys(books).filter(k => !NORTH[k] && !SAME[k]); for (const u of used) u.y = u.l = u.r = 0; pend.length = 0; for (const k of ks) { const old = books[k]; delete books[k]; const b = place(k, bake(DEFS[k])); old.x = b.x; old.y = b.y; old.anims = b.anims; books[k] = old; for (const a in SAME) if (SAME[a] === k) books[a] = old; } for (const k of Object.keys(vaults)) { drop(k); load(k); } });
  return {
    set plain(b) { look.plain = b; }, // no white on creatures that are hit
    hero, wear, get dressing() { return redo.length; }, get looks() { return looks; }, north, south, make: actor, pre: k => { (PACK[k] || [k]).forEach(load); }, /* drawn ahead, for the land she is about to walk into */ hold(k) { for (const o of held) if (o !== k) { held.delete(o); if (vaults[o]) { drop(o); fill(o, blank(), true); decks[o].tex.value = null; decks[o].mesh.visible = false; } } if (!k) return; held.add(k); deck(k); return load(k); }, want(...ks) { for (const k of ks.map(k => SAME[k] || k)) if (!books[k] && !SLOW.includes(k)) SLOW.unshift(k); }, tint(k, mats) { palData.set(palette({ ...DEFS[k].mats, ...mats }), ROW[k] * 1024); pal.needsUpdate = true; }, /* other colours for some materials of a sheet, {} brings its own back */ ready: k => !!books[k] && !books[k].empty, portrait: (id, n) => cut(id) || portrait(id, n), icon, mesh, kinds: Object.keys(DEFS), books, list: actors,
    update(dt, camera) {
      age += dt; if (!sun) scene.traverse(o => { if (o.isDirectionalLight && (!sun || o.castShadow)) sun = o; if (o.isHemisphereLight) hemi = o; });
      if (sun) { U.uSun.value.copy(sun.position).sub(sun.target.position).normalize(); U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity); U.uNight.value = clamp((2.6 - sun.intensity) / 1.2, 0, 1); }
      // the great ones are drawn in small slices long before they are met
      if (redo.length) dress(); const k = age > 1 && !redo.length && SLOW.find(k => !books[k]); if (k) { const g = gens[k] ||= bakeGen(DEFS[k]), e = performance.now() + (mobile ? 5 : 4); let r; do r = g.next(); while (!r.done && performance.now() < e); if (r.done) { delete gens[k]; place(k, r.value); } }
      if (renderer) { pushUp(renderer); pushNorth(renderer); } for (const q in decks) decks[q].n = 0; for (const a of actors) { a.step(dt); const d = a.deck; if (d.n < MAX && a.alpha > 0 && !a.waiting && seen(a.group)) { if (camera) { a.group.getWorldPosition(wp); if (Math.abs(wp.x - camera.position.x) > 34 || (camera.matrixWorld.elements[10] < 0 ? wp.z < camera.position.z - 4 || wp.z > camera.position.z + 70 : wp.z > camera.position.z + 4 || wp.z < camera.position.z - 70)) continue; } a.write(d.n++); } }
      for (const q in decks) { const { A, geo, mesh, n } = decks[q]; geo.instanceCount = n; mesh.visible = n > 0; for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, n * 4); A[k].needsUpdate = true; } }
    }
  };
}
