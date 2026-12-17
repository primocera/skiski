// Lights on the snow: lamp posts along both edges of the run through the forest with glowing heads and a
// soft halo, and the light that they, the villages and the halfpipe throw on the snow. None of it is real
// lights: it is worked out once into a small map (glowmap.ts) that the snow shader reads.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KICKERS, PIPE, PIPE_HALF, baseHeight } from './terrain';
import { FIXED_TOKENS, FOREST, GATES, HOMES, OBSTACLES } from './course';
import { inTheWay } from './homes';
import { GLOW_L, GLOW_MAX, GLOW_S0, GLOW_W, GlowMap, type Pool } from './glowmap';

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
  if (inTheWay(HOMES, x, s, 1)) return false;
  if (FIXED_TOKENS.some((k) => k.up < 6 && Math.hypot(k.x - x, k.s - s) < 1.8)) return false;
  return !GATES.some((g) => Math.abs(x - g.x) < g.w / 2 + 1 && Math.abs(g.s - s) < 6);
}

const FITS = [-1, 1].map((side) => Array.from({ length: LAMP_N }, (_, i) => lampFits(side * LAMP_X, (side < 0 ? LAMP_L0 : LAMP_R0) + i * LAMP_SP)));

/** Where every lamp post is (x, s, side). */
export function lampSpots(): { x: number; s: number; side: number }[] {
  const out: { x: number; s: number; side: number }[] = [];
  for (let i = 0; i < LAMP_N; i++) {
    if (FITS[0][i]) out.push({ x: -LAMP_X, s: LAMP_L0 + i * LAMP_SP, side: -1 });
    if (FITS[1][i]) out.push({ x: LAMP_X, s: LAMP_R0 + i * LAMP_SP, side: 1 });
  }
  return out;
}

/** The light the lamps and the halfpipe's glowing lines throw on the snow. */
export function lampPools(): Pool[] {
  return lampSpots().flatMap((l) => [
    { x: l.side * POOL_X, s: l.s, r: 6.6, amt: 1 },
    { x: l.side * POOL_X, s: l.s, r: 2.6, amt: 0.6 },
  ]);
}
export function pipePools(): Pool[] {
  const out: Pool[] = [];
  for (let s = PIPE.s0 + 6; s <= PIPE.s1 - 6; s += 2) for (const sx of [-1, 1]) out.push({ x: PIPE.x + sx * PIPE_HALF, s, r: 2.6, amt: 0.45 }, { x: PIPE.x + sx * 4, s, r: 4, amt: 0.11 });
  return out;
}

const glowTex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
/** Shared by every snow material: change them once and the whole hill follows. */
export const glow = {
  nightAmt: { value: 0 },
  warmAmt: { value: 0 }, // the lamps and the village lights: 1 at night, some of it by day
  lampColor: { value: new THREE.Color(0, 0, 0) },
  glowMap: { value: glowTex as THREE.Texture },
  beam: { value: new THREE.Vector4(0, 0, 0, -1) }, // the ski jet's headlight: where it is and which way it points (x, z)
  beamAmt: { value: 0 },
};

/** Work out all the light on the snow, once (see glowmap.ts). */
export function bakeGlow(pools: readonly Pool[]): void {
  const m = new GlowMap();
  m.add(pools);
  m.add(pipePools(), true);
  const t = new THREE.DataTexture(m.bake(), GLOW_W, GLOW_L);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  glow.glowMap.value = t;
}

const f = (v: number) => v.toFixed(1);
const GLOW_GLSL = `
uniform float nightAmt; uniform float warmAmt; uniform vec3 lampColor; uniform sampler2D glowMap;
uniform vec4 beam; uniform float beamAmt;
varying vec2 vGlowXZ;
vec3 snowGlow(vec2 p) {
  vec4 t = texture2D(glowMap, vec2(p.x / ${f(GLOW_W)} + 0.5, (-p.y - ${f(GLOW_S0)}) / ${f(GLOW_L)}));
  t *= t * ${f(GLOW_MAX)};
  vec3 c = t.rgb * warmAmt + lampColor * (t.a * nightAmt);
  if (beamAmt > 0.0) {
    vec2 q = p - beam.xy;
    float a = dot(q, beam.zw), w = (q.x * beam.w - q.y * beam.z) / (0.8 + max(a, 0.0) * 0.3);
    c += vec3(1.0, 0.86, 0.6) * (beamAmt * smoothstep(0.0, 4.0, a) * exp(-a * 0.055 - w * w));
  }
  return c;
}`;

interface Patchable { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }

/** Add the light on the snow to its shader (called from its onBeforeCompile). */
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
