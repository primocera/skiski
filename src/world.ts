// Everything that stays put: sky with a low sun, light, the snow, kickers, trees, rocks, the start and
// finish arches and far mountains.
import * as THREE from 'three';
import { BACK, BEHIND, FINISH_S, HILL_L, HILL_W, KICKERS, PIPE, PIPE_HALF, START_S, WORLD_X, baseHeight, kickerAdd, pipeAmt, type Kicker } from './terrain';
import { FOREST, LIFT_X, OBSTACLES } from './course';
import { TILE_COUNT, TILE_L, TILE_S0, tileOf, tileV } from './tracks';

export const SUN_DIR = new THREE.Vector3(-0.62, 0.3, -0.72).normalize();
export const HORIZON = new THREE.Color('#e9d2d6');
export { LIFT_X };

const rand = (a: number, b: number) => a + (b - a) * Math.random();
/** The kicker lips and flags (one material, so they can glow at night). */
export const LIP = new THREE.MeshLambertMaterial({ color: '#ff8fb4' });

export function buildSky(): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 16),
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
        night: { value: 0 },
        overcast: { value: 0 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sun; varying vec3 vDir;
        uniform vec3 moon; uniform vec3 haze; uniform float sunAmt; uniform float night; uniform float overcast;
        float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.3, h));
          c = mix(c, top, smoothstep(0.3, 0.8, h));
          c = mix(c, horizon * 0.92, smoothstep(0.0, -0.2, h));
          float s = max(dot(d, sun), 0.0);
          c += vec3(1.0, 0.82, 0.58) * (pow(s, 900.0) * 3.0 + pow(s, 16.0) * 0.45) * sunAmt;
          // night: stars and the moon, hidden by cloud
          float openSky = night * (1.0 - smoothstep(0.15, 0.6, overcast));
          if (openSky > 0.0) {
            vec3 q = d * 150.0;
            float sh = hash3(floor(q));
            float star = step(0.992, sh) * smoothstep(0.45, 0.1, length(fract(q) - 0.5)) * (sh - 0.992) * 160.0;
            c += vec3(0.85, 0.9, 1.0) * star * smoothstep(0.03, 0.2, h) * openSky;
            float m = max(dot(d, moon), 0.0);
            c += vec3(0.55, 0.62, 0.9) * (pow(m, 400.0) * 0.5 + pow(m, 14.0) * 0.12) * openSky;
            c = mix(c, vec3(1.0, 0.98, 0.92), smoothstep(0.99955, 0.9997, m) * openSky);
          }
          // cloud and fog: the sky goes flat towards the fog colour
          c = mix(c, haze, overcast * mix(1.0, 0.82, smoothstep(0.05, 0.8, h)));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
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

/** Grid lines across: half a metre over the halfpipe walls, 1 m on the park, 2 m to the ridges, 4 m out in the wild. */
function acrossLines(): number[] {
  const half: number[] = [];
  const step = (a: number) => (a >= PIPE.floor - 0.5 && a < PIPE_HALF + 1 ? 0.5 : a < 40 ? 1 : a < 100 ? 2 : 4);
  for (let a = 0; a <= WORLD_X; a += step(a)) half.push(a);
  return [...half.slice(1).reverse().map((a) => -a), ...half];
}

/**
 * The snow, one piece per track tile. Its uv matches that tile of the track map
 * (u = across the run, v = distance down the tile); out in the forest u runs past 0..1 and reads the untouched edge.
 */
export function buildSnow(materials: THREE.Material[]): THREE.Group {
  const g = new THREE.Group();
  const xs = acrossLines();
  // the back side (behind the track map) reads tile 0's untouched edge
  for (let t = -1; t < TILE_COUNT; t++) {
    const s0 = t < 0 ? -BACK : Math.max(-BEHIND, TILE_S0 + t * TILE_L), s1 = t < 0 ? -BEHIND : Math.min(HILL_L, TILE_S0 + (t + 1) * TILE_L);
    if (s1 <= s0) continue;
    // rows 2 m apart, 1 m where the snow bends quickly (the pipe's ends)
    const ss: number[] = [];
    for (let s = s0; s < s1 - 1e-6;) { ss.push(s); s += pipeAmt(s) > 0 && pipeAmt(s) < 1 ? 1 : 2; }
    ss.push(s1);
    const rows = ss.length - 1;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rows; j++) {
      const s = ss[j];
      for (const x of xs) {
        pos.push(x, baseHeight(x, -s), -s);
        uv.push((x + HILL_W / 2) / HILL_W, tileV(Math.max(0, t), s));
      }
    }
    const n = xs.length;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, materials[Math.max(0, t)]);
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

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

  const pink = LIP;
  const pole = new THREE.MeshLambertMaterial({ color: '#2b2858' });
  const lipY = baseHeight(k.x, zl) + kickerAdd(k, k.x, k.s0 + k.L - 1e-3);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(k.w, 0.05, 0.16), pink);
  lip.position.set(k.x, lipY + 0.02, z1 + 0.08);
  g.add(lip);
  for (const s of [-1, 1]) {
    const px = k.x + s * (hw + 0.5), pz = z1 + 0.4, py = baseHeight(px, pz);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6), pole);
    stick.position.set(px, py + 1.1, pz);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.7), pink);
    flag.position.set(px, py + 1.95, pz + 0.35);
    stick.castShadow = flag.castShadow = true;
    g.add(stick, flag);
  }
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
 * The forest all over the mountain (every tree is solid: see FOREST), in bands down the hill so the
 * bands out of sight, and out of the sun's small shadow box, are skipped.
 */
export function buildForest(): THREE.Group {
  const g = new THREE.Group();
  const geo = pineGeometry(), mat = pineMaterial();
  const d = new THREE.Object3D();
  const BAND = 120;
  const bands = new Map<number, number[]>();
  FOREST.forEach((t, i) => {
    const k = Math.floor(t.s / BAND) * 2 + (t.x < 0 ? 0 : 1);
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

/** The halfpipe's coping: a dark edge along the top of each wall, and a banner over the drop in. */
export function buildPipe(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#5b4fc4' });
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = PIPE.s0 + PIPE.ease; s <= PIPE.s1 - PIPE.ease; s += 2) {
      const x = PIPE.x + side * (PIPE_HALF - 0.05);
      pts.push(new THREE.Vector3(x, baseHeight(x, -s) + 0.04, -s));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.09, 5), mat);
    g.add(tube);
  }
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

function bannerTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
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
  const rock = new THREE.MeshLambertMaterial({ color: '#8a84c6', flatShading: true, fog: false });
  const cap = new THREE.MeshLambertMaterial({ color: '#f5efff', flatShading: true, fog: false });
  for (let i = 0; i < 30; i++) {
    const a = -Math.PI + (i / 30) * Math.PI * 2 + rand(-0.05, 0.05);
    const r = rand(480, 560), h = rand(70, 130), rad = rand(60, 100);
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), rock);
    m.position.set(Math.cos(a) * r, h / 2 - 95, Math.sin(a) * r);
    m.rotation.y = rand(0, 6);
    // the cap is a touch wider than the peak it sits on, so the two never flicker
    const c = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.36, h * 0.34, 6), cap);
    c.position.y = h * 0.335;
    m.add(c);
    g.add(m);
  }
  return g;
}
