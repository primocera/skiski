import * as THREE from 'three';
import { MOBILE } from './shared.js';
import { createSky } from './sky.js';
import { createHub } from './hub.js';
import { createGlobe } from './globe.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';

const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 20))); // let the loading nose glow between heavy steps
await breathe();
const canvas = document.getElementById('game'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
let game; const on = new Proxy({}, { get: (_, k) => (...a) => game?.on[k]?.(...a) }), ui = createUI(document.getElementById('ui'), on), audio = createAudio(), sky = createSky(scene, renderer); await breathe();
const hub = createHub(scene, renderer); await breathe(); const globe = createGlobe(scene); await breathe(); const fx = createFx(scene), post = createPost(renderer, scene, camera);
game = createGame({ scene, camera, sky, hub, globe, fx, audio, ui, post }); Object.assign(window, { __game: game, __ui: ui, __renderer: renderer, __scene: scene, __cam: camera, __post: post, __audio: audio });

// Resolution follows the frame rate. Low power mode caps phones at 30 fps, so 33 ms a frame is normal there and never lowers the sharpness.
const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, MOBILE ? 2 : 1.5), minPr = Math.min(dpr, MOBILE ? 1.5 : 0.75); let pr = maxPr, ceil = maxPr;
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; game.size.w = w; game.size.h = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr); camera.aspect = w / h; camera.updateProjectionMatrix(); fx.setScale(h * pr, camera.fov); }
addEventListener('resize', resize); resize();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!e.repeat) game.key(e.code, true); }); addEventListener('keyup', e => game.key(e.code, false));
const letGo = () => { game.inp.keys.clear(); game.inp.x = game.inp.y = 0; game.inp.jump = game.inp.nose = false; }; addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); game.save(); } audio.quiet(document.hidden); });

// draw the flight once behind the loader, so its shaders are ready before take-off
game.init(); globe.root.visible = true; globe.pose(300); renderer.compile(scene, camera); globe.root.visible = false;
let last = performance.now(), avg = 16, n = 0, shown = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(0.05, Math.max(0.0001, ms / 1000)); renderer.info.reset(); window.__game.update(dt); post.render(dt);
  if (ms > 1 && ms < 200 && document.visibilityState === 'visible') { avg += (ms - avg) * 0.04; if (++n > 90) { n = 0; if (avg > (MOBILE ? 40 : 26) && pr > minPr) { ceil = pr * 0.95; pr = Math.max(minPr, pr * 0.88); resize(); } else if (avg < 14 && pr < ceil) { pr = Math.min(ceil, pr * 1.06); resize(); } } }
  if (++shown === 3) { const l = document.getElementById('load'); l.classList.add('off'); setTimeout(() => l.remove(), 800); } game.fps = 1000 / avg; game.pr = pr; game.frames = shown;
}
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && self === top && (location.protocol === 'https:' || location.hostname === 'localhost') && !new URLSearchParams(location.search).has('nosw')) navigator.serviceWorker.register('sw.js').catch(() => {});
