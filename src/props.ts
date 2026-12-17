// Things on the course that move or change: snowflakes to collect and slalom gates.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { baseHeight } from './terrain';
import { GATES, TOKENS } from './course';

const d = new THREE.Object3D();

/** Gold snowflakes that spin and bob; ride through one to take it. */
export class Tokens {
  readonly mesh: THREE.InstancedMesh;
  private taken = new Float32Array(TOKENS.length); // 0 = there, >0 = time since taken
  private base = TOKENS.map((t) => new THREE.Vector3(t.x, baseHeight(t.x, -t.s) + t.up, -t.s));
  count = 0;

  constructor() {
    // a flake: three crossed flat diamonds
    const arm = new THREE.OctahedronGeometry(0.42, 0);
    arm.scale(1, 1, 0.18);
    const b = arm.clone(); b.rotateY(Math.PI / 3);
    const c = arm.clone(); c.rotateY(-Math.PI / 3);
    const geo = mergeGeometries([arm, b, c])!;
    const mat = new THREE.MeshLambertMaterial({ color: '#ffd98a', emissive: '#f4a84a', emissiveIntensity: 0.55, flatShading: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, TOKENS.length);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.reset();
  }

  get total() { return TOKENS.length; }

  reset(): void {
    this.taken.fill(0); this.count = 0;
    // every flake in place; after this only the ones near the rider move
    for (let i = 0; i < this.base.length; i++) this.place(i, 0, 1, 0);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private place(i: number, t: number, s: number, lift: number): void {
    const p = this.base[i];
    d.position.set(p.x, p.y + Math.sin(t * 2 + i) * 0.12 + lift, p.z);
    d.rotation.set(0, t * 2.2 + i, 0);
    d.scale.setScalar(s);
    d.updateMatrix();
    this.mesh.setMatrixAt(i, d.matrix);
  }

  /** Spin the ones near the rider and take any within reach; returns where a flake was taken, if one was. */
  update(dt: number, t: number, x: number, y: number, z: number): THREE.Vector3 | null {
    let got: THREE.Vector3 | null = null;
    for (let i = 0; i < this.base.length; i++) {
      const p = this.base[i];
      let s = 1, lift = 0;
      if (this.taken[i] === 0 && (Math.abs(p.z - z) > 150 || Math.abs(p.x - x) > 150)) continue;
      if (this.taken[i] > 0) {
        if (this.taken[i] >= 0.35) continue; // gone
        this.taken[i] += dt;
        const k = this.taken[i] / 0.35;
        s = k >= 1 ? 0 : (1 + k * 0.8) * (1 - k); // pops bigger, then gone
        lift = k * 1.2;
      } else if (Math.abs(p.z - z) < 2 && Math.hypot(p.x - x, p.y - (y + 0.8), p.z - z) < 1.35) {
        this.taken[i] = 1e-4;
        this.count++;
        got = p;
      }
      this.place(i, t, s, lift);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return got;
  }
}

/** Slalom gates: a pair of poles with a panel on each, red and blue in turn. Missed ones go grey. */
export class Gates {
  readonly group = new THREE.Group();
  private poles: THREE.InstancedMesh;
  private flags: THREE.InstancedMesh;
  private flash = new Float32Array(GATES.length);
  private colors = GATES.map((g) => new THREE.Color(g.red ? '#ff4f6e' : '#4f7bff'));
  private grey = new THREE.Color('#8f8aa8');
  private white = new THREE.Color('#ffffff');

  constructor() {
    const poleGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6);
    poleGeo.translate(0, 0.95, 0);
    const flagGeo = new THREE.BoxGeometry(0.75, 0.55, 0.03);
    flagGeo.translate(0, 1.45, 0);
    this.poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshLambertMaterial(), GATES.length * 2);
    this.flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshLambertMaterial(), GATES.length * 2);
    GATES.forEach((g, i) => {
      for (const side of [0, 1]) {
        const sx = side ? 1 : -1;
        const x = g.x + sx * g.w / 2, z = -g.s;
        d.position.set(x, baseHeight(x, z) - 0.05, z);
        d.rotation.set(0, 0, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        this.poles.setMatrixAt(i * 2 + side, d.matrix);
        // the panel hangs on the inside of each pole
        d.position.x = x - sx * 0.4;
        d.updateMatrix();
        this.flags.setMatrixAt(i * 2 + side, d.matrix);
      }
    });
    this.poles.castShadow = this.flags.castShadow = true;
    this.group.add(this.poles, this.flags);
    this.reset();
  }

  reset(): void {
    this.flash.fill(0);
    GATES.forEach((_, i) => this.paint(i, this.colors[i]));
  }

  private paint(i: number, c: THREE.Color) {
    for (const side of [0, 1]) { this.poles.setColorAt(i * 2 + side, c); this.flags.setColorAt(i * 2 + side, c); }
    this.poles.instanceColor!.needsUpdate = true;
    this.flags.instanceColor!.needsUpdate = true;
  }

  passed(i: number): void { this.flash[i] = 0.4; }
  missed(i: number): void { this.paint(i, this.grey); }

  update(dt: number): void {
    for (let i = 0; i < this.flash.length; i++) {
      if (this.flash[i] <= 0) continue;
      this.flash[i] = Math.max(0, this.flash[i] - dt);
      this.paint(i, this.flash[i] > 0 ? this.colors[i].clone().lerp(this.white, this.flash[i] * 1.6) : this.colors[i]);
    }
  }
}
