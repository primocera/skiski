// Touch and keyboard. Drag left and right to steer, drag down to skid to a stop, tap to jump.
// The drag is measured from where the finger went down, so you hold a turn by holding the finger out.
import type { RiderInput } from './rider';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Input {
  private drag: { id: number; x0: number; y0: number; x: number; y: number; t: number; moved: boolean } | null = null;
  private keys = new Set<string>();
  private jumpQueued = false;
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
      if (!d.moved && performance.now() - d.t < 250) this.jumpQueued = true;
      this.drag = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      if (e.code === 'Space' && !e.repeat) this.jumpQueued = true;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.drag = null; });
  }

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
