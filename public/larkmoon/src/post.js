import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALITY, U } from './shared.js';

export function createPost(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.6, 0.88);
  // one bad pixel would spread through every blur level, so the bloom input is made safe first
  const hp = bloom.materialHighPassFilter;
  hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\(\s*tDiffuse, vUv\s*\);/, 'vec4 texel = texture2D( tDiffuse, vUv ); texel = vec4( texel.r >= 0. && texel.r < 60. ? texel.r : 0., texel.g >= 0. && texel.g < 60. ? texel.g : 0., texel.b >= 0. && texel.b < 60. ? texel.b : 0., 1. );');
  if (!hp.fragmentShader.includes('60.')) console.warn('bloom guard did not apply');
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uKick: { value: 0 }, uDark: { value: 0 }, uNight: U.uNight, uEclipse: U.uEclipse },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uHurt,uKick,uDark,uNight,uEclipse; varying vec2 vUv;
    void main(){
      vec2 c=vUv-.5; float r=dot(c,c);
      vec3 col;
      vec2 o=c*r*uKick*.06;                                  // colour split, only on heavy hits
      col.r=texture2D(tDiffuse,vUv+o).r; col.g=texture2D(tDiffuse,vUv).g; col.b=texture2D(tDiffuse,vUv-o).b;
      float l=dot(col,vec3(.299,.587,.114));
      col=mix(vec3(l),col,mix(1.05,.98,uNight)-uEclipse*.35);
      float day=1.-uNight; col=pow(max(col,0.),vec3(mix(.88,.94,uNight))); vec3 sc=col*col*(3.-2.*col); col=mix(col,sc,.14*day+.18*uNight);
      float lm=dot(col,vec3(.299,.587,.114)); col+=day*(vec3(.030,.014,-.022)*smoothstep(.35,.9,lm)+vec3(-.022,.004,.030)*smoothstep(.5,.05,lm));
      col*=1.-r*mix(.22,.6,uNight);
      col=mix(col,col*vec3(.24,.24,.42),uDark*smoothstep(.0,.26,r));
      col=mix(col,vec3(.75,.05,.08),uHurt*smoothstep(.1,.55,r)*.7);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  // ShaderPass clones uniforms, so point the shared ones back at the live objects
  grade.uniforms.uNight = grade.material.uniforms.uNight = U.uNight;
  grade.uniforms.uEclipse = grade.material.uniforms.uEclipse = U.uEclipse;
  composer.addPass(grade);
  return {
    bloom, composer, grade: grade.uniforms,
    resize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); },
    render(dt) {
      bloom.strength = 0.24 + U.uNight.value * 0.4 + U.uEclipse.value * 0.25;
      composer.render(dt);
    },
  };
}
