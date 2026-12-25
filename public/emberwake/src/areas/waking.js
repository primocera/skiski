// The fog land in the game. The hill exists three times: asleep, breaking open, and as the hollow he leaves behind; only one of them is ever seen.
// She steps onto his face and he wakes. She runs down off him, he gets up behind her until only his legs are left under the cloud. At his feet one of his two hands comes down (POSE.arm: the same arm no longer hangs then), and lifts her over the cloud; out along his finger he sets her down again.
import * as THREE from 'three';
import { createLand } from './land.js';
import { fog, setState, takeTick, takeCup, POSE, TRACK, onFace, upHead } from './fog.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const FOOT = [1.6, -29.6], GATEWAY = [-1.4, 3]; // where a save opens: at the foot of the beard, or before the gate
const LIFT = 34, SWELL = 9.4, HIGH = [-2.7, 17.4, -27.6, .16], DOWN = [.3, 0, -24.6, .06], SET = [2.4, -6.4], LOOK = [2.4, -5.6], ELBOW = [-5, 11, -7]; // his hand: held up before his face, and laid down at the path
export function createFog(scene, opts) {
  const S = {}, u = fog.uniforms, HERO = { x: 0, z: 0 }; let act = '', aloft = false, tail = null, awake = false, lifted = false;
  const make = name => { if (S[name]) return; const g = new THREE.Group(); g.visible = false; scene.add(g); setState(name); const def = { ...fog }, w = createLand(g, def, opts); def.tick = takeTick(); S[name] = { g, w, cup: takeCup(), wide: u.uWide.value, ceil: u.uCeil.value, lamp: u.uLamp.value.clone() }; };
  const show = name => { make(name); const o = S[name], t = act ? S[act].w.U.uTime.value : 0; for (const k in S) S[k].g.visible = k === name; act = name; aloft = false; tail = null; awake = false; POSE.arm = 1; if (t) o.w.U.uTime.value = t; u.uWide.value = o.wide; u.uCeil.value = o.ceil; u.uLamp.value.copy(o.lamp); u.uWarm.value.set(1, .56, .20); u.uLift.value = u.uRise.value = u.uEye.value = 0; u.uOpen.value = name === 'rising' ? 0 : 1; u.uBody.value = name === 'rising' ? 1 : 0; u.uFall.value = name === 'standing' ? .10 : 1; POSE.hands[0] = POSE.hands[1] = name === 'rising' ? 0 : 1; POSE.stand = 1; POSE.step = 0; POSE.cup = null; POSE.sea = POSE.high = 0; u.uMoon.value.set(.34, .20, -.92).normalize(); scene.fog = o.g.fog; scene.background = o.g.background; };
  const breath = () => Math.sin(S[act].w.U.uTime.value * .52) * .16, up = () => { POSE.cup = [HIGH[0], HIGH[1] + breath(), HIGH[2], HIGH[3]]; };
  const high = () => { u.uLift.value = 0; u.uRise.value = 1; u.uEye.value = 1; u.uCeil.value = 999; u.uFall.value = .12; POSE.hands[0] = POSE.hands[1] = 0; POSE.sea = SWELL; POSE.high = 1; u.uMoon.value.set(.165, .080, -.98).normalize(); up(); };
  const api = {
    // builds what is needed, all of it at once and behind the dark: later nothing has to be made. He always lies asleep when she comes
    begin() { for (const n of ['asleep', 'rising', 'standing']) make(n); lifted = false; show('asleep'); },
    get stages() { return Object.keys(S); }, get stage() { return act; }, show, uniforms: u, warm() { u.uOpen.value = 1; if (act !== 'asleep') POSE.cup = [...HIGH]; if (act === 'rising') POSE.hands[0] = POSE.hands[1] = 1; }, get aloft() { return aloft; },
    get awake() { return awake; }, get waits() { return act === 'standing' && !lifted; }, onFace: (x, z) => act === 'asleep' && !awake && onFace(x, z), off: (x, z) => awake && since > 7 && z > -9, atFeet: (x, z) => act === 'standing' && !lifted && z < -8.5, safe: (x, z) => act === 'asleep' ? z < -30 && upHead(x, z) > -14 ? FOOT : null : GATEWAY,
    heightAt: (x, z) => aloft ? S[act].cup.heightAt(x, z) : S[act].w.heightAt(x, z), collide: (p, r) => aloft ? S[act].cup.hold(p) : S[act].w.collide(p, r), areaAt: (x, z) => aloft ? { id: 'aloft', name: 'Above the Clouds' } : S[act].w.areaAt(x, z),
    get tips() { const p = aloft ? S[act].cup.tip() : [0, 0]; return { x: p[0], z: p[1] }; }, atTips: (x, z) => aloft && S[act].cup.out(x, z) > 10.3,
    update(dt, p, ...a) { if (aloft) up(); if (tail) tail(dt); if (awake && act === 'rising' && u.uRise.value > .05 && p.z < -20) p.z = Math.min(-20, p.z + 3 * dt); S[act].w.update(dt, p, ...a); },
  };
  const watch = keys => { // the camera: [time, from, to, field of view upright and wide]
    const A = new THREE.Vector3(), B = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); return (cam, asp, t, k, lift = 0) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], e = ease(t, a[0], b[0]), f = asp < .8 ? 3 : 4, p = mix3(a[1], b[1], e), l = mix3(a[2], b[2], e); A.set(p[0], p[1] + lift, p[2]); M.lookAt(A, B.set(l[0], l[1] + lift, l[2]), top); Q.setFromRotationMatrix(M); cam.position.lerp(A, k); cam.quaternion.slerp(Q, k); cam.fov = mix(cam.own ?? 30, mix(a[f], b[f], e), k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; };
  // Both rides run by the clock. who: { x, y, z, dx, dz, an } is where she is; veil how thick the cloud lies over the picture
  const ride = (step, view, end, onEnd, t0 = 0) => { let t = t0, last = t0, done = false; const at = (T, f) => { if (last < T && t >= T) f(); }, c = { focus: null, veil: 0, who: null, get t() { return t; }, get done() { return done; }, update(dt) { last = t; t += dt; step(t, at, c); if (t >= end && !done) { done = true; c.veil = 0; c.focus = null; onEnd(); } }, view: (cam, asp) => view(cam, asp, t) }; return c; };
  let since = 0; const getUp = () => { let q = since = 0; tail = dt => { since = q += dt; u.uOpen.value = ease(q, 0, 4); u.uFall.value = ease(q, 0, 1); POSE.hands[0] = ease(q, .1, 1.2) ** 1.4; POSE.hands[1] = ease(q, .8, 2) ** 1.4; u.uRise.value = .04 * ease(q, 0, .8) + .72 * ease(q, 1.6, 7); }; };
  // she stands on his cheek: a crack, it closes once more, then the eye is open right beside her. The hill tips, and she slides down his beard on her feet; from there she has to run
  api.wake = ({ sfx, shake, from, ended }) => {
    const cam = watch([[0, [-2.2, 20.5, -32.5], [-1.9, 11.7, -44.3], 38, 26], [4.9, [-2.0, 19.8, -33.4], [-1.8, 11.8, -44.6], 38, 26], [6.4, [1.8, 23.5, -17], [-.3, 9.6, -39], 48, 38], [9, [1.4, 25, -11], [.4, 9, -32], 44, 36]]);
    return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: -1, an: 'idle' }, k = ease(t, 0, .8);
      at(.1, () => { sfx('quake', { vol: .4 }); shake(.2); }); at(.9, () => sfx('groan', { vol: .8 })); at(2.6, () => { sfx('quake', { vol: .5 }); shake(.35); }); at(4.0, () => { sfx('groan', { pitch: .85 }); sfx('quake'); shake(.7); w.dz = 1; });
      u.uEye.value = clamp(.34 * ease(t, .8, 1.4) - .30 * ease(t, 1.8, 2.1) + .96 * ease(t, 2.4, 3.6)); const q = clamp((t - 4.5) / 4.4), n = TRACK.length - 1; if (q <= 0) { w.x = mix(from.x, TRACK[0][0], k); w.z = mix(from.z, TRACK[0][1], k); } else { const f = q ** 1.5 * n * .9999, i = f | 0; w.x = mix(TRACK[i][0], TRACK[i + 1][0], f - i); w.z = mix(TRACK[i][1], TRACK[i + 1][1], f - i); } w.slide = q > 0 && q < 1; at(4.5, () => { sfx('quake'); shake(.6); }); at(6, () => { sfx('groan', { pitch: .8 }); shake(.5); }); c.veil = ease(t, 8.5, 8.9) * (1 - ease(t, 9.1, 9.7)) * .94; at(9, () => { show('rising'); u.uEye.value = 1; }); w.y = S[act].w.heightAt(w.x, w.z);
    }, (c, asp, t) => cam(c, asp, t, ease(t, 0, 1.4) * (1 - ease(t, 7.6, 8.8))), 9.5, () => { awake = true; u.uEye.value = 1; getUp(); ended(); });
  };
  // straight from the slide: the fog closes over her, and when it clears the hill is gone. There is only the islet, and his legs
  api.rise = ({ sfx, shake, from, ended }) => {
    const focus = new THREE.Vector3(.5, 9, -14), cam = watch([[0, [4.2, 20.5, 16.0], [.3, 10.5, -22], 54, 48], [2, [4.2, 20.5, 16.0], [.3, 10.8, -25], 54, 48], [8, [4.2, 18.5, 14.0], [.2, 14.5, -29], 54, 46], [12, [4.2, 16.5, 12.0], [.2, 19, -31], 56, 48], [14.2, [4.2, 15, 11.0], [.2, 27, -33], 58, 50], [14.6, [5.2, 13.2, 10.0], [.4, 22, -46], 60, 50], [21, [5.2, 13.6, 9.0], [.4, 19.5, -46], 58, 48]]);
    return ride((s, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: 1, an: 'run' }, t = s + 6.2;
      c.veil = Math.max(ease(s, .3, .8) * (1 - ease(s, 1.0, 1.8)) * .94, ease(s, 12.5, 13.7) * (1 - ease(s, 14.6, 16.4))); at(.9, () => { show('rising'); u.uEye.value = 1; c.focus = focus; });
      if (act !== 'standing') { w.x = from.x; w.z = from.z; w.an = 'idle'; } else if (s < .9) { w.z = from.z + s * 5; w.x = mix(from.x, 2, ease(s, 0, .9)); } else { const k = ease(s, .9, 2.4); w.x = LOOK[0]; w.z = mix(-9, LOOK[1], k); w.an = k < 1 ? 'run' : 'idle'; w.dz = k < 1 ? 1 : -1; }
      if (false) {
        const o = 6.5 + (t - 7.1) * 1.3; at(1.0, () => { sfx('quake'); shake(.55); }); at(2.3, () => { sfx('quake', { vol: .8 }); shake(.45); }); u.uOpen.value = .35 * ease(o, 6.5, 7.6) + .25 * ease(o, 8.3, 9.2) + .40 * ease(o, 12.2, 15.5); u.uFall.value = ease(o, 6.5, 8) * (.45 + .55 * ease(o, 12, 14));
        // the hands come up out of the cloud and fall on the hill, first one, then the other; he pushes, sinks back, and pushes again
        const g = ease(t, 16.6, 18.6); POSE.hands[0] = ease(o, 7.6, 9.0) ** 1.4 * (1 - g); POSE.hands[1] = ease(o, 9.3, 10.8) ** 1.4 * (1 - g); at(2.77, () => { sfx('thump'); shake(.8); }); at(4.2, () => { sfx('thump', { pitch: .9 }); shake(.9); }); at(4.8, () => sfx('groan', { pitch: .85 })); at(5.8, () => { sfx('quake'); shake(.4); }); at(6.9, () => { sfx('groan', { pitch: .75 }); sfx('quake'); shake(.6); }); at(8.5, () => { sfx('quake', { vol: .8 }); shake(.45); });
        u.uRise.value = .02 * ease(o, 6.5, 7) + .24 * ease(o, 11.5, 13.0) - .07 * ease(o, 13.1, 13.9) + .83 * ease(o, 14.1, 18.3) - .02 * ease(o, 18.2, 19.2) + (o > 12 && o < 18 ? .004 * Math.sin(o * 23) : 0); const f = 1 - ease(o, 11.5, 14); u.uWarm.value.set(f, .56 * f, .20 * f);
        u.uLift.value = LIFT * clamp((t - 17.5) / 3.6) ** 1.9; at(11.3, () => { sfx('groan', { pitch: .7 }); sfx('quake'); shake(.8); }); at(13.4, () => { sfx('quake'); shake(.8); });
      }
      at(14.3, () => { show('standing'); c.focus = focus; POSE.step = 1; }); if (act === 'standing') { POSE.step = 1 - ease(s, 16.3, 17.3) ** 2; u.uFall.value = 1 - .9 * ease(s, 17.5, 20); at(17.25, () => { sfx('thump', { pitch: .7 }); sfx('quake'); shake(1); }); }
      w.y = S[act].w.heightAt(w.x, w.z);
    }, (c, asp, s) => cam(c, asp, s, 0), 18, () => { POSE.step = 0; ended(); }, 12.4);
  };
  // at his feet: his left arm goes up into the cloud, and the same hand comes down open before her
  api.lift = ({ sfx, shake, from, ended }) => {
    const foot = S.standing.w, cup = S.standing.cup, y0 = Math.max(...[-19, -16, -13].map(z => foot.heightAt(1, z))) + .9, cam = watch([[0, [1.6, 15.5, 12], [.8, 17, -30], 58, 48], [2.6, [1.6, 15.5, 12], [.8, 17, -30], 58, 48], [6, [1.8, 19.5, 9.5], [1.4, 12.2, -13], 50, 42], [10.2, [1.6, 19.5, 6], [.8, 12.5, -17], 50, 42], [14, [1.6, 20, 6], [.6, 27, -20], 54, 46], [18, [1.6, 20, 6], [.6, 27, -20], 54, 46]]); let hop = null;
    return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: -1, an: 'idle' }; c.veil = ease(t, 12.6, 13.5) * (1 - ease(t, 13.8, 15.2));
      if (act === 'standing') { c.focus ||= new THREE.Vector3(.5, 9, -9); at(.1, () => { sfx('groan', { pitch: .75 }); shake(.35); }); POSE.arm = 1 - ease(t, .2, 2.4);
        const k = ease(t, 2.4, 6), v = 30 * clamp((t - 10) / 3.6) ** 1.9; if (t > 2.4) { POSE.cup = [DOWN[0] - 6 * (1 - k), y0 + 24 * (1 - k) + v, DOWN[2] - 5 * (1 - k), DOWN[3], ELBOW]; cup.set(...POSE.cup); } at(5.8, () => { sfx('thump', { pitch: .8 }); shake(.8); }); at(10, () => { sfx('quake'); shake(.6); sfx('groan', { pitch: .7, vol: .7 }); }); at(11.8, () => { sfx('quake'); shake(.5); });
        if (t < 6.4) { const q = ease(t, .2, 1.8); w.x = mix(from.x, SET[0], q); w.z = mix(from.z, SET[1], q); w.y = foot.heightAt(w.x, w.z); const go = q > 0 && q < 1; w.an = go ? 'run' : 'idle'; w.dz = go && SET[1] > from.z ? 1 : -1; }
        else { const [x, z] = cup.tip(), [px, pz] = cup.palm(), g = ease(t, 6.4, 7.3), q = clamp((t - 7.3) / 1.9); hop ||= [w.x, w.y, w.z]; w.dz = -1; if (q <= 0) { w.x = mix(hop[0], x, g); w.z = mix(hop[2], z, g); w.y = mix(hop[1], cup.heightAt(x, z), g) + Math.sin(Math.PI * g) * .9; } else { w.x = mix(x, px, q); w.z = mix(z, pz, q); w.y = cup.heightAt(w.x, w.z); } w.an = q < 1 ? 'run' : 'idle'; } }
      at(13.6, () => { show('rising'); u.uOpen.value = 1; high(); aloft = lifted = true; c.focus = null; S.rising.cup.set(...POSE.cup); const [x, z] = S.rising.cup.palm(); w.x = x; w.z = z; w.an = 'idle'; w.dz = -1; }); if (aloft) w.y = S.rising.cup.heightAt(w.x, w.z);
    }, (c, asp, t) => cam(c, asp, t, t < 6 ? ease(t, 0, 1.6) : t < 13.6 ? 1 : 0), 15.6, ended);
  };
  // out along the finger: the hand sinks through the cloud and lies down at the path; he stays standing behind her
  api.down = ({ sfx, shake, from, ended }) => {
    const o = S.rising.cup, foot = S.standing.w, y0 = Math.max(...[-19, -16, -13].map(z => foot.heightAt(1, z))) + .9, L = [DOWN[0], y0, DOWN[2], DOWN[3]], cam = watch([[0, [.9, 24, 15], [.7, 17, -14], 50, 44], [5.2, [.9, 24, 15], [.7, 17, -14], 50, 44], [9, [1.8, 21.4, 8.5], [1.6, 12.4, -11.5], 46, 38], [20, [1.8, 21.4, 8.5], [1.6, 12.4, -11.5], 46, 38]]);
    return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: 1, an: 'idle' }; at(.1, () => { sfx('groan', { pitch: .7, vol: .7 }); shake(.25); }); c.veil = ease(t, 2.2, 3.1) * (1 - ease(t, 3.4, 5.0));
      if (act === 'rising') { aloft = false; POSE.cup = [HIGH[0], HIGH[1] + breath() * (1 - ease(t, 0, 1)) - 7 * ease(t, .5, 4.2), HIGH[2], HIGH[3]]; o.set(...POSE.cup); w.y = o.heightAt(w.x, w.z); }
      at(3.2, () => { show('standing'); POSE.arm = 0; c.focus = new THREE.Vector3(.5, 9, -9); sfx('quake', { vol: .4 }); });
      if (act === 'standing') { const k = ease(t, 3.2, 8.2), cup = S.standing.cup; POSE.cup = [L[0], L[1] + 17 * (1 - k), L[2], L[3], ELBOW]; cup.set(...POSE.cup); at(8.0, () => { sfx('thump', { pitch: .8 }); shake(.7); }); const [x, z] = cup.tip(), g = ease(t, 8.5, 9.8), y = cup.heightAt(x, z); w.x = mix(x, SET[0], g); w.z = mix(z, SET[1], g); w.y = mix(y, foot.heightAt(...SET), g) + Math.sin(Math.PI * g) * .5; w.an = g > 0 && g < 1 ? 'run' : 'idle'; w.dx = 0; w.dz = 1; }
    }, (c, asp, t) => cam(c, asp, t, Math.min(ease(t, 1.6, 3.1), 1 - ease(t, 9.4, 11.2))), 11.2, () => { let q = 0; tail = dt => { q += dt; const k = ease(q, .2, 5); POSE.cup = k < 1 ? [mix(L[0], -9, k), L[1] + 24 * k * k, mix(L[2], -30, k), L[3], ELBOW] : null; POSE.arm = ease(q, 5, 7.6); if (q >= 7.6) tail = null; }; ended(); });
  };
  const extra = Object.getOwnPropertyDescriptors(api);
  return new Proxy(api, { get: (o, k) => k in extra ? o[k] : S[act]?.w[k], has: (o, k) => k in extra || !!S[act] && k in S[act].w, set: (o, k, v) => { S[act].w[k] = v; return true; } });
}
