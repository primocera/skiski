// The weather, as plain numbers (no three.js, so it can be tested): which state it is in, how far
// it has blended into the next one, and the wind with its gusts. A run starts in a random state and
// drifts to a neighbouring one every 20 to 40 seconds, over a slow blend. Night is rolled per run.

export type WeatherKind = 'clear' | 'snow' | 'storm' | 'fog';
export const KINDS: WeatherKind[] = ['clear', 'snow', 'storm', 'fog'];

/** How a state looks; the view turns these into fog, light, sky and falling snow. */
export interface Look {
  snow: number;     // falling snow, 0 none .. 1 a blizzard
  flake: number;    // flake size
  wind: number;     // steady wind, m/s
  gust: number;     // extra wind at the peak of a gust, m/s
  fogNear: number;  // metres
  fogFar: number;
  overcast: number; // 0 open sky .. 1 a flat white sky with no sun, moon or stars
  light: number;    // how much of the direct sun (or moon) gets through
  cool: number;     // 0 warm sunset .. 1 cold and grey
  gloom: number;    // 0 bright .. 1 a dark, heavy sky (storms are dark, a whiteout is bright)
}

export const LOOKS: Record<WeatherKind, Look> = {
  clear: { snow: 0, flake: 1, wind: 0.8, gust: 1, fogNear: 70, fogFar: 320, overcast: 0, light: 1, cool: 0, gloom: 0 },
  snow: { snow: 0.35, flake: 1.1, wind: 2.2, gust: 2.5, fogNear: 30, fogFar: 210, overcast: 0.5, light: 0.55, cool: 0.45, gloom: 0.25 },
  storm: { snow: 1, flake: 1.4, wind: 8, gust: 7, fogNear: 6, fogFar: 125, overcast: 0.9, light: 0.22, cool: 0.85, gloom: 1 },
  fog: { snow: 0.08, flake: 0.9, wind: 0.5, gust: 0.6, fogNear: 1, fogFar: 85, overcast: 1, light: 0.12, cool: 0.65, gloom: 0 },
};

export const NAMES: Record<WeatherKind, string> = { clear: 'Clear', snow: 'Light snow', storm: 'Snowstorm', fog: 'Whiteout' };

/** Where each state can go next: storms build up through light snow and clear up through it too. */
export const NEXT: Record<WeatherKind, WeatherKind[]> = {
  clear: ['snow', 'snow', 'fog'],
  snow: ['clear', 'storm', 'storm', 'fog'],
  storm: ['snow', 'snow', 'fog'],
  fog: ['clear', 'snow'],
};

export const HOLD_MIN = 20, HOLD_MAX = 40; // seconds a state stays
export const SHIFT = 9;                    // seconds to blend into the next one
export const NIGHT_CHANCE = 1 / 2;

export type Rng = () => number;
const pick = <T>(a: T[], rng: Rng) => a[Math.min(a.length - 1, Math.floor(rng() * a.length))];
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Night or day for one run. */
export const rollNight = (rng: Rng = Math.random) => rng() < NIGHT_CHANCE;

/** A random first state; clear and light snow come up more often than the rough ones. */
export const rollKind = (rng: Rng = Math.random): WeatherKind => pick(['clear', 'clear', 'snow', 'snow', 'storm', 'fog'], rng);

export function isKind(v: string | null): v is WeatherKind {
  return v !== null && (KINDS as string[]).includes(v);
}

export class Weather {
  from: WeatherKind = 'clear';
  to: WeatherKind = 'clear';
  /** 0..1 through the blend from `from` to `to` (1 = settled on `to`). */
  blend = 1;
  /** Seconds left before the next change starts. */
  hold = 0;
  /** Wind heading (radians, 0 = across the run to +x) and the gust going on now. */
  windAngle = 0;
  gustNow = 0;
  private gustT = 0;
  private gustLen = 0;
  private gustWait = 0;
  private time = 0;
  private wx = 0;
  private wz = 0;

  constructor(private rng: Rng = Math.random, kind: WeatherKind = rollKind(rng)) {
    this.reset(kind);
  }

  /** Start settled in one state (a new run). */
  reset(kind: WeatherKind): void {
    this.from = this.to = kind;
    this.blend = 1;
    this.hold = HOLD_MIN + (HOLD_MAX - HOLD_MIN) * this.rng();
    // mostly across the run, from one side or the other
    this.windAngle = (this.rng() < 0.5 ? 0 : Math.PI) + (this.rng() - 0.5) * 0.8;
    this.gustNow = 0; this.gustT = 0; this.gustLen = 0;
    this.gustWait = 2 + 6 * this.rng();
    this.time = 0;
    this.windVec();
  }

  update(dt: number): void {
    this.time += dt;
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / SHIFT);
      if (this.blend >= 1) this.from = this.to;
    } else {
      this.hold -= dt;
      if (this.hold <= 0) {
        this.from = this.to;
        this.to = pick(NEXT[this.to], this.rng);
        this.blend = 0;
        this.hold = HOLD_MIN + (HOLD_MAX - HOLD_MIN) * this.rng();
      }
    }
    // gusts: a swell and a fade every few seconds
    if (this.gustLen > 0) {
      this.gustT += dt;
      const u = this.gustT / this.gustLen;
      if (u >= 1) { this.gustLen = 0; this.gustNow = 0; this.gustWait = 3 + 7 * this.rng(); }
      else this.gustNow = Math.sin(Math.PI * u) ** 2;
    } else {
      this.gustWait -= dt;
      if (this.gustWait <= 0) { this.gustT = 0; this.gustLen = 2 + 3 * this.rng(); }
    }
    this.windVec();
  }

  /** How much of each state is showing now; they add up to 1. */
  weights(): Record<WeatherKind, number> {
    const w: Record<WeatherKind, number> = { clear: 0, snow: 0, storm: 0, fog: 0 };
    const k = smooth(this.blend);
    w[this.from] += 1 - k;
    w[this.to] += k;
    return w;
  }

  /** The state that shows the most. */
  get kind(): WeatherKind { return this.blend < 0.5 ? this.from : this.to; }

  /** The blended look of the moment. */
  look(): Look {
    const w = this.weights();
    const out: Look = { snow: 0, flake: 0, wind: 0, gust: 0, fogNear: 0, fogFar: 0, overcast: 0, light: 0, cool: 0, gloom: 0 };
    for (const kind of KINDS) {
      if (!w[kind]) continue;
      const l = LOOKS[kind];
      for (const key in out) out[key as keyof Look] += l[key as keyof Look] * w[kind];
    }
    return out;
  }

  /** The wind now (m/s on the ground plane), gusts included. */
  get wind(): { x: number; z: number } { return { x: this.wx, z: this.wz }; }

  private windVec(): void {
    const l = this.look();
    const a = this.windAngle + 0.35 * Math.sin(this.time * 0.07);
    const sp = l.wind + l.gust * this.gustNow;
    this.wx = Math.cos(a) * sp;
    this.wz = Math.sin(a) * sp;
  }
}
