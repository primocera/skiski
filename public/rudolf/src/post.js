import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { U } from './shared.js';

export function createPost(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.62, 0.86);
  // one bad pixel would spread through every blur level, so the bloom input is made safe first
  const hp = bloom.materialHighPassFilter;
  hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\(\s*tDiffuse, vUv\s*\);/, 'vec4 texel = texture2D( tDiffuse, vUv ); texel = vec4( texel.r >= 0. && texel.r < 60. ? texel.r : 0., texel.g >= 0. && texel.g < 60. ? texel.g : 0., texel.b >= 0. && texel.b < 60. ? texel.b : 0., 1. );');
  if (!hp.fragmentShader.includes('60.')) console.warn('bloom guard did not apply');
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uKick: { value: 0 }, uWhite: { value: 0 }, uFrost: { value: 0 }, uDawn: U.uDawn, uTime: U.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uKick,uWhite,uFrost,uDawn; varying vec2 vUv;
    void main(){
      vec2 c=vUv-.5; float r=dot(c,c); vec3 col; vec2 o=c*r*uKick*.06;
      col.r=texture2D(tDiffuse,vUv+o).r; col.g=texture2D(tDiffuse,vUv).g; col.b=texture2D(tDiffuse,vUv-o).b;
      float l=dot(col,vec3(.299,.587,.114)); col=max(mix(vec3(l),col,mix(1.1,1.04,uDawn)),0.);
      col=pow(col,vec3(.94)); vec3 sc=col*col*(3.-2.*col); col=mix(col,sc,.30);
      l=dot(col,vec3(.299,.587,.114)); col+=vec3(.028,.008,-.02)*smoothstep(.4,.95,l)+vec3(-.006,.0,.022)*smoothstep(.45,.05,l);
      col*=1.-r*mix(.62,.34,uDawn); col=mix(col,vec3(.80,.88,1.),uFrost*smoothstep(.16,.55,r)*.6);
      col=mix(col,vec3(1.,.985,.95),uWhite);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  for (const k of ['uDawn', 'uTime']) grade.uniforms[k] = grade.material.uniforms[k] = U[k]; // ShaderPass clones uniforms
  composer.addPass(grade);
  return {
    bloom, composer, grade: grade.uniforms,
    resize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); },
    render(dt) { bloom.strength = 0.5 - U.uDawn.value * 0.2; composer.render(dt); },
  };
}
