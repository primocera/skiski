// The fog land in the game: asleep, or, above the cloud, the giant up to his chest with his open hand (rising).
// She steps onto his face and he wakes. She slides down off him and runs; the land rolls up behind her, on through the hills (body.js), where he gets up and his hand lifts her into the cloud. Here she arrives above it; out along his finger he takes her down again.
import * as THREE from 'three';
import { createLand } from './land.js';
import { createEdge } from './heave.js';
import { fog, setState, takeTick, takeCup, POSE, TRACK, onFace, upHead } from './fog.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const FOOT = [1.6, -29.6], GATEWAY = [-1.4, 3]; // where a save opens: at the foot of the beard, or before the gate
const SWELL = 9.4, HIGH = [-2.7, 17.4, -27.6, .16]; // his hand, held up before his face
export function createFog(scene, opts) {
  const S = {}, u = fog.uniforms, HERO = { x: 0, z: 0 }; let act = '', aloft = false, awake = false, camera = null, all = false; const edge = createEdge(u, () => S.asleep.w);
  const make = name => { if (S[name]) return; const g = new THREE.Group(); g.visible = false; scene.add(g); setState(name); const def = { ...fog }, w = createLand(g, def, opts); def.tick = takeTick(); S[name] = { g, w, cup: takeCup(), wide: u.uWide.value, ceil: u.uCeil.value, lamp: u.uLamp.value.clone() }; };
  const show = name => { edge.stop(); const run = name === 'awake'; if (run) name = 'asleep'; make(name); all = false; const o = S[name], t = act ? S[act].w.U.uTime.value : 0; for (const k in S) S[k].g.visible = k === name; act = name; aloft = false; awake = run; POSE.arm = 1; if (t) o.w.U.uTime.value = t; u.uWide.value = o.wide; u.uCeil.value = o.ceil; u.uLamp.value.copy(o.lamp); u.uWarm.value.set(1, .56, .20); u.uLift.value = u.uRise.value = u.uEye.value = 0; u.uOpen.value = name === 'rising' ? 0 : 1; u.uBody.value = name === 'rising' ? 1 : 0; u.uFall.value = name === 'standing' ? .10 : 1; POSE.hands[0] = POSE.hands[1] = name === 'rising' ? 0 : 1; POSE.stand = 1; POSE.step = 0; POSE.cup = null; POSE.sea = POSE.high = 0; u.uMoon.value.set(.34, .20, -.92).normalize(); scene.fog = o.g.fog; scene.background = o.g.background; if (run) { u.uEye.value = 1; edge.start(-36); } };
  const breath = () => Math.sin(S[act].w.U.uTime.value * .52) * .16, up = () => { POSE.cup = [HIGH[0], HIGH[1] + breath(), HIGH[2], HIGH[3]]; };
  const high = () => { u.uLift.value = 0; u.uRise.value = 1; u.uEye.value = 1; u.uCeil.value = 999; u.uFall.value = .12; POSE.hands[0] = POSE.hands[1] = 0; POSE.sea = SWELL; POSE.high = 1; u.uMoon.value.set(.165, .080, -.98).normalize(); up(); };
  const api = {
    // builds what is needed, all of it at once and behind the dark: later nothing has to be made. He always lies asleep when she comes
    begin() { for (const n of ['asleep', 'rising']) make(n); show('asleep'); },
    get stages() { return ['asleep', 'awake', 'rising']; }, get stage() { return act; }, show, uniforms: u, warm() { all = true; u.uOpen.value = 1; if (awake) S.asleep.w.cull(null); if (act !== 'asleep') { POSE.cup = [...HIGH]; POSE.hands[0] = POSE.hands[1] = 1; } }, get aloft() { return aloft; },
    get awake() { return awake; }, onFace: (x, z) => act === 'asleep' && !awake && onFace(x, z), safe: (x, z) => act === 'asleep' ? z < -30 && upHead(x, z) > -14 ? FOOT : null : GATEWAY,
    heightAt: (x, z) => aloft ? S[act].cup.heightAt(x, z) : S[act].w.heightAt(x, z), collide: (p, r) => { if (aloft) return S[act].cup.hold(p); S[act].w.collide(p, r); return awake ? edge.hold(p) : p; }, areaAt: (x, z) => aloft ? { id: 'aloft', name: 'Above the Clouds' } : S[act].w.areaAt(x, z),
    get tips() { const p = aloft ? S[act].cup.tip() : [0, 0]; return { x: p[0], z: p[1] }; }, atTips: (x, z) => aloft && S[act].cup.out(x, z) > 10.3,
    update(dt, p, cam, ...a) { camera = cam || camera; if (aloft) up(); if (awake) edge.update(dt, p); S[act].w.update(dt, p, cam, ...a); if (awake && camera && !all) S.asleep.w.cull(camera); },
  };
  const watch = keys => { // the camera: [time, from, to, field of view upright and wide]
    const A = new THREE.Vector3(), B = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); return (cam, asp, t, k, lift = 0) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], e = ease(t, a[0], b[0]), f = asp < .8 ? 3 : 4, p = mix3(a[1], b[1], e), l = mix3(a[2], b[2], e); A.set(p[0], p[1] + lift, p[2]); M.lookAt(A, B.set(l[0], l[1] + lift, l[2]), top); Q.setFromRotationMatrix(M); cam.position.lerp(A, k); cam.quaternion.slerp(Q, k); cam.fov = mix(cam.own ?? 30, mix(a[f], b[f], e), k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; };
  // Both rides run by the clock. who: { x, y, z, dx, dz, an } is where she is; veil how thick the cloud lies over the picture
  const ride = (step, view, end, onEnd) => { let t = 0, last = 0, done = false; const at = (T, f) => { if (last < T && t >= T) f(); }, c = { focus: null, veil: 0, who: null, get t() { return t; }, get done() { return done; }, update(dt) { last = t; t += dt; step(t, at, c); if (t >= end && !done) { done = true; c.focus = null; onEnd(); } }, view: (cam, asp) => view(cam, asp, t) }; return c; };
  // she stands on his cheek: a crack, it closes once more, then the eye is open right beside her. The hill tips, and she slides down his beard on her feet; from there she has to run
  api.wake = ({ sfx, shake, from, ended, steer = () => 0 }) => { let side = 0, was = 0;
    const cam = watch([[0, [-2.2, 20.5, -32.5], [-1.9, 11.7, -44.3], 38, 26], [4.9, [-2.0, 19.8, -33.4], [-1.8, 11.8, -44.6], 38, 26], [6.4, [1.8, 23.5, -17], [-.3, 9.6, -39], 48, 38], [9, [1.4, 25, -11], [.4, 9, -32], 44, 36]]);
    return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: -1, an: 'idle' }, k = ease(t, 0, .8);
      at(.1, () => { sfx('quake', { vol: .4 }); shake(.2); }); at(.9, () => sfx('groan', { vol: .8 })); at(2.6, () => { sfx('quake', { vol: .5 }); shake(.35); }); at(4.0, () => { sfx('groan', { pitch: .85 }); sfx('quake'); shake(.7); w.dz = 1; });
      u.uEye.value = clamp(.34 * ease(t, .8, 1.4) - .30 * ease(t, 1.8, 2.1) + .96 * ease(t, 2.4, 3.6)); const q = clamp((t - 4.5) / 2.7), n = TRACK.length - 1; if (q <= 0) { w.x = mix(from.x, TRACK[0][0], k); w.z = mix(from.z, TRACK[0][1], k); } else { const f = q ** 1.5 * n * .9999, i = f | 0; w.x = mix(TRACK[i][0], TRACK[i + 1][0], f - i); w.z = mix(TRACK[i][1], TRACK[i + 1][1], f - i); } w.slide = q > 0 && q < 1; if (q > .12) { side = clamp(side + steer() * (t - was) * 2.6, -1.1, 1.1); w.x += side * ease(q, .12, .5); } was = t; at(4.5, () => { sfx('quake'); shake(.6); }); at(6, () => { sfx('groan', { pitch: .8 }); shake(.5); }); w.y = S.asleep.w.heightAt(w.x, w.z);
    }, (c, asp, t) => cam(c, asp, t, ease(t, 0, 1.4) * (1 - ease(t, 7.0, 8.2))), 7.6, () => { awake = true; u.uEye.value = 1; edge.start(-38); ended(); });
  };
  // out of the cloud into the open: she stands in the hollow of his palm
  api.arrive = ({ ended }) => { show('rising'); u.uOpen.value = 1; high(); aloft = true; const cup = S.rising.cup; cup.set(...POSE.cup); return ride((t, at, c) => { const [x, z] = cup.palm(); cup.set(...POSE.cup); c.who ||= { dx: 0, dz: -1, an: 'idle' }; c.who.x = x; c.who.z = z; c.who.y = cup.heightAt(x, z); c.veil = 1 - ease(t, .1, 1.7); }, () => {}, 2, ended); };
  // out along the finger: the hand sinks into the cloud; it is laid down in the hills
  api.down = ({ sfx, shake, from, ended }) => { const o = S.rising.cup; return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: 1, an: 'idle' }; at(.1, () => { sfx('groan', { pitch: .7, vol: .7 }); shake(.25); }); c.veil = ease(t, 2.2, 3.1); aloft = false; POSE.cup = [HIGH[0], HIGH[1] + breath() * (1 - ease(t, 0, 1)) - 7 * ease(t, .5, 4.2), HIGH[2], HIGH[3]]; o.set(...POSE.cup); w.y = o.heightAt(w.x, w.z); }, () => {}, 3.2, ended); };
  const extra = Object.getOwnPropertyDescriptors(api);
  return new Proxy(api, { get: (o, k) => k in extra ? o[k] : S[act]?.w[k], has: (o, k) => k in extra || !!S[act] && k in S[act].w, set: (o, k, v) => { S[act].w[k] = v; return true; } });
}
