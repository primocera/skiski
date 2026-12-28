import * as THREE from 'three';
import { buildMap, FALLS, spots, camps, fires, X0, Z0, W, H, clamp, lerp, smooth } from './east/map.js';
import { U, bakeLight } from './east/light.js';
import { createGround, createWater, createLake } from './east/ground.js';
import { createGrass, createTrees } from './east/plants.js';
import { withCave, IN, LAMP, GATE } from './east/cave-at.js'; import { buildCave } from './east/cave.js';
import { withRooms } from './world/rooms-at.js'; import { buildRoom } from './world/rooms.js'; import { CELLAR, HOLLOW, GATES, buildWays, outside, light } from './east/ways.js'; import { Kit, stuff } from './east/build.js'; import { L } from './east/tex.js';
import { createLoose } from './east/loose.js';
import { createBuildings } from './east/build.js';
import { createFlames, createFall, createAir, PX } from './east/flames.js';

export { U };
const C = h => new THREE.Color(h), SKY = [ // golden afternoon, deep night, dawn
  { sun: C('#ffdcae'), si: 3.5, dir: [12, 16.5, 13.5], sky: C('#dccaaa'), gr: C('#74603f'), hi: 1.3, fog: C('#8c7a48'), fire: 0.85 },
  { sun: C('#6d93dc'), si: 0.62, dir: [11, 20, 5], sky: C('#2f5c7c'), gr: C('#0e1a28'), hi: 0.42, fog: C('#040a14'), fire: 2.1 },
  { sun: C('#ffc9a0'), si: 3.6, dir: [16, 14, 6], sky: C('#b9c6ea'), gr: C('#7a6660'), hi: 1.7, fog: C('#c79a86'), fire: 0.6 },
];
export function createWorld(scene, { mobile = false } = {}) {
  const land = buildMap(); bakeLight(land); const map = withRooms(withCave(land), [CELLAR, HOLLOW], IN), kit = { Kit, stuff, L, THREE, U };
  const groundTris = createGround(scene, map, mobile); createWater(scene, map); createLake(scene); const plants = createGrass(scene, map, mobile); const loose = createLoose(scene, map, createTrees(scene, map, mobile)); const built = createBuildings(scene, map);
  const list = fires.map(f => ({ x: f.x, y: map.heightAt(f.x, f.z) + f.y - (f.kind === 'camp' ? 0.1 : 0.05), z: f.z, size: f.size, k: f.k })), nf = list.length;
  spots.beacons.forEach((b, i) => list.push({ x: b.x, y: map.heightAt(b.x, b.z) + 3.1, z: b.z, size: 2.1, k: 2.4, on: 0 }));
  const flames = createFlames(scene, list); for (const f of FALLS) createFall(scene, f); buildCave(scene, createFall); const breakWall = buildWays(scene, land, kit); for (const R of [CELLAR, HOLLOW]) buildRoom(scene, R, kit); createAir(scene, mobile);

  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(), R = 21; sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.045; sun.shadow.radius = 1.6;
  scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog(0, 30, 74); scene.background = scene.fog.color;
  const pts = [0, 1, 2, 3, 4, 5].map(() => { const l = new THREE.PointLight('#ff8a3c', 0, 11, 1.6); scene.add(l); return { l, src: null, v: 0 }; });
  const lamps = [0, 0, 0, 0], lampGoal = [0, 0, 0, 0], DYN = [0, 1, 2, 5]; let time = 0, goal = 0, first = true, pick = 0, gateY = 0, pulse = 0, pulseK = 1; const dirv = new THREE.Vector3(), dA = new THREE.Vector3(), dB = new THREE.Vector3();
  const apply = () => {
    const a = SKY[time < 1 ? 0 : 1], b = SKY[time < 1 ? 1 : 2], t = smooth(0, 1, time < 1 ? time : time - 1), n = 1 - Math.abs(1 - time), nn = smooth(0, 1, n); U.uNight.value = nn;
    // the sun fades out, then the moon takes over from its own side
    const dip = 0.25 + 0.75 * Math.abs(t * 2 - 1); sun.color.copy(a.sun).lerp(b.sun, t); sun.intensity = lerp(a.si, b.si, t) * dip; dirv.copy(dA.set(...a.dir)).lerp(dB.set(...b.dir), smooth(0.35, 0.65, t)).normalize();
    hemi.color.copy(a.sky).lerp(b.sky, t); hemi.groundColor.copy(a.gr).lerp(b.gr, t); hemi.intensity = lerp(a.hi, b.hi, t); scene.fog.color.copy(a.fog).lerp(b.fog, t); U.uFire.value = lerp(a.fire, b.fire, t);
  };
  apply();
  const dynB = spots.beacons.map((b, i) => new THREE.Vector4(b.x, list[nf + i].y + 1, b.z, 17)); dynB.forEach((v, i) => U.uDyn.value[[0, 1, 2, 5][i]].copy(v));

  // small painted map, north at the top
  const mc = document.createElement('canvas'); mc.width = W * 2; mc.height = H * 2; { const g = mc.getContext('2d'), im = g.createImageData(mc.width, mc.height); for (let j = 0; j < mc.height; j++) for (let k = 0; k < mc.width; k++) { const x = X0 + k / 2, z = Z0 + j / 2, w = map.sample(map.water, x, z), D = map.sample(map.D, x, z), y = map.heightAt(x, z), dk = map.waterAt(x, z); let c = dk ? (w > -0.6 ? [96, 148, 140] : [52, 104, 112]) : y > 3.4 && D < 0 ? [44, 58, 40] : map.sample(map.pave, x, z) > 0.5 ? [150, 134, 112] : map.sample(map.path, x, z) > 0.5 ? [186, 142, 88] : [104, 126, 66]; if (!dk && D < 0.05 && y < 3.4 && w > 0.3) c = [70, 78, 52]; if (z < -156 && Math.abs(x) > 15) c = [38, 34, 38]; const i = (j * mc.width + k) * 4, q = ((k + j) & 1) * 4; im.data.set([c[0] + q, c[1] + q, c[2] + q, 255], i); } g.putImageData(im, 0, 0); }
  mc.bounds = { x0: X0, z0: Z0, x1: X0 + W, z1: Z0 + H };

  const api = {
    riddle: built.riddle, gates: GATES, breakWall, outside: p => p.z > IN ? null : Math.abs(p.x - 15) > 17 ? outside(p) : { x: GATE.x, z: GATE.z }, heightAt: map.heightAt, waterAt: map.waterAt, collide: map.collide, areaAt: map.areaAt, spots, camps, loose, minimap: mc,
    setTime() {}, // here the hour hangs on the place: gold over the water, night in the north. Tests may pin it with .hour
    pin: null, get night() { return U.uNight.value; },
    lightBeacon(i, instant) { lampGoal[i] = 1; if (instant) lamps[i] = 1; },
    openChest(i, instant) { const c = built.chests[i]; if (!c) return; c.open = true; if (instant) c.t = 1; },
    setGate(open, instant) { map.gate.open = !!open; if (instant) gateY = open ? 1 : 0; },
    pulse(x, y, z, hex = '#ffb060', power = 1.5, r = 8) { U.uDyn.value[4].set(x, y, z, r); U.uDynC.value[4].set(hex).multiplyScalar(power); pulse = 1; pulseK = power; }, // short light on the world, for hits and skills
    stats: { ...plants, ground: groundTris, built: built.tris },
    update(dt, p, camera, viewH) {
      dt = Math.min(dt, 0.1); U.uTime.value += dt; U.uHero.value.copy(p); loose.update(dt, p);
      if (camera) PX.value = (viewH || 720) / (2 * Math.tan(camera.fov * Math.PI / 360));
      goal = api.pin ?? clamp((-32 - p.z) / 6); if (first) { first = false; time = goal; apply(); } if (time !== goal) { time += clamp(goal - time, -dt * 0.22, dt * 0.22); apply(); }
      const nn = U.uNight.value; U.uDyn.value[3].set(p.x + 0.2, p.y + 1, p.z + 0.3, 5.2); U.uDynC.value[3].setRGB(0.62, 0.36, 0.15).multiplyScalar(nn * 0.3); if (p.z < IN && Math.abs(p.x - 15) > 17) { const [x, y, z, r, g, b] = light(p); U.uDyn.value[3].set(x, y, z, 7); U.uDynC.value[3].setRGB(r, g, b); } else if (p.z < IN) { U.uDyn.value[3].set(LAMP.x + .2, 1.1, LAMP.z + .3, 7); U.uDynC.value[3].setRGB(1.1, .6, .24).multiplyScalar(.95 + .05 * Math.sin(U.uTime.value * 9)); } // in the cave her own light is the lamp there
      if (pulse > 0) { pulse = Math.max(0, pulse - dt * 4); if (pulse === 0) U.uDynC.value[4].setRGB(0, 0, 0); else U.uDynC.value[4].multiplyScalar(Math.max(0, 1 - dt * 6)); }
      for (let i = 0; i < 4; i++) { if (lamps[i] !== lampGoal[i]) lamps[i] = Math.min(lampGoal[i], lamps[i] + dt * 0.7); const v = lamps[i], pop = v > 0 && v < 1 ? v * (1.6 - 0.6 * v) : v; if (list[nf + i].v !== v) { list[nf + i].v = v; flames.set(nf + i, pop); } U.uDynC.value[DYN[i]].setRGB(1.5, 0.72, 0.27).multiplyScalar(v * U.uFire.value * (0.95 + 0.05 * Math.sin(U.uTime.value * 11))); }
      for (const c of built.chests) if (c.open && c.t < 1 || c.b.rotation.x !== -1.9 * smooth(0, 1, c.t)) { c.t = Math.min(1, c.t + dt * 2.2); c.b.rotation.x = -1.9 * smooth(0, 1, c.t); }
      const eye = api.eye || p; U.uIn.value += ((eye.x > 1.6 && eye.z > -73 && eye.z < -49 ? 1 : 0) - U.uIn.value) * Math.min(1, dt * 3.5); // the yard shows itself once you step in, or when the picture flies over it (eye)
      const tx = R * 2 / sun.shadow.mapSize.x, X = p.x, Z = p.z - 3; // move the shadow window in whole texels
      const right = dA.set(dirv.z, 0, -dirv.x).normalize(), upv = dB.crossVectors(dirv, right), cx = Math.round((X * right.x + Z * right.z) / tx) * tx, cy = Math.round((X * upv.x + p.y * upv.y + Z * upv.z) / tx) * tx, cz = X * dirv.x + p.y * dirv.y + Z * dirv.z;
      sun.target.position.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(upv, cy).addScaledVector(dirv, cz); sun.position.copy(sun.target.position).addScaledVector(dirv, 36);
      if ((pick -= dt) <= 0) { // real lights sit in the nearest flames, for sprites
        pick = 0.25; const near = list.map((f, i) => ({ f, i, d: (f.x - p.x) ** 2 + (f.z - p.z + 1.5) ** 2 })).filter(o => (o.i < nf || lamps[o.i - nf] > 0) && o.d < 260).sort((a, b) => a.d - b.d).slice(0, 6).map(o => o.f);
        for (const s of pts) s.want = near.includes(s.src); for (const f of near) if (!pts.some(s => s.src === f)) { const s = pts.find(s => !s.want && s.v < 0.03); if (s) { s.src = f; s.want = true; s.l.position.set(f.x, f.y + f.size * 0.7 + 0.2, f.z + 0.25); } }
      }
      for (let i = 0; i < 6; i++) { const s = pts[i]; s.v += ((s.want ? 1 : 0) - s.v) * Math.min(1, dt * 5); s.l.intensity = s.src ? s.v * s.src.k * 5 * U.uFire.value * (0.92 + 0.08 * Math.sin(U.uTime.value * 9 + i * 3)) : 0; }
    },
  };
  return api;
}
