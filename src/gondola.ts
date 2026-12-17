// The gondola between the town and the old village at the top: towers, cables and small painted cabins with lit
// windows and snow on their roofs. How it runs is in liftline.ts.
import * as THREE from 'three';
import { baseHeight } from './terrain';
import { LIFT_X } from './course';
import { Batch, DARK, SNOW, STEEL, WARM, WINDOW, WOOD, type Mats } from './chalet';
import { CABIN, CABINS, LiftDrive, PAINT, cablePoints, liftTowers, type At } from './liftline';

const COLORS = ['#c8352f', '#2f7d5a', '#e9b23c', '#3a63b8', '#d8552e'].map((c) => new THREE.Color(c));
const d = new THREE.Object3D();

export class Gondola {
  readonly group = new THREE.Group();
  readonly drive = new LiftDrive();
  private shell: THREE.InstancedMesh;  // the painted part
  private trim: THREE.InstancedMesh;   // the roof, the frame, the bench and the lamp inside
  private glass: THREE.InstancedMesh;  // the lit windows: not on the cabin you are in, so you see out (and in)
  private at: At = { x: 0, y: 0, z: 0, yaw: 0 };

  constructor(M: Mats) {
    const towers = new Batch();
    for (const s of liftTowers()) {
      const z = -s, y = baseHeight(LIFT_X, z);
      towers.box(0.5, 9, 0.5, STEEL, LIFT_X, y + 4.5, z);
      towers.box(4.6, 0.3, 0.3, STEEL, LIFT_X, y + 9, z);
    }
    this.group.add(towers.mesh(M.solid, true)!);
    for (const sd of [-1, 1] as const) {
      this.group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cablePoints(sd).map((p) => new THREE.Vector3(...p))), new THREE.LineBasicMaterial({ color: STEEL })));
    }

    const { hw, hl, floor } = CABIN, sill = -floor + 0.78, eave = -0.62;
    const shell = new Batch(), trim = new Batch(), lamp = new Batch(true), glass = new Batch(true);
    for (const sd of [-1, 1]) {
      shell.box(0.06, sill + floor, hl * 2, '#ffffff', sd * hw, (sill - floor) / 2, 0);
      shell.box(hw * 2, sill + floor, 0.06, '#ffffff', 0, (sill - floor) / 2, sd * hl);
      shell.box(0.06, 0.16, hl * 2, '#ffffff', sd * hw, eave - 0.06, 0);
      shell.box(hw * 2, 0.16, 0.06, '#ffffff', 0, eave - 0.06, sd * hl);
      trim.box(0.08, 0.1, hl * 2 + 0.04, '#f2ead8', sd * hw, sill, 0);
      for (const sz of [-1, 1]) trim.box(0.09, eave - sill, 0.09, '#f2ead8', sd * hw, (eave + sill) / 2, sz * hl);
      glass.plane(hl * 2 - 0.1, eave - sill - 0.14, WINDOW, sd * hw, (eave + sill) / 2 - 0.05, 0, sd * Math.PI / 2, 0.01);
      glass.plane(hw * 2 - 0.1, eave - sill - 0.14, WINDOW, 0, (eave + sill) / 2 - 0.05, sd * hl, sd > 0 ? 0 : Math.PI, 0.01);
    }
    trim.box(hw * 2, 0.08, hl * 2, DARK, 0, -floor, 0);
    trim.box(hw * 2 - 0.1, 0.1, 0.4, WOOD[2], 0, -floor + 0.42, hl - 0.28); // the bench
    trim.box(hw * 2 + 0.16, 0.1, hl * 2 + 0.16, DARK, 0, eave + 0.06, 0);
    trim.box(hw * 2 + 0.1, 0.16, hl * 2 + 0.1, SNOW, 0, eave + 0.18, 0);
    trim.box(0.09, 0.5, 0.09, STEEL, 0, -0.2, 0);
    trim.box(0.14, 0.16, 0.5, STEEL, 0, 0.02, 0);
    lamp.box(0.16, 0.12, 0.16, WARM, 0, eave - 0.06, 0);
    const inst = (m: THREE.Mesh, shadow: boolean) => {
      const i = new THREE.InstancedMesh(m.geometry, M.solid, CABINS);
      i.frustumCulled = false; i.castShadow = shadow;
      this.group.add(i);
      return i;
    };
    this.shell = inst(shell.mesh(M.solid, true)!, true);
    this.trim = inst(trim.mesh(M.solid, true, [lamp])!, true);
    this.glass = inst(glass.mesh(M.solid, false)!, false);
    this.draw(0, 0, Infinity);
  }

  /** Put the cabins within `range` metres (down the hill) of z in their places, swaying a little. */
  draw(t: number, z: number, range: number): void {
    let n = 0, g = 0;
    const mine = this.drive.ride?.cabin ?? -1;
    for (let k = 0; k < CABINS; k++) {
      const a = this.drive.at(k, this.at);
      if (Math.abs(a.z - z) > range) continue;
      d.position.set(a.x, a.y, a.z);
      d.rotation.set(0, -a.yaw, this.sway(k, t), 'YXZ');
      d.updateMatrix();
      this.shell.setMatrixAt(n, d.matrix);
      this.shell.setColorAt(n, COLORS[PAINT[k]]);
      this.trim.setMatrixAt(n++, d.matrix);
      if (k !== mine) this.glass.setMatrixAt(g++, d.matrix);
    }
    this.shell.count = this.trim.count = n; this.glass.count = g;
    this.shell.instanceMatrix.needsUpdate = this.trim.instanceMatrix.needsUpdate = this.glass.instanceMatrix.needsUpdate = true;
    if (this.shell.instanceColor) this.shell.instanceColor.needsUpdate = true;
  }

  sway(k: number, t: number): number { return Math.sin(t * 1.1 + k * 1.7) * 0.025; }
}
