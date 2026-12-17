// The skier: a small low-poly rig. Knees bend with a two-bone solve, the body leans into turns,
// crouches to soak up landings, and the skis swing sideways for a skid stop. For tricks the whole
// body turns about its middle (spins, flips, corks), the hands reach for the skis in a grab, and
// in a crash the limbs flop on springs, the body rolls and the skis come off.
import * as THREE from 'three';
import type { Grab } from './tricks';

const THIGH = 0.46, SHIN = 0.46;
const MID = 0.9; // the body turns about this height in the air
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface Pose {
  crouch: number;  // 0 standing .. 1 deep
  lean: number;    // roll into the turn, radians (positive = lean right)
  skid: number;    // 0..1, skis turned across for a stop
  air: number;     // 0..1, arms up a little for balance in the air
  t: number;       // time, for small idle movement
  grab?: number;   // 0..1, a grab blending in
  grabKind?: Grab;
  tweak?: number;  // 0..1, how far the grab is tweaked (grows the longer it is held)
  twist?: number;  // -1..1, the upper body wound up for a spin
  press?: number;  // -1..1, tail press .. nose press (blend)
  crash?: number;  // 0..1 through a crash, 0 = not crashing
  walk?: Walk;     // on foot
  sit?: number;    // on the ski jet: how far the handlebar is turned, -1..1
  seat?: number;   // on the bench in a gondola cabin: how far the head and shoulders are turned to look out, -1..1
}

/** On foot: the stride (radians), how much of a stride (0..1), how much of a run and how deep the snow (0..1). */
export interface Walk { phase: number; amt: number; run?: number; deep?: number }

/** A limb angle on a spring, for the crash flop. */
interface Flop { a: number; v: number }

export class Skier {
  readonly root = new THREE.Group();   // on the snow, follows the slope and heading
  private spinner = new THREE.Group(); // turns for tricks, about the body's middle
  private body = new THREE.Group();    // leans into turns
  readonly skis = new THREE.Group();
  /** The skis' own material, so they can take a colour (see neon.ts). */
  readonly skiMaterial = new THREE.MeshLambertMaterial({ color: '#1d1a36' });
  private legs: { hip: THREE.Group; knee: THREE.Group }[] = [];
  private torso = new THREE.Group();
  private carried = new THREE.Group(); // the skis on your back when you walk
  private arms: THREE.Group[] = [];
  private poles: THREE.Mesh[] = [];
  readonly skiTips: THREE.Object3D[] = [];
  private skiMeshes: THREE.Mesh[] = [];
  private skiHome: { p: THREE.Vector3; q: THREE.Quaternion }[] = [];
  private skiVel: THREE.Vector3[] = [];
  private skiSpin: THREE.Vector3[] = [];
  private skisOff = false;
  private flop: Flop[] = Array.from({ length: 10 }, () => ({ a: 0, v: 0 }));
  private lastT = 0;
  private lastCrash = 0;
  private qa = new THREE.Quaternion();
  private qb = new THREE.Quaternion();
  private va = new THREE.Vector3();
  private static X = new THREE.Vector3(1, 0, 0);
  private static Y = new THREE.Vector3(0, 1, 0);

  constructor() {
    const M = (c: string) => new THREE.MeshLambertMaterial({ color: c });
    const dark = M('#1d1a36'), pants = M('#3b3570'), jacket = M('#ff8fb4'), gold = M('#f4dcae'), white = M('#f7f3ff');
    const cast = <T extends THREE.Mesh>(m: T) => { m.castShadow = true; return m; };

    this.root.add(this.spinner);
    this.spinner.position.y = MID;
    this.spinner.add(this.body);
    this.body.position.y = -MID;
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
      this.skiMeshes.push(ski);
      this.skiHome.push({ p: ski.position.clone(), q: ski.quaternion.clone() });
      this.skiVel.push(new THREE.Vector3());
      this.skiSpin.push(new THREE.Vector3());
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
      this.poles.push(pole);
      this.torso.add(sh);
      this.arms.push(sh);
    }
    for (const s of [-1, 1]) {
      const ski = cast(new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.72, 0.03), this.skiMaterial));
      ski.position.set(s * 0.06, 0.25, 0.22);
      ski.rotation.z = s * 0.06;
      this.carried.add(ski);
    }
    this.carried.visible = false;
    this.torso.add(this.carried);
    this.body.add(this.torso);
  }

  /** On the ski jet: astride the seat, hands on the bars, skis on the back; up off the seat in the air and over bumps. */
  private sitPose(turn: number, lean: number, crouch: number, air: number, t: number): void {
    this.skis.visible = false;
    this.carried.visible = true;
    const up = clamp(air * 0.16 - crouch * 0.05, -0.05, 0.2), hipY = 0.8 + up, hip = 1.2 - up * 1.6;
    this.legs.forEach((l, i) => {
      l.hip.position.y = hipY;
      l.hip.rotation.x = hip; l.hip.rotation.z = (i ? 1 : -1) * 0.22;
      l.knee.rotation.x = -hip - 0.12 + up;
    });
    const pitch = -0.34 - crouch * 0.35;
    this.torso.position.y = hipY - 0.02;
    this.torso.rotation.set(pitch + Math.sin(t * 2.1) * 0.01, -turn * 0.12, 0);
    this.body.rotation.set(0, 0, -lean);
    for (const i of [0, 1]) this.arms[i].rotation.set(1.28 + (i ? 1 : -1) * turn * 0.16 + up, 0, (i ? -1 : 1) * 0.06);
  }

  /** On the bench in a gondola cabin, hands in the lap, looking out; the skis are in the rack outside. */
  private seatPose(turn: number, t: number): void {
    this.skis.visible = false;
    this.carried.visible = false;
    const hipY = 0.56;
    this.legs.forEach((l, i) => { l.hip.position.y = hipY; l.hip.rotation.x = 1.48; l.hip.rotation.z = (i ? 1 : -1) * 0.06; l.knee.rotation.x = -1.5; });
    this.torso.position.y = hipY - 0.02;
    this.torso.rotation.set(-0.02 + Math.sin(t * 1.6) * 0.012, -turn * 0.7, 0);
    this.body.rotation.set(0, 0, 0);
    for (const i of [0, 1]) this.arms[i].rotation.set(0.62, 0, (i ? -1 : 1) * 0.16);
  }

  /** On foot: legs stride, arms swing, skis on the back; a run leans in, deep snow lifts the knees. */
  private walkPose(w: Walk, crouch: number, t: number): void {
    this.skis.visible = false;
    this.carried.visible = true;
    const run = w.run ?? 0, deep = w.deep ?? 0, amt = w.amt;
    // a crouch bends the knees with the feet kept under the hips (taking the skis off, putting them on)
    const c = clamp(crouch, 0, 1) * 0.95;
    const hipY = 0.96 - 2 * THIGH * (1 - Math.cos(c)) - Math.abs(Math.cos(w.phase)) * 0.03 * amt * (1 + run);
    this.legs.forEach((l, i) => {
      const ph = w.phase + i * Math.PI, a = Math.sin(ph);
      const lift = Math.max(0, Math.cos(ph + 0.3)); // the knee bends as the leg swings through
      l.hip.position.y = hipY;
      l.hip.rotation.x = c + a * (0.5 + 0.3 * run) * amt + Math.max(0, a) * deep * 0.45 * amt;
      l.knee.rotation.x = -2 * c - lift * (0.8 + 0.7 * run + 0.6 * deep) * amt - 0.05;
    });
    this.torso.position.y = hipY - 0.02;
    this.torso.rotation.set(-0.06 - 0.06 * amt - 0.2 * run * amt - 0.1 * deep * amt - 0.4 * c, Math.sin(w.phase) * 0.08 * amt, 0);
    this.body.rotation.set(0, 0, 0);
    const swing = Math.sin(w.phase) * (0.5 + 0.35 * run) * amt, idle = Math.sin(t * 2.1) * 0.03;
    const bend = 0.25 * run * amt, out = 0.12 + 0.25 * deep * amt + 0.3 * c;
    this.arms[0].rotation.set(swing + idle + bend, 0, -out);
    this.arms[1].rotation.set(-swing - idle + bend, 0, out);
  }

  pose(p: Pose): void {
    const dt = clamp(p.t - this.lastT, 0, 0.05);
    this.lastT = p.t;
    const g = p.grab ?? 0, kind = p.grabKind ?? 'mute', crash = p.crash ?? 0, press = p.press ?? 0;
    const f = this.updateFlop(dt, crash);
    const sit = p.sit !== undefined;
    for (const m of this.poles) m.visible = !sit && p.seat === undefined;
    for (const l of this.legs) l.hip.rotation.z = 0;
    if (p.seat !== undefined) { this.seatPose(p.seat, p.t); return; }
    if (sit) { this.sitPose(p.sit!, p.lean, p.crouch, p.air, p.t); return; }
    if (p.walk) { this.walkPose(p.walk, p.crouch, p.t); return; }
    this.skis.visible = true;
    this.carried.visible = false;
    // a grab pulls the knees up: the skis come up under you; the tweak grows the longer it is held
    const tw = g * clamp(p.tweak ?? 0, 0, 1);
    const tuck = g * (kind === 'japan' ? 0.42 : kind === 'truck' ? 0.44 : 0.36) + tw * 0.05;
    const crouch = clamp(p.crouch + g * 0.55 + (crash ? 0.45 : 0), 0, 1);
    const hipY = 0.98 - 0.38 * crouch;
    const th = Math.acos(clamp((hipY - 0.14 - tuck) / (THIGH + SHIN), 0, 1));
    this.legs.forEach((l, i) => {
      l.hip.position.y = hipY; l.hip.rotation.x = th + f[6 + i]; l.knee.rotation.x = -2 * th + f[8 + i];
    });
    this.skis.position.y = tuck;
    const torsoPitch = -(0.22 + 0.55 * crouch) - press * 0.25 + f[4];
    this.torso.position.y = hipY - 0.02;
    this.torso.rotation.x = torsoPitch;
    this.body.rotation.z = -p.lean - tw * (kind === 'mute' ? 0.22 : kind === 'safety' ? -0.22 : 0);
    // skid: skis (and hips) turn across, the upper body keeps facing down the hill
    this.body.rotation.y = p.skid * 1.15;
    this.torso.rotation.y = -p.skid * 0.9 - (p.twist ?? 0) * 0.75 + f[5] + tw * (kind === 'mute' ? 0.35 : kind === 'safety' ? -0.35 : 0);
    // skis in a grab: tips up for a tail or a truck driver, tails up behind for a japan (crossed), a
    // little tipped for the rest; tweaked, a mute or a safety throws them out sideways
    this.skis.rotation.x = g * (kind === 'tail' ? 0.4 : kind === 'mute' ? -0.12 : kind === 'truck' ? 0.15 : kind === 'japan' ? -0.1 : 0.05)
      + tw * (kind === 'tail' ? 0.45 : kind === 'truck' ? 0.3 : kind === 'japan' ? -0.35 : 0);
    this.skis.rotation.y = tw * (kind === 'mute' ? 0.55 : kind === 'safety' ? -0.5 : 0);
    this.skis.rotation.z = tw * (kind === 'mute' ? 0.35 : kind === 'safety' ? -0.4 : 0);
    const cross = g * (kind === 'japan' ? 0.42 : 0) + tw * (kind === 'japan' ? 0.35 : 0);
    if (!this.skisOff) { this.skiMeshes[0].rotation.y = cross; this.skiMeshes[1].rotation.y = -cross; }

    const swing = Math.sin(p.t * 2.1) * 0.04;
    const up = p.air * 0.7;
    this.arms[0].rotation.set(0.5 - up * 0.3 + swing, 0, -0.32 - up);
    this.arms[1].rotation.set(0.5 - up * 0.3 - swing, 0, 0.32 + up);
    if (g > 0.01) this.grabArms(g, tw, kind, hipY, torsoPitch);
    if (crash) {
      // flung out, flopping
      this.arms[0].rotation.set(1.2 + f[0], 0, -1.3 + f[1]);
      this.arms[1].rotation.set(1.2 + f[2], 0, 1.3 + f[3]);
    }
    this.updateSkis(dt, crash);
  }

  /** Point an arm (index 0 left, 1 right) at a spot on the skis, blended in by g. */
  private reach(i: number, g: number, tx: number, ty: number, tz: number, hipY: number, pitch: number): void {
    const arm = this.arms[i];
    // the shoulder in body space
    const sx = (i ? 1 : -1) * 0.24, sy = hipY - 0.02 + 0.52 * Math.cos(pitch), sz = 0.52 * Math.sin(pitch);
    // the direction to the target, turned into the torso's frame (undo its pitch)
    const dx = tx - sx, dy = ty - sy, dz = tz - sz, l = Math.hypot(dx, dy, dz) || 1;
    const c = Math.cos(-pitch), s = Math.sin(-pitch);
    const ux = dx / l, uy = (dy * c - dz * s) / l, uz = (dy * s + dz * c) / l;
    // the arm hangs along -y: rotate z for the sideways part, then x for forward and back
    const rz = Math.asin(clamp(ux, -1, 1)), rx = Math.atan2(-uz, -uy);
    arm.rotation.x += (rx - arm.rotation.x) * g;
    arm.rotation.z += (rz - arm.rotation.z) * g;
  }

  /** A point on the skis (in the skis' own frame) in body space, so a hand finds it however they are turned. */
  private onSkis(x: number, y: number, z: number): THREE.Vector3 {
    this.skis.updateMatrix();
    return this.va.set(x, y, z).applyMatrix4(this.skis.matrix);
  }

  private grabArms(g: number, tw: number, kind: Grab, hipY: number, pitch: number): void {
    const to = (i: number, x: number, z: number) => { const p = this.onSkis(x, 0.08, z); this.reach(i, g, p.x, p.y, p.z, hipY, pitch); };
    const free = (i: number) => { // the other arm out and up for style, higher in a tweak
      const a = this.arms[i], sgn = i ? 1 : -1;
      a.rotation.x += (0.2 - 0.3 * tw - a.rotation.x) * g;
      a.rotation.z += (sgn * (1.3 + 0.7 * tw) - a.rotation.z) * g;
    };
    if (kind === 'mute') { to(0, 0.13, -0.42); free(1); }                    // left hand, right ski, in front
    else if (kind === 'safety') { to(1, 0.2, 0.05); free(0); }              // right hand, right ski, beside the foot
    else if (kind === 'truck') { to(0, -0.13, -0.32); to(1, 0.13, -0.32); } // both hands, both skis in front
    else if (kind === 'tail') { to(1, 0.14, 0.62); free(0); }               // right hand to the tail
    else { to(1, -0.08, -0.36); free(0); }                                  // japan: right hand, left ski
  }

  /** Limb springs: kicked when the crash starts and at each roll, loose while it lasts, tight after. */
  private updateFlop(dt: number, crash: number): number[] {
    const kick = (s: number) => { for (const fl of this.flop) fl.v += (Math.random() * 2 - 1) * s; };
    if (crash && !this.lastCrash) kick(14);
    else if (crash && Math.floor(crash * 4) !== Math.floor(this.lastCrash * 4) && crash < 0.65) kick(8);
    this.lastCrash = crash;
    const k = crash && crash < 0.7 ? 35 : 180, c = crash && crash < 0.7 ? 4 : 22;
    for (const fl of this.flop) {
      fl.v += (-k * fl.a - c * fl.v) * dt;
      fl.a = clamp(fl.a + fl.v * dt, -1.6, 1.6);
    }
    return this.flop.map((fl) => fl.a);
  }

  /** In a crash the skis pop off and tumble beside you; when you get up they click back on. */
  private updateSkis(dt: number, crash: number): void {
    if (crash > 0 && crash < 0.72 && !this.skisOff) {
      this.skisOff = true;
      this.skiMeshes.forEach((m, i) => {
        this.root.attach(m);
        const sgn = i ? 1 : -1;
        this.skiVel[i].set(sgn * (1.2 + Math.random()), 2.5 + Math.random() * 1.5, -1 - Math.random() * 2);
        this.skiSpin[i].set(Math.random() * 10 - 5, Math.random() * 12 - 6, Math.random() * 8 - 4);
      });
    }
    if (!this.skisOff) return;
    if (crash > 0 && crash < 0.72) {
      // tumbling in the root's frame, which sits on the slope: y = 0 is the snow
      this.skiMeshes.forEach((m, i) => {
        const v = this.skiVel[i], w = this.skiSpin[i];
        v.y -= 9 * dt;
        m.position.addScaledVector(v, dt);
        if (m.position.y < 0.05) { m.position.y = 0.05; v.y = Math.abs(v.y) * 0.3; v.x *= 0.7; v.z *= 0.7; w.multiplyScalar(0.6); }
        m.rotateX(w.x * dt); m.rotateY(w.y * dt); m.rotateZ(w.z * dt);
      });
      return;
    }
    // back on: ease home under the feet
    this.skiMeshes.forEach((m, i) => {
      if (m.parent !== this.skis) this.skis.attach(m);
      const h = this.skiHome[i], k = crash ? Math.min(1, 14 * dt) : 1;
      m.position.lerp(h.p, k);
      m.quaternion.slerp(h.q, k);
    });
    if (!crash) this.skisOff = false;
  }

  /**
   * Turn the body for tricks: yaw (right +), flip (back +) about the body's own sideways axis,
   * tilt (the cork) about the heading's sideways axis, and a forward roll for a crash tumble.
   * On the snow the body is lifted so no part of it sinks in.
   */
  setTrick(yaw: number, flip: number, tilt: number, roll: number, mid: number, grounded: boolean): void {
    const q = this.spinner.quaternion;
    q.setFromAxisAngle(Skier.X, tilt - roll);
    q.multiply(this.qa.setFromAxisAngle(Skier.Y, -yaw));
    q.multiply(this.qb.setFromAxisAngle(Skier.X, flip));
    this.spinner.position.set(0, mid, 0);
    this.body.position.y = -mid;
    if (!grounded) return;
    let low = 0;
    const pts = this.skisOff ? [[0, 0.1, 0.3], [0, 0.1, -0.3], [0, 1.1, 0], [0, 0.6, 0.4]] : [[0, 0, 0.92], [0, 0, -0.92], [0, 1.1, 0]];
    for (const [x, y, z] of pts) {
      this.va.set(x, y - mid, z).applyQuaternion(q);
      low = Math.min(low, this.va.y + mid);
    }
    this.spinner.position.y = mid - low;
  }
}
