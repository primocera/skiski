// Lights on the snow: lamp posts along both edges of the run through the forest with glowing heads and a
// soft halo, and the light they throw (a little at sunset, all of it at night), the warm light round the
// old village, the town and the halfpipe. None of it is real lights: the snow shader works out the pools
// from where the lamps stand (a fixed grid down the hill, with some left out), plus a coloured glow round
// the skier's neon skis. That costs a few sums per pixel and no extra lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FINISH_S, KICKERS, PIPE, PIPE_HALF, START_S, TOWN_S0, baseHeight } from './terrain';
import { CHURCH_TOWER_S, FOREST, GATES, LIFT_BASE, LIFT_X, OBSTACLES, RINK, SQUARE, STREET, TOKENS, TOWN_TREE } from './course';
import { CHAPEL, LIFT_TOP, VTREE } from './villagemap';

// lamp grid: one row each side, the two rows offset by about half a gap, just inside the trees
export const LAMP_SP = 34;
export const LAMP_N = 54;
export const LAMP_L0 = 26, LAMP_R0 = 7; // the first place on the left and on the right
export const LAMP_X = 20;               // posts stand at the edge of the trees
/** How far the lamps stay from any tree. */
export const LAMP_TREE = 2;
const ARM = 1.7, POST_H = 6.6;
const POOL_X = 15.5;                     // where the light lands on the snow (thrown in over the run)
const LAMPS_FROM = 262;                  // the old village above has its own lanterns

/** Can a lamp stand here: not in the village, round the halfpipe, by a tree, or where you ride and land. */
function lampFits(x: number, s: number): boolean {
  if (s < LAMPS_FROM || (s > 1080 && s < 1400)) return false;
  if (FOREST.some((f) => Math.abs(f.s - s) < 5 && Math.hypot(f.x - x, f.s - s) < f.r + LAMP_TREE + 0.15)) return false;
  if (OBSTACLES.some((o) => Math.hypot(o.x - x, o.s - s) < o.r + LAMP_TREE + 0.15)) return false;
  if (KICKERS.some((k) => Math.abs(x - k.x) < k.w / 2 + 2.5 && s > k.s0 - 15 && s < k.s0 + k.L + 30)) return false;
  if (TOKENS.some((k) => k.up < 6 && Math.hypot(k.x - x, k.s - s) < 1.8)) return false;
  return !GATES.some((g) => Math.abs(x - g.x) < g.w / 2 + 1 && Math.abs(g.s - s) < 6);
}

const FITS = [-1, 1].map((side) => Array.from({ length: LAMP_N }, (_, i) => lampFits(side * LAMP_X, (side < 0 ? LAMP_L0 : LAMP_R0) + i * LAMP_SP)));

/** The places in a row (0 left, 1 right) with no lamp, as runs [first, last]; the shader leaves these dark. */
export function lampGaps(row: 0 | 1): [number, number][] {
  const out: [number, number][] = [];
  FITS[row].forEach((ok, i) => {
    if (ok) return;
    const last = out[out.length - 1];
    if (last && last[1] === i - 1) last[1] = i; else out.push([i, i]);
  });
  return out;
}

/** Where every lamp post is (x, s, side). */
export function lampSpots(): { x: number; s: number; side: number }[] {
  const out: { x: number; s: number; side: number }[] = [];
  for (let i = 0; i < LAMP_N; i++) {
    if (FITS[0][i]) out.push({ x: -LAMP_X, s: LAMP_L0 + i * LAMP_SP, side: -1 });
    if (FITS[1][i]) out.push({ x: LAMP_X, s: LAMP_R0 + i * LAMP_SP, side: 1 });
  }
  return out;
}

/** Shared by every snow material: change them once and the whole hill follows. */
export const glow = {
  nightAmt: { value: 0 },
  warmAmt: { value: 0 }, // the lamps and the village lights: 1 at night, some of it at sunset
  lampColor: { value: new THREE.Color(0, 0, 0) },
  skiPos: { value: new THREE.Vector2(0, 1e5) },
  skiColor: { value: new THREE.Color(0, 0, 0) },
};

const f = (v: number) => v.toFixed(2);
const lampRow = (name: string, s0: number, gaps: [number, number][]) => `
float ${name}(float s, float x) {
  float k = clamp(floor((s - ${f(s0)}) / ${f(LAMP_SP)} + 0.5), 0.0, ${f(LAMP_N - 1)});
  float ds = s - ${f(s0)} - k * ${f(LAMP_SP)};
  float d2 = ds * ds * 0.7 + x * x * 0.6;
  float on = 1.0${gaps.map(([a, b]) => ` - step(${f(a - 0.5)}, k) * step(k, ${f(b + 0.5)})`).join('')};
  return on * (exp(-d2 * 0.026) + 0.7 * exp(-d2 * 0.16));
}`;
// (each part of the mountain only works out its own lights)
const GLOW_GLSL = `
uniform float nightAmt; uniform float warmAmt; uniform vec3 lampColor; uniform vec2 skiPos; uniform vec3 skiColor;
varying vec2 vGlowXZ;
${lampRow('lampsL', LAMP_L0, lampGaps(0))}
${lampRow('lampsR', LAMP_R0, lampGaps(1))}
vec3 snowGlow(vec2 p) {
  vec3 g = vec3(0.0);
  float s = -p.y, ax = abs(p.x);
  if (warmAmt > 0.0 && s < 262.0) {
    // the old village: lanterns and windows down both sides, a softer wash behind, the arch, the lit
    // tree, the chapel and the lift station
    float on = smoothstep(-44.0, -28.0, s) * (1.0 - smoothstep(236.0, 262.0, s));
    float eg = ax - 14.5, bk = ax - 30.0;
    float l = on * (0.6 * exp(-eg * eg * 0.03) * (0.75 + 0.25 * sin(s * 0.571)) + 0.22 * exp(-ax * ax * 0.006) + 0.25 * exp(-bk * bk * 0.006));
    vec2 a = vec2(p.x * 0.8, s - ${f(START_S)}), t = vec2(p.x - ${f(VTREE.x)}, s - ${f(VTREE.s)});
    vec2 c = vec2(p.x - ${f(CHAPEL.towerX - 3)}, s - ${f(CHAPEL.s)}), w = vec2(p.x - ${f(LIFT_X)}, s - ${f(LIFT_TOP.s)});
    l += 0.9 * exp(-dot(a, a) * 0.012) + 0.8 * exp(-dot(t, t) * 0.02) + 0.6 * exp(-dot(c, c) * 0.02) + 0.8 * exp(-dot(w, w) * 0.014);
    g += warmAmt * (lampColor * l + vec3(0.4, 0.1, 0.1) * exp(-dot(t, t) * 0.04));
  }
  if (warmAmt > 0.0 && s > 240.0 && s < 1845.0) {
    // the forest: the lamps, and the halfpipe lit from the glowing lines along its decks, brightest up the walls
    float l = lampsL(s, p.x + ${f(POOL_X)}) + lampsR(s, p.x - ${f(POOL_X)});
    float pp = smoothstep(${f(PIPE.s0)}, ${f(PIPE.s0 + 12)}, s) * (1.0 - smoothstep(${f(PIPE.s1 - 12)}, ${f(PIPE.s1)}, s));
    float pu = abs(p.x - ${f(PIPE.x)}) - ${f(PIPE_HALF)};
    g += lampColor * (l * warmAmt + nightAmt * pp * (0.45 * step(pu, 0.0) + 0.75 * exp(-pu * pu * 0.12)));
  }
  if (warmAmt > 0.0 && s >= 1845.0) {
    // the finish arch is floodlit
    vec2 b = vec2(p.x * 0.6, s - ${f(FINISH_S)});
    float l = 1.1 * exp(-dot(b, b) * 0.008);
    // the town: lanterns and windows along the street, the market down the square, the big tree,
    // the rink, the church door and the lift station; a softer wash round the houses behind
    float st = smoothstep(${f(TOWN_S0 + 5)}, ${f(TOWN_S0 + 20)}, s) * (1.0 - smoothstep(${f(CHURCH_TOWER_S - 4)}, ${f(CHURCH_TOWER_S + 2)}, s));
    float eg = ax - ${f(STREET - 1.5)};
    l += st * (0.6 * exp(-eg * eg * 0.03) * (0.75 + 0.25 * sin(s * 0.571)) + 0.35 * exp(-ax * ax * 0.006));
    float bk = ax - 36.0;
    l += smoothstep(${f(TOWN_S0 + 15)}, ${f(TOWN_S0 + 30)}, s) * (1.0 - smoothstep(2060.0, 2075.0, s)) * 0.25 * exp(-bk * bk * 0.004);
    float sq = smoothstep(${f(SQUARE.s0 - 4)}, ${f(SQUARE.s0 + 2)}, s) * (1.0 - smoothstep(${f(SQUARE.s1 - 2)}, ${f(SQUARE.s1 + 4)}, s));
    float mk = ax - 18.5;
    l += sq * (0.3 * (1.0 - smoothstep(20.0, 27.0, ax)) + 0.7 * exp(-mk * mk * 0.08));
    vec2 tr = vec2(p.x - ${f(TOWN_TREE.x)}, s - ${f(TOWN_TREE.s)});
    l += 1.2 * exp(-dot(tr, tr) * 0.012);
    float rk = (1.0 - smoothstep(${f(RINK.hx - 1)}, ${f(RINK.hx + 2)}, abs(p.x - ${f(RINK.x)}))) * (1.0 - smoothstep(${f(RINK.hs - 1)}, ${f(RINK.hs + 2)}, abs(s - ${f(RINK.s)})));
    l += 0.5 * rk;
    vec2 ch = vec2(p.x * 0.7, s - ${f(CHURCH_TOWER_S - 4)});
    l += 0.9 * exp(-dot(ch, ch) * 0.012);
    vec2 lf = vec2(p.x - ${f(LIFT_X)}, (s - ${f(LIFT_BASE.s)}) * 0.8);
    l += 0.9 * exp(-dot(lf, lf) * 0.012);
    l += step(${f(LIFT_X)}, p.x) * step(p.x, ${f(-STREET)}) * 0.4 * exp(-(s - ${f(LIFT_BASE.s)}) * (s - ${f(LIFT_BASE.s)}) * 0.12);
    g += lampColor * l * warmAmt;
    // the tree's lights tint the snow under it, the rink's lights the ice
    g += warmAmt * (vec3(0.45, 0.1, 0.12) * exp(-dot(tr, tr) * 0.035) + vec3(0.08, 0.2, 0.45) * rk);
  }
  vec2 d = p - skiPos;
  g += skiColor * exp(-dot(d, d) * 0.8);
  return g;
}`;

interface Patchable { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }

/** Add the lamp pools and the ski glow to the snow shader (called from its onBeforeCompile). */
export function patchSnowGlow(shader: Patchable): void {
  Object.assign(shader.uniforms, glow);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vGlowXZ;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvGlowXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${GLOW_GLSL}`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * snowGlow(vGlowXZ);');
}

/** The lamp posts: posts, heads and halos, three draw calls for all of them. */
export class Lamps {
  readonly group = new THREE.Group();
  private halo: THREE.ShaderMaterial;

  constructor(pixelRatio: number) {
    const spots = lampSpots();
    // a post with an arm reaching over the run (built for the right side; the left is turned round)
    const post = new THREE.CylinderGeometry(0.07, 0.11, POST_H, 6);
    post.translate(0, POST_H / 2, 0);
    const arm = new THREE.BoxGeometry(ARM + 0.1, 0.08, 0.08);
    arm.translate(-ARM / 2, POST_H - 0.05, 0);
    const postGeo = mergeGeometries([post, arm])!;
    const headGeo = new THREE.BoxGeometry(0.55, 0.16, 0.32);
    headGeo.translate(-ARM, POST_H - 0.16, 0);
    const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({ color: '#2b2858' }), spots.length);
    const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshBasicMaterial({ color: '#fff0c9' }), spots.length);
    const d = new THREE.Object3D();
    const halo = new Float32Array(spots.length * 3);
    spots.forEach((p, i) => {
      const z = -p.s, y = baseHeight(p.x, z);
      d.position.set(p.x, y - 0.2, z);
      d.rotation.set(0, p.side > 0 ? 0 : Math.PI, 0);
      d.updateMatrix();
      posts.setMatrixAt(i, d.matrix);
      heads.setMatrixAt(i, d.matrix);
      halo.set([p.x - p.side * ARM, y - 0.2 + POST_H - 0.25, z], i * 3);
    });
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.BufferAttribute(halo, 3));
    this.halo = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        scale: { value: 420 * pixelRatio },
        size: { value: 3.2 },
        color: { value: new THREE.Color('#ffc477') },
        strength: { value: 0.8 },
        fogNear: { value: 70 },
        fogFar: { value: 320 },
      },
      vertexShader: `uniform float scale; uniform float size; uniform float fogNear; uniform float fogFar; varying float vFade;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(size * scale / max(1.0, -mv.z), 360.0);
          vFade = 1.0 - smoothstep(fogNear, fogFar * 1.2, -mv.z);
        }`,
      fragmentShader: `uniform vec3 color; uniform float strength; varying float vFade;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = (exp(-d * d * 5.0) + 0.6 * exp(-d * d * 40.0)) * (1.0 - d);
          gl_FragColor = vec4(color * a * strength * vFade, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const halos = new THREE.Points(hg, this.halo);
    halos.frustumCulled = false;
    posts.castShadow = true;
    this.group.add(posts, heads, halos);
  }

  /** Halos grow in fog and snow (the air catches the light) and fade with the fog; smaller at sunset (glow below 1). */
  update(fogNear: number, fogFar: number, haze: number, glowAmt: number): void {
    const u = this.halo.uniforms;
    u.fogNear.value = fogNear;
    u.fogFar.value = fogFar;
    u.size.value = (3.2 + haze * 3.5) * (0.5 + 0.5 * glowAmt);
    u.strength.value = (0.75 + haze * 0.45) * glowAmt;
  }
}
