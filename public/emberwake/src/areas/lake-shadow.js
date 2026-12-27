// Something very long lives under the ice: the creature that swims in the canals of the deeps (deeps.js, uEel), here in deep water. Nothing but a shadow: it hurts nobody and nothing of it is saved.
// It has a round through both waters of the lake, and once in 40 to 60 seconds it turns and comes to where she stands. The body follows the way the head has gone.
import { clamp, smooth } from './engine.js';
const { hypot, atan2, sin, cos, PI, min, max } = Math, LONG = 28;
const ROUND = [[2, -30], [20, -46], [30, -37], [48, -36], [64, -40], [76, -48], [98, -48], [105, -40], [100, -22], [88, -24], [80, -24], [62, -21], [48, -35], [30, -34], [21, -58], [4, -62], [-4, -72], [-20, -62], [-26, -44], [-24, -22], [-10, -28]];
// in the shader: uEelA = middle of the body and the way it looks, uEelB = half its length, how far the middle bulges out, how far the head has swum, how clearly it is seen
export const EEL = { head: 'uniform vec4 uEelA, uEelB;', color: /* glsl */`
  float eel = 0., fin = 0., rim2 = 0.; if (uEelB.w > .01) { vec2 q = p + sh * 3.2 + (vec2(mid, mid2) - .5) * .3 - uEelA.xy; float u = dot(q, uEelA.zw), t = u / uEelB.x; if (abs(t) < 1.06) { float s = clamp(t * .5 + .5, 0., 1.), e = q.x * uEelA.w - q.y * uEelA.z - uEelB.y * (1. - t * t) - sin((u + uEelB.z) * .235) * mix(2.7, 1.25, s);
    float th = 1.9 * sqrt(max(0., s * (1. - s) * 4.)) * mix(.42, 1.18, s) * (1. + .22 * smoothstep(.86, .93, s) * smoothstep(1., .95, s) - .16 * smoothstep(.78, .84, s) * smoothstep(.90, .85, s)), side = abs(e); eel = smoothstep(.24, -.16, side - th) * step(.02, th); rim2 = smoothstep(.95, .2, side - th) * step(.12, th) * smoothstep(-.1, .2, side - th);
    float f = (s - .74) * 26.; f = max(0., 1. - abs(f - (side - th) * .55) * .9) * smoothstep(3.6, 1.6, side - th) * step(0., side - th + .5); float g = (s - .40) * 34.; g = max(0., 1. - abs(g - (side - th) * .8)) * smoothstep(2.1, .8, side - th) * step(0., side - th + .5); eel = max(eel, smoothstep(.15, .5, max(f, g))); // two pairs of fins, laid back
    fin = smoothstep(.30, .08, abs(side - .05)) * smoothstep(.06, .3, s) * smoothstep(.99, .9, s) * (.35 + .65 * step(.45, fract((u + uEelB.z) * .55))) * eel; eel *= uEelB.w; fin *= uEelB.w; rim2 *= uEelB.w * (1. - eel); } }` };
export function shadow(U, shore) {
  const h = { x: -18, z: -50, a: 0 }, trail = [], at = b => { const i = max(0, trail.length - 1 - b * 2); return trail[Math.floor(i)]; }; let next = 0, swum = 0, wait = 14, hunt = 0, straight = 0, k = 0, under = false, me = h; for (let i = 0; i < 60; i++) trail.push([h.x, h.z - (59 - i) * .5]);
  const nearest = () => { let b = 0, e = 1e9; ROUND.forEach(([x, z], i) => { const dx = x - h.x, dz = z - h.z, l = hypot(dx, dz), ahead = (dx * sin(h.a) + dz * cos(h.a)) / (l || 1), v = l < 12 || wait > 0 && hypot(x - me.x, z - me.z) < 32 ? 1e8 : l * (1.7 - ahead); if (v < e) { e = v; b = i; } }); return b; };
  const api = { onNear: null, get head() { return h; }, get hunting() { return hunt > 0; }, come(x, z, a) { h.x = x; h.z = z; h.a = a; trail.length = 0; for (let i = 0; i < 60; i++) trail.push([x - sin(a) * (59 - i) * .5, z - cos(a) * (59 - i) * .5]); wait = 0; hunt = 0; straight = 0; }, // a test may put it somewhere
    update(dt, p) { me = p;
      const far = hypot(p.x - h.x, p.z - h.z), deep = shore(p.x, p.z) > 2.5; wait -= dt; let goal;
      if (straight > 0) straight -= dt; else if (hunt > 0) { hunt -= dt; goal = [p.x, p.z]; if (far < 11) { straight = 7; hunt = 0; wait = 33 + Math.random() * 14; next = -1; } else if (!deep) hunt = 0; } else if (wait < 0 && deep) hunt = 40;
      if (!goal && straight <= 0) { if (next < 0) next = nearest(); goal = ROUND[next]; if (hypot(goal[0] - h.x, goal[1] - h.z) < 9) next = (next + 1) % ROUND.length; if (wait > 0 && hypot(ROUND[next][0] - p.x, ROUND[next][1] - p.z) < 32) next = -1; }
      const v = far > 45 ? 8.5 : 5.2; if (goal) { let d = atan2(goal[0] - h.x, goal[1] - h.z) - h.a; d = ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; h.a += clamp(d, -1, 1) * min(1, Math.abs(d) * 3) * v / 13 * dt; } // it cannot turn on the spot
      h.x += sin(h.a) * v * dt; h.z += cos(h.a) * v * dt; swum += v * dt; const l = trail.at(-1); if (hypot(h.x - l[0], h.z - l[1]) > .5) { trail.push([h.x, h.z]); if (trail.length > 70) trail.shift(); }
      const near = far < 60; k += clamp((near ? 1 : 0) - k, -dt, dt); if (far < 9 !== under) { under = far < 9; if (under && deep) api.onNear?.(); }
      const m = at(LONG / 2), t = at(LONG), X = h.x - t[0], Z = h.z - t[1], c = hypot(X, Z) || 1, dx = X / c, dz = Z / c, mx = (h.x + t[0]) / 2, mz = (h.z + t[1]) / 2; U.uEelA.value.set(mx, mz, dx, dz); U.uEelB.value.set(c / 2, (m[0] - mx) * dz - (m[1] - mz) * dx, swum, smooth(0, 1, k)); } };
  return api;
}
