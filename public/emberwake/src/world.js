import * as THREE from 'three';
import { buildMap, spots, camps, fires, X0, Z0, W, H, clamp, lerp, smooth } from './world/map.js';
import { U, bakeLight } from './world/light.js';
import { createGround, createWater } from './world/ground.js';
import { createGrass, createTrees } from './world/plants.js';
import { createBuildings } from './world/build.js';
import { Kit, stuff } from './world/build.js'; import { L } from './world/tex.js'; import { withRooms } from './world/rooms-at.js'; import { buildRoom } from './world/rooms.js'; import { HOBBS, EDGE, LAMP, GATES, buildMouth } from './world/lakecave.js';
import { buildMeadow } from './world/meadow-build.js';
import { createFlames, createFall, createAir, PX } from './world/flames.js';

export { U };
const C = h => new THREE.Color(h), SKY = [ // golden afternoon, deep night, dawn
  { sun: C('#ffdcae'), si: 3.5, dir: [-15, 17, 7], sky: C('#c4d6c0'), gr: C('#6d6244'), hi: 1.3, fog: C('#8c8a55'), fire: 0.5 },
  { sun: C('#6fa4e6'), si: 1.25, dir: [11, 20, 5], sky: C('#3a7a9c'), gr: C('#12242e'), hi: 0.85, fog: C('#071a26'), fire: 1.1 },
  { sun: C('#ffc9a0'), si: 3.6, dir: [16, 14, 6], sky: C('#b9c6ea'), gr: C('#7a6660'), hi: 1.7, fog: C('#c79a86'), fire: 0.6 },
];
export function createWorld(scene, { mobile = false } = {}) {
  const land = buildMap(); bakeLight(land); const map = withRooms(land, [HOBBS], EDGE);
  const groundTris = createGround(scene, map, mobile); createWater(scene, map); const plants = createGrass(scene, map, mobile); createTrees(scene, map, mobile); const built = createBuildings(scene, map); buildMeadow(scene, map); const kit = { Kit, stuff, L, THREE, U }, peep = buildMouth(scene, land, kit); buildRoom(scene, HOBBS, kit); let indoors = false;
  const list = fires.map(f => ({ x: f.x, y: map.heightAt(f.x, f.z) + f.y - (f.kind === 'camp' ? 0.1 : 0.05), z: f.z, size: f.size, k: f.k })), nf = list.length;
  spots.beacons.forEach((b, i) => list.push({ x: b.x, y: map.heightAt(b.x, b.z) + 3.1, z: b.z, size: 2.1, k: 2.4, on: 0 }));
  const flames = createFlames(scene, list); createFall(scene); createAir(scene, mobile);

  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(), R = 21; sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.045; sun.shadow.radius = 1.6;
  scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog(0, 30, 74); scene.background = scene.fog.color;
  const pts = [0, 1, 2, 3, 4, 5].map(() => { const l = new THREE.PointLight('#ff9a4a', 0, 11, 1.6); scene.add(l); return { l, src: null, v: 0 }; });
  const lamps = [0, 0, 0], lampGoal = [0, 0, 0]; let time = 0, goal = 0, first = true, pick = 0, gateY = 0, pulse = 0, pulseK = 1; const dirv = new THREE.Vector3(), dA = new THREE.Vector3(), dB = new THREE.Vector3();
  const apply = () => {
    const a = SKY[time < 1 ? 0 : 1], b = SKY[time < 1 ? 1 : 2], t = smooth(0, 1, time < 1 ? time : time - 1), n = 1 - Math.abs(1 - time), nn = smooth(0, 1, n); U.uNight.value = nn;
    // the sun fades out, then the moon takes over from its own side
    const dip = 0.25 + 0.75 * Math.abs(t * 2 - 1); sun.color.copy(a.sun).lerp(b.sun, t); sun.intensity = lerp(a.si, b.si, t) * dip; dirv.copy(dA.set(...a.dir)).lerp(dB.set(...b.dir), smooth(0.35, 0.65, t)).normalize();
    hemi.color.copy(a.sky).lerp(b.sky, t); hemi.groundColor.copy(a.gr).lerp(b.gr, t); hemi.intensity = lerp(a.hi, b.hi, t); scene.fog.color.copy(a.fog).lerp(b.fog, t); U.uFire.value = lerp(a.fire, b.fire, t); if (indoors) { sun.intensity = 0; hemi.intensity = .34; hemi.color.set('#8a9cc0'); scene.fog.color.set('#05070c'); }
  };
  apply();
  const dynB = spots.beacons.map((b, i) => new THREE.Vector4(b.x, list[nf + i].y + 1, b.z, 17)); dynB.forEach((v, i) => U.uDyn.value[i].copy(v)); U.uDyn.value[5].set(0, 4.2, -186.4, 11);

  // small painted map, north at the top
  const mc = document.createElement('canvas'); mc.width = W * 2; mc.height = H * 2; { const g = mc.getContext('2d'), im = g.createImageData(mc.width, mc.height); for (let j = 0; j < mc.height; j++) for (let k = 0; k < mc.width; k++) { const x = X0 + k / 2, z = Z0 + j / 2, w = map.sample(map.water, x, z), D = map.sample(map.D, x, z), y = map.heightAt(x, z), dk = map.waterAt(x, z); let c = dk ? (w > -0.6 ? [96, 148, 140] : [52, 104, 112]) : y > 3.4 && D < 0 ? [44, 58, 40] : map.sample(map.pave, x, z) > 0.5 ? [150, 134, 112] : map.sample(map.path, x, z) > 0.5 ? [186, 142, 88] : [104, 126, 66]; if (!dk && D < 0.05 && y < 3.4 && w > 0.3) c = [70, 78, 52]; if (z < -156 && Math.abs(x) > 15) c = [38, 34, 38]; const i = (j * mc.width + k) * 4, q = ((k + j) & 1) * 4; im.data.set([c[0] + q, c[1] + q, c[2] + q, 255], i); } g.putImageData(im, 0, 0); }
  mc.bounds = { x0: X0, z0: Z0, x1: X0 + W, z1: Z0 + H };

  const api = {
    heightAt: map.heightAt, waterAt: map.waterAt, collide: map.collide, areaAt: map.areaAt, added: map.added, gates: GATES, outside: p => p.z < EDGE ? HOBBS.outside : null, spots, camps, minimap: mc,
    setTime(t, instant) { goal = clamp(t, 0, 2); if (instant || first) { time = goal; apply(); } first = false; },
    lightBeacon(i, instant) { lampGoal[i] = 1; if (instant) lamps[i] = 1; },
    openChest(i, instant) { const c = built.chests[i]; if (!c) return; c.open = true; if (instant) c.t = 1; },
    setGate(open, instant) { map.gate.open = !!open; if (instant) gateY = open ? 1 : 0; },
    pulse(x, y, z, hex = '#ffb060', power = 1.5, r = 8) { U.uDyn.value[4].set(x, y, z, r); U.uDynC.value[4].set(hex).multiplyScalar(power); pulse = 1; pulseK = power; }, // short light on the world, for hits and skills
    stats: { ...plants, ground: groundTris, built: built.tris },
    update(dt, p, camera, viewH) {
      dt = Math.min(dt, 0.1); U.uTime.value += dt; U.uHero.value.copy(p);
      if (camera) PX.value = (viewH || 720) / (2 * Math.tan(camera.fov * Math.PI / 360));
      if (time !== goal) { time += clamp(goal - time, -dt * 0.22, dt * 0.22); apply(); }
      const nn = U.uNight.value; U.uDyn.value[3].set(p.x + 0.2, p.y + 1, p.z + 0.3, 5.2); U.uDynC.value[3].setRGB(0.62, 0.36, 0.15).multiplyScalar(nn * 0.8); peep(p); if (indoors !== p.z < EDGE) { indoors = !indoors; apply(); } if (indoors) { U.uDyn.value[3].set(LAMP.x + .2, 1.1, LAMP.z + .3, 7); U.uDynC.value[3].setRGB(1.1, .6, .24); }
      for (let i = 0; i < 3; i++) { if (lamps[i] !== lampGoal[i]) lamps[i] = Math.min(lampGoal[i], lamps[i] + dt * 0.7); const v = lamps[i], pop = v > 0 && v < 1 ? v * (1.6 - 0.6 * v) : v; if (list[nf + i].v !== v) { list[nf + i].v = v; flames.set(nf + i, pop); } U.uDynC.value[i].setRGB(1.5, 0.72, 0.27).multiplyScalar(v * U.uFire.value * (0.95 + 0.05 * Math.sin(U.uTime.value * 11))); }
      U.uDynC.value[5].setRGB(1.5, 0.42, 0.1).multiplyScalar(0.9 + 0.1 * Math.sin(U.uTime.value * 5)); if (pulse > 0) { pulse = Math.max(0, pulse - dt * 4); if (pulse === 0) U.uDynC.value[4].setRGB(0, 0, 0); else U.uDynC.value[4].multiplyScalar(Math.max(0, 1 - dt * 6)); }
      for (const c of built.chests) if (c.open && c.t < 1 || c.b.rotation.x !== -1.9 * smooth(0, 1, c.t)) { c.t = Math.min(1, c.t + dt * 2.2); c.b.rotation.x = -1.9 * smooth(0, 1, c.t); }
      gateY += clamp((map.gate.open ? 1 : 0) - gateY, -dt * 1.8, dt * 0.55); built.gate.position.y = 2.6 - 3.25 * smooth(0, 1, gateY); built.gate.visible = gateY < 0.995;
      const tx = R * 2 / sun.shadow.mapSize.x, X = p.x, Z = p.z - 3; // move the shadow window in whole texels
      const right = dA.set(dirv.z, 0, -dirv.x).normalize(), upv = dB.crossVectors(dirv, right), cx = Math.round((X * right.x + Z * right.z) / tx) * tx, cy = Math.round((X * upv.x + p.y * upv.y + Z * upv.z) / tx) * tx, cz = X * dirv.x + p.y * dirv.y + Z * dirv.z;
      sun.target.position.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(upv, cy).addScaledVector(dirv, cz); sun.position.copy(sun.target.position).addScaledVector(dirv, 36);
      if ((pick -= dt) <= 0) { // real lights sit in the nearest flames, for sprites
        pick = 0.25; const near = list.map((f, i) => ({ f, i, d: (f.x - p.x) ** 2 + (f.z - p.z + 1.5) ** 2 })).filter(o => (o.i < nf || lamps[o.i - nf] > 0) && o.d < 260).sort((a, b) => a.d - b.d).slice(0, 6).map(o => o.f);
        for (const s of pts) s.want = near.includes(s.src); for (const f of near) if (!pts.some(s => s.src === f)) { const s = pts.find(s => !s.want && s.v < 0.03); if (s) { s.src = f; s.want = true; s.l.position.set(f.x, f.y + f.size * 0.7 + 0.2, f.z + 0.25); } }
      }
      for (let i = 0; i < 6; i++) { const s = pts[i]; s.v += ((s.want ? 1 : 0) - s.v) * Math.min(1, dt * 5); s.l.intensity = s.src ? s.v * s.src.k * 9 * U.uFire.value * (0.92 + 0.08 * Math.sin(U.uTime.value * 9 + i * 3)) : 0; }
    },
  };
  return api;
}
