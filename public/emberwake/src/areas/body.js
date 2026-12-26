// The Beacon Hills in the game. Usually hills like any others. But they are his legs and his belly: when he is awake they roll up behind her (chase) and stand up as his body with the beacon on it. Then fog closes over everything, and what is left is the islet in waking.js.
// Whenever she comes here in the ordinary way he has lain down again and everything is where it was: nothing can be lost.
import * as THREE from 'three';
import { createLand } from './land.js';
import { hills } from './hills.js';
import { createEdge, heaveAt } from './heave.js';
import { glide, createStones } from './glide.js';
import { falling } from './giant.js';
import { noise, fbm, smooth } from './engine.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), PI2 = Math.PI / 2;
export const LINE = -9, WATCH = [-6, -.6], FIRE = [-11.6, 1.2]; // where he comes off the ground that is not him; where she looks back; Tam's small fire
// a ride by the clock, as in waking.js
export const ride = (step, view, end, onEnd) => { let t = 0, last = 0, done = false; const at = (T, f) => { if (last < T && t >= T) f(); }, c = { focus: null, veil: 0, who: null, get t() { return t; }, get done() { return done; }, update(dt) { last = t; t += dt; step(t, at, c); if (t >= end && !done) { done = true; c.focus = null; onEnd(); } }, view: (cam, asp) => view(cam, asp, t) }; return c; };
export const watch = keys => { const A = new THREE.Vector3(), B = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); return (cam, asp, t, k) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], e = ease(t, a[0], b[0]), f = asp < .8 ? 3 : 4, p = mix3(a[1], b[1], e), l = mix3(a[2], b[2], e); A.set(...p); M.lookAt(A, B.set(...l), top); Q.setFromRotationMatrix(M); cam.position.lerp(A, k); cam.quaternion.slerp(Q, k); cam.fov = mix(cam.own ?? 30, mix(a[f], b[f], e), k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; };
export function createHills(scene, opts) {
  const w = createLand(scene, hills, opts), ctx = hills.ctx, { mobile, bank = [] } = ctx, U = hills.uniforms, edge = createEdge(U, () => w); let stage = 'lying', risen = null, camera = null, gliding = false;
  const sky = [scene.background.clone(), new THREE.Color('#2f4560')], mist = [scene.fog.color.clone(), scene.fog.near, scene.fog.far];
  // ---- what is only there when he is awake
  
  let pit; { // the hollow in which he lay
    const n = mobile ? 2.6 : 1.4, g = new THREE.PlaneGeometry(112, 118, 112 / n | 0, 118 / n | 0); g.rotateX(-PI2); g.translate(0, 0, -65); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), k = smooth(-6.5, -20, z + (noise(x * .4, 3) - .5) * 5), e = smooth(24, 50, Math.abs(x)); P.setY(i, -1.4 - 6.2 * k + e * 9 + (fbm(x * .1, z * .1) - .5) * 5 * k + (fbm(x * .5, z * .5) - .5) * 1.6); } g.computeVertexNormals();
    const m = pit = new THREE.Mesh(g, ctx.lit('hollow', { wrap: .3, haze: 1, head: 'vec3 lay(vec2 p, float l) { return textureLod(uLay, vec3((p * 24. + .5) / 128., l), max(0., log2(24. * max(length(dFdx(vW)), length(dFdy(vW)))) - .5)).rgb * 1.4; }', color: 'vec2 px = floor(vW.xz * 24.) / 24.; vec4 nA = texture2D(uNoise, px * .045), nB = texture2D(uNoise, px * .21); vec3 c = mix(vec3(.098, .083, .070), vec3(.225, .190, .150), nB.r) * mix(vec3(1.), lay(px, 10.), .7); c *= .7 + .6 * nA.b; c = mix(c, vec3(.27, .28, .30), step(.80, nB.b) * step(.5, nA.r) * .7); diffuseColor.rgb = c;' })); m.receiveShadow = true; scene.add(m); m.visible = false; }
  const own = { ...ctx, lit: (k, o) => ctx.lit(k + '-hills', { ...o, haze: 1 }) };
  const src = Array.from({ length: 9 }, (_, i) => [0, -90, 0, 14, i % 3 ? 5 : 9]), earth = falling(own, src, 'vec3 mist(vec3 c, vec3 p, float t) { return c * 1.25; }'); earth.visible = false;
  const stones = createStones(ctx.lit); scene.add(stones);
  const light = on => { scene.background.copy(sky[on ? 1 : 0]); scene.fog.color.copy(on ? sky[1] : mist[0]); scene.fog.near = on ? 30 : mist[1]; scene.fog.far = on ? 170 : mist[2]; U.uHaze.value.set(.105, .165, .265, on ? 1 : 0); };
  let all = false; const show = name => { stage = name; all = false; const up = name === 'chase'; if (up) edge.start(-73); else edge.stop(); pit.visible = stones.visible = false; U.uBare.value = 0; gliding = false; earth.visible = up; U.uFall.value = up ? .75 : 0; for (const m of bank) m.visible = !up; light(up); w.lightBeacon(1, up, true); U.uSpan.value.set(40, 150); };
  const debris = () => { const now = src.map((s, i) => { const p = edge.at(-16 + i * 4 + (risen ? 2 : 0), 3, (risen ? LINE - 6 : edge.z) - 3 - (i * 7 % 5) * (risen ? 9 : 2.4)); return [p[0], p[1], p[2], Math.max(3, p[1] - 1), s[4]]; }); earth.follow(now); };
  const keeper = { x: FIRE[0] - 1.3, z: FIRE[1] - .8 }, spots2 = { ...hills.spots, keeper, campfire: { x: FIRE[0], z: FIRE[1] }, chests: hills.spots.chests, beacons: hills.spots.beacons, run: { x: -6, z: -1 } };
  const api = {
    begin(how) { risen = null; show(how || 'lying'); }, deep: ctx.deep, get stages() { return ['lying', 'chase']; }, get stage() { return stage; }, show, uniforms: U, get wide() { return stage !== 'lying'; },
    warm() { all = true; w.cull(null); pit.visible = stones.visible = stage === 'chase'; if (stage === 'chase') U.uHeave.value = [LINE, .034, 1, 0]; }, get spots() { return stage === 'lying' ? hills.spots : spots2; },
    get chase() { return stage === 'chase'; }, off: (x, z) => stage === 'chase' && !gliding && !risen && z > -50.6, safe: () => stage === 'lying' ? null : WATCH,
    collide: (p, r) => { w.collide(p, r); if (stage === 'chase') edge.hold(p); return p; },
    update(dt, p, cam, ...a) { camera = cam || camera; if (stage === 'chase' && !risen && !gliding) edge.update(dt, p); if (stage !== 'lying') { debris(); } w.update(dt, p, cam, ...a); if (stage !== 'lying' && camera && !all) w.cull(camera); },
  };
  api.glide = o => { gliding = true; return glide({ ...o, w, edge, uTop: U.uTop, bare: U.uBare, stones }); };
  // she is off his foot and runs on; the fog closes over everything at once. No look back, the camera stays the one of the game
  api.rise = ({ sfx, shake, from, ended }) => { risen = 1;
    return ride((t, at, c) => { const o = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: 1, an: 'run' }, k = clamp(t / 2.2); o.x = mix(from.x, WATCH[0], k); o.z = mix(from.z, WATCH[1] + 3, k); o.y = w.heightAt(o.x, o.z); c.focus = null; c.veil = ease(t, .2, 1.9);
      at(.1, () => { sfx('quake'); shake(.7); }); at(.8, () => { sfx('groan', { pitch: .7 }); shake(.6); }); at(1.6, () => { sfx('quake'); shake(.8); });
    }, () => {}, 2.2, () => ended());
  };
  light(false); const extra = Object.getOwnPropertyDescriptors(api);
  return new Proxy(api, { get: (o, k) => k in extra ? o[k] : w[k], has: (o, k) => k in extra || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
