// Touch and keyboard. Drag left and right to steer, drag down to skid to a stop, tap to jump.
// The drag is measured from where the finger went down, so you hold a turn by holding the finger out.
// Tricks: in the air the same drag spins and flips; a quick swipe up on the snow turns you round
// (switch); the Grab button (slide your thumb on it to pick the grab) grabs in the air.
import type { RiderInput } from './rider';
import type { Grab, TrickInput } from './tricks';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A direction (x right, y up) as a grab, or null if it is shorter than `min`. */
function dirOf(x: number, y: number, min: number): Grab | null {
  if (Math.hypot(x, y) < min) return null;
  if (Math.abs(y) >= Math.abs(x)) return y > 0 ? 'mute' : 'tail';
  return x < 0 ? 'japan' : 'safety';
}

export class Input {
  private drag: { id: number; x0: number; y0: number; x: number; y: number; t: number; moved: boolean } | null = null;
  private keys = new Set<string>();
  private jumpQueued = false;
  private pivotQueued = false;
  private grabPtr: { id: number; x0: number; y0: number; x: number; y: number } | null = null;
  private grabKey = false;
  private grabStartDir: Grab = 'mute';
  private upKeyAt = 0;
  enabled = false;

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.drag) return;
      this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    });
    el.addEventListener('pointermove', (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      d.x = e.clientX; d.y = e.clientY;
      if (Math.hypot(d.x - d.x0, d.y - d.y0) > 12) d.moved = true;
    });
    const end = (e: PointerEvent) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      const dt = performance.now() - d.t, dx = d.x - d.x0, dy = d.y - d.y0;
      if (!d.moved && dt < 250) this.jumpQueued = true;
      // a quick flick up: turn round
      if (d.moved && dt < 250 && dy < -40 && -dy > 1.5 * Math.abs(dx)) this.pivotQueued = true;
      this.drag = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.code === 'Space' && !e.repeat) this.jumpQueued = true;
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) this.upKeyAt = performance.now();
      if ((e.code === 'KeyG' || e.code.startsWith('Shift')) && !e.repeat && !this.grabKey) { this.grabKey = true; this.grabStartDir = this.dirNow(); }
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      // a tap of up (not held for a press) turns you round
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && performance.now() - this.upKeyAt < 250) this.pivotQueued = true;
      if (e.code === 'KeyG' || e.code.startsWith('Shift')) this.grabKey = this.keys.has('KeyG') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    });
    addEventListener('blur', () => { this.keys.clear(); this.drag = null; this.grabPtr = null; this.grabKey = false; });
  }

  /** The Grab button: hold it to grab; slide the thumb on it (or drag) up, down, left, right to pick which. */
  bindGrab(btn: HTMLElement): void {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this.enabled || this.grabPtr) return;
      this.grabPtr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      this.grabStartDir = this.dirNow();
      try { btn.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    });
    btn.addEventListener('pointermove', (e) => {
      const g = this.grabPtr;
      if (g && e.pointerId === g.id) { g.x = e.clientX; g.y = e.clientY; }
    });
    const end = (e: PointerEvent) => { if (this.grabPtr && e.pointerId === this.grabPtr.id) this.grabPtr = null; };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** The direction being dragged (or the arrows held) right now, as a grab: up mute, down tail, left japan, right safety. */
  private dirNow(): Grab {
    const a = this.vector();
    return dirOf(a.x, a.y, 0.3) ?? 'mute';
  }

  /** The drag (or arrows) as x right, y up, about -1..1. */
  private vector(): { x: number; y: number } {
    let x = 0, y = 0;
    const d = this.drag;
    if (d) {
      x = clamp((d.x - d.x0) / (innerWidth * 0.2), -1, 1);
      y = clamp(-(d.y - d.y0) / (innerHeight * 0.15), -1, 1);
    }
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x = 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y = 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y = -1;
    return { x, y };
  }

  readTricks(out: TrickInput): TrickInput {
    const v = this.vector();
    out.x = v.x; out.y = v.y;
    out.grab = !!this.grabPtr || this.grabKey;
    const g = this.grabPtr;
    out.grabDir = (g && dirOf(g.x - g.x0, -(g.y - g.y0), 18)) || this.grabStartDir;
    out.pivot = this.pivotQueued;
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
    return out;
  }

  /** The jump was used (or could not be used) this step. */
  consumeJump(): void { this.jumpQueued = false; }

  /** While in the air, start the next drag from where the finger is now. */
  reanchor(): void { if (this.drag) { this.drag.x0 = this.drag.x; this.drag.y0 = this.drag.y; } }
}
