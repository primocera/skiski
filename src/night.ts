// Night on the run: lamp posts along both edges with glowing heads and a soft halo, and the light
// they throw on the snow. The light is not real lights: the snow shader works out the warm pools
// from where the lamps stand (a fixed grid down the hill), plus a coloured glow around the skier's
// neon skis. That costs a few sums per pixel and no extra lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FINISH_S, PIPE, PIPE_HALF, START_S, TOWN_S0, TOWN_S1, baseHeight } from './terrain';

// lamp grid: one row each side, the two rows offset by half a gap
export const LAMP_SP = 34;
export const LAMP_N = 54;
export const LAMP_L0 = 14, LAMP_R0 = 31; // first lamp on the left and on the right
export const LAMP_X = 37;                // posts stand out at the side of the park
const ARM = 1.7, POST_H = 6.6;
const POOL_X = 30;                        // where the light lands on the snow (thrown in towards the run)

/** Where every lamp head is (x, s, side). */
export function lampSpots(): { x: number; s: number; side: number }[] {
  const out: { x: number; s: number; side: number }[] = [];
  for (let i = 0; i < LAMP_N; i++) {
    out.push({ x: -LAMP_X, s: LAMP_L0 + i * LAMP_SP, side: -1 });
    out.push({ x: LAMP_X, s: LAMP_R0 + i * LAMP_SP, side: 1 });
  }
  return out;
}

/** Shared by every snow material: change them once and the whole hill follows. */
export const glow = {
  nightAmt: { value: 0 },
  lampColor: { value: new THREE.Color(0, 0, 0) },
  skiPos: { value: new THREE.Vector2(0, 1e5) },
  skiColor: { value: new THREE.Color(0, 0, 0) },
};

const f = (v: number) => v.toFixed(2);
const GLOW_GLSL = `
uniform float nightAmt; uniform vec3 lampColor; uniform vec2 skiPos; uniform vec3 skiColor;
varying vec2 vGlowXZ;
float lampRow(float s, float s0, float x) {
  float k = clamp(floor((s - s0) / ${f(LAMP_SP)} + 0.5), 0.0, ${f(LAMP_N - 1)});
  float ds = s - s0 - k * ${f(LAMP_SP)};
  float d2 = ds * ds * 0.7 + x * x * 0.6;
  return exp(-d2 * 0.026) + 0.7 * exp(-d2 * 0.16);
}
vec3 snowGlow(vec2 p) {
  vec3 g = vec3(0.0);
  if (nightAmt > 0.0) {
    float s = -p.y;
    float l = lampRow(s, ${f(LAMP_L0)}, p.x + ${f(POOL_X)}) + lampRow(s, ${f(LAMP_R0)}, p.x - ${f(POOL_X)});
    // the start and finish arches are floodlit
    vec2 a = vec2(p.x * 0.8, s - ${f(START_S)}), b = vec2(p.x * 0.6, s - ${f(FINISH_S)});
    l += 1.1 * exp(-dot(a, a) * 0.012) + 1.1 * exp(-dot(b, b) * 0.008);
    // the town: warm light from the windows and the Christmas lights along the street
    float tw = smoothstep(${f(TOWN_S0 - 5)}, ${f(TOWN_S0 + 15)}, s) * (1.0 - smoothstep(${f(TOWN_S1 - 20)}, ${f(TOWN_S1)}, s));
    l += tw * exp(-p.x * p.x * 0.0035) * (0.8 + 0.25 * sin(s * 0.55));
    // the halfpipe: lit from the glowing lines along its decks, brightest up the walls
    float pp = smoothstep(${f(PIPE.s0)}, ${f(PIPE.s0 + 12)}, s) * (1.0 - smoothstep(${f(PIPE.s1 - 12)}, ${f(PIPE.s1)}, s));
    float pu = abs(p.x - ${f(PIPE.x)}) - ${f(PIPE_HALF)};
    l += pp * (0.45 * step(pu, 0.0) + 0.75 * exp(-pu * pu * 0.12));
    g += lampColor * l * nightAmt;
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

/** The lamp posts: posts, heads and halos, three draw calls for all of them. Only shown at night. */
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
    this.group.visible = false;
  }

  /** Halos grow in fog and snow (the air catches the light) and fade with the fog. */
  update(fogNear: number, fogFar: number, haze: number): void {
    const u = this.halo.uniforms;
    u.fogNear.value = fogNear;
    u.fogFar.value = fogFar;
    u.size.value = 3.2 + haze * 3.5;
    u.strength.value = 0.75 + haze * 0.45;
  }
}
