// Rewind: the last few seconds kept in a ring buffer (a snapshot every ~0.1 s), so you can go back
// after a crash or to try a jump again. Plain numbers, no three.js, so it can be tested.
import { wrap, type Rider } from './rider';
import type { Tricks } from './tricks';

export class Rewind<T> {
  private times: Float64Array;
  private snaps: (T | undefined)[];
  private head = 0; // where the next snapshot goes
  private n = 0;
  constructor(readonly span = 10, readonly every = 0.1) {
    const cap = Math.ceil(span / every) + 1;
    this.times = new Float64Array(cap);
    this.snaps = new Array<T | undefined>(cap);
  }

  get size(): number { return this.n; }
  private idx(i: number): number { return (this.head - this.n + i + this.times.length) % this.times.length; }
  /** Time of the oldest and the newest snapshot (NaN when empty). */
  get oldest(): number { return this.n ? this.times[this.idx(0)] : NaN; }
  get newest(): number { return this.n ? this.times[this.idx(this.n - 1)] : NaN; }

  /** Keep a snapshot at `time` if the last one is `every` seconds old. `make` is only called then. */
  record(time: number, make: () => T): boolean {
    if (this.n && time - this.newest < this.every - 1e-9) return false;
    this.times[this.head] = time;
    this.snaps[this.head] = make();
    this.head = (this.head + 1) % this.times.length;
    this.n = Math.min(this.n + 1, this.times.length);
    return true;
  }

  /** The two snapshots either side of `time` and how far between them (0 = a, 1 = b). Clamped to what is kept. */
  at(time: number): { a: T; b: T; k: number } | null {
    if (!this.n) return null;
    if (time <= this.oldest) { const s = this.snaps[this.idx(0)]!; return { a: s, b: s, k: 0 }; }
    if (time >= this.newest) { const s = this.snaps[this.idx(this.n - 1)]!; return { a: s, b: s, k: 0 }; }
    for (let i = this.n - 1; i > 0; i--) {
      const t0 = this.times[this.idx(i - 1)], t1 = this.times[this.idx(i)];
      if (time >= t0) return { a: this.snaps[this.idx(i - 1)]!, b: this.snaps[this.idx(i)]!, k: t1 > t0 ? (time - t0) / (t1 - t0) : 0 };
    }
    const s = this.snaps[this.idx(0)]!;
    return { a: s, b: s, k: 0 };
  }

  /** Forget everything after `time` (you carry on riding from there). */
  cut(time: number): void {
    while (this.n && this.newest > time + 1e-9) {
      this.head = (this.head - 1 + this.times.length) % this.times.length;
      this.snaps[this.head] = undefined;
      this.n--;
    }
  }

  clear(): void { this.n = 0; this.head = 0; this.snaps.fill(undefined); }
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** A copy of the tricks that shares nothing with the original. */
export function copyTricks(t: Tricks): Tricks { return { ...t, grabTime: { ...t.grabTime } }; }

/** Rider in between two snapshots (k 0..1), into `out`. Yes-or-no things come from the nearer one. */
export function blendRider(out: Rider, a: Rider, b: Rider, k: number): Rider {
  Object.assign(out, k < 0.5 ? a : b);
  out.x = mix(a.x, b.x, k); out.y = mix(a.y, b.y, k); out.z = mix(a.z, b.z, k);
  out.v = mix(a.v, b.v, k);
  out.yaw = wrap(a.yaw + wrap(b.yaw - a.yaw) * k);
  return out;
}

/** Tricks in between two snapshots, for drawing while you rewind. */
export function blendTricks(a: Tricks, b: Tricks, k: number): Tricks {
  const t = copyTricks(k < 0.5 ? a : b);
  t.spin = mix(a.spin, b.spin, k); t.flip = mix(a.flip, b.flip, k); t.tilt = mix(a.tilt, b.tilt, k);
  t.grabAmt = mix(a.grabAmt, b.grabAmt, k); t.pressAmt = mix(a.pressAmt, b.pressAmt, k);
  t.spinLeft = mix(a.spinLeft, b.spinLeft, k); t.flipLeft = mix(a.flipLeft, b.flipLeft, k);
  t.butter = mix(a.butter, b.butter, k);
  // a crash only blends inside one crash (not across its start, where it jumps from 0 to full)
  if (a.crash > 0 && b.crash > 0) t.crash = mix(a.crash, b.crash, k);
  return t;
}
