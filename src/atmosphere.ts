// The weather and the time of day on screen: takes the numbers from weather.ts and daytime.ts and sets
// the fog, the sky, the light, the falling snow, the far mountains' haze, how strongly the lamps and the
// village lights glow, and the neon skis. The time of day and the first weather are rolled when a run
// starts (the menu shows what the first run will be). Test params: ?weather=clear|snow|storm|fog,
// ?time=dawn|morning|sunset|blue|night, ?aurora=1 (or 0), ?skis=cyan.
import * as THREE from 'three';
import { NAMES, Weather, isKind, rollKind, type WeatherKind } from './weather';
import { AURORA_CHANCE, DAYTIMES, isTime, rollTime, type DayTime, type TimeKind } from './daytime';
import { Lamps, glow } from './night';
import { Snowfall } from './snowfall';
import { NeonSkis } from './neon';
import { SUN_DIR } from './world';
import type { Skier } from './skier';
import type { Spray } from './spray';
import type { Skis } from './gear';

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
  /** The time of day of this run, and whether it has northern lights. */
  time: TimeKind = 'sunset';
  aurora = false;
  /** How strongly the lamps, windows and Christmas lights glow: 1 at night, about half at sunset, more in a dark storm. */
  lights = 1;
  /** Where the light comes from now (the sun, or the moon at night). */
  readonly lightDir = SUN_DIR.clone();
  private kind: WeatherKind = 'clear';
  private fresh = true;
  private rolled = false;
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
    this.skyU.sun.value = this.skyU.moon.value = this.lightDir;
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

  private get day(): DayTime { return DAYTIMES[this.time]; }

  /** Dark enough for the neon skis and the halfpipe's lights. */
  get night(): boolean { return this.day.dark; }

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

  /** Short text for the HUD, e.g. "Blue hour" or "Night · Light snow". */
  get name(): string { return this.day.name + (this.weather.kind === 'clear' ? '' : ' · ' + NAMES[this.weather.kind]); }

  private roll(): void {
    const w = this.q.get('weather'), t = this.q.get('time'), a = this.q.get('aurora');
    this.kind = isKind(w) ? w : rollKind();
    this.time = isTime(t) ? t : rollTime(this.rolled ? this.time : null);
    this.rolled = true;
    this.aurora = this.time === 'night' && (a === '1' || (a !== '0' && Math.random() < AURORA_CHANCE));
    // northern lights need an open sky
    if (this.aurora && !isKind(w)) this.kind = 'clear';
  }

  private apply(): void {
    this.weather.reset(this.kind);
    const t = this.day, sky = this.skyU;
    glow.nightAmt.value = t.night;
    glow.lampColor.value.copy(LAMP);
    this.lightDir.set(...t.light).normalize();
    sky.sunC.value.set(t.sunC);
    sky.cloudC.value.set(t.cloudC);
    sky.clouds.value = t.clouds;
    sky.stars.value = t.stars;
    sky.moonAmt.value = t.moon;
    sky.aurora.value = this.aurora ? 1 : 0;
    // kicker lips and flags, and the snowflakes, glow in the dark
    this.p.lip.emissive.set(t.dark ? '#ff4f8f' : '#000000');
    this.p.lip.emissiveIntensity = t.dark ? 0.9 * t.night : 1;
    this.tokenMat.emissiveIntensity = t.dark ? 1.1 : 0.55;
    this.update(0, null, 0, 1e5, 0);
  }

  /** Each frame, after the camera has moved. */
  update(dt: number, camera: THREE.Camera | null, x: number, z: number, above: number): void {
    const w = this.weather;
    w.update(dt);
    const l = w.look();
    const t = this.day, clear = t.clear, grey = t.grey;
    const sky = this.skyU;
    sky.time.value = (sky.time.value + dt) % 3600;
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
    sky.sunAmt.value = t.sunAmt * (1 - l.overcast);
    // (thick weather already hides enough, so the time of day only adds its haze when you can see far)
    const open = Math.min(1, Math.max(0, (l.fogFar - 125) / 195));
    const fogNear = l.fogNear * (1 + (t.fogNear - 1) * open), fogFar = l.fogFar * (1 + (t.fogFar - 1) * open);
    this.fog.near = fogNear;
    this.fog.far = fogFar;

    const lerp = (a: number, b: number) => a + (b - a) * l.cool;
    mixC(this.hemi.color, clear.hemiSky, grey.hemiSky, l.cool);
    mixC(this.hemi.groundColor, clear.hemiGround, grey.hemiGround, l.cool);
    this.hemi.intensity = lerp(clear.hemiI, grey.hemiI) * (1 - 0.22 * l.gloom);
    const sun = this.p.sun;
    mixC(sun.color, clear.lightC, grey.lightC, l.cool);
    sun.intensity = lerp(clear.lightI, grey.lightI) * l.light;
    sun.position.copy(sun.target.position).addScaledVector(this.lightDir, 40);

    // the far mountains don't take fog (they are past it), so they fade into the fog colour here
    const haze = Math.min(1, Math.max(t.dark ? 0.08 : 0, (320 - fogFar) / 150));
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
      const flake = t.flake + (l.flake - t.flake) * Math.min(1, l.snow / Math.max(0.01, t.snow));
      this.snowfall.setColor(c1, this.night ? 0.85 : 0.95);
      this.snowfall.update(dt, camera, w.wind, Math.max(l.snow, t.snow), flake, fogFar);
    }
    // the lights: full in the dark, part of it by day, and more when a storm makes it dark
    this.lights = Math.min(1, t.windows + 0.25 * l.gloom);
    glow.warmAmt.value = Math.min(1, t.pools + 0.22 * l.gloom);
    this.lamps.update(fogNear, fogFar, Math.min(1, l.overcast + l.snow * 0.5), this.lights);
    this.neon.update(dt, this.night, x, z, above);

    const name = this.name;
    if (name !== this.label) {
      this.label = name;
      const el = document.getElementById('weather');
      if (el) el.textContent = name;
    }
  }
}
