// Step 1: the riding feel. A test hill at sunset, the skier, the chase camera, and the snow:
// tracks that stay behind, spray off the skis, a burst and a dent when you land.
import * as THREE from 'three';
import './style.css';
import { hill, HILL_L } from './terrain';
import { newRider, stepRider, TUNE, type RiderInput, type StepEvents } from './rider';
import { Tracks } from './tracks';
import { snowMaterial } from './snow';
import { Spray } from './spray';
import { Skier } from './skier';
import { Input } from './input';
import { HORIZON, SUN_DIR, buildKickers, buildLights, buildMountains, buildSky, buildSnow, buildTrees } from './world';

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + (b - a) * Math.random();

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
const snow = snowMaterial(tracks);
scene.add(buildSnow(snow), buildKickers(snow), buildTrees());
const mountains = buildMountains();
scene.add(mountains);
const spray = new Spray(pixelRatio);
scene.add(spray.points);
const skier = new Skier();
scene.add(skier.root);

// ---- state ----
const input = new Input(canvas);
const inp: RiderInput = { steer: 0, brake: 0, jump: false };
let r = newRider(hill);
let playing = false;
let compress = 0, lean = 0, shake = 0, airPose = 0, clock = 0;
const lastSki = [{ x: 0, s: 0, ok: false }, { x: 0, s: 0, ok: false }];
const upQ = new THREE.Quaternion();
const basis = new THREE.Matrix4();
const vN = new THREE.Vector3(), vF = new THREE.Vector3(), vR = new THREE.Vector3(), vB = new THREE.Vector3();

function start() {
  r = newRider(hill);
  tracks.reset(); spray.clear();
  compress = 0; lean = 0; shake = 0; airPose = 0;
  for (const l of lastSki) l.ok = false;
  camPos.set(0, r.y + 4, 8); camLook.set(0, r.y, -6);
  playing = true; input.enabled = true;
  $('start').hidden = true; $('end').hidden = true; $('hud').hidden = false;
  const hint = $('hint');
  hint.hidden = false; hint.style.opacity = '1';
  setTimeout(() => { hint.style.opacity = '0'; }, 6000);
}
$('go').addEventListener('click', start);
$('again').addEventListener('click', start);
$('restart').addEventListener('click', start);

const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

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
}

function snowFx(dt: number) {
  if (r.air || !playing) return;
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

// ---- skier on screen ----
function placeSkier(dt: number) {
  skier.root.position.set(r.x, r.y, r.z);
  if (!r.air) {
    const n = hill.normal(r.x, r.z);
    vN.set(n[0], n[1], n[2]);
    vF.set(Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    vF.addScaledVector(vN, -vF.dot(vN)).normalize();
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 16 * dt));
  }
  const targetLean = r.air ? 0 : clamp(Math.atan((r.v * r.yawRate) / TUNE.G), -0.75, 0.75);
  lean += (targetLean - lean) * Math.min(1, 8 * dt);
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
let last = performance.now(), acc = 0, endShown = false;
function frame(now: number) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  clock += dt;
  if (playing) {
    input.read(inp);
    acc += dt;
    while (acc >= STEP) {
      const ev: StepEvents = { takeoff: false, land: 0 };
      stepRider(r, inp, hill, STEP, ev);
      if (inp.jump) { inp.jump = false; input.consumeJump(); }
      onEvents(ev);
      acc -= STEP;
    }
    snowFx(dt);
    $('speed').textContent = String(Math.round(r.v * 3.6));
    const atEnd = -r.z > HILL_L - 30 && r.v < 1.5 && !r.air;
    if (atEnd && !endShown) { endShown = true; $('end').hidden = false; }
    if (!atEnd) endShown = false;
  } else {
    // the title screen: the camera drifts down the hill
    r.v = 9; r.yaw = Math.sin(clock * 0.5) * 0.3;
    const ev: StepEvents = { takeoff: false, land: 0 };
    stepRider(r, { steer: 0, brake: 0, jump: false }, hill, dt, ev);
    if (-r.z > 110) r = newRider(hill);
  }
  spray.update(dt, hill);
  placeSkier(dt);
  moveCamera(dt);
  tracks.flush(renderer);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
$('loading').hidden = true;
$('start').hidden = false;
if (new URLSearchParams(location.search).has('play')) start();
requestAnimationFrame(frame);
