// Neon skis: the picked colour on the skis, lit from inside, and brighter in the dark. Only the skis
// themselves shine: no light on the snow under them. The rainbow pair cycles through the hues.
import * as THREE from 'three';
import { SKIS, type Skis } from './gear';
import type { Skier } from './skier';

export class NeonSkis {
  private skis: Skis = SKIS[0];
  private color = new THREE.Color();
  private t = 0;

  constructor(private skier: Skier) { this.set(SKIS[0]); }

  set(s: Skis): void {
    this.skis = s;
    const m = this.skier.skiMaterial;
    m.color.set(s.color);
    m.emissive.set(0x000000);
  }

  update(dt: number, night: boolean): void {
    this.t += dt;
    const s = this.skis;
    if (!s.neon) return;
    if (s.id === 'rainbow') this.color.setHSL((this.t * 0.15) % 1, 1, 0.56);
    else this.color.set(s.color);
    const m = this.skier.skiMaterial;
    m.color.copy(this.color);
    m.emissive.copy(this.color);
    m.emissiveIntensity = night ? 1.2 : 0.55;
  }
}
