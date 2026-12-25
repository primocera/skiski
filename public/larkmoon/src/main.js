import * as THREE from 'three';
import { QUALITY, MOBILE, env } from './shared.js';
import { createWorld } from './world.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createUI } from './ui.js';
import { createAudio } from './audio.js';
import { createGame, savedRegion, savedUp } from './game.js';
import { W, TURN } from './shared.js';
import { prepare } from './creatures/enemies.js';
import { REGION_CAMPS } from './data.js';

await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // let the loading moon paint before the heavy work
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);

const params = new URLSearchParams(location.search); if (params.has('c')) env.clock = +params.get('c');
let game; const on = new Proxy({}, { get: (_, k) => (...a) => game && game.on[k]?.(...a) });
const ui = createUI(document.getElementById('ui'), on), audio = createAudio();
TURN.set(savedUp()); const world = createWorld(scene, renderer, camera, savedRegion()); await world.boot(W(savedRegion()).spawn.z); // the land around the hero, and what can be seen from it
for (const k of new Set([...['meadow', 'toad', 'hang'].flatMap(r => REGION_CAMPS[r].map(c => c.kind)), 'cairnboss', 'moondragon', 'mosshorn'])) { prepare(k); await new Promise(r => setTimeout(r, 0)); } // every creature on the road, so that none has to be made while walking
const fx = createFx(scene), post = createPost(renderer, scene, camera);
game = createGame({ scene, camera, world, fx, audio, ui, post });
window.__post = post; window.__ui = ui; window.__scene = scene; window.__cam = camera; window.__game = game; window.__renderer = renderer;

// resolution follows the frame rate, so slow phones stay smooth
// Low power mode caps phones at 30 fps, so 33 ms a frame is normal there and must not lower the sharpness.
const dpr = devicePixelRatio || 1, maxPr = Math.min(dpr, MOBILE ? 2 : 1.5), minPr = Math.min(dpr, MOBILE ? 1.5 : 0.75); let pr = maxPr, locked = false, ceil = maxPr;
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; game.size.w = w; game.size.h = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); post.resize(w, h, pr);
  camera.aspect = w / h; camera.updateProjectionMatrix(); fx.setScale(h * pr, camera.fov);
}
game.onQuality = q => { locked = q !== 'auto'; if (locked) pr = q === 'high' ? Math.min(dpr, MOBILE ? 2.5 : 2) : q === 'low' ? Math.min(dpr, MOBILE ? 1.25 : 0.8) : Math.min(maxPr, MOBILE ? 1.6 : 1.15); resize(); };
addEventListener('resize', resize); resize();

const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
addEventListener('keydown', e => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'Tab', 'F2', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash'].includes(e.code)) e.preventDefault(); game.key(e.code, true); });
addEventListener('keyup', e => game.key(e.code, false));
addEventListener('blur', () => { game.inp.keys.clear(); game.inp.held = false; game.on.move(0, 0); });
// mouse: click or hold to fight, drag to look
let m = null;
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; canvas.setPointerCapture(e.pointerId); m = { x: e.clientX, y: e.clientY, far: 0, b: e.button }; if (e.button === 0 && game.started) game.on.attackHold(true); });
canvas.addEventListener('pointermove', e => { if (!m || e.pointerType === 'touch') return; const dx = e.clientX - m.x, dy = e.clientY - m.y; m.x = e.clientX; m.y = e.clientY; m.far += Math.abs(dx) + Math.abs(dy); if (m.far > 8) { if (m.b === 0) game.inp.held = false; game.on.look(dx, dy); } });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { m = null; game.inp.held = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); game.on.zoom(e.deltaY * 0.008); }, { passive: false });

game.init();
let last = performance.now(), avg = 16, n = 0, shown = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(0.05, Math.max(0.0001, ms / 1000));
  game.update(dt); renderer.info.autoReset = false; renderer.info.reset(); post.render(dt);
  if (ms > 1 && ms < 200 && document.visibilityState === 'visible') { avg += (ms - avg) * 0.04; if (!locked && ++n > 90) { n = 0; if (avg > (MOBILE ? 40 : 26) && pr > minPr) { ceil = pr * 0.95; pr = Math.max(minPr, pr * 0.88); resize(); } else if (avg < 14 && pr < ceil) { pr = Math.min(ceil, pr * 1.06); resize(); } } }
  if (++shown === 3) { const l = document.getElementById('load'); l.classList.add('off'); setTimeout(() => l.remove(), 800); }
  game.fps = 1000 / avg; game.pr = pr;
}
requestAnimationFrame(frame);

// installed copies keep working without a connection (hosted versions only)
if ('serviceWorker' in navigator && self === top && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
