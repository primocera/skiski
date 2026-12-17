// Touch and keyboard. Drag left and right to steer, drag down to skid to a stop. Hold a finger still
// to load a jump and let go to jump (the longer you hold, up to about half a second, the higher).
// The drag is measured from where the finger went down, so you hold a turn by holding the finger out.
// Tricks, the Steep way: in the air the drag spins and flips; put a finger down in the air to grab with
// that side's hand (left half of the screen = left hand, right half = right hand; high on the screen
// grabs the front of the skis, low grabs the back); two fingers grab with both hands.
// A quick swipe up on the snow turns you round (switch).
// Loading a jump, a small sideways move of the same finger pre-winds a spin you take off with; the
// charge keeps loading and the steering still follows the finger.
import type { RiderInput } from './rider';
import type { Grab, TrickInput } from './tricks';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const CHARGE_T = 0.55;  // seconds to load a full jump
const CHARGE_MAX = 1.4; // held still longer than this and it is not a jump any more
const WIND_AFTER = 0.2; // a jump has to be loading this long before a sideways move pre-winds

interface Finger { id: number; x0: number; y0: number; x: number; y: number; t: number; moved: boolean; grab: boolean; kind: Grab; wind: number }

/**
 * A finger that went down still and has moved by (dx, dy) pixels on a screen `width` wide: how much
 * spin it pre-winds (-1..1), or null when it has moved too far for a jump (it is steering now).
 * `loading`: the jump has been loading long enough for a sideways move to count as a pre-wind.
 */
export function windFrom(dx: number, dy: number, width: number, loading: boolean): number | null {
  if (Math.hypot(dx, dy) <= 12) return 0;
  if (!loading || Math.abs(dy) > 24 || Math.abs(dx) > width * 0.14) return null;
  return clamp(dx / (width * 0.09), -1, 1);
}

/** Which grab a finger put down at (x, y) on the screen asks for. */
function grabAt(x: number, y: number): Grab {
  const left = x < innerWidth / 2, high = y < innerHeight * 0.6;
  return left ? (high ? 'mute' : 'japan') : (high ? 'safety' : 'tail');
}

export class Input {
  private fingers = new Map<number, Finger>();
  private primary: number | null = null;
  private keys = new Set<string>();
  private jumpQueued = false;
  private jumpCharge = 0;
  private jumpWind = 0;
  private pivotQueued = false;
  private grabKey = false;
  private grabKeyDir: Grab = 'mute';
  private upKeyAt = 0;
  private spaceAt = 0;
  enabled = false;
  /** Set every frame by the game: in the air, a new finger grabs. */
  air = false;

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      const f: Finger = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, grab: this.air, kind: grabAt(e.clientX, e.clientY), wind: 0 };
      this.fingers.set(e.pointerId, f);
      if (this.primary === null) this.primary = e.pointerId;
      else if (this.air) f.grab = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    });
    el.addEventListener('pointermove', (e) => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      f.x = e.clientX; f.y = e.clientY;
      if (f.moved) return;
      const loading = !this.air && !f.grab && (performance.now() - f.t) / 1000 >= WIND_AFTER;
      const w = windFrom(f.x - f.x0, f.y - f.y0, innerWidth, loading);
      if (w === null) { f.moved = true; f.wind = 0; } else f.wind = w;
    });
    const end = (e: PointerEvent) => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      this.fingers.delete(e.pointerId);
      if (e.pointerId !== this.primary) return;
      this.primary = null;
      const held = (performance.now() - f.t) / 1000, dx = f.x - f.x0, dy = f.y - f.y0;
      // held still and let go: jump, higher the longer it was loaded
      if (!f.moved && !f.grab && held < CHARGE_MAX && !this.air) { this.jumpQueued = true; this.jumpCharge = clamp((held - 0.12) / (CHARGE_T - 0.12), 0, 1); this.jumpWind = f.wind; }
      // a quick flick up: turn round
      if (f.moved && held < 0.25 && dy < -40 && -dy > 1.5 * Math.abs(dx)) this.pivotQueued = true;
      // another finger still down takes over the steering
      const next = this.fingers.keys().next();
      if (!next.done) { this.primary = next.value; const n = this.fingers.get(next.value)!; n.x0 = n.x; n.y0 = n.y; }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.code === 'Space' && !e.repeat) this.spaceAt = performance.now();
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) this.upKeyAt = performance.now();
      if ((e.code === 'KeyG' || e.code.startsWith('Shift')) && !e.repeat && !this.grabKey) { this.grabKey = true; this.grabKeyDir = this.keyDir(); }
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space' && this.spaceAt) {
        const held = (performance.now() - this.spaceAt) / 1000;
        this.jumpQueued = true; this.jumpCharge = clamp((held - 0.12) / (CHARGE_T - 0.12), 0, 1);
        this.jumpWind = this.keyWind();
        this.spaceAt = 0;
      }
      // a tap of up (not held for a press) turns you round
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && performance.now() - this.upKeyAt < 250) this.pivotQueued = true;
      if (e.code === 'KeyG' || e.code.startsWith('Shift')) this.grabKey = this.keys.has('KeyG') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    });
    addEventListener('blur', () => { this.keys.clear(); this.fingers.clear(); this.primary = null; this.grabKey = false; this.spaceAt = 0; });
  }

  /** The arrows held, as a grab: up mute, down tail, left japan, right safety. */
  private keyDir(): Grab {
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) return 'tail';
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) return 'japan';
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) return 'safety';
    return 'mute';
  }

  /** Space held with an arrow: a full pre-wind that way. */
  private keyWind(): number {
    return (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
  }

  /** -1..1, the spin pre-wound right now (while loading a jump), or the one the queued jump takes off with. */
  get wind(): number {
    if (this.charging > 0) { const d = this.drag; return this.spaceAt ? this.keyWind() : d && !d.moved ? d.wind : 0; }
    return this.jumpQueued ? this.jumpWind : 0;
  }

  /** Holding on (a finger down, or the up key): gas on the ski jet. */
  get held(): boolean { return this.drag !== null || this.keys.has('ArrowUp') || this.keys.has('KeyW'); }

  private get drag(): Finger | null { return this.primary === null ? null : this.fingers.get(this.primary) ?? null; }

  /** The drag (or arrows) as x right, y up, about -1..1. `reach` stretches how far a full drag is. */
  vector(reach = 1): { x: number; y: number } {
    let x = 0, y = 0;
    const d = this.drag;
    if (d) {
      x = clamp((d.x - d.x0) / (innerWidth * 0.2 * reach), -1, 1);
      y = clamp(-(d.y - d.y0) / (innerHeight * 0.15 * reach), -1, 1);
    }
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x = 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y = 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y = -1;
    return { x, y };
  }

  /** 0..1, how far a jump is loaded right now (a finger held still on the snow, or Space held). */
  get charging(): number {
    const d = this.drag;
    let t = 0;
    if (d && !d.moved && !this.air) t = (performance.now() - d.t) / 1000;
    if (this.spaceAt) t = Math.max(t, (performance.now() - this.spaceAt) / 1000);
    if (t > CHARGE_MAX) return 0;
    return clamp((t - 0.12) / (CHARGE_T - 0.12), 0, 1);
  }

  readTricks(out: TrickInput): TrickInput {
    const v = this.vector();
    out.x = v.x; out.y = v.y;
    let n = 0, kind: Grab = 'mute';
    for (const f of this.fingers.values()) if (f.grab) { n++; kind = f.kind; }
    if (this.grabKey) { n++; kind = this.grabKeyDir; }
    out.grab = this.air && n > 0;
    out.grabDir = n >= 2 ? 'truck' : kind;
    out.pivot = this.pivotQueued;
    out.wind = this.wind;
    return out;
  }

  /** The pivot was used (or could not be used) this step. */
  consumePivot(): void { this.pivotQueued = false; }

  read(out: RiderInput): RiderInput {
    let steer = 0, brake = 0;
    const d = this.drag;
    if (d) {
      steer = clamp((d.x - d.x0) / (innerWidth * 0.2), -1, 1);
      brake = clamp((d.y - d.y0 - 30) / (innerHeight * 0.12), 0, 1);
    }
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) steer = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) steer = 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) brake = 1;
    out.steer = steer; out.brake = brake;
    out.jump = this.jumpQueued;
    out.charge = this.jumpCharge;
    return out;
  }

  /** The jump was used (or could not be used) this step. */
  consumeJump(): void { this.jumpQueued = false; }

  /** While in the air, start the next drag from where the finger is now. */
  reanchor(): void { const d = this.drag; if (d) { d.x0 = d.x; d.y0 = d.y; } }

  /** Forget every finger (a menu opened over the game). */
  release(): void { this.fingers.clear(); this.primary = null; }
}
