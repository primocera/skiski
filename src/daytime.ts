// The times of day, as plain data (no three.js, so it can be tested). Every run has one, and each has
// its own sky, light, lit windows and one small thing of its own: mist at dawn, glittering air in the
// morning, the sun in front of you at sunset, slow big flakes at the blue hour, shooting stars and now
// and then northern lights at night.
import type { Rng } from './weather';

export type TimeKind = 'dawn' | 'morning' | 'sunset' | 'blue' | 'night';
export const TIMES: TimeKind[] = ['dawn', 'morning', 'sunset', 'blue', 'night'];

export interface Palette {
  top: string; mid: string; horizon: string; fog: string;
  gloomTop: string; gloomMid: string; gloomFog: string; // a storm's dark sky
  hemiSky: string; hemiGround: string; hemiI: number; lightC: string; lightI: number;
  flakes: string; sprayLit: string; sprayShade: string;
}

export interface DayTime {
  name: string;
  chance: number;                   // how often it comes up, next to the others
  clear: Palette;                   // under an open sky
  grey: Palette;                    // under cloud; the weather blends between the two
  light: [number, number, number];  // towards the sun or the moon (made unit length later)
  dark: boolean;                    // neon skis, glowing lips and the halfpipe's lights are on
  night: number;                    // how strongly those glow
  windows: number;                  // windows, lanterns and lamp heads, 0 off .. 1 full
  pools: number;                    // the light they throw on the snow
  sunC: string; sunAmt: number;     // the glow round the sun in the sky
  cloudC: string; clouds: number;   // thin clouds lit from below
  stars: number; moon: number;
  snow: number; flake: number;      // always a little in the air, whatever the weather
  fogNear: number; fogFar: number;  // how much nearer the haze starts and ends (1 = as the weather says)
}

const DAY_GREY: Palette = {
  top: '#58557f', mid: '#9a96bd', horizon: '#d9d6e8', fog: '#d9d6e8',
  gloomTop: '#3e3c64', gloomMid: '#77749c', gloomFog: '#a6a3c3',
  hemiSky: '#dcdaf2', hemiGround: '#ffffff', hemiI: 2.4, lightC: '#ebe9ff', lightI: 2.5,
  flakes: '#fbfbff', sprayLit: '#f6f5ff', sprayShade: '#c6c4e0',
};

export const DAYTIMES: Record<TimeKind, DayTime> = {
  // the sun just coming up behind the trees, pink snow, mist in the forest, the windows still lit
  dawn: {
    name: 'Dawn', chance: 1,
    clear: {
      top: '#4a5596', mid: '#c79ac4', horizon: '#ffd0b8', fog: '#f1c6c4',
      gloomTop: '#4a4770', gloomMid: '#8a7ba3', gloomFog: '#b8a6bd',
      hemiSky: '#c9c0f2', hemiGround: '#ffe9ea', hemiI: 1.75, lightC: '#ffc2a0', lightI: 2.2,
      flakes: '#fff6f2', sprayLit: '#ffe9dc', sprayShade: '#cdb9dc',
    },
    grey: { ...DAY_GREY, top: '#6a6390', mid: '#b09fbe', horizon: '#e6d2da', fog: '#e6d2da', gloomFog: '#b3a6bd', lightC: '#ffe6e0' },
    light: [0.3, 0.15, -0.94], dark: false, night: 0, windows: 0.65, pools: 0.34,
    sunC: '#ffb48c', sunAmt: 0.9, cloudC: '#ff9fa0', clouds: 0.55, stars: 0.12, moon: 0,
    snow: 0, flake: 1, fogNear: 0.25, fogFar: 0.8,
  },
  // a cold bright morning: blue sky, warm sun, ice glittering in the air
  morning: {
    name: 'Morning', chance: 0.8,
    clear: {
      top: '#2f62b8', mid: '#7fb2ea', horizon: '#fdeedd', fog: '#e4ebf6',
      gloomTop: '#4a5a80', gloomMid: '#7f8fb2', gloomFog: '#aab6cf',
      hemiSky: '#bcd6ff', hemiGround: '#fff6ea', hemiI: 1.8, lightC: '#ffe7c2', lightI: 2.7,
      flakes: '#ffffff', sprayLit: '#fffaf0', sprayShade: '#bcd0ee',
    },
    grey: { ...DAY_GREY, top: '#6d7fa6', mid: '#a5b3cf', horizon: '#dfe5ef', fog: '#dfe5ef', hemiSky: '#dbe4f5', sprayShade: '#c2cde2' },
    light: [-0.5, 0.42, -0.75], dark: false, night: 0, windows: 0.3, pools: 0.08,
    sunC: '#ffe2b0', sunAmt: 0.9, cloudC: '#ffffff', clouds: 0.4, stars: 0, moon: 0,
    snow: 0.07, flake: 0.55, fogNear: 1, fogFar: 1,
  },
  // the sun going down straight ahead, everything gold and rose, the lights coming on
  sunset: {
    name: 'Sunset', chance: 1.3,
    clear: {
      top: '#2a1f58', mid: '#a1609f', horizon: '#ffbd84', fog: '#f2bfa4',
      gloomTop: '#3e3560', gloomMid: '#7d6a92', gloomFog: '#ad97ad',
      hemiSky: '#c4b2f0', hemiGround: '#ffe4d0', hemiI: 1.7, lightC: '#ffb56e', lightI: 2.7,
      flakes: '#fff3e6', sprayLit: '#ffe6c4', sprayShade: '#c9aedd',
    },
    grey: { ...DAY_GREY, top: '#5d5080', mid: '#a78fb3', horizon: '#e4cdd2', fog: '#e4cdd2', gloomFog: '#ad9db6', lightC: '#ffe3d2' },
    light: [-0.19, 0.12, -0.97], dark: false, night: 0, windows: 0.75, pools: 0.4,
    sunC: '#ffa455', sunAmt: 1.2, cloudC: '#ff7f78', clouds: 0.85, stars: 0.1, moon: 0,
    snow: 0, flake: 1, fogNear: 0.8, fogFar: 1,
  },
  // just after sunset: deep blue snow, a last orange line behind the mountains, every window warm
  blue: {
    name: 'Blue hour', chance: 1.3,
    clear: {
      top: '#0a1138', mid: '#2b4193', horizon: '#c58a9c', fog: '#5464ac',
      gloomTop: '#141b42', gloomMid: '#28336a', gloomFog: '#3c4a84',
      hemiSky: '#6482ea', hemiGround: '#98abf4', hemiI: 1.3, lightC: '#c9a0c8', lightI: 0.7,
      flakes: '#e6eaff', sprayLit: '#c9cffa', sprayShade: '#7784c8',
    },
    grey: {
      top: '#222c5e', mid: '#3c4a86', horizon: '#5a69a4', fog: '#5a69a4',
      gloomTop: '#1a2350', gloomMid: '#2e3a72', gloomFog: '#44528c',
      hemiSky: '#8494dc', hemiGround: '#aeb9ee', hemiI: 1.35, lightC: '#b9c2f4', lightI: 0.9,
      flakes: '#e2e7ff', sprayLit: '#bec7f0', sprayShade: '#7a86c0',
    },
    light: [-0.25, 0.14, -0.96], dark: true, night: 0.7, windows: 1, pools: 0.62,
    sunC: '#ff8a5a', sunAmt: 0.4, cloudC: '#7a5fa4', clouds: 0.55, stars: 0.5, moon: 0,
    snow: 0.14, flake: 1.5, fogNear: 0.7, fogFar: 0.95,
  },
  // moon and stars, the lanterns doing all the work
  night: {
    name: 'Night', chance: 1.3,
    clear: {
      top: '#02040e', mid: '#0b1236', horizon: '#28336a', fog: '#1d2650',
      gloomTop: '#0a0e24', gloomMid: '#161c40', gloomFog: '#262d55',
      hemiSky: '#5a6cc4', hemiGround: '#8f9fe0', hemiI: 0.85, lightC: '#aabcff', lightI: 1.1,
      flakes: '#c9d2fa', sprayLit: '#a3addf', sprayShade: '#5f69a3',
    },
    grey: {
      top: '#151b3a', mid: '#262e5a', horizon: '#3d4776', fog: '#3d4776',
      gloomTop: '#1a2042', gloomMid: '#2a3260', gloomFog: '#3a4472',
      hemiSky: '#6a76bc', hemiGround: '#9aa4d8', hemiI: 1.05, lightC: '#aab6ee', lightI: 1.1,
      flakes: '#d2d8f6', sprayLit: '#aab2dc', sprayShade: '#6a72a6',
    },
    // the moon sits up and to the right of the run, where you see it on the way down
    light: [0.15, 0.13, -0.98], dark: true, night: 1, windows: 1, pools: 1,
    sunC: '#000000', sunAmt: 0, cloudC: '#2a3468', clouds: 0.25, stars: 1, moon: 1,
    snow: 0, flake: 1, fogNear: 1, fogFar: 1,
  },
};

/** How often a night has northern lights. */
export const AURORA_CHANCE = 0.4;

export function isTime(v: string | null): v is TimeKind {
  return v !== null && (TIMES as string[]).includes(v);
}

/** The time of day for one run: never the same one twice in a row. */
export function rollTime(last: TimeKind | null = null, rng: Rng = Math.random): TimeKind {
  const from = TIMES.filter((t) => t !== last);
  let u = rng() * from.reduce((a, t) => a + DAYTIMES[t].chance, 0);
  for (const t of from) { u -= DAYTIMES[t].chance; if (u < 0) return t; }
  return from[from.length - 1];
}
