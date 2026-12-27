import * as THREE from 'three';
import { MOBILE, U } from './shared.js';
import { createWorld } from './world.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { makeEnv } from './kit.js';
import { makeThumbs, pic } from './thumbs.js';

await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // let the loader paint before the heavy work
await Promise.race([document.fonts.load('700 60px Fredoka'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
const canvas = document.getElementById('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 900); renderer.userData = { env: makeEnv(renderer) }; scene.environment = renderer.userData.env;
makeThumbs(renderer);
let game; const on = new Proxy({}, { get: (_, k) => (...a) => game && game.on[k]?.(...a) });
const ui = createUI(document.getElementById('ui'), on), audio = createAudio(), world = createWorld(scene, renderer), fx = createFx(scene), post = createPost(renderer, scene, camera);
game = createGame({ scene, camera, renderer, world, fx, audio, ui }); game.setPic(pic); Object.assign(window, { __game: game, __audio: audio, __ui: ui, __post: post, __scene: scene, __cam: camera, __renderer: renderer });

// Resolution follows the frame rate. Low power mode caps phones at 30 fps, so 33 ms a frame is normal there and must not lower the sharpness.
const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, MOBILE ? 2 : 1.5), minPr = Math.min(dpr, MOBILE ? 1.5 : 0.75); let pr = maxPr, locked = false, ceil = maxPr;
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; game.size.w = w; game.size.h = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 44 : 36; camera.updateProjectionMatrix(); fx.setScale(h * pr, camera.fov); }
game.onQuality = q => { locked = q !== 'auto'; pr = q === 'high' ? Math.min(dpr, MOBILE ? 2.5 : 2) : q === 'low' ? Math.min(dpr, MOBILE ? 1.5 : 0.8) : maxPr; ceil = maxPr; resize(); };
addEventListener('resize', resize); resize(); if (game.S.opt.quality !== 'auto') game.onQuality(game.S.opt.quality);

const pts = new Map(); let pinch = null; const I = game.input;
canvas.addEventListener('pointerdown', e => { audio.unlock(); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch: e.pointerType === 'touch', moved: false }; pts.set(e.pointerId, p); if (pts.size > 1) { for (const q of pts.values()) q.multi = true; pinch = null; } if (pts.size === 1 || game.cook.active) I.down(p); });
canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (pts.size === 2 && !game.cook.active) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), t = Math.atan2(b.y - a.y, b.x - a.x), y = (a.y + b.y) / 2; if (pinch) { let r = t - pinch.t; if (r > Math.PI) r -= Math.PI * 2; if (r < -Math.PI) r += Math.PI * 2; I.pinch(d / Math.max(20, pinch.d), r, y - pinch.y); } pinch = { d, t, y }; return; } if (!p.multi || game.cook.active) I.move(p, dx, dy, pts.size); });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId); pinch = null; if (t === 'pointercancel') p.moved = true; I.up(p); });
canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { e.preventDefault(); I.wheel(e.deltaY); }, { passive: false });
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); I.key(e.code, true); }); addEventListener('keyup', e => I.key(e.code, false)); addEventListener('blur', () => I.clear());
addEventListener('pagehide', () => { if (!game.dead) game.save(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !game.dead) game.save(); });

if (MOBILE) renderer.shadowMap.autoUpdate = false; // phones refresh the shadows every other frame
game.start(); let last = performance.now(), avg = 16, n = 0, shown = 0, shut = 0; renderer.info.autoReset = false;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(0.05, Math.max(0.0001, ms / 1000));
  game.update(dt); shut += ((game.close ? 1 : 0) - shut) * Math.min(1, dt * 5); renderer.toneMappingExposure *= 1 - 0.26 * shut * (1 - U.uEve.value); scene.environmentIntensity = 0.42 - 0.3 * U.uNight.value; renderer.info.reset(); if (MOBILE) renderer.shadowMap.needsUpdate = shown % 2 === 0; post.render(dt);
  if (ms > 1 && ms < 200 && document.visibilityState === 'visible') { avg += (ms - avg) * 0.04; if (!locked && ++n > 90) { n = 0; if (avg > (MOBILE ? 40 : 26) && pr > minPr) { ceil = pr * 0.95; pr = Math.max(minPr, pr * 0.88); resize(); } else if (avg < 14 && pr < ceil) { pr = Math.min(ceil, pr * 1.06); resize(); } } }
  if (++shown === 3) { const l = document.getElementById('load'); l.classList.add('off'); setTimeout(() => l.remove(), 800); } game.fps = 1000 / avg; game.pr = pr;
}
requestAnimationFrame(frame);

// installed copies keep working without a connection (hosted versions only)
if ('serviceWorker' in navigator && self === top && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
