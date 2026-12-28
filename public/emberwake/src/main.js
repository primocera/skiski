import { TRIAL } from './try.js'; import { act } from './keys.js'; import * as THREE from 'three';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { createSprites } from './sprites.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createLands } from './lands.js';

await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // let the ember paint first
const mobile = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('m');
const canvas = document.getElementById('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 90);
let game; const on = new Proxy({}, { get: (_, k) => { const v = game && game.on[k]; return typeof v === 'function' || v === undefined ? (...a) => game?.on[k]?.(...a) : v; } });
if (new URLSearchParams(location.search).has('east')) { // a link straight into the east; everything else in the save stays
  try { const s = JSON.parse(localStorage.getItem('emberwake1')) || { v: 1 }; if (s.region !== 'east') localStorage.setItem('emberwake1', JSON.stringify({ ...s, region: 'east', pos: null, rest: null })); } catch { /* no storage */ } history.replaceState(null, '', location.pathname);
}
try { const s = JSON.parse(localStorage.getItem('emberwake1')); if (s?.region === 'cliff') localStorage.setItem('emberwake1', JSON.stringify({ ...s, region: 'high', pos: [1, -82], rest: { x: 1, z: -82 } })); } catch { /* no storage */ } // the bridges are a part of the highlands now
let region = ''; try { region = (TRIAL || JSON.parse(localStorage.getItem('emberwake1')))?.region || ''; } catch { /* no save yet */ }
const t0 = performance.now(); const lands = createLands(scene, region, { mobile, renderer }), world = lands.world; if (lands.late(region)) await lands.load(region); window.__t = { modules: t0 | 0, lands: performance.now() - t0 | 0 };
const sprites = createSprites(scene, world, { mobile, renderer }), fx = createFx(scene, { mobile, world, camera }), post = createPost(renderer, scene, camera, { mobile, U: lands.U }), audio = createAudio(), ui = createUI(document.getElementById('ui'), on, { mobile, sprites });
game = createGame({ scene, camera, world, sprites, fx, audio, ui, post, mobile, lands }); ui.project = game.project;
Object.assign(window, { __game: game, __audio: audio, __renderer: renderer, __scene: scene, __sprites: sprites, __lands: lands });

// Sharpness follows the frame rate, but 33 ms is simply what low power mode allows, so it never lowers anything on a phone.
const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, mobile ? 2 : 1.5), minPr = Math.min(dpr, mobile ? 1.75 : .75); let pr = maxPr, ceil = maxPr;
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; game.size.w = w; game.size.h = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.setSize(w, h, pr); }
addEventListener('resize', resize); resize();

// iPhones allow sound only when the finger lifts, not when it lands, and again after a call or the lock screen: every tap asks.
document.addEventListener('visibilitychange', () => audio.hush(document.hidden)); addEventListener('pagehide', () => audio.hush(true)); addEventListener('pageshow', () => audio.hush(false));
const wake = () => { if (!game.started) return; if (navigator.audioSession && navigator.audioSession.type !== 'playback') try { navigator.audioSession.type = 'playback'; } catch { /* older phone */ } audio.unlock(); };
for (const t of ['touchend', 'pointerup', 'click']) window.addEventListener(t, wake, { capture: true, passive: true });

const skip = e => e.ctrlKey || e.metaKey || e.altKey;
addEventListener('keydown', e => { if (skip(e)) return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Enter' && e.target.closest?.('.layer')) return; game.key(act(e.code), true); });
addEventListener('keyup', e => game.key(act(e.code), false));
addEventListener('blur', () => { game.inp.keys.clear(); game.inp.atk = false; });
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
canvas.addEventListener('pointerdown', e => { game.on.start(); if (e.pointerType === 'touch') return; e.preventDefault(); if (e.button === 2) return game.on.parry(); if (e.button) return; ground.constant = -game.H.p.y - .8; ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera); let a = null; if (ray.ray.intersectPlane(ground, hitP)) { const x = hitP.x - game.H.p.x, z = hitP.z - game.H.p.z, l = Math.hypot(x, z); if (l > .3) a = { x: x / l, z: z / l }; } game.on.attack(true, a); });
addEventListener('pointerup', e => { if (e.pointerType !== 'touch' && e.button === 0 && game.inp.atk || game.F.ph === 'power' && e.target === canvas) game.on.attack(false); });
addEventListener('wheel', e => { if (e.target.closest?.('.card')) return; e.preventDefault(); game.on.zoom(Math.max(-.1, Math.min(.1, e.deltaY / 1000))); }, { passive: false });
{ // two fingers put down together on the picture (not on a button) bring it nearer or further away
  let two = null; const at = new Map(), gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.target.closest?.('button, .card')) return; at.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); if (at.size === 2) { const [a, b] = [...at.values()]; two = Math.abs(a.t - b.t) < 350 ? gap() : null; } }, true);
  addEventListener('pointermove', e => { const o = at.get(e.pointerId); if (!o) return; o.x = e.clientX; o.y = e.clientY; if (two === null || at.size !== 2) return; const d = gap(); if (Math.abs(d - two) < 3) return; game.on.zoom((two - d) / 420); two = d; }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { at.delete(e.pointerId); two = null; }, true);
}
canvas.addEventListener('contextmenu', e => e.preventDefault());

game.init(); game.warm(renderer); console.info('ready', performance.now() | 0); let last = performance.now(), avg = 16, n = 0, shown = 0;
function frame(now) {
  requestAnimationFrame(frame); if (window.__hold) { last = now; return; } const ms = now - last; last = now; game.update(Math.min(.05, Math.max(.0001, ms / 1000)));
  renderer.info.autoReset = false; renderer.info.reset(); if (!game.finale.covers) post.render(ms / 1000);
  if (ms > 1 && ms < 200 && document.visibilityState === 'visible') { avg += (ms - avg) * .04; if (++n > 90) { n = 0; if (avg > (mobile ? 40 : 26) && pr > minPr) { ceil = pr * .95; pr = Math.max(minPr, pr * .88); resize(); } else if (avg < 14 && pr < ceil) { pr = Math.min(ceil, pr * 1.06); resize(); } } }
  if (++shown === 3) { const l = document.getElementById('load'); l.classList.add('off'); setTimeout(() => l.remove(), 1000); } game.fps = 1000 / avg; game.pr = pr;
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && self === top && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
{ // a present of 10,000 embers for whoever has the secret link, once on a device; only the hash of the word stands here
  const u = new URL(location.href), w = u.searchParams.get('gift');
  if (w && crypto.subtle) crypto.subtle.digest('SHA-256', new TextEncoder().encode(w)).then(d => { u.searchParams.delete('gift'); history.replaceState(null, '', u); const h = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''), S = game.S; if (h === 'e5e1ea53b52c8a0d87dbf68cbef06860f155bb61aaa34eeea875e9be5f09ff01') { /* every time it is opened */ } else if (h === '9da769e73cf9eff89c024863ed7ca346a81a2294de085698c9029c97c3112352') { /* the World Serpent sleeps behind its island again */ delete S.guards?.serpent; game.save(); location.reload(); return; } else if (h === '49b1073d4c8ebbe9a84d071686349e0d2db5dd610e006c85218c7bae36751fae' && !S.f.gift) S.f.gift = 1; else return; S.embers += 10000; game.save(); }).catch(() => {});
}
