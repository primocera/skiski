// The skier: a small low-poly rig. Knees bend with a two-bone solve, the body leans into turns,
// crouches to soak up landings, and the skis swing sideways for a skid stop.
import * as THREE from 'three';

const THIGH = 0.46, SHIN = 0.46;

export interface Pose {
  crouch: number;  // 0 standing .. 1 deep
  lean: number;    // roll into the turn, radians (positive = lean right)
  skid: number;    // 0..1, skis turned across for a stop
  air: number;     // 0..1, arms up a little for balance in the air
  t: number;       // time, for small idle movement
}

export class Skier {
  readonly root = new THREE.Group();   // on the snow, follows the slope and heading
  private body = new THREE.Group();    // leans into turns
  readonly skis = new THREE.Group();
  /** The skis' own material, so they can take a colour (see neon.ts). */
  readonly skiMaterial = new THREE.MeshLambertMaterial({ color: '#1d1a36' });
  private legs: { hip: THREE.Group; knee: THREE.Group }[] = [];
  private torso = new THREE.Group();
  private arms: THREE.Group[] = [];
  readonly skiTips: THREE.Object3D[] = [];

  constructor() {
    const M = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const dark = M('#1d1a36'), pants = M('#3b3570'), jacket = M('#ff8fb4'), gold = M('#f4dcae'), white = M('#f7f3ff');
    const cast = <T extends THREE.Mesh>(m: T) => { m.castShadow = true; return m; };

    this.root.add(this.body);
    this.body.add(this.skis);
    for (const s of [-1, 1]) {
      const ski = cast(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 1.72), this.skiMaterial));
      ski.position.set(s * 0.13, 0.03, 0);
      const tip = cast(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.24), this.skiMaterial));
      tip.position.set(0, 0.05, -0.92); tip.rotation.x = 0.5;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.032, 0.4), jacket);
      stripe.position.set(0, 0.001, 0.45);
      ski.add(tip, stripe);
      this.skis.add(ski);
      const boot = cast(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.17, 0.3), white));
      boot.position.set(s * 0.13, 0.13, 0.02);
      this.skis.add(boot);
      const marker = new THREE.Object3D();
      marker.position.set(s * 0.13, 0, 0.6);
      this.skis.add(marker);
      this.skiTips.push(marker);
    }
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.x = s * 0.13;
      const thigh = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.085, THIGH - 0.12, 4, 8), pants));
      thigh.position.y = -THIGH / 2;
      const knee = new THREE.Group();
      knee.position.y = -THIGH;
      const shin = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, SHIN - 0.12, 4, 8), pants));
      shin.position.y = -SHIN / 2;
      knee.add(shin);
      hip.add(thigh, knee);
      this.body.add(hip);
      this.legs.push({ hip, knee });
    }
    const chest = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), jacket));
    chest.position.y = 0.3;
    const head = cast(new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), dark));
    head.position.y = 0.72;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.06), gold);
    goggles.position.set(0, 0.73, -0.13);
    this.torso.add(chest, head, goggles);
    for (const s of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(s * 0.24, 0.52, 0);
      const arm = cast(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.46, 4, 8), jacket));
      arm.position.y = -0.3;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 5), dark);
      pole.position.set(0, -0.62, 0.25); pole.rotation.x = -0.9;
      sh.add(arm, pole);
      this.torso.add(sh);
      this.arms.push(sh);
    }
    this.body.add(this.torso);
  }

  pose(p: Pose): void {
    const hipY = 0.98 - 0.38 * p.crouch;
    const th = Math.acos(Math.min(1, Math.max(0, (hipY - 0.14) / (THIGH + SHIN))));
    for (const l of this.legs) { l.hip.position.y = hipY; l.hip.rotation.x = th; l.knee.rotation.x = -2 * th; }
    this.torso.position.y = hipY - 0.02;
    this.torso.rotation.x = -(0.22 + 0.55 * p.crouch);
    this.body.rotation.z = -p.lean;
    // skid: skis (and hips) turn across, the upper body keeps facing down the hill
    this.body.rotation.y = p.skid * 1.15;
    this.torso.rotation.y = -p.skid * 0.9;
    const swing = Math.sin(p.t * 2.1) * 0.04;
    const up = p.air * 0.7;
    this.arms[0].rotation.set(0.5 - up * 0.3 + swing, 0, -0.32 - up);
    this.arms[1].rotation.set(0.5 - up * 0.3 - swing, 0, 0.32 + up);
  }
}
