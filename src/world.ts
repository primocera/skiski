// Everything that stays put: sky with a low sun, light, the snow, kickers, trees, rocks, the start and
// finish arches and far mountains.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BACK, BEHIND, FINISH_S, HILL_L, HILL_W, KICKERS, PIPE, PIPE_HALF, START_S, WORLD_X, baseHeight, kickerAdd, pipeAmt, type Kicker } from './terrain';
import { FOREST, LIFT_X, OBSTACLES } from './course';
import { TILE_COUNT, TILE_L, TILE_S0, tileOf, tileV } from './tracks';
import { pipeDressing } from './pipeview';

export const SUN_DIR = new THREE.Vector3(-0.62, 0.3, -0.72).normalize();
export const HORIZON = new THREE.Color('#e9d2d6');
export { LIFT_X };

const rand = (a: number, b: number) => a + (b - a) * Math.random();
/** The kicker lips and flags (one material, so they can glow at night). */
export const LIP = new THREE.MeshLambertMaterial({ color: '#ff8fb4' });

// The sky, the far mountains and the silhouette of the mountain past the fog all lie at the far plane, and
// are drawn after everything near: only where nothing else is, so they cost nothing behind the snow. Among
// themselves they go in order, the furthest first.
const AT_FAR = 'gl_Position.z = gl_Position.w;';
const farOrder = <T extends THREE.Object3D>(o: T, order: number): T => { o.renderOrder = order; o.frustumCulled = false; return o; };

export function buildSky(): THREE.Mesh {
  return farOrder(new THREE.Mesh(
    new THREE.SphereGeometry(680, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color('#1d1940') },
        mid: { value: new THREE.Color('#6d64b0') },
        horizon: { value: HORIZON },
        sun: { value: SUN_DIR },
        // weather and night (set by atmosphere.ts)
        moon: { value: new THREE.Vector3(0, 1, 0) },
        haze: { value: HORIZON.clone() },
        sunAmt: { value: 1 },
        sunC: { value: new THREE.Color('#ffd194') },
        cloudC: { value: new THREE.Color('#ff9fa0') },
        clouds: { value: 0 },
        stars: { value: 0 },
        moonAmt: { value: 0 },
        aurora: { value: 0 },
        time: { value: 0 },
        overcast: { value: 0 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ' + AT_FAR + ' }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sun; varying vec3 vDir;
        uniform vec3 moon; uniform vec3 haze; uniform float sunAmt; uniform float overcast;
        uniform vec3 sunC; uniform vec3 cloudC; uniform float clouds; uniform float stars; uniform float moonAmt; uniform float aurora; uniform float time;
        float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float noise2(vec2 p){
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.3, h));
          c = mix(c, top, smoothstep(0.3, 0.8, h));
          c = mix(c, horizon * 0.92, smoothstep(0.0, -0.2, h));
          float s = max(dot(d, sun), 0.0);
          float openSky = 1.0 - smoothstep(0.15, 0.6, overcast);
          // thin clouds in long streaks, lit most on the side of the sun
          if (clouds * openSky > 0.0 && h > 0.0) {
            vec2 q = vec2(d.x, d.z) / (h + 0.16) + vec2(time * 0.006, 0.0);
            float n = noise2(q * vec2(0.9, 2.6)) * 0.6 + noise2(q * vec2(2.3, 6.1) + 7.0) * 0.3 + noise2(q * vec2(5.0, 13.0) + 3.0) * 0.1;
            float k = smoothstep(0.46, 0.8, n) * smoothstep(0.02, 0.1, h) * (1.0 - smoothstep(0.35, 0.75, h));
            c = mix(c, cloudC * (0.75 + 0.5 * pow(s, 4.0)), k * clouds * openSky);
          }
          // (a faint sun is one already gone down: only its glow is left, low along the horizon)
          float up = smoothstep(0.5, 0.8, sunAmt);
          c += sunC * ((pow(s, 900.0) * 3.0 + pow(s, 60.0) * 0.35) * up + pow(s, 10.0) * 0.4 * mix(1.0 - smoothstep(0.0, 0.22, h), 1.0, up)) * sunAmt;
          if (stars * openSky > 0.0) {
            vec3 q = d * 150.0;
            float sh = hash3(floor(q));
            float star = step(0.992, sh) * smoothstep(0.45, 0.1, length(fract(q) - 0.5)) * (sh - 0.992) * 160.0;
            star *= 0.75 + 0.25 * sin(time * 2.0 + sh * 9000.0);
            c += vec3(0.85, 0.9, 1.0) * star * smoothstep(0.03, 0.2, h) * stars * openSky;
          }
          if (aurora * openSky > 0.0 && h > 0.02) {
            // two curtains hanging over the valley, with rays that drift along them
            float ang = atan(d.x, -d.z);
            for (int i = 0; i < 2; i++) {
              float o = float(i);
              float y0 = 0.15 + 0.13 * o + 0.05 * sin(ang * (3.0 - o) + time * 0.10 + o * 2.0) + 0.02 * sin(ang * 9.0 - time * 0.17);
              float v = h - y0;
              float ray = 0.35 + 0.65 * noise2(vec2(ang * 26.0 + time * (0.35 - 0.6 * o), o * 5.0 + time * 0.12));
              float amp = 0.35 + 0.65 * noise2(vec2(ang * 3.0 - time * 0.05, 9.0 + o * 4.0));
              float g = smoothstep(-0.015, 0.02, v) * exp(-max(v, 0.0) * 8.0) * ray * amp;
              c += mix(vec3(0.10, 0.85, 0.45), vec3(0.45, 0.22, 0.85), clamp(v * 4.5, 0.0, 1.0)) * g * (0.75 - 0.25 * o) * aurora * openSky;
            }
          }
          if (moonAmt * openSky > 0.0) {
            // a shooting star every now and then
            float cell = floor(time / 7.0), tt = fract(time / 7.0) * 7.0;
            if (tt < 0.9 && d.z < 0.0) {
              vec2 p = d.xy / -d.z;
              vec2 from = vec2(hash2(vec2(cell, 1.0)) * 0.9 - 0.45, 0.35 + 0.35 * hash2(vec2(cell, 2.0)));
              vec2 way = normalize(vec2(hash2(vec2(cell, 3.0)) < 0.5 ? -1.0 : 1.0, -0.35));
              vec2 r = p - from - way * tt * 0.55;
              float along = dot(r, way), off = length(r - way * along);
              c += vec3(0.9, 0.95, 1.0) * smoothstep(0.0035, 0.0, off) * smoothstep(-0.16, 0.0, along) * step(along, 0.0) * sin(tt / 0.9 * 3.1416) * moonAmt * openSky;
            }
            float m = max(dot(d, moon), 0.0);
            c += vec3(0.55, 0.62, 0.9) * (pow(m, 400.0) * 0.5 + pow(m, 14.0) * 0.12) * moonAmt * openSky;
            c = mix(c, vec3(1.0, 0.98, 0.92), smoothstep(0.99955, 0.9997, m) * moonAmt * openSky);
          }
          // cloud and fog: the sky goes flat towards the fog colour
          c = mix(c, haze, overcast * mix(1.0, 0.82, smoothstep(0.05, 0.8, h)));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  ), 10);
}

export function buildLights(scene: THREE.Scene): THREE.DirectionalLight {
  scene.add(new THREE.HemisphereLight('#d3c9f6', '#ffffff', 1.9));
  const sun = new THREE.DirectionalLight('#ffdcb4', 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 90 });
  scene.add(sun, sun.target);
  return sun;
}

/** The middle piece of snow reaches this far each side; past it the grid is coarser. */
const CORE = 66;

/**
 * Grid lines across, from the middle out to the edge: half a metre over the halfpipe walls, 1 m on
 * the park, 2 m over the ridges (1 m at the ridge lips and the cliffs), 4 m down the forest faces, 8 m on the walls.
 */
function acrossLines(): number[] {
  const half: number[] = [];
  const step = (a: number) => (a >= PIPE.floor - 0.5 && a < PIPE_HALF + 1 ? 0.5 : a < 40 ? 1 : a < 56 ? 2 : a < 62 ? 1 : a < 72 ? 2 : a < 80 ? 1 : a < 88 ? 2 : a < 150 ? 4 : 8);
  for (let a = 0; a < WORLD_X - 1e-6; a += step(a)) half.push(a);
  half.push(WORLD_X);
  return half;
}

/** Split rows 0..n into runs about `len` metres long, cut only at even rows. */
function runs(ss: number[], len: number): [number, number][] {
  const out: [number, number][] = [];
  const n = ss.length - 1;
  let j0 = 0;
  for (let j = 2; j < n; j += 2) if (ss[j] - ss[j0] >= len && n - j >= 2) { out.push([j0, j]); j0 = j; }
  out.push([j0, n]);
  return out;
}

/**
 * The snow, cut into pieces so the ones out of view (or past the fog) are skipped: down the hill by
 * track tile and shorter runs, across into the middle (|x| < 66, the fine grid) and the two wild sides
 * (coarse: 2 to 8 m across, rows 4 m apart). Its uv matches the tile of the track map (u = across the
 * run, v = distance down the tile); out in the forest u runs past 0..1 and reads untouched snow.
 */
export function buildSnow(materials: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  const half = acrossLines();
  const seam = half.find((a) => a >= CORE)!; // the grid line the middle and the sides share
  const core = half.filter((a) => a <= seam), wild = half.filter((a) => a >= seam);
  const all = [...half.slice(1).reverse().map((a) => -a), ...half];
  const mid = all.length >> 1; // index of x = 0
  const colsOf = (list: number[], sign: number) => list.map((a) => mid + sign * half.indexOf(a));
  const centre = [...colsOf(core.slice(1).reverse(), -1), ...colsOf(core, 1)];
  const left = colsOf(wild.slice().reverse(), -1), right = colsOf(wild, 1);
  const edgeL = mid - half.indexOf(seam), edgeR = mid + half.indexOf(seam);
  const m = all.length;
  // the back side (behind the track map) reads tile 0's untouched edge
  for (let t = -1; t < TILE_COUNT; t++) {
    const s0 = t < 0 ? -BACK : Math.max(-BEHIND, TILE_S0 + t * TILE_L), s1 = t < 0 ? -BEHIND : Math.min(HILL_L, TILE_S0 + (t + 1) * TILE_L);
    if (s1 <= s0) continue;
    // rows 2 m apart, 1 m where the snow bends quickly (the pipe's ends)
    const ss: number[] = [];
    for (let s = s0; s < s1 - 1e-6;) { ss.push(s); s += pipeAmt(s) > 0 && pipeAmt(s) < 1 ? 1 : 2; }
    ss.push(s1);
    const n = ss.length - 1;
    // heights on the whole tile, with one more row and column all round for the normals
    const ext = [2 * ss[0] - ss[1], ...ss, 2 * ss[n] - ss[n - 1]];
    const extX = [2 * all[0] - all[1], ...all, 2 * all[m - 1] - all[m - 2]];
    const H = new Float32Array(ext.length * extX.length);
    const W = extX.length;
    for (let j = 0; j < ext.length; j++) for (let i = 0; i < W; i++) H[j * W + i] = baseHeight(extX[i], -ext[j]);
    const h = (j: number, i: number) => H[(j + 1) * W + i + 1];
    const v = (s: number) => tileV(Math.max(0, t), s);
    const piece = (cols: number[], rows: number[]) => {
      const nc = cols.length, nr = rows.length;
      const pos = new Float32Array(nc * nr * 3), nor = new Float32Array(nc * nr * 3), uv = new Float32Array(nc * nr * 2);
      let k = 0;
      for (const j of rows) for (const i of cols) {
        const x = all[i], s = ss[j];
        let y = h(j, i);
        // where the fine middle meets a coarse side, match the side's straight edge (no cracks)
        if ((i === edgeL || i === edgeR) && j % 2 === 1 && j < n) y = h(j - 1, i) + (h(j + 1, i) - h(j - 1, i)) * (s - ss[j - 1]) / (ss[j + 1] - ss[j - 1]);
        // the normal from the neighbours in the whole grid, so pieces join without a seam
        const hx = (h(j, i + 1) - h(j, i - 1)) / (extX[i + 2] - extX[i]);
        const hs = (h(j + 1, i) - h(j - 1, i)) / (ext[j + 2] - ext[j]);
        const l = Math.hypot(hx, 1, hs);
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = -s;
        nor[k * 3] = -hx / l; nor[k * 3 + 1] = 1 / l; nor[k * 3 + 2] = hs / l;
        uv[k * 2] = (x + HILL_W / 2) / HILL_W; uv[k * 2 + 1] = v(s);
        k++;
      }
      const idx: number[] = [];
      for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) {
        const a = r * nc + c, b = a + 1, cc = a + nc, d = cc + 1;
        idx.push(a, b, cc, b, d, cc);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, materials[Math.max(0, t)]);
      mesh.receiveShadow = true;
      g.add(mesh);
    };
    const range = (a: number, b: number, even: boolean) => {
      const out: number[] = [];
      for (let j = a; j <= b; j++) if (!even || j % 2 === 0 || j === n) out.push(j);
      return out;
    };
    for (const [a, b] of runs(ss, 64)) piece(centre, range(a, b, false));
    for (const [a, b] of runs(ss, 128)) { piece(left, range(a, b, true)); piece(right, range(a, b, true)); }
  }
  return g;
}

/**
 * The mountain past the fog, as a plain silhouette in the fog colour. The camera's far plane sits just
 * past the fog (so nothing out there costs anything); this fills in the shape where the snow used to be.
 */
export function buildFarSnow(cut: { value: number }): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: HORIZON });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fogCut = cut;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + AT_FAR);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float fogCut;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n#ifdef USE_FOG\nif (vFogDepth < fogCut || vFogDepth > 600.0) discard;\n#endif');
  };
  const STEP = 10, LEN = 250;
  for (let s0 = -BACK; s0 < HILL_L; s0 += LEN) {
    const geo = new THREE.PlaneGeometry(WORLD_X * 2, Math.min(LEN, HILL_L - s0), (WORLD_X * 2) / STEP, Math.ceil(Math.min(LEN, HILL_L - s0) / STEP));
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -(s0 + Math.min(LEN, HILL_L - s0) / 2));
    const p = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, baseHeight(p.getX(i), p.getZ(i)));
    geo.computeBoundingSphere();
    g.add(farOrder(new THREE.Mesh(geo, mat), 12));
  }
  return g;
}

const POLE = new THREE.MeshLambertMaterial({ color: '#2b2858' });

export function buildKicker(k: Kicker, snow: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  const v: number[] = [], seg = 14, hw = k.w / 2;
  const z0 = -k.s0, z1 = -(k.s0 + k.L);
  const top = (x: number, z: number) => [x, baseHeight(x, z) + kickerAdd(k, Math.min(Math.max(x, k.x - hw + 1e-3), k.x + hw - 1e-3), -z), z];
  const bottom = (x: number, z: number) => [x, baseHeight(x, z) - 0.1, z];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  const l = k.x - hw, r = k.x + hw;
  for (let i = 0; i < seg; i++) {
    const za = z0 - (i / seg) * k.L, zb = z0 - ((i + 1) / seg) * k.L;
    quad(top(l, za), top(r, za), top(r, zb), top(l, zb));
    quad(bottom(l, za), top(l, za), top(l, zb), bottom(l, zb));
    quad(top(r, za), bottom(r, za), bottom(r, zb), top(r, zb));
  }
  const zl = z1 + 1e-3;
  quad(top(l, zl), top(r, zl), bottom(r, zl), bottom(l, zl));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  // same uv as the snow (track map space), so tracks show on the ramp too
  const tile = tileOf(k.s0 + k.L / 2);
  const uv: number[] = [];
  for (let i = 0; i < v.length; i += 3) uv.push((v[i] + HILL_W / 2) / HILL_W, tileV(tile, -v[i + 2]));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const ramp = new THREE.Mesh(geo, snow[tile]);
  ramp.receiveShadow = true;
  ramp.castShadow = true;
  g.add(ramp);

  // the lip and the two flags are one mesh, the two sticks another (fewer draw calls)
  const lipY = baseHeight(k.x, zl) + kickerAdd(k, k.x, k.s0 + k.L - 1e-3);
  const pinks = [new THREE.BoxGeometry(k.w, 0.05, 0.16).translate(k.x, lipY + 0.02, z1 + 0.08)];
  const sticks: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const px = k.x + s * (hw + 0.5), pz = z1 + 0.4, py = baseHeight(px, pz);
    sticks.push(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6).translate(px, py + 1.1, pz));
    pinks.push(new THREE.BoxGeometry(0.03, 0.5, 0.7).translate(px, py + 1.95, pz + 0.35));
  }
  const flags = new THREE.Mesh(mergeGeometries(pinks)!, LIP);
  const poles = new THREE.Mesh(mergeGeometries(sticks)!, POLE);
  flags.castShadow = poles.castShadow = true;
  g.add(flags, poles);
  return g;
}

export function buildKickers(snow: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  for (const k of KICKERS) g.add(buildKicker(k, snow));
  return g;
}

function pineGeometry(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(1.5, 4.8, 7);
  geo.translate(0, 2.4, 0);
  return geo;
}
const pineMaterial = () => new THREE.MeshLambertMaterial({ color: '#2b2a5e', flatShading: true });

/**
 * The forest all over the mountain (every tree is solid: see FOREST), in blocks of 120 by 100 m so the
 * blocks out of sight, past the fog, or out of the sun's small shadow box are skipped.
 */
export function buildForest(): THREE.Group {
  const g = new THREE.Group();
  const geo = pineGeometry(), mat = pineMaterial();
  const d = new THREE.Object3D();
  const BAND = 120, ACROSS = 100;
  const bands = new Map<number, number[]>();
  FOREST.forEach((t, i) => {
    const k = Math.floor(t.s / BAND) * 64 + Math.floor(t.x / ACROSS) + 32;
    let list = bands.get(k);
    if (!list) bands.set(k, (list = []));
    list.push(i);
  });
  for (const list of bands.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((i, j) => {
      const t = FOREST[i], sc = t.h / 4.8;
      d.position.set(t.x, baseHeight(t.x, -t.s) - 0.3, -t.s);
      d.scale.set(sc * (0.8 + ((i * 37) % 10) / 25), sc, sc * (0.8 + ((i * 53) % 10) / 25));
      d.rotation.y = (i * 2.39) % 6.28;
      d.updateMatrix();
      mesh.setMatrixAt(j, d.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    g.add(mesh);
  }
  return g;
}

/** The halfpipe: icy walls, the coping and deck edges (see pipeview.ts), and a banner over the drop in. */
export function buildPipe(): THREE.Group {
  const g = new THREE.Group();
  g.add(pipeDressing());
  g.add(arch(PIPE.s0 - 4, PIPE_HALF + 3, 'HALFPIPE', '#ff6f9f'));
  return g;
}

/** The trees and rocks you can hit (they are in the course data, so the physics knows them). */
export function buildObstacles(): THREE.Group {
  const g = new THREE.Group();
  const trees = OBSTACLES.filter((o) => o.kind === 'tree'), rocks = OBSTACLES.filter((o) => o.kind === 'rock');
  const d = new THREE.Object3D();
  const pines = new THREE.InstancedMesh(pineGeometry(), pineMaterial(), trees.length);
  trees.forEach((t, i) => {
    d.position.set(t.x, baseHeight(t.x, -t.s) - 0.3, -t.s);
    const s = t.h / 4.5;
    d.scale.set(s, s, s);
    d.rotation.set(0, (i * 2.4) % 6, 0);
    d.updateMatrix();
    pines.setMatrixAt(i, d.matrix);
  });
  pines.castShadow = true;
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ color: '#77719f', flatShading: true }), rocks.length);
  const capMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ color: '#f6f3ff', flatShading: true }), rocks.length);
  rocks.forEach((r, i) => {
    const y = baseHeight(r.x, -r.s);
    d.position.set(r.x, y + r.h * 0.35, -r.s);
    d.scale.set(r.r * 1.05, r.h * 0.7, r.r * 0.95);
    d.rotation.set(0.3 * (i % 3), i * 1.7, 0.2);
    d.updateMatrix();
    rockMesh.setMatrixAt(i, d.matrix);
    // a cap of snow on top
    d.position.y = y + r.h * 0.62;
    d.scale.set(r.r * 0.85, r.h * 0.28, r.r * 0.75);
    d.updateMatrix();
    capMesh.setMatrixAt(i, d.matrix);
  });
  rockMesh.castShadow = capMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  g.add(pines, rockMesh, capMesh);
  return g;
}

export function bannerTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg; x.font = '800 84px Rubik, system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, c.height / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** An arch over the run: two posts and a banner. */
function arch(s: number, halfW: number, text: string, bg: string): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.MeshLambertMaterial({ color: '#2b2858' });
  const z = -s, h = 7;
  for (const side of [-1, 1]) {
    const x = side * halfW, y = baseHeight(x, z);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, h + 0.6, 0.35), post);
    p.position.set(x, y + (h + 0.6) / 2, z);
    p.castShadow = true;
    g.add(p);
  }
  const y = Math.max(baseHeight(-halfW, z), baseHeight(halfW, z)) + h;
  const tex = bannerTexture(text, bg, '#fbf7ff');
  const face = new THREE.MeshBasicMaterial({ map: tex });
  const side = new THREE.MeshLambertMaterial({ color: bg });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.6, 1.2, 0.25), [side, side, side, side, face, face]);
  banner.position.set(0, y, z);
  banner.castShadow = true;
  g.add(banner);
  return g;
}

export function buildArches(): THREE.Group {
  const g = new THREE.Group();
  g.add(arch(START_S, 9, 'KICKER RUN', '#ff6f9f'), arch(FINISH_S, 13, 'FINISH · TOWN', '#5b4fc4'));
  return g;
}

/** Far mountains in a ring; the group follows the camera so they stay on the horizon. */
export function buildMountains(): THREE.Group {
  const g = new THREE.Group();
  // peaks and their snow caps are one mesh, the far ones first; the caps' colours sit beside the rock's
  const caps = { color: new THREE.Color('#f5efff'), emissive: new THREE.Color(0, 0, 0) };
  const mat = new THREE.MeshLambertMaterial({ color: '#8a84c6', flatShading: true, fog: false });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.capColor = { value: caps.color };
    sh.uniforms.capEmissive = { value: caps.emissive };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float cap;\nvarying float vCap;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvCap = cap;\n' + AT_FAR);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 capColor; uniform vec3 capEmissive;\nvarying float vCap;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, capColor, vCap);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, capEmissive, vCap);');
  };
  const peaks: { r: number; geos: THREE.BufferGeometry[] }[] = [];
  const m = new THREE.Object3D(), c = new THREE.Object3D();
  m.add(c);
  const cone = (rad: number, h: number, at: THREE.Matrix4, cap: number) => {
    const geo = new THREE.ConeGeometry(rad, h, 6, 1, true).applyMatrix4(at);
    return geo.setAttribute('cap', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(cap), 1));
  };
  for (let i = 0; i < 30; i++) {
    const a = -Math.PI + (i / 30) * Math.PI * 2 + rand(-0.05, 0.05);
    const r = rand(480, 560), h = rand(70, 130), rad = rand(60, 100);
    m.position.set(Math.cos(a) * r, h / 2 - 95, Math.sin(a) * r);
    m.rotation.y = rand(0, 6);
    c.position.y = h * 0.335;
    m.updateMatrixWorld(true);
    peaks.push({ r, geos: [cone(rad, h, m.matrixWorld, 0), cone(rad * 0.36, h * 0.34, c.matrixWorld, 1)] });
  }
  peaks.sort((p, q) => q.r - p.r);
  const mesh = farOrder(new THREE.Mesh(mergeGeometries(peaks.flatMap((p) => p.geos))!, mat), 11);
  mesh.userData.caps = caps;
  g.add(mesh);
  return g;
}
