// What the animals look like: one small low-poly model for each kind, drawn all at once (one draw call a kind).
// Legs, head and tail are moved in the shader, from each animal's stride.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KINDS, NATURE, type Animal, type Kind } from './animals';

const MOST = 16; // of one kind in view at once
const LEG = 1, HEAD = 2, TAIL = 3, ANTLER = 4;
type Part = [kind: number, y: number, z: number, phase: number]; // what turns, about where (height, along the body)
const BODY: Part = [0, 0, 0, 0];
const c = new THREE.Color();

/** Builds a model facing -z, its feet at y = 0. */
class Model {
  private geos: THREE.BufferGeometry[] = [];
  put(g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, part: Part = BODY, rx = 0, rz = 0): void {
    g.deleteAttribute('uv');
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    const n = g.getAttribute('position').count, col = new Float32Array(n * 3), p = new Float32Array(n * 4);
    c.set(color);
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); p.set(part, i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('part', new THREE.BufferAttribute(p, 4));
    this.geos.push(g);
  }
  box(w: number, h: number, l: number, color: string, x: number, y: number, z: number, part?: Part, rx?: number, rz?: number) { this.put(new THREE.BoxGeometry(w, h, l), color, x, y, z, part, rx, rz); }
  /** A six-sided barrel lying along the body: r0 at the front, r1 at the back, squeezed to `flat` of its width. */
  barrel(r0: number, r1: number, l: number, color: string, x: number, y: number, z: number, part?: Part, rx = 0, flat = 0.8) {
    const g = new THREE.CylinderGeometry(r1, r0, l, 6, 1);
    g.rotateX(Math.PI / 2); // (the cylinder's top now points to +z, the back)
    g.scale(flat, 1, 1);
    this.put(g, color, x, y, z, part, rx);
  }
  /** Four legs: the pairs a little apart in the stride, front and back opposite. */
  legs(color: string, foot: string, w: number, h: number, hx: number, zf: number, zb: number) {
    for (const sx of [-1, 1]) for (const [z, ph] of [[zf, 0], [zb, 2.7]] as const) {
      const part: Part = [LEG, h, z, ph + (sx > 0 ? 0.7 : 0)];
      this.box(w, h * 0.72, w * 1.2, color, sx * hx, h * 0.66, z, part);
      this.box(w * 0.75, h * 0.34, w * 0.85, foot, sx * hx, h * 0.17, z, part);
    }
  }
  done(): THREE.BufferGeometry { return mergeGeometries(this.geos)!; }
}

const MODELS: Record<Kind, () => THREE.BufferGeometry> = {
  squirrel() {
    const m = new Model(), red = '#b4501f', tail: Part = [TAIL, 0.16, 0.2, 0], head: Part = [HEAD, 0.2, -0.12, 0];
    m.legs(red, '#7a3413', 0.06, 0.12, 0.07, -0.1, 0.12);
    m.barrel(0.085, 0.115, 0.34, red, 0, 0.17, 0.02, BODY, 0, 0.9);
    m.box(0.11, 0.07, 0.24, '#f3e3d0', 0, 0.11, -0.02);
    m.barrel(0.05, 0.085, 0.17, red, 0, 0.27, -0.2, head);
    for (const sx of [-1, 1]) { m.box(0.03, 0.075, 0.03, '#8a3a15', sx * 0.045, 0.36, -0.15, head, 0.1, -sx * 0.15); m.box(0.02, 0.03, 0.03, '#140d12', sx * 0.06, 0.29, -0.23, head); }
    m.barrel(0.06, 0.1, 0.22, red, 0, 0.24, 0.26, tail, -0.95); // the tail: up behind it and curled over
    m.barrel(0.1, 0.12, 0.26, '#c8662d', 0, 0.42, 0.31, tail, -1.5);
    m.barrel(0.11, 0.05, 0.18, '#d98446', 0, 0.57, 0.39, tail, -0.7);
    return m.done();
  },
  hare() {
    const m = new Model(), w = '#f6f4fc', g = '#d9d6e8', head: Part = [HEAD, 0.32, -0.2, 0];
    m.legs(w, g, 0.08, 0.2, 0.09, -0.18, 0.2);
    m.barrel(0.13, 0.19, 0.5, w, 0, 0.29, 0.03);
    m.box(0.1, 0.16, 0.24, w, 0.13, 0.2, 0.2); m.box(0.1, 0.16, 0.24, w, -0.13, 0.2, 0.2); // haunches
    m.box(0.09, 0.1, 0.08, '#ffffff', 0, 0.36, 0.31, [TAIL, 0.34, 0.28, 0]);
    m.barrel(0.07, 0.11, 0.24, w, 0, 0.44, -0.3, head);
    for (const sx of [-1, 1]) {
      m.box(0.05, 0.24, 0.035, g, sx * 0.05, 0.62, -0.22, head, 0.3, -sx * 0.1);
      m.box(0.052, 0.07, 0.037, '#221c2c', sx * 0.065, 0.765, -0.176, head, 0.3, -sx * 0.1); // black tips
      m.box(0.02, 0.035, 0.035, '#140d12', sx * 0.085, 0.46, -0.33, head);
    }
    return m.done();
  },
  deer() {
    const m = new Model(), b = '#8a5a38', d = '#5c3a26', l = '#d9b48c', head: Part = [HEAD, 1.18, -0.42, 0], horn: Part = [ANTLER, 1.18, -0.42, 0];
    m.legs(b, d, 0.12, 0.86, 0.15, -0.42, 0.46);
    m.barrel(0.29, 0.26, 1.15, b, 0, 1.06, 0.02, BODY, 0, 0.75);
    m.box(0.24, 0.14, 0.8, l, 0, 0.86, 0.02);
    m.box(0.3, 0.3, 0.08, '#f4e8d8', 0, 1.1, 0.58);                           // the white rump
    m.box(0.08, 0.2, 0.06, '#f4e8d8', 0, 1.12, 0.65, [TAIL, 1.22, 0.62, 0]);
    m.barrel(0.12, 0.2, 0.62, b, 0, 1.38, -0.62, head, 1.0, 0.75);            // the neck, up and forward
    m.barrel(0.075, 0.13, 0.42, b, 0, 1.64, -0.95, head, -0.15, 0.8);
    m.box(0.08, 0.07, 0.06, '#241812', 0, 1.6, -1.17, head);
    for (const sx of [-1, 1]) {
      m.box(0.16, 0.08, 0.05, b, sx * 0.17, 1.74, -0.8, head, 0, sx * 0.45);
      m.box(0.03, 0.05, 0.05, '#120b10', sx * 0.1, 1.69, -0.97, head);
      // antlers (only on the stag)
      m.box(0.045, 0.46, 0.045, '#e2cda8', sx * 0.17, 1.96, -0.76, horn, 0.3, -sx * 0.45);
      m.box(0.04, 0.34, 0.04, '#e2cda8', sx * 0.3, 2.3, -0.72, horn, -0.25, -sx * 0.1);
      m.box(0.035, 0.24, 0.035, '#e2cda8', sx * 0.2, 2.0, -0.88, horn, -0.9);
      m.box(0.035, 0.22, 0.035, '#e2cda8', sx * 0.36, 2.2, -0.6, horn, 0.7, -sx * 0.5);
    }
    return m.done();
  },
  fox() {
    const m = new Model(), o = '#d2622a', w = '#f7efe6', k = '#2a1a1c', head: Part = [HEAD, 0.5, -0.3, 0], tail: Part = [TAIL, 0.46, 0.34, 0];
    m.legs(o, k, 0.07, 0.38, 0.09, -0.26, 0.28);
    m.barrel(0.14, 0.13, 0.72, o, 0, 0.46, 0, BODY, 0, 0.8);
    m.box(0.13, 0.14, 0.14, w, 0, 0.42, -0.33);
    m.barrel(0.12, 0.14, 0.22, o, 0, 0.62, -0.46, head, 0, 0.95);
    m.barrel(0.035, 0.085, 0.2, w, 0, 0.58, -0.65, head);
    m.box(0.04, 0.04, 0.04, k, 0, 0.6, -0.76, head);
    for (const sx of [-1, 1]) {
      m.put(new THREE.ConeGeometry(0.055, 0.14, 4), k, sx * 0.08, 0.79, -0.42, head);
      m.box(0.025, 0.03, 0.03, '#140d12', sx * 0.085, 0.65, -0.55, head);
    }
    m.barrel(0.06, 0.12, 0.36, o, 0, 0.42, 0.52, tail, 0.25);
    m.barrel(0.12, 0.03, 0.24, w, 0, 0.35, 0.8, tail, 0.25);
    return m.done();
  },
  ibex() {
    const m = new Model(), b = '#7c6a5c', d = '#463a38', head: Part = [HEAD, 0.95, -0.36, 0];
    m.legs(b, d, 0.12, 0.66, 0.15, -0.34, 0.36);
    m.barrel(0.28, 0.26, 0.98, b, 0, 0.86, 0, BODY, 0, 0.8);
    m.box(0.2, 0.06, 0.9, d, 0, 1.1, 0.02);
    m.box(0.22, 0.12, 0.6, '#cbbba8', 0, 0.66, 0.02);
    m.box(0.07, 0.14, 0.06, d, 0, 0.98, 0.51, [TAIL, 1.04, 0.48, 0]);
    m.barrel(0.14, 0.2, 0.42, b, 0, 1.12, -0.5, head, 0.85, 0.8);
    m.barrel(0.075, 0.13, 0.34, b, 0, 1.3, -0.74, head, -0.3, 0.8);
    m.box(0.05, 0.16, 0.05, d, 0, 1.12, -0.8, head); // the beard
    for (const sx of [-1, 1]) {
      m.box(0.12, 0.06, 0.04, b, sx * 0.14, 1.36, -0.6, head, 0, sx * 0.3);
      m.box(0.025, 0.045, 0.045, '#120b10', sx * 0.095, 1.35, -0.77, head);
      // the long horns, swept back in a curve
      m.box(0.08, 0.3, 0.1, '#5a4a40', sx * 0.08, 1.54, -0.62, head, 0.2, -sx * 0.1);
      m.box(0.07, 0.3, 0.09, '#54453c', sx * 0.12, 1.77, -0.5, head, 0.8, -sx * 0.15);
      m.box(0.055, 0.28, 0.07, '#4c3e37', sx * 0.17, 1.87, -0.27, head, 1.4, -sx * 0.1);
    }
    return m.done();
  },
};

/** All the animals in view. */
export class AnimalView {
  readonly group = new THREE.Group();
  private meshes = {} as Record<Kind, THREE.InstancedMesh>;
  private act = {} as Record<Kind, THREE.InstancedBufferAttribute>; // stride, how long a step, head, tail (or antlers)
  private n = { squirrel: 0, hare: 0, deer: 0, fox: 0, ibex: 0 } as Record<Kind, number>;
  private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private p = new THREE.Vector3(); private sc = new THREE.Vector3(); private m = new THREE.Matrix4();

  constructor(private height: (x: number, z: number) => number) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 part;\nattribute vec4 act;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float turn = 0.0;
          if (part.x > 3.5) { turn = act.z; if (act.w < 0.5) transformed = vec3(0.0, part.y, part.z); }
          else if (part.x > 2.5) turn = act.y * 0.5 * sin(act.x - 0.8) + act.w * 0.12;
          else if (part.x > 1.5) turn = act.z;
          else if (part.x > 0.5) turn = act.y * sin(act.x + part.w);
          float tc = cos(turn), ts = sin(turn); vec2 tq = transformed.yz - part.yz;
          if (part.x > 0.5) transformed.yz = part.yz + vec2(tc * tq.x - ts * tq.y, ts * tq.x + tc * tq.y);`);
    };
    for (const k of KINDS) {
      const geo = MODELS[k]();
      this.act[k] = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
      this.act[k].setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('act', this.act[k]);
      const i = new THREE.InstancedMesh(geo, mat, MOST);
      i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      i.frustumCulled = false; i.castShadow = true; i.visible = false;
      this.meshes[k] = i;
      this.group.add(i);
    }
  }

  begin(): void { for (const k of KINDS) this.n[k] = 0; }

  add = (a: Animal): void => {
    const i = this.n[a.kind];
    if (i >= MOST) return;
    this.n[a.kind]++;
    const N = NATURE[a.kind], z = -a.s, g = this.height(a.x, z), up = a.doing === 'up';
    // it stands along the slope, rises on its leaps, and sits up on its hind legs
    const d = 0.5, fx = Math.sin(a.yaw) * d, fz = -Math.cos(a.yaw) * d;
    const slope = up ? 0 : Math.atan2(this.height(a.x + fx, z + fz) - this.height(a.x - fx, z - fz), 2 * d);
    const gait = Math.min(1, a.v / (N.speed * 0.6)), run = a.doing === 'flee' ? gait : 0;
    const leap = up ? 0 : N.hops && !run ? Math.max(0, Math.sin(a.phase)) * 0.09 * Math.min(1, a.v) : Math.max(0, Math.sin(a.phase)) * N.bound * run;
    const rock = run * Math.cos(a.phase) * 0.22, sit = a.sit * (a.kind === 'squirrel' ? 0.75 : 0.45);
    this.e.set(up ? Math.PI / 2 * (1 - 0.55 * a.sit) : slope + rock + sit, -a.yaw, 0);
    this.q.setFromEuler(this.e);
    this.p.set(a.x, g + (up ? a.climb + 0.1 : leap + Math.sin(sit) * 0.06), z);
    this.sc.setScalar(a.size * SIZE[a.kind]);
    this.m.compose(this.p, this.q, this.sc);
    this.meshes[a.kind].setMatrixAt(i, this.m);
    const step = up ? (a.v > 0.1 ? 0.5 : 0) : run ? 0.55 + 0.35 * run : Math.min(0.45, a.v * 0.4);
    const head = -a.head * (a.kind === 'deer' ? 1.75 : a.kind === 'ibex' ? 1.5 : 0.7) - sit * 0.8;
    this.act[a.kind].setXYZW(i, a.phase, step, head, a.kind === 'deer' ? (a.stag ? 1 : 0) : a.sit);
  };

  end(): void {
    for (const k of KINDS) {
      const m = this.meshes[k];
      m.count = this.n[k]; m.visible = m.count > 0;
      if (m.visible) { m.instanceMatrix.needsUpdate = true; this.act[k].needsUpdate = true; }
    }
  }
}
/** A little larger than life for the small ones, so you see them from the skis. */
const SIZE: Record<Kind, number> = { squirrel: 1.35, hare: 1.25, deer: 1, fox: 1.2, ibex: 1.05 };
