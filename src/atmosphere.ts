// The weather and the time of day on screen: takes the numbers from weather.ts and sets the fog,
// the sky, the light, the falling snow, the far mountains' haze, how strongly the lamps and the
// village lights glow, and the neon skis. Night or day and the first weather are rolled when a run starts (the menu shows what the
// first run will be). Test params: ?weather=clear|snow|storm|fog, ?night=1 (or 0), ?skis=cyan.
import * as THREE from 'three';
import { NAMES, Weather, isKind, rollKind, rollNight, type WeatherKind } from './weather';
import { Lamps, glow } from './night';
import { Snowfall } from './snowfall';
import { NeonSkis } from './neon';
import { SUN_DIR } from './world';
import type { Skier } from './skier';
import type { Spray } from './spray';
import type { Skis } from './gear';

interface Palette {
  top: string; mid: string; horizon: string; fog: string;
  gloomTop: string; gloomMid: string; gloomFog: string; // a storm's dark sky
  hemiSky: string; hemiGround: string; hemiI: number; lightC: string; lightI: number;
  flakes: string; sprayLit: string; sprayShade: string;
}

// clear and grey (storm, whiteout) skies, by day and by night; the weather blends between them
const DAY: Palette = {
  top: '#1d1940', mid: '#6d64b0', horizon: '#e9d2d6', fog: '#e9d2d6',
  gloomTop: '#3e3c64', gloomMid: '#77749c', gloomFog: '#a6a3c3',
  hemiSky: '#d3c9f6', hemiGround: '#ffffff', hemiI: 1.9, lightC: '#ffdcb4', lightI: 2.5,
  flakes: '#ffffff', sprayLit: '#fff3df', sprayShade: '#c9c3ec',
};
const DAY_GREY: Palette = {
  top: '#58557f', mid: '#9a96bd', horizon: '#d9d6e8', fog: '#d9d6e8',
  gloomTop: '#3e3c64', gloomMid: '#77749c', gloomFog: '#a6a3c3',
  hemiSky: '#dcdaf2', hemiGround: '#ffffff', hemiI: 2.4, lightC: '#ebe9ff', lightI: 2.5,
  flakes: '#fbfbff', sprayLit: '#f6f5ff', sprayShade: '#c6c4e0',
};
const NIGHT: Palette = {
  top: '#02040e', mid: '#0b1236', horizon: '#28336a', fog: '#1d2650',
  gloomTop: '#0a0e24', gloomMid: '#161c40', gloomFog: '#262d55',
  hemiSky: '#5a6cc4', hemiGround: '#8f9fe0', hemiI: 0.85, lightC: '#aabcff', lightI: 1.1,
  flakes: '#c9d2fa', sprayLit: '#a3addf', sprayShade: '#5f69a3',
};
const NIGHT_GREY: Palette = {
  top: '#151b3a', mid: '#262e5a', horizon: '#3d4776', fog: '#3d4776',
  gloomTop: '#1a2042', gloomMid: '#2a3260', gloomFog: '#3a4472',
  hemiSky: '#6a76bc', hemiGround: '#9aa4d8', hemiI: 1.05, lightC: '#aab6ee', lightI: 1.1,
  flakes: '#d2d8f6', sprayLit: '#aab2dc', sprayShade: '#6a72a6',
};

// the moon sits up and to the right of the run, where you see it on the way down
const MOON_DIR = new THREE.Vector3(0.15, 0.13, -0.98).normalize();
const LAMP = new THREE.Color('#ffb866').multiplyScalar(0.85);

const c1 = new THREE.Color(), c2 = new THREE.Color();
const mixC = (out: THREE.Color, a: string, b: string, t: number) => out.set(a).lerp(c2.set(b), t);

export interface AtmosphereParts {
  scene: THREE.Scene;
  sky: THREE.Mesh;
  sun: THREE.DirectionalLight;
  mountains: THREE.Group;
  skier: Skier;
  spray: Spray;
  tokens: THREE.InstancedMesh;
  lip: THREE.MeshLambertMaterial;
  pixelRatio: number;
}

export class Atmosphere {
  readonly weather = new Weather();
  night = false;
  /** How strongly the lamps, windows and Christmas lights glow: 1 at night, about half at sunset, more in a dark storm. */
  lights = 1;
  /** Where the light comes from now (the sun, or the moon at night). */
  readonly lightDir = SUN_DIR.clone();
  private kind: WeatherKind = 'clear';
  private fresh = true;
  private snowfall: Snowfall;
  private lamps: Lamps;
  private neon: NeonSkis;
  private hemi: THREE.HemisphereLight;
  private fog: THREE.Fog;
  private skyU: Record<string, THREE.IUniform>;
  private rocks: THREE.MeshLambertMaterial;
  private caps: THREE.MeshLambertMaterial;
  private rockColor: THREE.Color;
  private capColor: THREE.Color;
  private tokenMat: THREE.MeshLambertMaterial;
  private sprayU: Record<string, THREE.IUniform>;
  private q = new URLSearchParams(location.search);
  private label = '';

  constructor(private p: AtmosphereParts) {
    this.hemi = p.scene.children.find((o): o is THREE.HemisphereLight => o instanceof THREE.HemisphereLight)!;
    this.fog = p.scene.fog as THREE.Fog;
    const skyMat = p.sky.material as THREE.ShaderMaterial;
    this.skyU = skyMat.uniforms;
    // own colours, so the shared HORIZON constant is never changed
    for (const k of ['top', 'mid', 'horizon']) this.skyU[k].value = (this.skyU[k].value as THREE.Color).clone();
    this.skyU.moon.value = MOON_DIR;
    const peak = p.mountains.children[0] as THREE.Mesh;
    this.rocks = peak.material as THREE.MeshLambertMaterial;
    this.caps = (peak.children[0] as THREE.Mesh).material as THREE.MeshLambertMaterial;
    this.rockColor = this.rocks.color.clone();
    this.capColor = this.caps.color.clone();
    this.tokenMat = p.tokens.material as THREE.MeshLambertMaterial;
    this.sprayU = (p.spray.points.material as THREE.ShaderMaterial).uniforms;
    this.snowfall = new Snowfall(p.pixelRatio);
    this.lamps = new Lamps(p.pixelRatio);
    this.neon = new NeonSkis(p.skier);
    p.scene.add(this.snowfall.points, this.lamps.group);
    this.roll();
    this.apply();
  }

  /** The wind now, for the spray. */
  get wind(): { x: number; z: number } { return this.weather.wind; }

  /** A new run: its own night-or-day and weather (the first run keeps what the menu showed). */
  startRun(): void {
    if (!this.fresh) this.roll();
    this.fresh = false;
    this.apply();
  }

  /** Back on the menu: roll the next run so the menu shows it. */
  menu(): void {
    this.roll();
    this.fresh = true;
    this.apply();
  }

  setSkis(s: Skis): void { this.neon.set(s); }

  /** Short text for the HUD, e.g. "Night · Light snow". */
  get name(): string { return (this.night ? 'Night · ' : '') + NAMES[this.weather.kind]; }

  private roll(): void {
    const w = this.q.get('weather'), n = this.q.get('night');
    this.kind = isKind(w) ? w : rollKind();
    this.night = n === '1' ? true : n === '0' ? false : rollNight();
  }

  private apply(): void {
    this.weather.reset(this.kind);
    const n = this.night;
    glow.nightAmt.value = n ? 1 : 0;
    glow.lampColor.value.copy(LAMP);
    this.skyU.night.value = n ? 1 : 0;
    this.lightDir.copy(n ? MOON_DIR : SUN_DIR);
    // kicker lips and flags, and the snowflakes, glow at night
    this.p.lip.emissive.set(n ? '#ff4f8f' : '#000000');
    this.p.lip.emissiveIntensity = n ? 0.9 : 1;
    this.tokenMat.emissiveIntensity = n ? 1.1 : 0.55;
    this.update(0, null, 0, 1e5, 0);
  }

  /** Each frame, after the camera has moved. */
  update(dt: number, camera: THREE.Camera | null, x: number, z: number, above: number): void {
    const w = this.weather;
    w.update(dt);
    const l = w.look();
    const clear = this.night ? NIGHT : DAY, grey = this.night ? NIGHT_GREY : DAY_GREY;
    const sky = this.skyU;
    mixC(sky.top.value, clear.top, grey.top, l.overcast);
    mixC(sky.mid.value, clear.mid, grey.mid, l.overcast);
    mixC(sky.horizon.value, clear.horizon, grey.horizon, l.overcast);
    mixC(this.fog.color, clear.fog, grey.fog, l.overcast);
    // a storm darkens it all
    const g = l.gloom * 0.85;
    sky.top.value.lerp(c1.set(grey.gloomTop), g);
    sky.mid.value.lerp(c1.set(grey.gloomMid), g);
    sky.horizon.value.lerp(c1.set(grey.gloomFog), g);
    this.fog.color.lerp(c1.set(grey.gloomFog), g);
    sky.haze.value.copy(this.fog.color);
    sky.overcast.value = l.overcast;
    sky.sunAmt.value = this.night ? 0 : 1 - l.overcast;
    this.fog.near = l.fogNear;
    this.fog.far = l.fogFar;

    const lerp = (a: number, b: number) => a + (b - a) * l.cool;
    mixC(this.hemi.color, clear.hemiSky, grey.hemiSky, l.cool);
    mixC(this.hemi.groundColor, clear.hemiGround, grey.hemiGround, l.cool);
    this.hemi.intensity = lerp(clear.hemiI, grey.hemiI) * (1 - 0.22 * l.gloom);
    const sun = this.p.sun;
    mixC(sun.color, clear.lightC, grey.lightC, l.cool);
    sun.intensity = lerp(clear.lightI, grey.lightI) * l.light;
    sun.position.copy(sun.target.position).addScaledVector(this.lightDir, 40);

    // the far mountains don't take fog (they are past it), so they fade into the fog colour here
    const haze = Math.min(1, Math.max(this.night ? 0.08 : 0, (320 - l.fogFar) / 150));
    this.rocks.color.copy(this.rockColor).multiplyScalar(1 - haze);
    this.rocks.emissive.copy(this.fog.color).multiplyScalar(haze);
    this.caps.color.copy(this.capColor).multiplyScalar(1 - haze);
    this.caps.emissive.copy(this.fog.color).multiplyScalar(haze);

    mixC(c1, clear.sprayLit, grey.sprayLit, l.cool);
    this.sprayU.lit.value.copy(c1);
    mixC(c1, clear.sprayShade, grey.sprayShade, l.cool);
    this.sprayU.shade.value.copy(c1);

    if (camera) {
      mixC(c1, clear.flakes, grey.flakes, l.cool);
      this.snowfall.setColor(c1, this.night ? 0.85 : 0.95);
      this.snowfall.update(dt, camera, w.wind, l.snow, l.flake, l.fogFar);
    }
    // the lights: all the way up at night, a warm glow at sunset that grows when a storm makes it dark
    this.lights = this.night ? 1 : 0.5 + 0.25 * l.gloom;
    glow.warmAmt.value = this.night ? 1 : 0.28 + 0.22 * l.gloom;
    this.lamps.update(l.fogNear, l.fogFar, Math.min(1, l.overcast + l.snow * 0.5), this.lights);
    this.neon.update(dt, this.night, x, z, above);

    const name = this.name;
    if (name !== this.label) {
      this.label = name;
      const el = document.getElementById('weather');
      if (el) el.textContent = name;
    }
  }
}
