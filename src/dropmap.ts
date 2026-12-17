// The drop map: the mountain seen from above, shaded, with the drop points as dots to tap.
// Uphill (the back side) at the top, the town at the bottom. The top of the mountain gets more
// room than its length would give it, so the summit and the back side drops don't sit on each other.
import { BACK, HILL_L, TOWN_S0, TOWN_S1, WORLD_X, baseHeight, type Drop } from './terrain';
import { FOREST } from './course';
import { VILLAGE } from './villagemap';

const X_SPAN = Math.min(WORLD_X, 175); // metres each side of the middle shown
const S_TOP = -BACK, S_MID = 100;      // the part above S_MID gets TOP_PART of the height
const TOP_PART = 0.3;

/** Where on the map (0..1 across, 0..1 down) a point of the mountain is. */
export function mapPos(x: number, s: number): { u: number; v: number } {
  const u = (x + X_SPAN) / (2 * X_SPAN);
  const v = s < S_MID ? ((s - S_TOP) / (S_MID - S_TOP)) * TOP_PART : TOP_PART + ((s - S_MID) / (HILL_L - S_MID)) * (1 - TOP_PART);
  return { u, v };
}

/** The mountain point at a spot on the map (the inverse of mapPos). */
function worldAt(u: number, v: number): { x: number; s: number } {
  const x = u * 2 * X_SPAN - X_SPAN;
  const s = v < TOP_PART ? S_TOP + (v / TOP_PART) * (S_MID - S_TOP) : S_MID + ((v - TOP_PART) / (1 - TOP_PART)) * (HILL_L - S_MID);
  return { x, s };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class DropMap {
  private relief: HTMLCanvasElement | null = null;
  private w = 0; private h = 0;
  private here: { x: number; s: number } | null = null;

  constructor(private canvas: HTMLCanvasElement, private drops: readonly Drop[], onPick: (d: Drop) => void) {
    canvas.addEventListener('click', (e) => {
      const b = canvas.getBoundingClientRect();
      const d = this.nearest(e.clientX - b.left, e.clientY - b.top);
      if (d) onPick(d);
    });
  }

  /** The drop nearest a spot (CSS pixels on the map), if one is near enough to mean it. */
  private nearest(px: number, py: number): Drop | null {
    let best: Drop | null = null, bd = 30;
    for (const d of this.drops) {
      const p = mapPos(d.x, d.s), dd = Math.hypot(p.u * this.w - px, p.v * this.h - py);
      if (dd < bd) { bd = dd; best = d; }
    }
    return best;
  }

  /** The shaded mountain, worked out once per size. */
  private shade(cw: number, ch: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d')!;
    const img = g.createImageData(cw, ch);
    const hs = new Float32Array(cw * ch);
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const p = worldAt((i + 0.5) / cw, (j + 0.5) / ch);
      const y = baseHeight(p.x, -p.s);
      hs[j * cw + i] = y;
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    // light from the upper left; slopes are measured in metres so the squashed map still shades true
    const mx = (2 * X_SPAN) / cw;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const k = j * cw + i;
      const l = hs[j * cw + Math.max(0, i - 1)], r = hs[j * cw + Math.min(cw - 1, i + 1)];
      const up = hs[Math.max(0, j - 1) * cw + i], dn = hs[Math.min(ch - 1, j + 1) * cw + i];
      const p0 = worldAt(0, Math.max(0, j - 1) / ch), p1 = worldAt(0, Math.min(ch - 1, j + 1) / ch);
      const gx = (r - l) / (2 * mx), gs = (dn - up) / Math.max(0.01, p1.s - p0.s);
      const nl = Math.hypot(gx, gs, 1);
      const lit = clamp((-gx * -0.6 + -gs * -0.35 + 0.72) / nl, 0, 1); // dot with the light
      const e = (hs[k] - lo) / (hi - lo || 1);
      const t = clamp(0.25 + 0.45 * e + 0.55 * (lit - 0.55), 0, 1);
      // dusk violet in the shade to snow white in the light
      img.data[k * 4] = 70 + 180 * t;
      img.data[k * 4 + 1] = 62 + 180 * t;
      img.data[k * 4 + 2] = 120 + 135 * t;
      img.data[k * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // the forest as specks, the groomed park a touch brighter, the town and the top village warm
    g.fillStyle = 'rgba(28, 44, 52, 0.55)';
    for (let n = 0; n < FOREST.length; n += 2) {
      const o = FOREST[n];
      if (Math.abs(o.x) > X_SPAN) continue;
      const p = mapPos(o.x, o.s);
      g.fillRect(p.u * cw, p.v * ch, 1, 1);
    }
    const t0 = mapPos(-38, 0), t1 = mapPos(38, TOWN_S0 - 30);
    g.fillStyle = 'rgba(255, 255, 255, 0.1)';
    g.fillRect(t0.u * cw, t0.v * ch, (t1.u - t0.u) * cw, (t1.v - t0.v) * ch);
    g.fillStyle = 'rgba(244, 220, 174, 0.45)';
    for (const [hw, a, b] of [[60, TOWN_S0, TOWN_S1], [48, VILLAGE.s0, VILLAGE.s1]]) {
      const w0 = mapPos(-hw, a), w1 = mapPos(hw, b);
      g.fillRect(w0.u * cw, w0.v * ch, (w1.u - w0.u) * cw, (w1.v - w0.v) * ch);
    }
    return c;
  }

  /** Draw it at the canvas's size on screen, with you on it (x, s) if given. */
  draw(here?: { x: number; s: number }): void {
    if (here) this.here = here;
    const c = this.canvas, dpr = Math.min(devicePixelRatio || 1, 2);
    const b = c.getBoundingClientRect();
    if (b.width < 10 || b.height < 10) return;
    const w = Math.round(b.width), h = Math.round(b.height);
    if (w !== this.w || h !== this.h || !this.relief) {
      this.w = w; this.h = h;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      this.relief = this.shade(w, h);
    }
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.relief, 0, 0, w, h);
    g.font = '700 11px Rubik, system-ui, sans-serif';
    g.textBaseline = 'middle';
    for (const d of this.drops) {
      const p = mapPos(d.x, d.s), x = p.u * w, y = p.v * h;
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2);
      g.fillStyle = '#ff8fb4'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#fbf7ff'; g.stroke();
      const right = p.u <= 0.6;
      g.textAlign = right ? 'left' : 'right';
      g.lineWidth = 3; g.strokeStyle = 'rgba(18, 15, 38, 0.75)';
      g.strokeText(d.name, x + (right ? 11 : -11), y);
      g.fillStyle = '#fbf7ff';
      g.fillText(d.name, x + (right ? 11 : -11), y);
    }
    if (this.here) {
      const p = mapPos(clamp(this.here.x, -X_SPAN, X_SPAN), this.here.s);
      g.beginPath(); g.arc(p.u * w, p.v * h, 4, 0, Math.PI * 2);
      g.fillStyle = '#f4dcae'; g.fill();
      g.lineWidth = 2; g.strokeStyle = '#1d1940'; g.stroke();
    }
  }
}
