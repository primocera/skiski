// Everything that stays put: sky with a low sun, light, the snow, kickers, trees and far mountains.
import * as THREE from 'three';
import { HILL_L, HILL_W, KICKERS, baseHeight, height, kickerAdd, type Kicker } from './terrain';

export const SUN_DIR = new THREE.Vector3(-0.62, 0.3, -0.72).normalize();
export const HORIZON = new THREE.Color('#e9d2d6');

const rand = (a: number, b: number) => a + (b - a) * Math.random();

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
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sun; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.3, h));
          c = mix(c, top, smoothstep(0.3, 0.8, h));
          c = mix(c, horizon * 0.92, smoothstep(0.0, -0.2, h));
          float s = max(dot(d, sun), 0.0);
          c += vec3(1.0, 0.82, 0.58) * (pow(s, 900.0) * 3.0 + pow(s, 16.0) * 0.45);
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
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 90 });
  scene.add(sun, sun.target);
  return sun;
}

/** The snow: one mesh over the whole test hill. Its uv matches the track map (u = x, v = distance down). */
export function buildSnow(material: THREE.Material): THREE.Mesh {
  // starts 40 m above the start, so the camera behind the skier always looks at snow
  const BEHIND = 40, len = HILL_L + BEHIND;
  const geo = new THREE.PlaneGeometry(HILL_W, len, HILL_W, Math.round(len));
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, BEHIND - len / 2);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, baseHeight(x, z));
    uv.setXY(i, (x + HILL_W / 2) / HILL_W, -z / HILL_L);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildKicker(k: Kicker, snow: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const v: number[] = [], seg = 14, hw = k.w / 2;
  const z0 = -k.s0, z1 = -(k.s0 + k.L);
  const top = (x: number, z: number) => [x, height(Math.min(Math.max(x, k.x - hw + 1e-3), k.x + hw - 1e-3), z), z];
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
  const uv: number[] = [];
  for (let i = 0; i < v.length; i += 3) uv.push((v[i] + HILL_W / 2) / HILL_W, -v[i + 2] / HILL_L);
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const ramp = new THREE.Mesh(geo, snow);
  ramp.receiveShadow = true;
  ramp.castShadow = true;
  g.add(ramp);

  const pink = new THREE.MeshLambertMaterial({ color: '#ff8fb4' });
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

export function buildKickers(snow: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const k of KICKERS) g.add(buildKicker(k, snow));
  return g;
}

/** Pines along both sides of the run, as one instanced mesh. */
export function buildTrees(): THREE.InstancedMesh {
  const geo = new THREE.ConeGeometry(1.5, 4.8, 7);
  geo.translate(0, 2.4, 0);
  const mat = new THREE.MeshLambertMaterial({ color: '#2b2a5e', flatShading: true });
  const n = 420;
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * rand(25, 31), z = -rand(-10, HILL_L + 10), s = rand(0.7, 1.8);
    d.position.set(x, baseHeight(x, z) - 0.3, z);
    d.scale.set(s, s * rand(0.85, 1.3), s);
    d.rotation.y = rand(0, 6);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  }
  mesh.castShadow = true;
  return mesh;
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
