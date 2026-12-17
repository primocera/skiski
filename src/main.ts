// The game: a whole mountain at sunset, the skier, the chase camera, and the snow (tracks that stay
// behind, spray off the skis, a burst and a dent when you land). Two modes: freestyle (ride anywhere:
// the park, the halfpipe, the forests, the back side, the town; drop in at points round the mountain;
// walk on foot; rewind a few seconds) and slalom (gates against the clock, top to town).
import * as THREE from 'three';
import './style.css';
import { DROPS, FINISH_S, HILL_L, START_S, TOWN_S0, baseHeight, features, hill, pipeAmt, PIPE, PIPE_HALF } from './terrain';
import { PostGrid, collide, collideBlocks, deepSnow, newRider, pipeLaunch, pitchBehind, stepRider, stepWalk, wrap, TUNE, type Post, type Rider, type RiderInput, type StepEvents } from './rider';
import { FOREST, GATES, HOMES, HOME_MAP, LIFT_BASE, LIFT_TOP, LIFT_X, OBSTACLES, RENT, WILD_SOLID, seeded } from './course';
import { buildWild } from './wildview';
import { TILE_COUNT, Tracks } from './tracks';
import { snowMaterial } from './snow';
import { Spray } from './spray';
import { Skier } from './skier';
import { Input } from './input';
import { TRICK, crashProgress, describe, landingOdds, newTricks, pipeLanding, stepTricks, trickPose, trickRiderInput, type Grab, type TrickEvents, type TrickInput, type Tricks } from './tricks';
import { Score, type ComboTrick } from './score';
import { Rewind, blendRider, blendTricks, copyTricks } from './rewind';
import { MountainMap, type Place } from './mountainmap';
import { Gates, Tokens } from './props';
import { Gondola } from './gondola';
import { Herd, type You } from './animals';
import { AnimalView } from './animalview';
import { wildLand } from './land';
import { SEED } from './seed';
import { CABIN, LIFT_R, liftTowers, type At, type Station } from './liftline';
import { HORIZON, LIP, SUN_DIR, buildArches, buildForest, buildKickers, buildLights, buildMountains, buildObstacles, buildPipe, buildSky, buildSnow, buildFarSnow } from './world';
import { TOWN_TREES, Town, townColliders, townPools } from './town';
import { Village } from './village';
import { VILLAGE, homePools, villageColliders, villagePools } from './villagemap';
import { homeSnow } from './homeview';
import { Trail, trailColliders, trailPools } from './trail';
import { Mats } from './chalet';
import { lampSpots, bakeGlow, glow, lampPools } from './night';
import { Atmosphere } from './atmosphere';
import { Picker } from './picker';
import { addFlakes, lifetime, newlyUnlocked, rent, rentPrice, wallet } from './gear';
import { stepSled } from './sled';
import { buildSled } from './sledview';
import { LINES, bumpJibs, grindPoints, newJibState, noGrindEvents, park, pointAt, slalomHill, stepGrind, tickJibs, tryMount, type GrindEvents } from './rails';
import { buildJibs } from './jibs';
import { GrindHud, grindBurst, grindDust } from './grindview';
import { Perf, QUALITY, fogCut, startPixelRatio } from './perf';

type Mode = 'freestyle' | 'slalom';

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + (b - a) * Math.random();
const MISS_PENALTY = 3;

// ---- renderer and scene ----
const canvas = $('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: QUALITY !== 'low', powerPreference: 'high-performance' });
const pixelRatio = startPixelRatio();
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap; // (made soft with a few reads, see perf.ts)
const scene = new THREE.Scene();
const perf = new Perf(renderer, scene);
scene.fog = new THREE.Fog(HORIZON, 70, 320);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 700);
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
scene.add(buildSnow(snow), kickers, obstacles, jibs, buildForest(), buildArches(), buildPipe(), buildWild());
// the old village at the top, lights here and there through the forest, the town at the bottom
const mats = new Mats(pixelRatio);
const village = new Village(mats), trail = new Trail(mats), town = new Town(mats);
scene.add(homeSnow(HOMES, snow)); // the snow on all the roofs, and the drifts up to them
scene.add(village.group, trail.group, trail.ahead, town.group);
// the light all of that throws on the snow
bakeGlow([...lampPools(), ...villagePools(), ...trailPools(), ...townPools(), ...homePools(HOMES)]);
const tokens = new Tokens();
const gates = new Gates();
const lift = new Gondola(mats);
scene.add(tokens.mesh, gates.group, lift.group);
const sled = buildSled(mats); // the ski jet you can rent in town
scene.add(sled);
const mountains = buildMountains();
const farSnow = buildFarSnow(fogCut);
scene.add(mountains, farSnow);
perf.setup(sun, [village.group, trail.group, town.group]);
const spray = new Spray(pixelRatio);
scene.add(spray.points);
const skier = new Skier();
scene.add(skier.root);
// weather, night and neon skis
const atmos = new Atmosphere({ scene, sky, sun, mountains, skier, spray, tokens: tokens.mesh, lip: LIP, pixelRatio });
const picker = new Picker($('gear'), (s) => atmos.setSkis(s));
let flakesAtStart = lifetime(localStorage);

// solid things: the park's trees and rocks (freestyle only), and everywhere the forest, the lift towers, the lamp posts, both villages and the cabins
const post = (x: number, s: number, r: number, h: number): Post => ({ x, z: -s, r, top: baseHeight(x, -s) + h });
const parkPosts = new PostGrid(OBSTACLES.map((o) => post(o.x, o.s, o.r, o.h)));
const townSolid = townColliders(), villageSolid = villageColliders(), trailSolid = trailColliders();
const wildPosts = new PostGrid([
  ...FOREST.map((o) => post(o.x, o.s, o.r, o.h)),
  ...liftTowers().map((s) => post(LIFT_X, s, 0.45, 9)),
  ...lampSpots().map((l) => post(l.x, l.s, 0.15, 6)),
  ...townSolid.posts, ...villageSolid.posts, ...trailSolid.posts,
  ...WILD_SOLID.map((o) => post(o.x, o.s, o.r, o.h)),
]);
function bump(r0: Rider, ev: StepEvents) {
  collide(r0, wildPosts.near(r0.x, r0.z), ev);
  if (mode === 'freestyle') collide(r0, parkPosts.near(r0.x, r0.z), ev);
  HOME_MAP.collide(r0, ev);
  const s = -r0.z;
  collideBlocks(r0, s > TOWN_S0 - 10 ? townSolid.blocks : s < VILLAGE.s1 + 12 ? villageSolid.blocks : trailSolid.blocks, ev);
}

// the animals: they keep clear of everything solid, and of you
const herd = new Herd(wildLand([wildPosts, parkPosts], [...townSolid.blocks, ...villageSolid.blocks]), seeded(SEED * 101 + 7), TOWN_TREES);
const animals = new AnimalView((x, z) => park.height(x, z));
scene.add(animals.group);
const you: You = { x: 0, s: 0, v: 0, loud: 1 };

// ---- state ----
const input = new Input(canvas);
const inp: RiderInput = { steer: 0, brake: 0, jump: false };
const raw: RiderInput = { steer: 0, brake: 0, jump: false }; // as read, before the tricks change it
const tin: TrickInput = { x: 0, y: 0, grab: false, grabDir: 'mute', pivot: false };
let tricks = newTricks();
const score = new Score();
let mode: Mode = 'freestyle';
let r = newRider(hill);
const js = newJibState();
const grindHud = new GrindHud();
let playing = false;
let onFoot = false, pipeAir = false, walkPhase = 0, camHeading = 0;
let compress = 0, lean = 0, shake = 0, airPose = 0, clock = 0;
let runTime = 0, timing = false, finished = false, finishedAt = 0, missed = 0, nextGate = 0, lastS = 0, lastX = 0;
const lastSki = [{ x: 0, s: 0, ok: false }, { x: 0, s: 0, ok: false }];
const upQ = new THREE.Quaternion();
const basis = new THREE.Matrix4();
const vN = new THREE.Vector3(), vF = new THREE.Vector3(), vR = new THREE.Vector3(), vB = new THREE.Vector3();
// a pipe air: the wall's normal at the coping, straight up the wall, down the pipe, and how far off straight up you left
const pipeN = new THREE.Vector3(), pipeA = new THREE.Vector3(), pipeD = new THREE.Vector3();
let pipeTilt = 0, pipeVy = 1;
function startPipeAir(vx: number, vy: number, vz: number) {
  const w = Math.sign(r.x - PIPE.x) || 1, x = PIPE.x + w * (PIPE_HALF - 0.4);
  const n = hill.normal(x, r.z);
  pipeN.set(n[0], n[1], n[2]);
  pipeD.set(0, hill.height(x, r.z - 1) - hill.height(x, r.z), -1);
  pipeD.addScaledVector(pipeN, -pipeD.dot(pipeN)).normalize();
  pipeA.crossVectors(pipeD, pipeN).normalize();
  if (pipeA.y < 0) pipeA.negate();
  pipeTilt = Math.atan2(vx * pipeD.x + vy * pipeD.y + vz * pipeD.z, Math.abs(vx * pipeA.x + vy * pipeA.y + vz * pipeA.z));
  pipeVy = Math.max(1, r.vy);
}

function setMode(m: Mode) {
  mode = m;
  const free = m === 'freestyle';
  features.kickers = free;
  kickers.visible = obstacles.visible = tokens.mesh.visible = jibs.visible = free;
  gates.group.visible = !free;
  $('count-label').textContent = free ? 'flakes' : 'missed';
  $('score-box').hidden = !free;
  $('drop').hidden = !free;
  $('rewind').hidden = !free;
  sled.visible = free;
}

const fmt = (t: number) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return (m ? `${m}:${s < 10 ? '0' : ''}` : '') + s.toFixed(2);
};
const bestKey = () => `kicker-run-best-${mode}`;
const bestScoreKey = () => `kicker-run-best-score-${mode}`;

function start(m: Mode = mode) {
  setMode(m);
  atmos.startRun();
  flakesAtStart = lifetime(localStorage);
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
  liftOff();
  tracks.reset(); spray.clear(); tokens.reset(); gates.reset();
  sledReturn();
  setFoot(false, false); pipeAir = false; camHeading = r.yaw;
  rewindClear();
  js.grind = null; js.cool = 0; grindHud.hide();
  compress = 0; lean = 0; shake = 0; airPose = 0;
  tricks = newTricks(); score.reset(); popUntil = 0; $('trick').hidden = true; $('score').textContent = '0';
  runTime = 0; timing = false; finished = false; missed = 0; nextGate = 0; lastS = -r.z; lastX = r.x;
  for (const l of lastSki) l.ok = false;
  camPos.set(r.x, r.y + 4, r.z + 7); camLook.set(r.x, r.y, r.z - 6);
  playing = true; input.enabled = true; input.release();
  $('start').hidden = true; $('end').hidden = true; $('hud').hidden = false;
  $('count').textContent = mode === 'freestyle' ? `0/${tokens.total}` : '0';
  $('time').textContent = '0.00';
  const hint = $('hint');
  hint.textContent = mode === 'freestyle'
    ? 'Drag to carve. Hold still and let go to jump. In the air drag to spin, touch to grab. Ride anywhere.'
    : 'Pass between every pair of poles. A missed gate adds 3 seconds.';
  hint.hidden = false; hint.style.opacity = '1';
  setTimeout(() => { hint.style.opacity = '0'; }, 6000);
}
$('go-free').addEventListener('click', () => start('freestyle'));
$('go-slalom').addEventListener('click', () => start('slalom'));
// Skis and Controls on the start menu: one open at a time
const more = Array.from(document.querySelectorAll<HTMLButtonElement>('.more button'));
for (const b of more) b.addEventListener('click', () => {
  for (const o of more) {
    const open = o === b && $(o.dataset.open!).hidden;
    $(o.dataset.open!).hidden = !open;
    o.setAttribute('aria-expanded', String(open));
  }
});
$('again').addEventListener('click', () => start());
$('menu').addEventListener('click', () => { rewindClear(); liftOff(); atmos.menu(); picker.refresh(); playing = false; input.enabled = false; $('end').hidden = true; $('hud').hidden = true; $('start').hidden = false; r = newRider(hill); js.grind = null; grindHud.hide(); });
$('restart').addEventListener('click', () => start());

// ---- dropping in round the mountain, and getting off your skis ----
function dropAt(d: Place) {
  if (sledOn) sledStop();
  liftOff();
  putDown(d.x, d.s, d.yaw, 2);
  camHeading = d.yaw;
  // the camera comes down to you from high behind
  camPos.set(r.x - Math.sin(d.yaw) * 22, r.y + 26, r.z + Math.cos(d.yaw) * 22);
  camLook.set(r.x, r.y, r.z);
  mapClosed();
}
/** On your skis on the snow there, everything before it forgotten. */
function putDown(x: number, s: number, yaw: number, v: number) {
  r = newRider(hill, x, -s);
  r.yaw = yaw; r.v = v;
  js.grind = null; grindHud.hide();
  setFoot(false, false); pipeAir = false; rewindClear();
  tricks = newTricks(); compress = 0; lean = 0; airPose = 0;
  for (const l of lastSki) l.ok = false;
  // the timed run only counts from the start gate
  timing = false; finished = false; runTime = 0; lastS = -r.z; lastX = r.x;
}
function mapClosed() { document.body.classList.remove('mapping'); input.enabled = true; input.release(); acc = 0; }
/** Nothing solid, no house or drift, and no ramp within a couple of metres. */
function openSnow(x: number, s: number): boolean {
  if (Math.abs(park.height(x, -s) - baseHeight(x, -s)) > 0.15) return false;
  for (const [i, j] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [0, 5], [0, -5]]) {
    const t = newRider(slalomHill, x + i, -(s + j)), ev: StepEvents = { takeoff: false, land: 0, hit: 0 }, x0 = t.x, z0 = t.z;
    bump(t, ev);
    if (ev.hit || t.x !== x0 || t.z !== z0) return false;
  }
  return true;
}
/** The open snow nearest a spot tapped on the map. */
function openSpot(x: number, s: number): { x: number; s: number } {
  for (let k = 0; k < 160; k++) {
    const q = Math.sqrt(k) * 2.2, a = k * 2.4, px = x + Math.cos(a) * q, ps = s + Math.sin(a) * q;
    if (openSnow(px, ps)) return { x: px, s: ps };
  }
  return DROPS[0];
}
const map = new MountainMap($('drops'), renderer, scene, {
  sun, hemi: scene.children.find((o): o is THREE.HemisphereLight => o instanceof THREE.HemisphereLight)!, fog: scene.fog as THREE.Fog,
  atmos, sky, mountains, free: openSpot, onDrop: dropAt, onClose: mapClosed,
});
$('drop').addEventListener('click', () => {
  if (!playing || rw) return;
  input.enabled = false; input.release();
  document.body.classList.add('mapping');
  map.open({ x: r.x, s: -r.z });
});
function setFoot(on: boolean, stop = true) {
  onFoot = on;
  if (stop) { r.v = 0; r.yawRate = 0; r.brake = 0; }
  tricks.press = 0; tricks.wind = 0;
  footSwap = 0;
  $('walk').textContent = on ? 'Ski' : 'Walk';
  $('walk').classList.toggle('on', on);
}
// Getting off and on the skis is a short moment, not a pop: skid to a stop and bend down, the skis
// come off onto your back (or click on under your boots with a stomp), then you stand up.
const SWAP = 0.5;
// ---- the ski jet: rent it in town (the first ride is free), get off anywhere and it waits for you there ----
let sledOn = false, rented = false, sledTurn = 0;
const sledAt = { x: 0, z: 0, yaw: 0 };
function sledPark(x: number, z: number, yaw: number) {
  Object.assign(sledAt, { x, z, yaw });
  const g = mode === 'freestyle' ? park : slalomHill, n = g.normal(x, z);
  vN.set(n[0], n[1], n[2]); vF.set(Math.sin(yaw), 0, -Math.cos(yaw)).addScaledVector(vN, -(Math.sin(yaw) * n[0] - Math.cos(yaw) * n[2])).normalize();
  vR.crossVectors(vF, vN); vB.copy(vF).negate();
  sled.quaternion.setFromRotationMatrix(basis.makeBasis(vR, vN, vB));
  sled.position.set(x, g.height(x, z), z);
  glow.beamAmt.value = 0;
}
/** Back outside the hut, for rent again. */
function sledReturn() { sledOn = rented = false; document.body.classList.remove('sledding'); sledPark(RENT.x, -RENT.s, RENT.yaw); }
/** Off it: it stays where it is. */
function sledStop() { sledOn = false; document.body.classList.remove('sledding'); sledPark(r.x, r.z, r.yaw); rewindClear(); }
function sledStart() {
  if (!rented) { if (!rent(localStorage)) return; rented = true; }
  sledOn = true; sledTurn = 0;
  js.grind = null; grindHud.hide();
  setFoot(false); pipeAir = false; tricks = newTricks(); rewindClear();
  timing = false; // the clock is for skiers
  Object.assign(r, newRider(park, sledAt.x, sledAt.z), { yaw: sledAt.yaw, v: 0 });
  $('walk').textContent = 'Get off';
  document.body.classList.add('sledding');
  $('ride').hidden = true;
  input.release();
  flashHint('Hold for gas. Drag to steer. Pull down to brake and back up.', 5000);
  buzz(20);
}
$('ride').addEventListener('click', () => {
  if (!playing || rw || sledOn || aboard || r.air || js.grind || footSwap > 0 || tricks.crash > 0) return;
  if (rideWhat === 'sled') sledStart(); else if (rideWhat) calling = rideWhat;
});
/** The button when you are next to something to ride: the ski jet (with the price in town), or the gondola. */
let rideText = '', rideWhat: 'sled' | Station | null = null;
function rideButton() {
  const d = Math.hypot(r.x - sledAt.x, r.z - sledAt.z), can = mode === 'freestyle' && !sledOn && !aboard && !rw;
  rideWhat = !can ? null : d < (rented ? 5 : RENT.reach) ? 'sled' : stationAt(BOARD_REACH);
  const el = $('ride') as HTMLButtonElement;
  el.hidden = !rideWhat;
  if (!rideWhat) return;
  if (rideWhat !== 'sled') {
    const text = calling ? 'Your cabin is coming' : rideWhat === 'base' ? 'Ride up<small>Gondola</small>' : 'Ride down<small>Gondola</small>';
    if (text !== rideText) { el.innerHTML = rideText = text; el.disabled = !!calling; }
    return;
  }
  const price = rentPrice(localStorage), have = wallet(localStorage), short = !rented && have < price;
  const text = rented ? 'Get on' : `Rent ski jet<small>${price ? (short ? `${price} flakes · you have ${have}` : `${price} of your ${have} flakes`) : 'First ride free'}</small>`;
  if (text !== rideText) { el.innerHTML = rideText = text; el.disabled = short; }
}
// ---- the gondola: up from the town to the old village, or back down; get off at the other end or jump out on the way ----
const BOARD_REACH = 10, DOCK_REACH = 45, HOP = 0.5;
let calling: Station | null = null;
let aboard: { cabin: number; hop: number; x: number; y: number; z: number; yaw: number } | null = null;
let rideHeading = 0, lookOut = 0;
const cab: At = { x: 0, y: 0, z: 0, yaw: 0 }, was = new THREE.Vector3();
/** The station you are within `reach` metres of, if any. */
function stationAt(reach: number): Station | null {
  const at = (s: number) => Math.hypot(r.x - (LIFT_X + LIFT_R), r.z + s) < reach;
  return at(LIFT_BASE.s) ? 'base' : at(LIFT_TOP.s) ? 'top' : null;
}
/** Out of it, for whatever comes next. */
function liftOff() { aboard = null; calling = null; lift.drive.ride = null; document.body.classList.remove('cabin'); }
/** A cabin is waiting and you asked for it: hop in. */
function liftBoard(st: Station) {
  aboard = { cabin: lift.drive.board(st), hop: HOP, x: r.x, y: r.y, z: r.z, yaw: r.yaw };
  calling = null;
  js.grind = null; grindHud.hide();
  setFoot(false); pipeAir = false; tricks = newTricks(); rewindClear();
  timing = false; // the clock is for skiers
  // you look back down over the valley to begin with; on the way down that is where you are going
  rideHeading = st === 'base' ? 0.3 : -0.15; lookOut = 0;
  $('walk').textContent = 'Jump out';
  document.body.classList.add('cabin');
  input.release();
  flashHint('Hold to go faster. Drag to look around.', 4500);
  buzz(15);
}
/** At the other end: off onto the snow by the lane, facing along it. */
function liftArrive(st: Station) {
  liftOff();
  const at = openSpot(-43.5, st === 'top' ? LIFT_TOP.s : LIFT_BASE.s);
  putDown(at.x, at.s, st === 'top' ? 1.2 : Math.PI / 2, 4);
  buzz(15);
}
/** Out of the door on the way: a drop onto the snow under the line, clear of the towers. */
function liftJump() {
  const { x, y, z } = r, s = -z;
  if (aboard!.hop > 0) return;
  if (Math.abs(s - LIFT_BASE.s) < 12) { liftArrive('base'); return; }
  if (Math.abs(s - LIFT_TOP.s) < 12) { liftArrive('top'); return; }
  liftOff();
  putDown(x, s, 0.2, 5);
  Object.assign(r, { y: Math.max(y, r.y + 0.3), air: true, airTime: 0, vx: 1, vy: 2, vz: -5 });
  tricks = newTricks();
  lastS = s; lastX = x;
  buzz(20);
}
/** Each frame: the line runs, and you with it. */
function liftStep(dt: number) {
  const near = playing && mode === 'freestyle' && !sledOn && !aboard ? stationAt(DOCK_REACH) : null;
  if (calling && stationAt(BOARD_REACH + 4) !== calling) calling = null;
  if (aboard && aboard.hop > 0) aboard.hop = Math.max(0, aboard.hop - dt);
  const going = !aboard || aboard.hop <= 0, to = lift.drive.ride?.to;
  const there = going && lift.drive.step(dt, near, !!calling, !!aboard && input.held);
  if (calling && !r.air && !js.grind && footSwap <= 0 && tricks.crash <= 0 && lift.drive.wait(calling) === 0) liftBoard(calling);
  if (!aboard) return;
  was.set(r.x, r.y, r.z);
  lift.drive.at(aboard.cabin, cab);
  const k = 1 - aboard.hop / HOP, e = k * k * (3 - 2 * k), fy = cab.y - CABIN.floor + 0.04;
  r.x = aboard.x + (cab.x - aboard.x) * e; r.z = aboard.z + (cab.z - aboard.z) * e;
  r.y = aboard.y + (fy - aboard.y) * e + Math.sin(Math.PI * k) * 0.5;
  r.yaw = wrap(aboard.yaw + wrap(cab.yaw - aboard.yaw) * e);
  r.v = lift.drive.speed; r.yawRate = 0; r.air = false;
  rideHeading = wrap(rideHeading + raw.steer * 1.6 * dt);
  // the camera goes along with the cabin
  if (aboard.hop <= 0) { was.set(r.x - was.x, r.y - was.y, r.z - was.z); camPos.add(was); camLook.add(was); }
  if (there && to) liftArrive(to);
}
/** One step of driving. Solid things are felt at the nose as well as under you. */
function sledStep(ev: StepEvents) {
  const gas = input.held && raw.brake < 0.1 ? 1 : 0;
  stepSled(r, { gas, brake: raw.brake, steer: raw.steer }, park, STEP, ev);
  const fx = Math.sin(r.yaw) * 0.9, fz = -Math.cos(r.yaw) * 0.9;
  r.x += fx; r.z += fz;
  bump(r, ev); bumpJibs(r, js, ev);
  r.x -= fx; r.z -= fz;
  bump(r, ev);
  if (!r.air) r.y = park.height(r.x, r.z);
}
/** Snow off the belt, and the trail it leaves: the belt in the middle, a ski each side. */
const sledWas = { x: 0, s: 0, ok: false };
function sledFx(dt: number) {
  const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw), rx = Math.cos(r.yaw), rz = Math.sin(r.yaw);
  if (r.air) { sledWas.ok = false; return; }
  const x = r.x - fx * 0.6, s = -(r.z - fz * 0.6);
  if (!sledWas.ok) Object.assign(sledWas, { x, s, ok: true });
  else if (Math.hypot(x - sledWas.x, s - sledWas.s) > 0.25) {
    tracks.strip(sledWas.x, sledWas.s, x, s, 0.62, 0.14, 0.06);
    for (const sd of [-0.5, 0.5]) tracks.strip(sledWas.x + rx * sd, sledWas.s - rz * sd, x + rx * sd, s - rz * sd, 0.2, 0.12, 0.05);
    Object.assign(sledWas, { x, s });
  }
  let n = ((input.held && raw.brake < 0.1 ? 60 : 0) + Math.abs(r.v) * 4 + Math.abs(r.yawRate) * Math.abs(r.v) * 5) * dt;
  while (n > 0) {
    if (n < 1 && Math.random() > n) break;
    n--;
    const out = rand(-0.8, 0.8) - Math.sign(r.yawRate) * Math.abs(r.yawRate) * rand(0, 3);
    spray.emit(r.x - fx * 1.3 + rx * rand(-0.25, 0.25), r.y + 0.12, r.z - fz * 1.3 + rz * rand(-0.25, 0.25),
      -fx * rand(1, 4) + fx * r.v * 0.35 + rx * out, rand(0.8, 2.8), -fz * rand(1, 4) + fz * r.v * 0.35 + rz * out, rand(0.05, 0.14), rand(0.5, 1));
  }
}
let footSwap = 0, footTo = false;
$('walk').addEventListener('click', () => {
  if (sledOn && !rw && !r.air && Math.abs(r.v) < 6) {
    // step off to its left, or to its right if something stands there
    const { x, z, yaw } = r;
    sledStop();
    const side = openSnow(x - Math.cos(yaw) * 1.3, -(z - Math.sin(yaw) * 1.3)) ? -1.3 : 1.3;
    r.x = x + Math.cos(yaw) * side; r.z = z + Math.sin(yaw) * side; r.y = park.height(r.x, r.z);
    setFoot(true);
    return;
  }
  if (aboard && playing) { liftJump(); return; }
  if (!playing || sledOn || rw || r.air || js.grind || tricks.crash > 0 || footSwap > 0) return;
  footTo = !onFoot; footSwap = SWAP;
  $('walk').textContent = footTo ? 'Ski' : 'Walk';
  $('walk').classList.toggle('on', footTo);
});
/** Halfway through the swap: the skis come off, or click on. */
function clickSkis(toFoot: boolean) {
  setFoot(toFoot);
  if (!toFoot) compress = 0.75; // the stomp into the bindings
  buzz(toFoot ? 10 : 22);
  for (let k = 0; k < 26; k++) {
    const a = rand(0, Math.PI * 2), sp = rand(0.4, 1.4);
    spray.emit(r.x + Math.cos(a) * 0.3, r.y + 0.05, r.z + Math.sin(a) * 0.3, Math.cos(a) * sp, rand(0.4, 1.4), Math.sin(a) * sp, rand(0.04, 0.09), rand(0.4, 0.8));
  }
}
function swapStep(ev: StepEvents) {
  const before = footSwap;
  footSwap = Math.max(0, footSwap - STEP);
  if (before > SWAP / 2 && footSwap <= SWAP / 2) clickSkis(footTo);
  if (onFoot) stepWalk(r, 0, 0, false, mode === 'freestyle' ? park : slalomHill, STEP, ev);
  else {
    stepRider(r, { steer: 0, brake: 1, jump: false }, mode === 'freestyle' ? park : slalomHill, STEP, ev);
    r.v *= Math.exp(-6 * STEP);
  }
  bump(r, ev);
}
/** 0..1, how far down you bend in the swap (deepest when the skis come off or go on). */
const swapBend = () => (footSwap > 0 ? Math.sin(Math.PI * (1 - footSwap / SWAP)) : 0);

// ---- rewind: a snapshot every 0.1 s for the last 10 s; tap the button to go back 3 s, hold it to keep going ----
interface Snap {
  r: Rider; t: Tricks; foot: boolean; pipeAir: boolean;
  total: number; chain: ComboTrick[]; chainPoints: number; combo: number;
  runTime: number; timing: boolean; lastS: number; lastX: number;
}
const rewind = new Rewind<Snap>(10, 0.1);
const REWIND_RATE = 3, REWIND_TAP = 3;
let rideTime = 0;
let rw: { head: number; from: number; held: boolean } | null = null;
const snapshot = (): Snap => ({
  r: { ...r }, t: copyTricks(tricks), foot: onFoot, pipeAir,
  total: score.total, chain: score.chain.slice(), chainPoints: score.chainPoints, combo: score.timer,
  runTime, timing, lastS, lastX,
});
function rewindClear() { rewind.clear(); rideTime = 0; if (rw) { rw = null; document.body.classList.remove('rewinding'); } }
function rewindStart() {
  if (!playing || mode !== 'freestyle' || sledOn || aboard || rw || rewind.size < 2 || map.active) return;
  rw = { head: rideTime, from: rideTime, held: true };
  input.enabled = false; input.release();
  footSwap = 0; js.grind = null; grindHud.hide();
  $('trick').hidden = true; popKey = '';
  document.body.classList.add('rewinding');
  buzz(8);
}
function rewindRelease() { if (rw) rw.held = false; }
/** Run back through the snapshots, drawing the rider where it was. */
function rewindStep(dt: number) {
  const w = rw!;
  w.head = Math.max(rewind.oldest, w.head - dt * REWIND_RATE);
  const at = rewind.at(w.head)!;
  blendRider(r, at.a.r, at.b.r, at.k);
  tricks = blendTricks(at.a.t, at.b.t, at.k);
  onFoot = (at.k < 0.5 ? at.a : at.b).foot;
  if (!w.held && (w.from - w.head >= REWIND_TAP || w.head <= rewind.oldest)) rewindEnd();
}
/** Carry on riding from the snapshot just before where the rewind stopped. */
function rewindEnd() {
  const w = rw!;
  rw = null;
  document.body.classList.remove('rewinding');
  const s = rewind.at(w.head)!.a;
  rewind.cut(w.head);
  rideTime = rewind.newest;
  Object.assign(r, s.r);
  tricks = copyTricks(s.t);
  setFoot(s.foot, false);
  pipeAir = s.pipeAir;
  score.total = s.total; score.chain = s.chain.slice(); score.chainPoints = s.chainPoints; score.timer = s.combo;
  $('score').textContent = pts(score.total);
  runTime = s.runTime; timing = s.timing; lastS = s.lastS; lastX = s.lastX;
  for (const l of lastSki) l.ok = false;
  shake = 0; acc = 0;
  input.enabled = true; input.release();
}
{
  const b = $('rewind');
  b.addEventListener('pointerdown', (e) => { try { b.setPointerCapture(e.pointerId); } catch { /* fine without */ } rewindStart(); });
  b.addEventListener('pointerup', rewindRelease);
  b.addEventListener('pointercancel', rewindRelease);
  addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !e.repeat) rewindStart(); });
  addEventListener('keyup', (e) => { if (e.code === 'KeyR') rewindRelease(); });
}

// a one-line tip the first time you are in the air (until you have grabbed once)
let grabTip = !!localStorage.getItem('kicker-run-grabbed');
let tipTimer = 0;
function flashHint(text: string, ms: number) {
  const hint = $('hint');
  hint.textContent = text; hint.hidden = false; hint.style.opacity = '1';
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { hint.style.opacity = '0'; }, ms);
}

function finish() {
  finished = true; timing = false; finishedAt = clock;
  if (mode === 'freestyle') {
    // freestyle never ends: keep the time and score, say so, and ride on
    if (score.chain.length) score.bank();
    const prev = Number(localStorage.getItem(bestKey()) || 0), best = !prev || runTime < prev;
    if (best) localStorage.setItem(bestKey(), String(runTime));
    const prevScore = Number(localStorage.getItem(bestScoreKey()) || 0);
    if (score.total > prevScore) localStorage.setItem(bestScoreKey(), String(score.total));
    const hint = $('hint');
    hint.textContent = `Top to town in ${fmt(runTime)}${best ? ' · new best!' : ` · best ${fmt(prev)}`} · ${tokens.count} flakes · ${pts(score.total)} points`;
    hint.hidden = false; hint.style.opacity = '1';
    setTimeout(() => { hint.style.opacity = '0'; }, 5000);
    return;
  }
  if (score.chain.length) score.bank();
  const total = runTime + (mode === 'slalom' ? missed * MISS_PENALTY : 0);
  const prev = Number(localStorage.getItem(bestKey()) || 0);
  const best = !prev || total < prev;
  if (best) localStorage.setItem(bestKey(), String(total));
  $('end-title').textContent = best ? 'New best!' : 'Finish';
  $('end-time').textContent = fmt(total);
  $('end-detail').textContent = `${missed ? `${missed} missed gate${missed > 1 ? 's' : ''} (+${missed * MISS_PENALTY} s)` : 'Every gate, clean'}${best ? '' : ` · best ${fmt(prev)}`}`;
  const fresh = newlyUnlocked(flakesAtStart, lifetime(localStorage));
  $('end-unlock').hidden = !fresh.length;
  $('end-unlock').textContent = `New skis unlocked! ${fresh.map((f) => f.name).join(', ')}`;
  $('end-score').hidden = true; // slalom tricks do not score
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
  if (js.grind && mode === 'freestyle') score.hold();
  if (ge.grindEnd) {
    grindHud.popup(ge);
    const g = ge.grindEnd;
    if (mode === 'freestyle' && g.exit !== 'fall' && g.metres > 1) score.addTrick(`${g.kind} ${Math.round(g.metres)} m`, grindPoints(g.metres, g.clean));
    if (ge.grindEnd.exit === 'fall') { shake = Math.max(shake, 0.35); buzz(40); }
  }
}

// ---- sliding over a house: it counts like a grind, by the metre ----
let roofM = 0;
function roofRide(dt: number) {
  if (!r.air && !onFoot && !sledOn && r.v > 1 && HOME_MAP.roofAt(r.x, r.y, r.z)) {
    roofM += r.v * dt;
    if (mode === 'freestyle') score.hold();
    return;
  }
  if (roofM > 3) {
    grindHud.show('Roof slide', roofM, 'Over the house');
    if (mode === 'freestyle') score.addTrick(`Roof ${Math.round(roofM)} m`, Math.round(60 + roofM * 14));
  }
  roofM = 0;
}

function snowFx(dt: number) {
  if (!playing) return;
  if (sledOn) { sledFx(dt); return; }
  if (r.air || js.grind) return;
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

// ---- tricks: the snow they throw, the popup and the score ----
const pts = (n: number) => Math.round(n).toLocaleString('en-US');
let popUntil = 0, popKey = '';
function popup(name: string, line: string, combo: string, kind: string, hold: number) {
  const key = name + line + combo + kind;
  popUntil = hold ? clock + hold : Infinity;
  if (key === popKey) return;
  popKey = key;
  const el = $('trick');
  el.hidden = false;
  el.className = kind;
  $('trick-name').textContent = name;
  $('trick-pts').textContent = line;
  $('trick-combo').textContent = combo;
}
const comboLine = () => (score.chain.length > 1 ? `x${score.multiplier} combo · ${pts(score.comboValue)}` : '');

function burst(n: number, up: number, out: number) {
  for (let k = 0; k < n; k++) {
    const a = rand(0, Math.PI * 2), sp = rand(1, out);
    spray.emit(r.x, r.y + rand(0.05, 0.6), r.z, Math.cos(a) * sp, rand(1, up), Math.sin(a) * sp, rand(0.05, 0.14), rand(0.5, 1.1));
  }
  for (let k = 0; k < n / 8; k++) {
    const a = rand(0, Math.PI * 2), sp = rand(0.5, 1.5);
    spray.emit(r.x + Math.cos(a) * 0.5, r.y + 0.3, r.z + Math.sin(a) * 0.5, Math.cos(a) * sp, rand(0.3, 1), Math.sin(a) * sp, rand(0.7, 1.1), rand(1.2, 2), 3, 1.5);
  }
}

function onTricks(tev: TrickEvents) {
  const free = mode === 'freestyle';
  const l = tev.landing;
  if (l) {
    input.reanchor(); // a drag held for a spin does not turn into a hard carve on the snow
    if (l.result === 'crash') {
      burst(220, 4.5, 4.5);
      shake = 1; compress = 1;
      buzz(120);
      const lost = free ? score.crash() : 0;
      popup('Crash', lost ? `${pts(lost)} lost` : l.name ? `${l.name} not landed` : '', '', 'crash', 1.6);
    } else if (l.name) {
      if (free) score.addTrick(l.name, l.points);
      const label = l.perfect ? 'Perfect' : l.result === 'clean' ? 'Clean' : 'Sketchy';
      popup(l.name, free ? `${label} +${pts(l.points)}` : label, free ? comboLine() : '', l.result, 0);
    }
  }
  if (tev.butter) {
    if (free) score.addTrick(tev.butter.name, tev.butter.points);
    popup(tev.butter.name, free ? `+${pts(tev.butter.points)}` : '', free ? comboLine() : '', 'clean', 0);
  }
  if (tev.pivot) {
    // the tails swing round and throw a fan of snow
    const rx = Math.cos(r.yaw), rz = Math.sin(r.yaw), fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
    for (let k = 0; k < 60; k++) {
      const side = Math.random() < 0.5 ? -1 : 1, sp = rand(1.5, 4);
      spray.emit(r.x - fx * 0.5, r.y + 0.05, r.z - fz * 0.5, rx * side * sp + fx * r.v * 0.5, rand(1, 3), rz * side * sp + fz * r.v * 0.5, rand(0.05, 0.12), rand(0.5, 1));
    }
    buzz(10);
  }
}

function trickFx(dt: number) {
  const c = crashProgress(tricks);
  // rolling down the slope: snow thrown up at every turn
  if (c > 0 && c < 0.62) {
    let n = 160 * dt;
    while (n > 0) { if (n < 1 && Math.random() > n) break; n--; burst(1, 2.5, 2.5); }
  }
  // a butter scrubs snow off the skis
  if (tricks.press && !r.air && Math.random() < dt * 30) {
    spray.emit(r.x, r.y + 0.05, r.z, rand(-1.5, 1.5) + Math.sin(r.yaw) * r.v * 0.4, rand(0.8, 2), rand(-1.5, 1.5) - Math.cos(r.yaw) * r.v * 0.4, rand(0.05, 0.1), rand(0.4, 0.8));
  }
  // the popup: the trick being built in the air, then what landed; the combo banks after a while
  const free = mode === 'freestyle';
  if (r.air && !sledOn && tricks.crash <= 0) {
    const d = describe(tricks, r.airTime);
    if (d.name) popup(d.name, free ? pts(d.points) : '', free ? comboLine() : '', `live odds-${landingOdds(tricks)}`, 0);
    if (!grabTip && free && !onFoot && r.airTime > 0.3) { grabTip = true; flashHint('Touch to grab · let go before you land', 2600); }
    if (tricks.grab && !localStorage.getItem('kicker-run-grabbed')) { grabTip = true; localStorage.setItem('kicker-run-grabbed', '1'); }
  }
  if (free) {
    const n = score.chain.length, last = n ? score.chain[n - 1].name : '';
    const banked = score.update(dt, !r.air && !tricks.press && tricks.crash <= 0 && !js.grind);
    if (banked) {
      popup(n > 1 ? `${n} trick combo` : last, `+${pts(banked)}`, '', 'bank', 1.4);
      $('score').textContent = pts(score.total);
      const el = $('score-box');
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    } else if (score.chain.length && !r.air) popUntil = Infinity;
    else if (!score.chain.length && popUntil === Infinity && !r.air) popUntil = clock + 1.4;
  } else if (popUntil === Infinity && !r.air) popUntil = clock + 1.6;
  if (clock > popUntil && !$('trick').hidden) { $('trick').hidden = true; popKey = ''; }
}

// ---- the run: clock, gates, snowflakes ----
function course(dt: number) {
  const s = -r.z;
  if (!timing && !finished && !sledOn && lastS < START_S && s >= START_S) timing = true;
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
      const total = addFlakes(localStorage), fresh = newlyUnlocked(total - 1, total);
      if (fresh.length) {
        const hint = $('hint');
        hint.textContent = `New skis unlocked: ${fresh[0].name}! Pick them on the menu.`;
        hint.hidden = false; hint.style.opacity = '1';
        setTimeout(() => { hint.style.opacity = '0'; }, 3500);
      }
      $('count').textContent = `${tokens.count}/${tokens.total}`;
      flashCount();
      buzz(12);
    }
  }
  if (timing && lastS < FINISH_S && s >= FINISH_S) finish();
  $('time').textContent = fmt(runTime + (mode === 'slalom' ? missed * MISS_PENALTY : 0));
  lastS = s; lastX = r.x;
  if (mode === 'slalom' && finished && $('end').hidden && (clock - finishedAt > 2.5 || r.v < 2)) $('end').hidden = false;
}

// ---- skier on screen ----
function placeSkier(dt: number) {
  skier.root.position.set(r.x, r.y, r.z);
  if (aboard) {
    // on the bench, swaying with the cabin, turning to look where the camera looks
    const sit = 1 - aboard.hop / HOP;
    upQ.setFromAxisAngle(vN.set(0, 1, 0), -r.yaw);
    skier.root.quaternion.slerp(upQ, Math.min(1, 12 * dt));
    skier.root.position.z += Math.cos(r.yaw) * 0.22 * sit; skier.root.position.x -= Math.sin(r.yaw) * 0.22 * sit;
    lookOut += (clamp(wrap(rideHeading - r.yaw), -1, 1) - lookOut) * Math.min(1, 3 * dt);
    skier.setTrick(0, 0, 0, 0, 0.9, true);
    skier.pose({ crouch: 0, lean: 0, skid: 0, air: 0, t: clock, seat: lookOut });
    lean = compress = airPose = 0;
    return;
  }
  if (sledOn) {
    // the machine follows the snow (in the air it keeps its nose up a little), and leans into turns; you sit on it
    if (!r.air) {
      const n = park.normal(r.x, r.z), p = pitchBehind(r, park);
      vN.set(n[0], n[1], n[2]);
      vF.set(Math.sin(r.yaw) * Math.cos(p), Math.sin(p), -Math.cos(r.yaw) * Math.cos(p));
    } else {
      const l = Math.hypot(r.vx, r.vz) || 1;
      vN.set(0, 1, 0); vF.set(Math.sin(r.yaw), clamp((r.vy / l) * 0.6 + 0.08, -0.5, 0.6), -Math.cos(r.yaw));
    }
    vF.addScaledVector(vN, -vF.dot(vN) * (r.air ? 0 : 1)).normalize();
    vR.crossVectors(vF, vN).normalize(); vN.crossVectors(vR, vF); vB.copy(vF).negate();
    upQ.setFromRotationMatrix(basis.makeBasis(vR, vN, vB));
    skier.root.quaternion.slerp(upQ, Math.min(1, (r.air ? 4 : 14) * dt));
    sledTurn += (clamp(raw.steer, -1, 1) - sledTurn) * Math.min(1, 8 * dt);
    lean += ((r.air ? 0 : clamp(0.35 * Math.atan((r.v * r.yawRate) / TUNE.G), -0.25, 0.25)) - lean) * Math.min(1, 7 * dt);
    compress = Math.max(0, compress - 2.4 * dt);
    airPose += ((r.air ? 1 : 0) - airPose) * Math.min(1, 6 * dt);
    sled.position.copy(skier.root.position);
    sled.quaternion.copy(skier.root.quaternion);
    skier.setTrick(0, 0, 0, 0, 0.9, false);
    skier.pose({ crouch: compress, lean: lean * 1.4, skid: 0, air: airPose, t: clock, sit: sledTurn });
    glow.beam.value.set(r.x, r.z, Math.sin(r.yaw), -Math.cos(r.yaw));
    glow.beamAmt.value = atmos.lights * (atmos.night ? 1.1 : 0.35);
    return;
  }
  const jg = js.grind;
  if (jg) {
    // along the rail, upright, leaning with the balance; arms out, a balanced crouch, skis across on a slide
    const d = pointAt(LINES[jg.line], jg.d).dir;
    vF.set(d[0], d[1], d[2]);
    vN.set(0, 1, 0).addScaledVector(vF, -vF.y).normalize();
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 20 * dt));
    lean += (jg.bal * 0.7 - lean) * Math.min(1, 14 * dt);
    compress = Math.max(0, compress - 2.4 * dt);
    airPose += (0.85 - airPose) * Math.min(1, 8 * dt);
    skier.setTrick(0, 0, 0, 0, 0.9, true);
    skier.pose({ crouch: 0.4 + compress * 0.6, lean, skid: jg.across ? 1 : 0, air: airPose, t: clock });
    return;
  }
  if (onFoot) {
    // upright, facing where you walk, striding (a run when fast); wading, sunk into deep snow
    deepAmt += ((deepSnow(r.x, r.z) ? 1 : 0) - deepAmt) * Math.min(1, 2 * dt);
    skier.root.position.y -= 0.2 * deepAmt;
    upQ.setFromAxisAngle(vN.set(0, 1, 0), -r.yaw);
    skier.root.quaternion.slerp(upQ, Math.min(1, 16 * dt));
    walkPhase += r.v * dt * 2.5 / (1 - 0.3 * deepAmt);
    const pace = TUNE.WALK * (1 - (1 - TUNE.DEEP) * deepAmt);
    skier.setTrick(0, 0, 0, 0, 0.9, true);
    skier.pose({
      crouch: swapBend() * 0.8, lean: 0, skid: 0, air: r.air ? 0.6 : 0, t: clock,
      walk: { phase: walkPhase, amt: clamp(r.v / pace, 0, 1), run: clamp((r.v - TUNE.WALK) / (TUNE.RUN - TUNE.WALK), 0, 1), deep: deepAmt },
    });
    return;
  }
  if (!r.air) {
    // along the way you are going (on a steep pipe wall that is nearly straight up)
    const g = mode === 'freestyle' ? park : slalomHill;
    const n = g.normal(r.x, r.z), p = pitchBehind(r, g);
    vN.set(n[0], n[1], n[2]);
    vF.set(Math.sin(r.yaw) * Math.cos(p), Math.sin(p), -Math.cos(r.yaw) * Math.cos(p));
    vF.addScaledVector(vN, -vF.dot(vN)).normalize();
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 16 * dt));
  } else if (pipeAir) {
    // in a pipe air the body turns through straight up, so it comes down facing back down the wall
    const th = pipeTilt * clamp(r.vy / pipeVy, -1, 1);
    vF.copy(pipeA).multiplyScalar(Math.cos(th)).addScaledVector(pipeD, Math.sin(th));
    vN.copy(pipeN);
    vR.crossVectors(vF, vN);
    vB.copy(vF).negate();
    basis.makeBasis(vR, vN, vB);
    upQ.setFromRotationMatrix(basis);
    skier.root.quaternion.slerp(upQ, Math.min(1, 8 * dt));
  }
  // lean into turns, but only about half of what the physics would ask for: it reads better
  const targetLean = r.air ? 0 : clamp(0.5 * Math.atan((r.v * r.yawRate) / TUNE.G), -0.42, 0.42);
  lean += (targetLean - lean) * Math.min(1, 7 * dt);
  compress = Math.max(0, compress - 2.4 * dt);
  airPose += ((r.air ? 1 : 0) - airPose) * Math.min(1, 6 * dt);
  const tuck = clamp((r.v - 12) / 10, 0, 1) * 0.22;
  // tricks: the body turns about its middle; riding switch the model faces back, so the lean flips
  const tp = trickPose(tricks, r.air);
  // a grab tweaks further the longer it is held, and lets go of the tweak quickly
  const tw = tricks.grab ? clamp((tricks.grabTime[tricks.grab] - 0.15) / (TRICK.TWEAK - 0.15), 0, 1) : 0;
  tweak += (tw - tweak) * Math.min(1, (tw > tweak ? 8 : 10) * dt);
  if (forced) { tp.yaw += forced.yaw; tp.flip += forced.flip; tp.tilt += forced.tilt; }
  const c = forced?.crash ?? crashProgress(tricks);
  let roll = 0, mid = 0.9;
  if (c > 0) {
    // two rolls down the slope, a moment face down, then up again
    const a = Math.min(1, c / 0.62), b = clamp((c - 0.62) / 0.38, 0, 1);
    roll = c < 0.62 ? 4.5 * Math.PI * (1 - (1 - a) * (1 - a)) : 0.5 * Math.PI * (1 - b * b * (3 - 2 * b));
    mid = 0.9 - 0.5 * (1 - b * b);
    tp.yaw += Math.sin(c * 11) * 0.5 * (1 - b);
  }
  const wob = tricks.wobble > 0 ? Math.sin(clock * 24) * 0.3 * (tricks.wobble / TRICK.WOBBLE_TIME) : 0;
  const press = forced?.press ?? tricks.press * tricks.pressAmt;
  skier.setTrick(tp.yaw, tp.flip - press * 0.22, tp.tilt, roll, mid, !r.air && !forced?.air);
  const g = forced?.grab ?? tricks.grabAmt;
  skier.pose({
    crouch: clamp(0.18 + tuck + compress * 0.8 + r.brake * 0.25 + airPose * 0.2 + (r.air ? 0 : input.charging * 0.5) + swapBend() * 0.6, 0, 1),
    lean: (lean + wob) * (r.air ? 1 : Math.cos(tp.yaw)), skid: r.brake, air: airPose, t: clock,
    grab: g, grabKind: forced?.kind ?? tricks.grab ?? lastGrab, tweak: forced?.grab ? 0.6 : tweak, twist: tricks.wind,
    press, crash: c,
  });
  if (tricks.grab) lastGrab = tricks.grab;
}
let lastGrab: Grab = 'mute', tweak = 0, deepAmt = 0;
// ?pose=mute (tail, japan, safety, spin, cork, flip, switch, press, crash) holds a pose, for screenshots
interface Forced { grab?: number; kind?: Grab; yaw: number; flip: number; tilt: number; press?: number; crash?: number; air?: boolean }
const forced: Forced | null = (() => {
  const k = new URLSearchParams(location.search).get('pose');
  const f: Forced = { yaw: 0, flip: 0, tilt: 0, air: true };
  if (k === 'mute' || k === 'tail' || k === 'japan' || k === 'safety') return { ...f, grab: 1, kind: k };
  if (k === 'spin') return { ...f, yaw: Math.PI / 2 };
  if (k === 'cork') return { ...f, yaw: Math.PI / 2, tilt: TRICK.CORK_TILT };
  if (k === 'flip') return { ...f, flip: Math.PI / 2 };
  if (k === 'switch') return { ...f, yaw: Math.PI, air: false };
  if (k === 'press') return { ...f, press: 1, air: false };
  if (k === 'crash') return { ...f, crash: 0.3, air: false };
  return null;
})();

// ---- camera ----
const camPos = new THREE.Vector3(0, 4, 8), camLook = new THREE.Vector3();
const want = new THREE.Vector3(), look = new THREE.Vector3();
let footCam = 0;
function moveCamera(dt: number) {
  if (aboard) {
    // round the cabin, wherever you drag it; kept off the line of the towers
    const fx = Math.sin(rideHeading), fz = -Math.cos(rideHeading), side = Math.sign(cab.x - LIFT_X) || 1;
    // (in a station: closer, under the roof, on the cabin's own side of the wheel)
    const inside = 1 - clamp((Math.min(Math.abs(r.z + LIFT_BASE.s), Math.abs(r.z + LIFT_TOP.s)) - 3) / 9, 0, 1), dist = 7.5 - 3.3 * inside, out = 3.2 + 1.1 * inside;
    want.set(r.x - fx * dist, r.y + 2.7 - 0.9 * inside, r.z - fz * dist);
    const off = (want.x - LIFT_X) * side;
    if (off > -out && off < out) want.x = LIFT_X + side * (off < -1 && !inside ? -out : out);
    want.y = Math.max(want.y, slalomHill.height(want.x, want.z) + 1.4);
    camPos.lerp(want, Math.min(1, 4 * dt));
    camLook.lerp(look.set(r.x + fx * 4, r.y + 0.7, r.z + fz * 4), Math.min(1, 6 * dt));
    camHeading = rideHeading;
    aim(dt);
    return;
  }
  // the camera swings round behind you (slower in the air, so spins don't whip it); in the pipe it looks down the pipe
  let heading = r.air ? Math.atan2(r.vx, -r.vz) : r.yaw;
  const inPipe = pipeAmt(-r.z) > 0.3 && Math.abs(r.x) < PIPE_HALF + 3;
  if (inPipe) heading = 0;
  if (r.air && Math.hypot(r.vx, r.vz) < 2) heading = camHeading;
  // on foot it only swings round as you walk away from it, so walking towards it doesn't spin you round
  const footRate = 4 * clamp(Math.cos(wrap(r.yaw - camHeading)) + 0.3, 0, 1) * clamp(r.v / TUNE.WALK, 0, 1);
  camHeading = wrap(camHeading + wrap(heading - camHeading) * Math.min(1, (r.air ? 1.2 : onFoot ? footRate : 2.6) * dt));
  const fx = Math.sin(camHeading), fz = -Math.cos(camHeading);
  const gy = slalomHill.height(r.x, r.z);
  const y = Math.max(r.y, gy);
  // on foot: closer and lower, eased in and out so getting off the skis is not a jump cut
  footCam += ((onFoot ? 1 : 0) - footCam) * Math.min(1, 2.5 * dt);
  const fc = footCam * footCam * (3 - 2 * footCam), mix = (a: number, b: number) => a + (b - a) * fc;
  const dist = (sledOn ? 1.2 : 0) + mix(7 + clamp(r.v / 25, 0, 1) * 1.5, 3.8 + clamp(r.v - TUNE.WALK, 0, 3) * 0.25);
  want.set(r.x - fx * dist, y + mix(3.3 + (r.air ? 0.6 : 0), 1.7), r.z - fz * dist);
  const minY = slalomHill.height(want.x, want.z) + mix(1.3, 0.9);
  if (want.y < minY) want.y = minY;
  camPos.lerp(want, Math.min(1, 5 * dt));
  look.set(r.x + fx * mix(6, 3), y + mix(0.4, 1.05), r.z + fz * mix(6, 3));
  camLook.lerp(look, Math.min(1, 9 * dt));
  aim(dt);
}
/** Point the camera, and bring the sky and the sun along. */
function aim(dt: number) {
  camera.position.copy(camPos);
  if (shake > 0.001) {
    const s = shake * shake * 0.35;
    camera.position.x += Math.sin(clock * 61) * s;
    camera.position.y += Math.sin(clock * 47 + 1) * s;
    shake = Math.max(0, shake - 3.5 * dt);
  }
  camera.lookAt(camLook);
  const fov = baseFov + (aboard ? 0 : clamp((r.v - 8) * 0.55, 0, 12));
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
  const dt = Math.min(1 / 30, (now - last) / 1000), gap = now - last, t0 = performance.now();
  last = now;
  clock += dt;
  if (map.active) {
    // the game waits while you look at the mountain
    atmos.update(dt, null);
    map.update(dt);
    perf.frame(gap, performance.now() - t0);
    requestAnimationFrame(frame);
    return;
  }
  if (playing && rw) rewindStep(dt);
  else if (playing) {
    input.air = r.air && !js.grind && !onFoot && !sledOn && !aboard;
    input.read(raw);
    input.readTricks(tin);
    const walkVec = input.vector(1.6);
    if (aboard) {
      acc = 0;
      if (raw.jump) input.consumeJump();
      if (tin.pivot) input.consumePivot();
      tokens.update(dt, clock, r.x, -1e6, r.z); // spin the near ones, take none
    } else acc += dt;
    while (acc >= STEP) {
      const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
      inp.steer = raw.steer; inp.brake = raw.brake; inp.jump = raw.jump;
      trickRiderInput(tricks, inp);
      const ge = noGrindEvents();
      const grinding = !!js.grind;
      if (sledOn) {
        sledStep(ev);
        if (raw.jump) { raw.jump = false; input.consumeJump(); }
        if (tin.pivot) { tin.pivot = false; input.consumePivot(); }
        onEvents(ev);
        acc -= STEP;
        continue;
      }
      if (footSwap > 0) {
        swapStep(ev);
        if (raw.jump) { raw.jump = false; input.consumeJump(); }
        if (tin.pivot) { tin.pivot = false; input.consumePivot(); }
        onEvents(ev);
        acc -= STEP;
        continue;
      }
      if (onFoot) {
        // walk the way the drag points, seen from the camera (drag far to run)
        const cf = camHeading, mx = walkVec.x, my = walkVec.y;
        const dx = Math.cos(cf) * mx + Math.sin(cf) * my, dz = Math.sin(cf) * mx - Math.cos(cf) * my;
        stepWalk(r, dx, dz, raw.jump, mode === 'freestyle' ? park : slalomHill, STEP, ev);
        bump(r, ev);
        if (raw.jump) { raw.jump = false; input.consumeJump(); }
        if (tin.pivot) { tin.pivot = false; input.consumePivot(); }
        onEvents(ev);
        acc -= STEP;
        continue;
      }
      if (js.grind) stepGrind(r, inp, js, STEP, ev, ge);
      else if (mode === 'freestyle') {
        // the park: ramps in front of the rails and boxes, lock on when crossing a top, bump off the sides
        stepRider(r, inp, park, STEP, ev);
        bump(r, ev);
        if (!tryMount(r, inp, js, ge)) bumpJibs(r, js, ev);
      } else { stepRider(r, inp, slalomHill, STEP, ev); bump(r, ev); }
      // off the top of a pipe wall: straight up, so you come back down into the pipe
      if (ev.takeoff && !js.grind) {
        const vx = r.vx, vy = r.vy, vz = r.vz;
        if (pipeLaunch(r)) { pipeAir = true; startPipeAir(vx, vy, vz); }
      }
      tickJibs(js, STEP);
      if (raw.jump) { raw.jump = false; input.consumeJump(); }
      if (!grinding && !js.grind) {
        const tev = stepTricks(tricks, r, tin, STEP, ev);
        if (tin.pivot) { tin.pivot = false; input.consumePivot(); }
        // back down a pipe wall you face the other way: no spin lands you riding fakie, a 180 lands you forwards
        if (tev.landing && pipeAir) { pipeLanding(tricks, tev.landing); pipeAir = false; }
        if (ev.revert) tricks.switch = !tricks.switch;
        onTricks(tev);
      } else if (ev.takeoff) stepTricks(tricks, r, tin, STEP, ev); // leaving a rail starts the air
      onEvents(ev);
      onGrind(ge);
      acc -= STEP;
    }
    if (!aboard) {
      snowFx(dt);
      trickFx(dt);
      grindDust(spray, r, js, dt);
      roofRide(dt);
      course(dt);
    }
    rideButton();
    $('speed').textContent = String(Math.round(Math.abs(r.v) * 3.6));
    // stopped at the very bottom without crossing the finish (it can't really happen, but never get stuck)
    if (mode === 'slalom' && !finished && -r.z > HILL_L - 30 && r.v < 1.5 && !r.air) finish();
    rideTime += dt;
    if (mode === 'freestyle' && !js.grind && !sledOn && !aboard && footSwap <= 0) rewind.record(rideTime, snapshot);
  } else {
    // the title screen: the camera drifts down the hill
    r.v = 9; r.yaw = Math.sin(clock * 0.5) * 0.3;
    const ev: StepEvents = { takeoff: false, land: 0, hit: 0 };
    stepRider(r, { steer: 0, brake: 0, jump: false }, slalomHill, dt, ev);
    HOME_MAP.collide(r, ev);
    if (-r.z > 110) r = newRider(hill);
    if (mode === 'freestyle') tokens.update(dt, clock, r.x, -1e6, r.z); // spin the near ones, take none
    tricks = newTricks();
  }
  gates.update(dt);
  liftStep(dt);
  lift.draw(clock, r.z, 340);
  // the animals see you coming, but not up in a cabin (or on the title screen)
  Object.assign(you, { x: r.x, s: -r.z, v: r.v, loud: sledOn ? 1.6 : 1 });
  animals.begin();
  herd.update(dt, camera.position.x, -camera.position.z, playing && !aboard ? you : null, animals.add);
  animals.end();
  mats.update(clock, atmos.lights, atmos.night);
  trail.update(-camera.position.z, atmos.lights, scene.fog as THREE.Fog);
  spray.update(dt, mode === 'freestyle' ? park : slalomHill, atmos.wind);
  placeSkier(dt);
  moveCamera(dt);
  atmos.update(dt, camera);
  tracks.flush(renderer);
  perf.render(camera);
  perf.frame(gap, performance.now() - t0);
  requestAnimationFrame(frame);
}
setMode('freestyle');
sledReturn();
$('loading').hidden = true;
$('start').hidden = false;
const q = new URLSearchParams(location.search);
if (q.has('play')) start('freestyle');
if (q.has('slalom')) start('slalom');
requestAnimationFrame(frame);
