// What nobody shows her in the Frozen Peaks: a crack behind the end of the frozen fall and the quiet hollow it leads to, a ledge over the abyss behind the ruined hut, and steps under the old watch to a hole in the rock.
import { hidden } from './hidden.js';
import { THREE } from './swords-kit.js';
import { lerp, smooth } from './engine.js';
import { things } from './winter-kit.js';
import { fallen, mouth } from './fallen.js';
import { FALL } from './peaks-wide.js';
const HOLLOW = [61.5, -78, 6.4, 4.2], CAMP = [-47.4, -73.6, 4.3, 10.6];
const WHITE = [[31, -65, 5.4, 10.7], [37, -70, 5.4, 10.9], [31.5, -76.6, 5, 11], [41.5, -79.4, 3.8, 11.2]]; // the plateau where one sees nothing
export const MOUTH = { x: 69.3, z: 12.1, y: -3.6 };
const S = hidden([
  { ways: [[.95, [[63.4, -45.4, 5], [66.9, -47.2, 5], [67.6, -49.5, 5], [66.7, -52.4, 4.9], [65.5, -56.4, 4.7], [64.3, -61, 4.5], [63.2, -66, 4.3], [62.2, -72, 4.2]]]], glades: [HOLLOW], reach: 4.5, rise: (x, z) => smooth(-48.6, -52, z) * (6.5 + 2 * smooth(-73, -78, z)) },
  { ways: [[.95, [[-56.4, -34.8, 4.8], [-58.7, -37.1, 4.9], [-60.3, -41, 5.2], [-60.4, -46, 5.8], [-61, -51, 6.8], [-60, -56.6, 8]]], [.85, [[-60, -56.6, 8], [-57.6, -61, 8.8], [-54.4, -65.4, 9.6], [-50.6, -69.8, 10.2], [-48, -73, 10.6]]]], glades: [CAMP, [-55.7, -62.9, 1.5, 9.2]], reach: 3.4, rise: (x, z, side) => z > -57 || side < 0 || side === 0 && z > CAMP[1] ? null : 6 },
  { ways: [[.95, [[28.5, -53.6, 10], [28.2, -57, 10.3], [29.2, -61, 10.6]]], [1, [[33, -78, 11], [40, -79.4, 11.2]]], [.95, [[42.6, -77.6, 11.2], [46.4, -73.5, 11], [47.6, -66, 10], [46.8, -57, 8], [44.8, -49.4, 6.4]]]], glades: WHITE, reach: 3.5, rise: () => 4.6 },
  { ways: [[.95, [[73.4, 7, .6], [76.5, 9.3, .2], [78.1, 12.1, -1], [75.8, 14.7, -2.3], [72, 15.3, -3.2], [69.5, 14.4, -3.5], [69.3, 12.2, -3.6]]]], reach: 2.2, rise: (x, z) => z < 14.6 && x < 76.5 ? .5 : null },
]);
export const { d, before } = S;
export const ground = (x, z, old, room) => { const y = S.ground(x, z, old, room); return x > 56 && z > 17 ? lerp(y, -15, smooth(17, 18.5, z)) : y; }; // out there the rock used to come up again, nobody could see it before
export const keep = (x, z) => Math.abs(x - FALL.x) < 5.2 && z > -51.3 && z < -48; // the columns of the fall hang where they always hung
export const chests = [{ x: 58.4, z: -80.4, secret: 1 }, { x: -50, z: -75.4, secret: 1 }, { x: 42.9, z: -81.4, secret: 1 }];
export function* build(ctx) {
  const T = things(ctx, r0(), S.d, -99), F = ctx.fallen = fallen(ctx, T, 5), { arch, spires, fir, cold, rock } = T;
  yield;
  // ---- behind the fall: a young fir and pillars of ice hide the crack; arches keep it dim
  for (const [x, z, h, w] of [[69.4, -48.4, 6.4, .62], [68.9, -50, 7.4, .7], [70.4, -49.2, 5, .55]]) F.spire(x, z, h, w); for (const [x, z, s] of [[69.2, -46.9, .8]]) fir(x, z, s, 1);
  for (let i = 0; i < 6; i++) F.column(64.5 + i * .42, -50.5 + (i % 2) * .4, 10.5 - i * .3 + (i % 3) * .7, i % 2 ? .3 : .44); for (let i = 0; i < 7; i++) F.column(66.7 + i * .36, -50.2 + (i % 3) * .3, 10 - (i % 3) * .6, i % 2 ? .28 : .42, 2.5 + (i * 5 % 3) * .5); // the fall goes on over the crack, one goes in under it
  yield; arch(65.4, -56.7, -.1, 1.9, 2.7, .4, 32); arch(64.4, -60.6, .15, 1.9, 2.9, .4, 33); arch(63.3, -65.2, 0, 2, 3, .4, 34); F.steps([[66.2, -46.9], [67.3, -48.6], [66.9, -51], [66.2, -53.6]]);
  for (const [x, z, h, s] of [[64.2, -61.4, 1, 4], [62.4, -70, 1.2, 6]]) cold(x, z, h, s, .8);
  yield;
  // ---- the hollow: whoever came furthest stands there in the ice, and those who came to look for them stayed
  { const [X, Z, R] = HOLLOW; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, c = Math.cos(a); if (c > .5) continue; const o = R + .5 + i % 2 * .8; F.spire(X + Math.sin(a) * o, Z + c * o, 3 + 3.4 * Math.max(0, -c) + i % 3 * .5, .55 + i % 2 * .22); }
    F.inIce(X + .4, Z - 3.2, .1); cold(X + .4, Z - 2.6, 2, 11, 1.3); F.kneeling(X - 2.4, Z - .6, 2.3, .62, { sd: 4, cape: 2 }); F.kneeling(X + 3.3, Z - 1.4, -2.2, .6, { sd: 9, open: 1 }); F.sword(X + 1.9, Z + 1.3, .5, { rx: -.16, scarf: 1, sd: 21 }); F.shield(X - 3.6, Z + 1.7, .8, { lean: 1.25 }); F.candles(X + .4, Z - 1.7, 6); }
  yield;
  // ---- the ledge: a sword driven into the edge with a rope still on it, then the camp of somebody who waited for help and counted the days
  F.rope(-54.9, -62.5, .9); F.steps([[-58.6, -37], [-60, -39.6], [-60.4, -42.4]]);
  { const [X, Z] = CAMP; F.camp(X + .6, Z - 1.6, { days: 23 }); F.sitting(X + 1.9, Z + 1.0, -.5, { cloak: '#5b3b3a' }); F.signal(X - 2.9, Z + 2.2); T.fir(X + 3.9, Z - 2.6, .75, 1); }
  yield;
  // ---- the plateau: those who went before her froze on their feet, and each of them still points at the next one
  { const P = [[29.6, -61.6], [33.2, -65.6], [37.8, -69.2], [35, -73.8], [31, -77.4], [36.2, -80.2], [41.2, -81.6]], C = ['#6a4a48', '#4c5a72', '#5b4b6a', '#6b5a48', '#46606a', '#6a4a48']; for (let i = 0; i < 6; i++) { const [x, z] = P[i], [a, b] = P[i + 1]; F.pointing(x, z, Math.atan2(a - x, b - z), { cloak: C[i], hood: i % 2 }); }
    F.sitting(40.6, -81.8, .5, { cloak: '#5b3b3a' }); F.steps([[29.2, -54.4], [28.5, -56], [28.4, -58.4]]); F.steps([[45, -51.4], [46.2, -54], [46.8, -56.6]]); for (const [x, z, s] of [[26.4, -56.2, .9], [44, -53.6, .9]]) T.fir(x, z, s, 1); }
  yield;
  // ---- the glacier's far end: two who fell back to back
  F.sword(88.7, -39.6, .7, { rx: -.35, sd: 31 }); F.sword(89.3, -40.0, -.6, { rx: -.3, sd: 32, scarf: 1 }); F.shield(87.7, -38.9, .3, { split: 1 }); F.helmet(89.5, -38.9, .6);
  // ---- under the watch: a lamp that went out, and the hole in the rock
  F.deadLantern(76.2, 7.9, -1); mouth(ctx, MOUTH, 6); F.clearIce(); F.steps([[75.4, 8.7], [76.9, 9.9], [77.9, 11.6]]); rock(72.4, 12.5, .5, 7); rock(66.6, 13.4, .6, 8);
}
const r0 = () => { let i = 90210; return () => (i = i * 16807 % 2147483647) / 2147483647; };
// White-out: up on the plateau the snow stands in the air, a few steps round her can be seen, and her own prints fill up behind her
export const hidden2 = (x, z) => x > 24 && x < 49 && z < -56 && S.d(x, z) < .8; // no herbs up there, the old ones keep their places
export function whiteout(scene, heightAt) {
  const u = { uC: { value: new THREE.Vector3() }, uK: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } }, veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform vec3 uC; uniform float uK, uT, uA; varying vec2 q; void main() { vec2 d = (q - uC.xy) * vec2(uA, 1.) / uC.z; d.y *= 1.25; float a = atan(d.y, d.x), n = sin(d.x * 1.3 + uT * 2.1 + sin(d.y * .9 - uT)) * .35 + sin(d.y * 2.1 + d.x * .7 + uT * 3.3) * .25, r = length(d) + n; float f = smoothstep(2.6, 6.2, r), s = .5 + .5 * sin(d.y * 2.6 + d.x * .8 + uT * 4. + n * 3.); gl_FragColor = vec4(mix(vec3(.50, .59, .72), vec3(.60, .68, .80), s * .5), (f * .985 + .10 * (1. - f)) * uK); }' }));
  veil.frustumCulled = false; veil.renderOrder = 900; const N = 14, g = new THREE.CircleGeometry(.11, 7); g.rotateX(-Math.PI / 2); g.scale(.8, 1, 1.4); const prints = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#1d2a48', transparent: true, opacity: .75, depthWrite: false }), N), age = new Float32Array(N).fill(9), at = Array.from({ length: N }, () => [0, 0, 0, 0]), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W = new THREE.Vector3(), last = [0, 0]; prints.frustumCulled = false; let i = 0, foot = 1; scene.add(veil, prints);
  const inside = p => { let d = 99; for (const [x, z, r] of WHITE) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - r); return smooth(1.6, -1.4, d); };
  return { show() { veil.visible = prints.visible = true; }, update(dt, p, cam) { const k = inside(p); veil.visible = prints.visible = k > 0; if (!k || !cam) return; u.uT.value += dt; u.uK.value = k; u.uA.value = cam.aspect || 1; V.set(p.x, p.y + .8, p.z).project(cam); W.set(p.x, p.y + 1.8, p.z).applyMatrix4(cam.matrixWorldInverse); u.uC.value.set(V.x, V.y, cam.projectionMatrix.elements[5] / Math.max(1, -W.z));
    const dx = p.x - last[0], dz = p.z - last[1], l = Math.hypot(dx, dz); if (l > .55) { if (l < 3) { foot = -foot; const x = p.x - dz / l * .13 * foot, z = p.z + dx / l * .13 * foot; at[i] = [x, heightAt(x, z) + .06, z, Math.atan2(dx, dz)]; age[i] = 0; i = (i + 1) % N; } last[0] = p.x; last[1] = p.z; }
    for (let j = 0; j < N; j++) { age[j] += dt; const s = Math.max(.001, 1 - age[j] / 2.2), [x, y, z, a] = at[j]; prints.setMatrixAt(j, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, a), W.set(s, s, s))); } prints.instanceMatrix.needsUpdate = true; } };
}
