// The fog land in the game. The hill exists three times: asleep, breaking open, and as the hollow he leaves behind; only one of them is ever seen.
// She steps onto his face and he wakes. She holds on to his beard while he pushes himself up, he takes her on his open hand and lifts her over the cloud; out along his finger he sets her down again.
import * as THREE from 'three';
import { createLand } from './land.js';
import { fog, setState, takeTick, takeCup, POSE, HELD, TRACK, onFace, upHead } from './fog.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const FOOT = [1.6, -29.6], GATEWAY = [-1.4, 3]; // where a save opens: at the foot of the beard, or before the gate
const LIFT = 34, SWELL = 9.4, HIGH = [-2.7, 17.4, -27.6, .16], DOWN = [.3, 0, -24.6, .06], SET = [2.4, -6.4]; // his hand: held up before his face, and laid down at the path
export function createFog(scene, opts) {
  const S = {}, u = fog.uniforms, HERO = { x: 0, z: 0 }; let act = '', aloft = false, tail = null;
  const make = name => { if (S[name]) return; const g = new THREE.Group(); g.visible = false; scene.add(g); setState(name); const def = { ...fog }, w = createLand(g, def, opts); def.tick = takeTick(); S[name] = { g, w, cup: takeCup(), wide: u.uWide.value, ceil: u.uCeil.value, lamp: u.uLamp.value.clone() }; };
  const show = name => { make(name); const o = S[name], t = act ? S[act].w.U.uTime.value : 0; for (const k in S) S[k].g.visible = k === name; act = name; aloft = false; tail = null; if (t) o.w.U.uTime.value = t; u.uWide.value = o.wide; u.uCeil.value = o.ceil; u.uLamp.value.copy(o.lamp); u.uWarm.value.set(1, .56, .20); u.uLift.value = u.uRise.value = u.uEye.value = 0; u.uOpen.value = name === 'rising' ? 0 : 1; u.uBody.value = name === 'rising' ? 1 : 0; u.uFall.value = name === 'standing' ? .10 : 1; POSE.hands[0] = POSE.hands[1] = name === 'rising' ? 0 : 1; POSE.stand = 1; POSE.step = 0; POSE.cup = null; POSE.sea = POSE.high = 0; u.uMoon.value.set(.34, .20, -.92).normalize(); scene.fog = o.g.fog; scene.background = o.g.background; };
  const breath = () => Math.sin(S[act].w.U.uTime.value * .52) * .16, up = () => { POSE.cup = [HIGH[0], HIGH[1] + breath(), HIGH[2], HIGH[3]]; };
  const high = () => { u.uLift.value = 0; u.uRise.value = 1; u.uEye.value = 1; u.uCeil.value = 999; u.uFall.value = .12; POSE.hands[0] = POSE.hands[1] = 0; POSE.sea = SWELL; POSE.high = 1; u.uMoon.value.set(.165, .080, -.98).normalize(); up(); };
  const api = {
    // builds what is needed, all of it at once and behind the dark: later nothing has to be made. He always lies asleep when she comes
    begin() { for (const n of ['asleep', 'rising', 'standing']) make(n); show('asleep'); },
    get stages() { return Object.keys(S); }, get stage() { return act; }, show, uniforms: u, warm() { u.uOpen.value = 1; if (act !== 'asleep') POSE.cup = [...HIGH]; if (act === 'rising') POSE.hands[0] = POSE.hands[1] = 1; }, get aloft() { return aloft; },
    onFace: (x, z) => act === 'asleep' && onFace(x, z), safe: (x, z) => act === 'asleep' ? z < -30 && upHead(x, z) > -14 ? FOOT : null : GATEWAY,
    heightAt: (x, z) => aloft ? S[act].cup.heightAt(x, z) : S[act].w.heightAt(x, z), collide: (p, r) => aloft ? S[act].cup.hold(p) : S[act].w.collide(p, r), areaAt: (x, z) => aloft ? { id: 'aloft', name: 'Above the Clouds' } : S[act].w.areaAt(x, z),
    get tips() { const p = aloft ? S[act].cup.tip() : [0, 0]; return { x: p[0], z: p[1] }; }, atTips: (x, z) => aloft && S[act].cup.out(x, z) > 10.3,
    update(dt, p, ...a) { if (aloft) up(); if (tail) tail(dt); S[act].w.update(dt, p, ...a); },
  };
  const watch = keys => { // the camera: [time, from, to, field of view upright and wide]
    const A = new THREE.Vector3(), B = new THREE.Vector3(), top = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); return (cam, asp, t, k, lift = 0) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], e = ease(t, a[0], b[0]), f = asp < .8 ? 3 : 4, p = mix3(a[1], b[1], e), l = mix3(a[2], b[2], e); A.set(p[0], p[1] + lift, p[2]); M.lookAt(A, B.set(l[0], l[1] + lift, l[2]), top); Q.setFromRotationMatrix(M); cam.position.lerp(A, k); cam.quaternion.slerp(Q, k); cam.fov = mix(cam.own ?? 30, mix(a[f], b[f], e), k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }; };
  // Both rides run by the clock. who: { x, y, z, dx, dz, an } is where she is; veil how thick the cloud lies over the picture
  const ride = (step, view, end, onEnd) => { let t = 0, last = 0, done = false; const at = (T, f) => { if (last < T && t >= T) f(); }, c = { focus: null, veil: 0, who: null, get t() { return t; }, get done() { return done; }, update(dt) { last = t; t += dt; step(t, at, c); if (t >= end && !done) { done = true; c.veil = 0; c.focus = null; onEnd(); } }, view: (cam, asp) => view(cam, asp, t) }; return c; };
  const along = k => { const n = TRACK.length - 1, i = Math.min(n - 1, k * n | 0), f = k * n - i; return [mix(TRACK[i][0], TRACK[i + 1][0], f), mix(TRACK[i][1], TRACK[i + 1][1], f), TRACK[i + 1][0] - TRACK[i][0], TRACK[i + 1][1] - TRACK[i][1]]; };
  api.wake = ({ sfx, shake, from, ended }) => {
    const focus = new THREE.Vector3(0, 9, -36), cam = watch([[0, [-2.2, 20.5, -32.5], [-1.9, 11.7, -44.3], 38, 26], [4.9, [-2.0, 19.8, -33.4], [-1.8, 11.8, -44.6], 38, 26], [7.1, [-1.0, 23.5, -26], [-.2, 11.0, -42], 44, 32], [10.8, [-1.0, 21.2, 23], [.3, 11.2, -27], 54, 48], [15.6, [-.8, 21.0, 14], [.2, 14.4, -29], 54, 46], [18.8, [-1.4, 22.4, -7.5], [-.4, 18.6, -31], 50, 42], [20.6, [-1.4, 22.4, -7.5], [-.4, 18.6, -31], 50, 42], [24, [-.8, 25.5, 6], [0, 18.6, -30], 48, 42], [30, [-.8, 25.5, 6], [0, 18.6, -30], 48, 42]]);
    let hop = null;
    return ride((t, at, c) => {
      const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: -1, an: 'idle' };
      if (act === 'asleep') {
        // she stands on his cheek: a crack, it closes once more, then the eye is open right beside her
        at(.1, () => { sfx('quake', { vol: .4 }); shake(.2); }); at(.9, () => sfx('groan', { vol: .8 })); at(3.0, () => { sfx('quake', { vol: .5 }); shake(.35); }); u.uEye.value = clamp(.34 * ease(t, 1.0, 1.6) - .30 * ease(t, 2.1, 2.4) + .96 * ease(t, 2.8, 4.1));
        at(4.7, () => { sfx('groan', { pitch: .85 }); sfx('quake'); shake(.7); });
        const k = ease(t, 4.8, 6.9); if (k > 0) { const [x, z, dx, dz] = along(k); w.x = x; w.z = z; w.dx = dx; w.dz = dz; w.an = 'run'; } else { w.x = mix(from.x, TRACK[0][0], ease(t, 0, .8)); w.z = mix(from.z, TRACK[0][1], ease(t, 0, .8)); } w.y = S.asleep.w.heightAt(w.x, w.z);
      }
      c.veil = Math.max(ease(t, 6.5, 6.95) * (1 - ease(t, 7.05, 7.8)) * .92, ease(t, 23.3, 24.1) * (1 - ease(t, 24.3, 25.6)));
      at(7.0, () => { show('rising'); u.uEye.value = 1; c.focus = focus; w.an = 'climb'; });
      if (act === 'rising' && !aloft) {
        const o = 6.5 + (t - 7.1) * 1.3; at(7.2, () => { sfx('quake'); shake(.55); }); at(8.5, () => { sfx('quake', { vol: .8 }); shake(.45); }); u.uOpen.value = .35 * ease(o, 6.5, 7.6) + .25 * ease(o, 8.3, 9.2) + .40 * ease(o, 12.2, 15.5); u.uFall.value = ease(o, 6.5, 8) * (.45 + .55 * ease(o, 12, 14));
        // the hands come up out of the cloud and fall on the hill, first one, then the other; he pushes, sinks back, and pushes again
        const g = ease(t, 16.9, 18.8); POSE.hands[0] = ease(o, 7.6, 9.0) ** 1.4 * (1 - g); POSE.hands[1] = ease(o, 9.3, 10.8) ** 1.4 * (1 - g); at(8.97, () => { sfx('thump'); shake(.7); }); at(10.4, () => { sfx('thump', { pitch: .9 }); shake(.8); }); at(11.0, () => sfx('groan', { pitch: .85 })); at(12.0, () => { sfx('quake'); shake(.4); }); at(13.1, () => { sfx('groan', { pitch: .75 }); sfx('quake'); shake(.6); }); at(14.7, () => { sfx('quake', { vol: .8 }); shake(.45); });
        const e = u.uRise.value = .02 * ease(o, 6.5, 7) + .24 * ease(o, 11.5, 13.0) - .07 * ease(o, 13.1, 13.9) + .83 * ease(o, 14.1, 18.3) - .02 * ease(o, 18.2, 19.2) + (o > 12 && o < 18 ? .004 * Math.sin(o * 23) : 0), f = 1 - ease(o, 11.5, 14); u.uWarm.value.set(f, .56 * f, .20 * f);
        // his open hand comes up before her, she steps across, and then all of him goes up through the cloud
        const h = ease(t, 16.4, 18.9), v = u.uLift.value = LIFT * clamp((t - 20.6) / 3.6) ** 1.9; if (h > 0) POSE.cup = [mix(-15, HIGH[0], h), mix(-6, HIGH[1] - 2.2, h) + 2.2 * ease(t, 20.3, 21.6) + v, mix(-12, HIGH[2], h), mix(.7, HIGH[3], h)]; at(18.7, () => sfx('groan', { pitch: .7, vol: .7 })); at(20.6, () => { sfx('quake'); shake(.6); }); at(22.2, () => { sfx('quake'); shake(.7); }); u.uCeil.value = 33 + v;
        const [x, y, z] = HELD(e, v); w.dx = 0; w.dz = -1; w.x = x; w.y = y + .1; w.z = z + .35;
        if (t > 19.0) { S.rising.cup.set(...POSE.cup); const [px, pz] = S.rising.cup.palm(), k = ease(t, 19.1, 20.2), Y = S.rising.cup.heightAt(px, pz); hop ||= [w.x, w.y, w.z]; w.x = mix(hop[0], px, k); w.z = mix(hop[2], pz, k); w.y = mix(hop[1], Y, k) + Math.sin(Math.PI * k) * .9; w.dz = k < 1 ? 1 : -1; w.an = k < 1 ? 'run' : 'idle'; }
      }
      at(24.2, () => { high(); aloft = true; c.focus = null; S.rising.cup.set(...POSE.cup); const [x, z] = S.rising.cup.palm(); w.x = x; w.z = z; w.an = 'idle'; w.dz = -1; }); if (aloft) w.y = S.rising.cup.heightAt(w.x, w.z);
    }, (c, asp, t) => cam(c, asp, t, t < 6 ? ease(t, 0, 1.7) : 1 - ease(t, 25.2, 28), aloft ? 0 : u.uLift.value), 28, ended);
  };
  // out along the finger: the hand sinks through the cloud and lies down at the path; he stays standing behind her
  api.down = ({ sfx, shake, from, ended }) => {
    const o = S.rising.cup, foot = S.standing.w, y0 = Math.max(...[-19, -16, -13].map(z => foot.heightAt(1, z))) + .9, L = [DOWN[0], y0, DOWN[2], DOWN[3]], cam = watch([[0, [.9, 24, 15], [.7, 17, -14], 50, 44], [5.2, [.9, 24, 15], [.7, 17, -14], 50, 44], [9, [1.8, 21.4, 8.5], [1.6, 12.4, -11.5], 46, 38], [20, [1.8, 21.4, 8.5], [1.6, 12.4, -11.5], 46, 38]]);
    return ride((t, at, c) => { const w = c.who ||= { x: from.x, y: from.y, z: from.z, dx: 0, dz: 1, an: 'idle' }; at(.1, () => { sfx('groan', { pitch: .7, vol: .7 }); shake(.25); }); c.veil = ease(t, 2.2, 3.1) * (1 - ease(t, 3.4, 5.0));
      if (act === 'rising') { aloft = false; POSE.cup = [HIGH[0], HIGH[1] + breath() * (1 - ease(t, 0, 1)) - 7 * ease(t, .5, 4.2), HIGH[2], HIGH[3]]; o.set(...POSE.cup); w.y = o.heightAt(w.x, w.z); }
      at(3.2, () => { show('standing'); c.focus = new THREE.Vector3(.5, 9, -9); sfx('quake', { vol: .4 }); });
      if (act === 'standing') { const k = ease(t, 3.2, 8.2), cup = S.standing.cup; POSE.cup = [L[0], L[1] + 17 * (1 - k), L[2], L[3]]; cup.set(...POSE.cup); at(8.0, () => { sfx('thump', { pitch: .8 }); shake(.7); }); const [x, z] = cup.tip(), g = ease(t, 8.5, 9.8), y = cup.heightAt(x, z); w.x = mix(x, SET[0], g); w.z = mix(z, SET[1], g); w.y = mix(y, foot.heightAt(...SET), g) + Math.sin(Math.PI * g) * .5; w.an = g > 0 && g < 1 ? 'run' : 'idle'; w.dx = 0; w.dz = 1; }
    }, (c, asp, t) => cam(c, asp, t, Math.min(ease(t, 1.6, 3.1), 1 - ease(t, 9.4, 11.2))), 11.2, () => { let q = 0; tail = dt => { q += dt; const k = ease(q, .2, 5); POSE.cup = k < 1 ? [mix(L[0], -9, k), L[1] + 24 * k * k, mix(L[2], -30, k), L[3]] : null; if (k >= 1) tail = null; }; ended(); });
  };
  const extra = Object.getOwnPropertyDescriptors(api);
  return new Proxy(api, { get: (o, k) => k in extra ? o[k] : S[act]?.w[k], has: (o, k) => k in extra || !!S[act] && k in S[act].w, set: (o, k, v) => { S[act].w[k] = v; return true; } });
}
