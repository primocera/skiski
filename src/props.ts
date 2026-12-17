// Things on the course that move or change: snowflakes to collect, slalom gates, and the chairlift.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TOWN_S0, baseHeight } from './terrain';
import { GATES, LIFT_BASE, TOKENS } from './course';
import { LIFT_X } from './world';
import { LIFT_TOP } from './villagemap';

const d = new THREE.Object3D();

/** Where the chairlift's towers stand (distance down the hill), from just above the town to below its top station. */
export function liftTowers(): number[] {
  const out: number[] = [];
  for (let s = TOWN_S0 - 20; s >= 0; s -= 72) out.push(s);
  out.push(4); // one more near the top, so the chairs clear the snow on the way in
  return out;
}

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

/** A chairlift up the side of the run: towers, two cables and chairs going round. */
export class Chairlift {
  readonly group = new THREE.Group();
  private chairs: THREE.InstancedMesh;
  private up: THREE.Vector3[] = [];   // cable points, bottom to top, on the uphill side
  private down: THREE.Vector3[] = [];
  private lenUp: number[] = [0];
  private n: number;
  private gap = 16;

  constructor() {
    const dark = new THREE.MeshLambertMaterial({ color: '#2b2858' });
    const towerGeo = new THREE.BoxGeometry(0.5, 9, 0.5); towerGeo.translate(0, 4.5, 0);
    const armGeo = new THREE.BoxGeometry(4.6, 0.3, 0.3);
    const towers: THREE.BufferGeometry[] = [];
    // the cable starts at the bottom station in town (built with the town), low enough to get on
    const sz = -LIFT_BASE.s, sy = baseHeight(LIFT_X, sz) + LIFT_BASE.wheel;
    this.up.push(new THREE.Vector3(LIFT_X - 2.1, sy, sz));
    this.down.push(new THREE.Vector3(LIFT_X + 2.1, sy, sz));
    for (const s of liftTowers()) {
      const z = -s, y = baseHeight(LIFT_X, z);
      towers.push(towerGeo.clone().translate(LIFT_X, y, z), armGeo.clone().translate(LIFT_X, y + 9, z));
      this.up.push(new THREE.Vector3(LIFT_X - 2.1, y + 8.8, z));
      this.down.push(new THREE.Vector3(LIFT_X + 2.1, y + 8.8, z));
    }
    // and ends at the top station in the old village
    const tz = -LIFT_TOP.s, ty = baseHeight(LIFT_X, tz) + LIFT_TOP.wheel;
    this.up.push(new THREE.Vector3(LIFT_X - 2.1, ty, tz));
    this.down.push(new THREE.Vector3(LIFT_X + 2.1, ty, tz));
    const towerMesh = new THREE.Mesh(mergeGeometries(towers)!, dark);
    towerMesh.castShadow = true;
    this.group.add(towerMesh);
    const cableMat = new THREE.LineBasicMaterial({ color: '#2b2858' });
    this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(this.up), cableMat));
    this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(this.down), cableMat));
    for (let i = 1; i < this.up.length; i++) this.lenUp.push(this.lenUp[i - 1] + this.up[i].distanceTo(this.up[i - 1]));

    // a chair: hanger, seat and back
    const hanger = new THREE.BoxGeometry(0.08, 2.3, 0.08); hanger.translate(0, -1.15, 0);
    const seat = new THREE.BoxGeometry(1.5, 0.1, 0.55); seat.translate(0, -2.3, 0);
    const back = new THREE.BoxGeometry(1.5, 0.6, 0.08); back.translate(0, -2.0, 0.26);
    const chairGeo = mergeGeometries([hanger, seat, back])!;
    const total = this.lenUp[this.lenUp.length - 1];
    this.n = Math.floor(total / this.gap) * 2;
    this.chairs = new THREE.InstancedMesh(chairGeo, dark, this.n);
    this.chairs.frustumCulled = false;
    this.chairs.castShadow = true;
    this.group.add(this.chairs);
    this.update(0); // every chair on the cable once
  }

  private at(line: THREE.Vector3[], dist: number, out: THREE.Vector3): void {
    const L = this.lenUp;
    // the first point at or past dist (a binary search)
    let lo = 1, hi = L.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (L[m] < dist) lo = m + 1; else hi = m; }
    const i = lo;
    const t = Math.min(1, Math.max(0, (dist - L[i - 1]) / (L[i] - L[i - 1])));
    out.lerpVectors(line[i - 1], line[i], t);
  }

  private p = new THREE.Vector3();
  /** Move the chairs on; only the ones within `range` metres (down the hill) of z are placed. */
  update(t: number, z = 0, range = Infinity): void {
    const total = this.lenUp[this.lenUp.length - 1];
    const half = this.n / 2;
    for (let i = 0; i < this.n; i++) {
      const goingUp = i < half;
      const k = goingUp ? i : i - half;
      let dist = (k * this.gap + t * 2.4) % total;
      // the cable points go from the bottom of the hill to the top; the down side runs the other way
      if (!goingUp) dist = total - dist;
      this.at(goingUp ? this.up : this.down, dist, this.p);
      if (Math.abs(this.p.z - z) > range) continue;
      d.position.copy(this.p);
      d.rotation.set(0, goingUp ? Math.PI : 0, 0); // facing the way it travels
      d.scale.setScalar(1);
      d.updateMatrix();
      this.chairs.setMatrixAt(i, d.matrix);
    }
    this.chairs.instanceMatrix.needsUpdate = true;
  }
}
