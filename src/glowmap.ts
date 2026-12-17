// The warm light the villages, the lamps and the trees throw on the snow, worked out once when the game
// loads and kept in a small picture of the mountain seen from above (one dot per metre). The snow shader
// reads one dot per pixel instead of adding up every lamp, so there can be as many lights as we like, and
// each one lies exactly where its lantern, window or tree stands. Plain numbers, no three.js.

/** A pool of light on the snow: where, how far it reaches (metres), how strong, its colour (linear). */
export interface Pool { x: number; s: number; r: number; amt: number; color?: readonly [number, number, number] }

export const GLOW_W = 160, GLOW_L = 2200, GLOW_S0 = -60; // x -80..80, s -60..2140
/** The most light a dot can hold; stored as a square root, so faint light keeps its steps. */
export const GLOW_MAX = 2;
const LAMP: readonly [number, number, number] = [0.85, 0.407, 0.113]; // '#ffb866', a little dimmed

export class GlowMap {
  readonly data = new Uint8Array(GLOW_W * GLOW_L * 4);
  private sum = new Float32Array(GLOW_W * GLOW_L * 4);

  /** Add pools; `pipe` ones go in the fourth channel, which only shines in the dark. */
  add(pools: readonly Pool[], pipe = false): void {
    for (const p of pools) {
      const R = p.r * 2.3, c = p.color ?? LAMP, k = 1 / (p.r * p.r);
      const i0 = Math.max(1, Math.ceil(p.x + GLOW_W / 2 - R)), i1 = Math.min(GLOW_W - 2, Math.floor(p.x + GLOW_W / 2 + R));
      const j0 = Math.max(1, Math.ceil(p.s - GLOW_S0 - R)), j1 = Math.min(GLOW_L - 2, Math.floor(p.s - GLOW_S0 + R));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = i + 0.5 - GLOW_W / 2 - p.x, ds = j + 0.5 + GLOW_S0 - p.s;
        // a soft bell, brought right down to nothing at its edge
        const a = p.amt * Math.max(0, (Math.exp(-(dx * dx + ds * ds) * k) - 0.005) / 0.995), o = (j * GLOW_W + i) * 4;
        if (pipe) this.sum[o + 3] += a;
        else { this.sum[o] += a * c[0]; this.sum[o + 1] += a * c[1]; this.sum[o + 2] += a * c[2]; }
      }
    }
  }

  /** Turn the sums into the picture: many lights on one spot level off instead of burning out. */
  bake(): Uint8Array {
    for (let o = 0; o < this.sum.length; o += 4) {
      const m = Math.max(this.sum[o], this.sum[o + 1], this.sum[o + 2]), soft = m > 0 ? (1 - Math.exp(-m * 1.1)) / (m * 1.1) : 1;
      for (let k = 0; k < 4; k++) this.data[o + k] = Math.round(255 * Math.sqrt(Math.min(1, (this.sum[o + k] * (k < 3 ? soft : 1)) / GLOW_MAX)));
    }
    return this.data;
  }

  /** How bright the warm light is at a place (for tests). */
  at(x: number, s: number): number {
    const i = Math.floor(x + GLOW_W / 2), j = Math.floor(s - GLOW_S0);
    if (i < 0 || j < 0 || i >= GLOW_W || j >= GLOW_L) return 0;
    const v = this.data[(j * GLOW_W + i) * 4] / 255;
    return v * v * GLOW_MAX;
  }
}
