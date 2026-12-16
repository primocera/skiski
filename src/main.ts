// The game: a long course at sunset, the skier, the chase camera, and the snow (tracks that stay
// behind, spray off the skis, a burst and a dent when you land). Two modes: freestyle (kickers,
// snowflakes to collect) and slalom (gates against the clock).
import * as THREE from 'three';
import './style.css';
import { FINISH_S, HILL_L, START_S, baseHeight, features, hill } from './terrain';
import { collide, newRider, stepRider, TUNE, type Post, type RiderInput, type StepEvents } from './rider';
import { GATES, OBSTACLES } from './course';
import { TILE_COUNT, Tracks } from './tracks';
import { snowMaterial } from './snow';
import { Spray } from './spray';
import { Skier } from './skier';
import { Input } from './input';
import { Chairlift, Gates, Tokens } from './props';
import { HORIZON, SUN_DIR, buildArches, buildForest, buildKickers, buildLights, buildMountains, buildObstacles, buildSky, buildSnow } from './world';
import { LINES, bumpJibs, newJibState, noGrindEvents, park, pointAt, stepGrind, tickJibs, tryMount, type GrindEvents } from './rails';
import { buildJibs } from './jibs';
import { GrindHud, grindBurst, grindDust } from './grindview';

type Mode = 'freestyle' | 'slalom';

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + (b - a) * Math.random();
const MISS_PENALTY = 3;

// ---- renderer and scene ----
const canvas = $('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const pixelRatio = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(HORIZON, 70, 320);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 1200);
let baseFov = 62;
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  baseFov = innerWidth < innerHeight ? 70 : 58;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const sky = buildSky();
scene.add(sky);
const sun = buildLights(scene);
const tracks = new Tracks();
const snow = Array.from({ length: TILE_COUNT }, (_, i) => snowMaterial(tracks, i));
const kickers = buildKickers(snow);
const obstacles = buildObstacles();
const jibs = buildJibs(snow);
scene.add(buildSnow(snow), kickers, obstacles, jibs, buildForest(), buildArches());
const tokens = new Tokens();
const gates = new Gates();
const lift = new Chairlift();
scene.add(tokens.mesh, gates.group, lift.group);
const mountains = buildMountains();
scene.add(mountains);
const spray = new Spray(pixelRatio);
scene.add(spray.points);
const skier = new Skier();
scene.add(skier.root);

const POSTS: Post[] = OBSTACLES.map((o) => ({ x: o.x, z: -o.s, r: o.r, top: baseHeight(o.x, -o.s) + o.h }));

// ---- state ----
const input = new Input(canvas);
const inp: RiderInput = { steer: 0, brake: 0, jump: false };
let mode: Mode = 'freestyle';
let r = newRider(hill);
const js = newJibState();
const grindHud = new GrindHud();
let playing = false;
let compress = 0, lean = 0, shake = 0, airPose = 0, clock = 0;
let runTime = 0, timing = false, finished = false, finishedAt = 0, missed = 0, nextGate = 0, lastS = 0, lastX = 0;
const lastSki = [{ x: 0, s: 0, ok: false }, { x: 0, s: 0, ok: false }];
const upQ = new THREE.Quaternion();
const basis = new THREE.Matrix4();
const vN = new THREE.Vector3(), vF = new THREE.Vector3(), vR = new THREE.Vector3(), vB = new THREE.Vector3();

function setMode(m: Mode) {
  mode = m;
  const free = m === 'freestyle';
  features.kickers = free;
  kickers.visible = obstacles.visible = tokens.mesh.visible = jibs.visible = free;
  gates.group.visible = !free;
  $('count-label').textContent = free ? 'flakes' : 'missed';
}

const fmt = (t: number) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return (m ? `${m}:${s < 10 ? '0' : ''}` : '') + s.toFixed(2);
};
const bestKey = () => `kicker-run-best-${mode}`;

function start(m: Mode = mode) {
  setMode(m);
  // ?at=300 starts that far down the run (for testing)
  const q = new URLSearchParams(location.search);
  const at = Number(q.get('at')) || 0;
  r = newRider(hill, Number(q.get('x')) || 0, at ? -at : -6);
  if (at) r.v = 15;
  // ?grind=2 drops you onto that rail or box (for testing)
  const gl = LINES[Number(q.get('grind'))];
  if (q.has('grind') && gl) {
    const p = pointAt(gl, 1);
    r = newRider(hill, p.x, p.z);
    Object.assign(r, { air: true, airTime: 0.1, y: p.y + 0.1, vx: 0, vy: -1, vz: -12, v: 12 });
  }
  tracks.reset(); spray.clear(); tokens.reset(); gates.reset();
  js.grind = null; js.cool = 0; grindHud.hide();
  compress = 0; lean = 0; shake = 0; airPose = 0;
  runTime = 0; timing = false; finished = false; missed = 0; nextGate = 0; lastS = -r.z; lastX = r.x;
  for (const l of lastSki) l.ok = false;
  camPos.set(r.x, r.y + 4, r.z + 7); camLook.set(r.x, r.y, r.z - 6);
  playing = true; input.enabled = true;
  $('start').hidden = true; $('end').hidden = true; $('hud').hidden = false;
  $('count').textContent = mode === 'freestyle' ? `0/${tokens.total}` : '0';
  $('time').textContent = '0.00';
  const hint = $('hint');
  hint.textContent = mode === 'freestyle'
    ? 'Drag left and right to carve. Tap to jump. Grab the gold snowflakes.'
    : 'Pass between every pair of poles. A missed gate adds 3 seconds.';
  hint.hidden = false; hint.style.opacity = '1';
  setTimeout(() => { hint.style.opacity = '0'; }, 6000);
}
$('go-free').addEventListener('click', () => start('freestyle'));
$('go-slalom').addEventListener('click', () => start('slalom'));
$('again').addEventListener('click', () => start());
$('menu').addEventListener('click', () => { playing = false; input.enabled = false; $('end').hidden = true; $('hud').hidden = true; $('start').hidden = false; r = newRider(hill); js.grind = null; grindHud.hide(); });
$('restart').addEventListener('click', () => start());

function finish() {
  finished = true; timing = false; finishedAt = clock;
  const total = runTime + (mode === 'slalom' ? missed * MISS_PENALTY : 0);
  const prev = Number(localStorage.getItem(bestKey()) || 0);
  const best = !prev || total < prev;
  if (best) localStorage.setItem(bestKey(), String(total));
  $('end-title').textContent = best ? 'New best!' : 'Finish';
  $('end-time').textContent = fmt(total);
  $('end-detail').textContent = mode === 'freestyle'
    ? `${tokens.count} of ${tokens.total} snowflakes${best ? '' : ` · best ${fmt(prev)}`}`
    : `${missed ? `${missed} missed gate${missed > 1 ? 's' : ''} (+${missed * MISS_PENALTY} s)` : 'Every gate, clean'}${best ? '' : ` · best ${fmt(prev)}`}`;
}

const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

function flashCount() {
  const el = $('count-box');
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

// ---- snow effects ----
function onEvents(ev: StepEvents) {
  if (ev.takeoff) {
    for (let i = 0; i < 4; i++) spray.emit(r.x + rand(-0.4, 0.4), r.y + 0.1, r.z + rand(-0.3, 0.3), rand(-0.5, 0.5), rand(0.2, 0.8), rand(-0.5, 0.5), 0.5, 0.9, 2, 2.5);
    input.reanchor();
    for (const l of lastSki) l.ok = false;
  }
  if (ev.land) {
    const i = ev.land;
    const n = Math.min(180, Math.round(30 + i * 14));
    const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
    for (let k = 0; k < n; k++) {
      const a = rand(0, Math.PI * 2), sp = rand(1.2, 2.5 + i * 0.5);
      spray.emit(r.x, r.y + 0.05, r.z, Math.cos(a) * sp + fx * r.v * 0.45, rand(1, 2 + i * 0.45), Math.sin(a) * sp + fz * r.v * 0.45, rand(0.05, 0.13), rand(0.5, 1.1));
    }
    const puffs = Math.min(14, Math.round(4 + i));
    for (let k = 0; k < puffs; k++) {
      const a = rand(0, Math.PI * 2), sp = rand(0.6, 1.6);
      spray.emit(r.x + Math.cos(a) * 0.4, r.y + 0.2, r.z + Math.sin(a) * 0.4, Math.cos(a) * sp + fx * r.v * 0.3, rand(0.3, 1), Math.sin(a) * sp + fz * r.v * 0.3, rand(0.6, 1), rand(1.1, 1.8), 3, 1.6);
    }
    tracks.dent(r.x, -r.z, clamp(0.45 + i * 0.05, 0.45, 1.1), clamp(0.05 + i * 0.02, 0.05, 0.3));
    compress = Math.max(compress, clamp(i / 9, 0.2, 1));
    shake = Math.max(shake, clamp(i / 12, 0.08, 1));
    buzz(Math.round(clamp(i * 5, 8, 60)));
  }
  if (ev.hit > 1) {
    const i = ev.hit;
    // a thump of snow, and some falling out of the tree above
    for (let k = 0; k < Math.min(90, 20 + i * 6); k++) {
      const a = rand(0, Math.PI * 2), sp = rand(0.8, 2 + i * 0.2);
      spray.emit(r.x, r.y + rand(0.3, 1.2), r.z, Math.cos(a) * sp, rand(0.5, 2.5), Math.sin(a) * sp, rand(0.05, 0.12), rand(0.5, 1));
    }
    for (let k = 0; k < 8; k++) spray.emit(r.x + rand(-1, 1), r.y + rand(2.5, 4), r.z + rand(-1, 1), rand(-0.3, 0.3), rand(-1, 0), rand(-0.3, 0.3), rand(0.5, 0.9), rand(1.2, 1.8), 2, 1.5);
    compress = Math.max(compress, 0.6);
    shake = Math.max(shake, clamp(i / 8, 0.3, 1));
    buzz(Math.round(clamp(i * 8, 20, 80)));
  }
}

// ---- on a rail or box: a little squash and a buzz on, the popup and a stumble off ----
function onGrind(ge: GrindEvents) {
  grindBurst(spray, r, ge);
  if (ge.grindStart) {
    compress = Math.max(compress, 0.35);
    input.reanchor();
    for (const l of lastSki) l.ok = false;
    buzz(10);
  }
  if (ge.grindEnd) {
    grindHud.popup(ge);
    if (ge.grindEnd.exit === 'fall') { shake = Math.max(shake, 0.35); buzz(40); }
  }
}

function snowFx(dt: number) {
  if (r.air || !playing || js.grind) return;
  const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  const rx = Math.cos(r.yaw), rz = Math.sin(r.yaw);
  const carve = clamp((Math.abs(r.yawRate) * r.v) / 10, 0, 1);
  const skid = r.brake;

  // tracks
  const outside = -Math.sign(r.yawRate) || 1;
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1;
    const x = r.x + rx * side * 0.13, s = -(r.z + rz * side * 0.13);
    const l = lastSki[k];
    if (!l.ok) { l.x = x; l.s = s; l.ok = true; continue; }
    if (Math.hypot(x - l.x, s - l.s) < 0.2) continue;
    const deep = side === outside ? 1 : 0.6;
    if (skid > 0.45) {
      if (k === 0) tracks.strip(l.x, l.s, x, s, 0.5 + skid * 0.9, 0.08 + 0.06 * skid, 0.1);
    } else {
      tracks.strip(l.x, l.s, x, s, 0.16 + 0.08 * carve, (0.1 + 0.14 * carve) * deep, 0.05 + 0.1 * carve * deep);
    }
    l.x = x; l.s = s;
  }

  // spray off the outside ski in a turn, a wall of it in a skid, a little dust at speed
  const rate = carve * carve * 260 + skid * skid * 520 + (r.v > 14 ? 10 : 0);
  let count = rate * dt;
  while (count > 0) {
    if (count < 1 && Math.random() > count) break;
    count -= 1;
    const tailX = r.x - fx * rand(0.1, 0.7) + rx * outside * 0.2, tailZ = r.z - fz * rand(0.1, 0.7) + rz * outside * 0.2;
    if (skid > 0.3 && Math.random() < skid) {
      const sp = r.v * rand(0.6, 1.05);
      spray.emit(tailX + fx * 0.6, r.y + 0.05, tailZ + fz * 0.6, fx * sp + rx * rand(-1.5, 1.5), rand(1.5, 4.5), fz * sp + rz * rand(-1.5, 1.5), rand(0.06, 0.16), rand(0.6, 1.2));
    } else {
      const out = rand(2, 3 + 6 * carve);
      spray.emit(tailX, r.y + 0.05, tailZ,
        rx * outside * out + fx * r.v * rand(0.3, 0.55), rand(1.2, 1.8 + 3.8 * carve), rz * outside * out + fz * r.v * rand(0.3, 0.55),
        rand(0.05, 0.12), rand(0.5, 1.0));
    }
  }
  if ((carve > 0.6 || skid > 0.5) && Math.random() < dt * (carve * 6 + skid * 10)) {
    spray.emit(r.x - fx * 0.5 + rx * outside * 0.3, r.y + 0.3, r.z - fz * 0.5 + rz * outside * 0.3, rx * outside * 1.5 + fx * r.v * 0.35, rand(0.4, 1), rz * outside * 1.5 + fz * r.v * 0.35, rand(0.5, 0.9), rand(1, 1.6), 2.6, 1.8);
  }
}

// ---- the run: clock, gates, snowflakes ----
function course(dt: number) {
  const s = -r.z;
  if (!timing && !finished && lastS < START_S && s >= START_S) timing = true;
  if (timing) runTime += dt;
  if (mode === 'slalom') {
    while (nextGate < GATES.length && s >= GATES[nextGate].s) {
      const g = GATES[nextGate];
      // where the skier crossed the gate line
      const t = lastS < s ? (g.s - lastS) / (s - lastS) : 1;
      const x = lastX + (r.x - lastX) * t;
      if (Math.abs(x - g.x) <= g.w / 2) { gates.passed(nextGate); buzz(8); }
      else { gates.missed(nextGate); missed++; $('count').textContent = String(missed); flashCount(); buzz(40); }
      nextGate++;
    }
  } else {
    const got = tokens.update(dt, clock, r.x, r.y, r.z);
    if (got) {
      for (let k = 0; k < 26; k++) {
        const a = rand(0, Math.PI * 2), b = rand(-1, 1), sp = rand(1.5, 3.5);
        spray.emit(got.x, got.y, got.z, Math.cos(a) * sp * Math.sqrt(1 - b * b), b * sp + 1, Math.sin(a) * sp * Math.sqrt(1 - b * b), rand(0.05, 0.11), rand(0.4, 0.8));
      }
      $('count').textContent = `${tokens.count}/${tokens.total}`;
      flashCount();
      buzz(12);
    }
  }
  if (timing && lastS < FINISH_S && s >= FINISH_S) finish();
  $('time').textContent = fmt(runTime + (mode === 'slalom' ? missed * MISS_PENALTY : 0));
  lastS = s; lastX = r.x;
  if (finished && $('end').hidden && (clock - finishedAt > 2.5 || r.v < 2)) $('end').hidden = false;
}

// ---- skier on screen ----
function placeSkier(dt: number) {
  skier.root.position.set(r.x, r.y, r.z);
  const g = js.grind;
  if (g) {
    // along the rail, upright, leaning with the balance; arms out, a balanced crouch, skis across on a slide
    const d = pointAt(LINES[g.line], g.d).dir;
    vF.set(d[0], d[1], d[2]);
    vN.set(0, 1, 0).addScaledVector(vF, -vF.y).normalize();
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 20 * dt));
    lean += (g.bal * 0.5 - lean) * Math.min(1, 14 * dt);
    compress = Math.max(0, compress - 2.4 * dt);
    airPose += (0.85 - airPose) * Math.min(1, 8 * dt);
    skier.pose({ crouch: 0.4 + compress * 0.6, lean, skid: g.across ? 1 : 0, air: airPose, t: clock });
    return;
  }
  if (!r.air) {
    const n = (mode === 'freestyle' ? park : hill).normal(r.x, r.z);
    vN.set(n[0], n[1], n[2]);
    vF.set(Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    vF.addScaledVector(vN, -vF.dot(vN)).normalize();
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 16 * dt));
  }
  // lean into turns, but only about half of what the physics would ask for: it reads better
  const targetLean = r.air ? 0 : clamp(0.5 * Math.atan((r.v * r.yawRate) / TUNE.G), -0.42, 0.42);
  lean += (targetLean - lean) * Math.min(1, 7 * dt);
  compress = Math.max(0, compress - 2.4 * dt);
  airPose += ((r.air ? 1 : 0) - airPose) * Math.min(1, 6 * dt);
  const tuck = clamp((r.v - 12) / 10, 0, 1) * 0.22;
  skier.pose({ crouch: clamp(0.18 + tuck + compress * 0.8 + r.brake * 0.25 + airPose * 0.2, 0, 1), lean, skid: r.brake, air: airPose, t: clock });
}

// ---- camera ----
const camPos = new THREE.Vector3(0, 4, 8), camLook = new THREE.Vector3();
const want = new THREE.Vector3(), look = new THREE.Vector3();
function moveCamera(dt: number) {
  const heading = r.air ? Math.atan2(r.vx, -r.vz) : r.yaw;
  const fx = Math.sin(heading * 0.55), fz = -Math.cos(heading * 0.55);
  const gy = hill.height(r.x, r.z);
  const y = Math.max(r.y, gy);
  const dist = 7 + clamp(r.v / 25, 0, 1) * 1.5;
  want.set(r.x - fx * dist, y + 3.3 + (r.air ? 0.6 : 0), r.z - fz * dist);
  const minY = hill.height(want.x, want.z) + 1.3;
  if (want.y < minY) want.y = minY;
  camPos.lerp(want, Math.min(1, 5 * dt));
  look.set(r.x + fx * 6, y + 0.4, r.z + fz * 6);
  camLook.lerp(look, Math.min(1, 9 * dt));
  camera.position.copy(camPos);
  if (shake > 0.001) {
    const s = shake * shake * 0.35;
    camera.position.x += Math.sin(clock * 61) * s;
    camera.position.y += Math.sin(clock * 47 + 1) * s;
    shake = Math.max(0, shake - 3.5 * dt);
  }
  camera.lookAt(camLook);
  const fov = baseFov + clamp((r.v - 8) * 0.55, 0, 12);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, 3 * dt); camera.updateProjectionMatrix(); }
  sky.position.copy(camera.position);
  mountains.position.set(camera.position.x * 0.9, camera.position.y, camera.position.z);
  sun.position.set(r.x + SUN_DIR.x * 40, r.y + SUN_DIR.y * 40, r.z + SUN_DIR.z * 40);
  sun.target.position.set(r.x, r.y, r.z);
}

// ---- loop ----
const STEP = 1 / 120;
let last = performance.now(), acc = 0;
function frame(now: number) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  clock += dt;
  if (playing) {
    input.read(inp);
    acc += dt;
    while (acc >= STEP) {
      const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
      const ge = noGrindEvents();
      if (js.grind) stepGrind(r, inp, js, STEP, ev, ge);
      else if (mode === 'freestyle') {
        // the park: ramps in front of the rails and boxes, lock on when crossing a top, bump off the sides
        stepRider(r, inp, park, STEP, ev);
        collide(r, POSTS, ev);
        if (!tryMount(r, inp, js, ge)) bumpJibs(r, js, ev);
      } else stepRider(r, inp, hill, STEP, ev);
      tickJibs(js, STEP);
      if (inp.jump) { inp.jump = false; input.consumeJump(); }
      onEvents(ev);
      onGrind(ge);
      acc -= STEP;
    }
    snowFx(dt);
    grindDust(spray, r, js, dt);
    grindHud.balance(js);
    course(dt);
    $('speed').textContent = String(Math.round(r.v * 3.6));
    // stopped at the very bottom without crossing the finish (it can't really happen, but never get stuck)
    if (!finished && -r.z > HILL_L - 30 && r.v < 1.5 && !r.air) finish();
  } else {
    // the title screen: the camera drifts down the hill
    r.v = 9; r.yaw = Math.sin(clock * 0.5) * 0.3;
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, { steer: 0, brake: 0, jump: false }, hill, dt, ev);
    if (-r.z > 110) r = newRider(hill);
    if (mode === 'freestyle') tokens.update(dt, clock, 1e6, 0, 1e6);
  }
  gates.update(dt);
  lift.update(clock);
  spray.update(dt, mode === 'freestyle' ? park : hill);
  placeSkier(dt);
  moveCamera(dt);
  tracks.flush(renderer);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
setMode('freestyle');
$('loading').hidden = true;
$('start').hidden = false;
const q = new URLSearchParams(location.search);
if (q.has('play')) start('freestyle');
if (q.has('slalom')) start('slalom');
requestAnimationFrame(frame);
