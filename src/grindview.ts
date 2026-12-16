// What you see while on a rail or box: the balance meter at the bottom, the name of the grind when you
// leave, and dust kicked off the skis. The elements are made here, so the page needs no extra markup.
import './grind.css';
import type { Spray } from './spray';
import type { Rider } from './rider';
import type { GrindEvents, JibState } from './rails';

const rand = (a: number, b: number) => a + (b - a) * Math.random();

export class GrindHud {
  private meter = document.createElement('div');
  private needle = document.createElement('i');
  private popEl = document.createElement('div');
  private timer = 0;

  constructor() {
    this.meter.id = 'balance';
    this.meter.hidden = true;
    this.meter.innerHTML = '<span></span>';
    this.meter.append(this.needle);
    this.popEl.id = 'grind-pop';
    this.popEl.hidden = true;
    document.body.append(this.meter, this.popEl);
  }

  /** Show the meter with the needle at the balance (-1 left .. 1 right), or hide it. */
  balance(js: JibState): void {
    const g = js.grind;
    this.meter.hidden = !g;
    if (!g) return;
    this.needle.style.left = `${(50 + g.bal * 50).toFixed(1)}%`;
    this.meter.classList.toggle('edge', Math.abs(g.bal) > 0.65);
  }

  /** A popup when a grind ends: "50-50 12 m", and clean or not. */
  popup(ge: GrindEvents): void {
    const e = ge.grindEnd;
    if (!e || e.metres < 1) return;
    const sub = e.exit === 'fall' ? 'Fell off' : e.exit === 'pop' ? 'Popped off' : 'Clean';
    this.popEl.innerHTML = `<b>${e.kind}</b> ${Math.round(e.metres)} m<small>${sub}</small>`;
    this.popEl.classList.toggle('bad', !e.clean);
    this.popEl.hidden = false;
    this.popEl.classList.remove('show'); void this.popEl.offsetWidth; this.popEl.classList.add('show');
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.popEl.hidden = true; }, 1600);
  }

  hide(): void { this.meter.hidden = true; this.popEl.hidden = true; }
}

/** Dust off the skis while grinding: fine grains thrown back and down, more on a slide. */
export function grindDust(spray: Spray, r: Rider, js: JibState, dt: number): void {
  const g = js.grind;
  if (!g) return;
  const rate = (g.across ? 90 : 45) * Math.min(1, g.v / 10);
  let n = rate * dt;
  while (n > 0) {
    if (n < 1 && Math.random() > n) break;
    n -= 1;
    const back = rand(0.1, 0.5), side = g.across ? rand(-0.7, 0.7) : rand(-0.15, 0.15);
    spray.emit(r.x + side, r.y + 0.02, r.z + back,
      rand(-1.2, 1.2), rand(0.2, 1.4), g.v * rand(0.15, 0.4),
      rand(0.03, 0.07), rand(0.25, 0.55), 0, 2);
  }
}

/** A burst of snow for getting on, and a bigger one with a puff for falling off. */
export function grindBurst(spray: Spray, r: Rider, ge: GrindEvents): void {
  if (ge.grindStart) {
    for (let k = 0; k < 14; k++) spray.emit(r.x + rand(-0.2, 0.2), r.y + 0.03, r.z + rand(-0.3, 0.3), rand(-1.5, 1.5), rand(0.5, 1.8), rand(-1, 1.5), rand(0.04, 0.09), rand(0.3, 0.6));
  }
  const e = ge.grindEnd;
  if (e?.exit === 'fall') {
    for (let k = 0; k < 40; k++) {
      const a = rand(0, Math.PI * 2), sp = rand(1, 3);
      spray.emit(r.x, r.y + rand(0, 0.4), r.z, Math.cos(a) * sp + e.side * 1.5, rand(0.5, 2.5), Math.sin(a) * sp + r.vz * 0.3, rand(0.05, 0.12), rand(0.5, 1));
    }
    for (let k = 0; k < 6; k++) spray.emit(r.x + rand(-0.4, 0.4), r.y + 0.2, r.z + rand(-0.4, 0.4), e.side * rand(0.5, 1.5), rand(0.2, 0.8), r.vz * 0.2, rand(0.6, 1), rand(1, 1.6), 3, 1.6);
  }
}
