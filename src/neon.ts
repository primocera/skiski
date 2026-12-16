// Neon skis: the picked colour on the skis, lit from inside. At night they glow brighter, a soft
// patch of light sits on the snow under them, and the snow shader tints the snow around the skier
// (see night.ts). The rainbow pair cycles through the hues.
import * as THREE from 'three';
import { SKIS, type Skis } from './gear';
import { glow } from './night';
import type { Skier } from './skier';

export class NeonSkis {
  private skis: Skis = SKIS[0];
  private color = new THREE.Color();
  private under: THREE.Mesh;
  private underMat: THREE.ShaderMaterial;
  private t = 0;

  constructor(private skier: Skier) {
    const geo = new THREE.PlaneGeometry(1.0, 2.4);
    geo.rotateX(-Math.PI / 2);
    this.underMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color() }, strength: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 color; uniform float strength; varying vec2 vUv;
        void main(){
          // falls to nothing at the edge, so the plane never shows
          float r = length((vUv - 0.5) * 2.0);
          float a = pow(max(0.0, 1.0 - r), 2.2) * strength;
          gl_FragColor = vec4(color * a, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.under = new THREE.Mesh(geo, this.underMat);
    this.under.position.y = 0.04;
    this.under.renderOrder = 1;
    this.under.visible = false;
    skier.skis.add(this.under);
    this.set(SKIS[0]);
  }

  set(s: Skis): void {
    this.skis = s;
    const m = this.skier.skiMaterial;
    m.color.set(s.color);
    m.emissive.set(0x000000);
  }

  update(dt: number, night: boolean, x: number, z: number, above: number): void {
    this.t += dt;
    const s = this.skis;
    if (!s.neon) {
      this.under.visible = false;
      glow.skiColor.value.setRGB(0, 0, 0);
      return;
    }
    if (s.id === 'rainbow') this.color.setHSL((this.t * 0.15) % 1, 1, 0.56);
    else this.color.set(s.color);
    const m = this.skier.skiMaterial;
    m.color.copy(this.color);
    m.emissive.copy(this.color);
    m.emissiveIntensity = night ? 1.5 : 0.55;
    // the glow on the snow fades as you leave it
    const ground = Math.min(1, Math.max(0, 1 - above / 2.5));
    this.under.visible = night && ground > 0;
    this.underMat.uniforms.color.value.copy(this.color);
    this.underMat.uniforms.strength.value = 0.7 * ground;
    glow.skiPos.value.set(x, z);
    glow.skiColor.value.copy(this.color).multiplyScalar(night ? 0.9 * ground : 0);
  }
}
