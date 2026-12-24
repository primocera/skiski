import * as THREE from 'three';
import { MOBILE } from './shared.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';

await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // let the loader paint before the heavy work
const canvas = document.getElementById('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900), audio = createAudio(), ui = createUI(document.getElementById('ui'), renderer, audio), fx = createFx(scene), post = createPost(renderer, scene, camera), game = createGame({ scene, camera, fx, audio, ui, post, renderer }); ui.bind(game);
Object.assign(window, { __game: game, __ui: ui, __scene: scene, __cam: camera, __post: post, __renderer: renderer });

// Resolution follows the frame rate. Low power mode caps phones at 30 fps: 33 ms a frame is normal there and must not cost sharpness.
const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, MOBILE ? 2 : 1.5), minPr = Math.min(dpr, MOBILE ? 1.5 : 0.75); let pr = maxPr, ceil = maxPr;
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; game.size.w = w; game.size.h = h; game.pr = pr; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr); camera.aspect = w / h; camera.updateProjectionMatrix(); fx.setScale(h * pr, camera.fov); ui.size(w, h); }
addEventListener('resize', resize); resize();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) e.preventDefault(); if (!e.repeat) game.key(e.code, true); audio.unlock(); });
addEventListener('keyup', e => game.key(e.code, false)); addEventListener('blur', () => { game.inp.keys.clear(); });
for (const t of ['pointerdown', 'pointerup', 'touchend']) addEventListener(t, () => audio.unlock(), { passive: true });
addEventListener('contextmenu', e => e.preventDefault()); for (const t of ['gesturestart', 'dblclick']) addEventListener(t, e => e.preventDefault(), { passive: false });

await game.init(); game.applySound();
let last = performance.now(), avg = 16, n = 0, shown = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(0.1, Math.max(0.0001, ms / 1000)); renderer.info.reset(); game.update(dt); if (game.world) post.render(dt);
  if (ms > 1 && ms < 200 && document.visibilityState === 'visible') { avg += (ms - avg) * 0.04; if (++n > 90) { n = 0; if (avg > (MOBILE ? 40 : 26) && pr > minPr) { ceil = pr * 0.95; pr = Math.max(minPr, pr * 0.88); resize(); } else if (avg < 14 && pr < ceil) { pr = Math.min(ceil, pr * 1.06); resize(); } } }
  if (++shown === 3) { const l = document.getElementById('load'); l.classList.add('off'); setTimeout(() => l.remove(), 700); } game.fps = 1000 / avg;
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && self === top && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
