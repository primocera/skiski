// The crossing: her boat on the open sea of cloud, and what swims beside it. Nobody walks here; `sail` is one long scene by the clock, and everything moves along with the boat.
import * as THREE from 'three';
import { createLand } from './land.js';
import { fog, setState } from './fog.js';
import { Kit } from './engine.js';
import { createBoat } from './boat.js';
import { createSerpent } from './serpent.js';
const { sin, cos, max, min } = Math, cl = v => max(0, min(1, v)), sm = (a, b, t) => { const k = cl((t - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k, mx = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const B = [-.6, -18], SPEED = 2.4, END = 17.2, off = t => 9 - SPEED * t; // where the boat floats at the zero of the scene, metres a second
const none = { chests: [], beacons: [], climbs: [], spawn: { x: B[0], z: B[1] }, bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
function view(sec) { // camera, where it looks, field of view, and where he is. All of it beside the boat
  if (sec < 3.8) { const k = sec / 3.8; return { cam: mx([-3.4, 11.4, 1.5], [-3.0, 10.4, -1.5], k), to: mx([3.6, 8.4, -26], [4.6, 9.2, -26], k), fov: 58, south: 1, snake: { zh: -78 - sec * 11, hy: -20, ph: 20 + sec * 2, sw: sec * .25 } }; }
  if (sec < 9.6) { const t = sec - 3.8, up = sm(-.2, 2.4, t), go = max(0, t - 3); return { cam: mx([-9.5, 7.4, -50], [-7.5, 7.6, -47], t / 5.8), to: mx([5.6, 9.4, -16], [6.4, 14, -16], up), fov: 64, snake: { zh: -8 - t * 3 - go * go * 1.3, ph: 4 + t, S: 3, sw: .6 + t * .3, hy: mix(-9, 16.5, up), hx: -.2 * up, look: .8 * sm(1, 2.8, t) * (1 - sm(3, 5.2, t)), tilt: -.12, at: [-1.6, 9.5, -36] } }; }
  const t = sec - 9.6, dn = sm(2.6, 6.2, t), k = sm(-1, 5, t), e = sm(4.6, 7.6, t); return { cam: mx(mx([-4.6, 17, 6], [-5.4, 26, 9], k), [-1.4, 14, 3], e), to: mx(mx([5.4, 9.6, -34], [6.4, 4, -40], k), [.6, 9, -40], e), fov: 58, snake: { zh: -40 - t * 9.5, hy: 13 - dn * 24, ph: 22 + t * 2, S: 6.4, sw: 2.2 + t * .3, V: 2.6, lo: 3.4 } };
}
export function createSea(scene, opts) {
  setState('standing'); const u = fog.uniforms; let boat, snake, w;
  const def = { ...fog, id: 'sea', name: 'The Sea of Cloud', spots: none, camps: [], areaAt: () => ({ id: 'sea', name: 'The Sea of Cloud' }), roomD: () => -5, at: () => ({ y: -17, skin: 0, line: 9, path: 0, pave: 0, water: 2.9 }), fine: undefined, bend: undefined, onGround: undefined, morph: null, ground: null, heave: undefined, melt: undefined, slam: '', pitch: 20, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v.value?.clone ? v.value.clone() : v.value }])),
    build: ctx => { const t = fog.tick; fog.build({ ...ctx, kit: () => new Kit(), fires: [], grass: [], plants: [[], [], [], []], trees: [], bodyGrass: [] }); fog.tick = t; },
    after(ctx) { boat = createBoat(ctx).group; ctx.scene.add(boat); snake = createSerpent(ctx.U, fog.mist.head); ctx.scene.add(snake.group); },
    tick(dt, p, v) { v.uHigh.value = 1; v.uThin.value = 1; v.uSwell.value = 0; v.uWide.value = 1; v.uCeil.value = 999; } };
  w = createLand(scene, def, opts); const U = w.U, A = new THREE.Vector3(), hero = new THREE.Vector3(), at = new THREE.Vector3(1.05 * .33, .05, 1.8), focus = new THREE.Vector3(); let time = 24;
  const pose = t => { const o = off(t), v = view(t), lift = -.2 + sin(t * 1.15) * .11 + sin(t * .53 + 1) * .06, z = B[1] + o; boat.position.set(B[0], 6.05 + lift, z); boat.rotation.set(.02 + sin(t * 1.15 + 1.1) * .028, -.06 + sin(t * .7) * .02, .03 + sin(t * .85) * .035); boat.updateMatrixWorld(); hero.copy(at).applyMatrix4(boat.matrixWorld);
    const s = v.snake; s.zh += o; if (s.at) s.at[2] += o; else s.at = [B[0], 6.5, z - 2]; s.ph -= o; snake.set(s, 24 + t); U.uLamp.value.set(B[0], 7.9, z - 3.7); U.uDyn.value[0].set(B[0], 8.1, z - 3.3, 9); U.uDynC.value[0].set('#ff9d45').multiplyScalar(1.6); return v; };
  pose(0);
  return Object.assign(w, { safe: () => null, begin() {}, warm() {}, sea: true,
    sail({ sfx, shake, title = () => {}, ended }) { let t = 0, last = 0, v = pose(0); const on = (T, f) => { if (last < T && t >= T) f(); };
      const c = { focus, veil: 1, who: { x: 0, y: 0, z: 0, dx: 0, dz: -1, an: 'idle' }, done: false, get t() { return t; },
        update(dt) { last = t; t = min(END, t + dt); v = pose(t); const h = c.who; h.x = hero.x; h.y = hero.y; h.z = hero.z; const back = t >= 3.8 && t < 9.6; h.dx = back ? 1 : .6; h.dz = back ? .2 : -1; focus.copy(hero); c.veil = max(1 - sm(0, 1.3, t), sm(END - 1.7, END - .3, t));
          on(.5, title); on(1.2, () => sfx('groan', { pitch: .5, vol: .35 })); on(2.2, () => shake(.2)); on(4.3, () => { sfx('quake', { vol: .8 }); shake(.6); }); on(5.6, () => { sfx('groan', { pitch: .55, vol: 1 }); shake(.35); }); on(8.2, () => { sfx('quake', { vol: .5 }); shake(.3); }); on(10.2, () => sfx('groan', { pitch: .45, vol: .5 })); on(13.4, () => sfx('quake', { vol: .3 }));
          if (t >= END && !c.done) { c.done = true; ended(); } },
        view(cam, asp) { const o = off(t); cam.position.set(v.cam[0], v.cam[1], v.cam[2] + o); cam.lookAt(A.set(v.to[0], v.to[1], v.to[2] + o)); cam.fov = asp < .8 ? v.fov : v.fov * .74; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } }; return c; } });
}
