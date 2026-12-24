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
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.6, 0.88);
  // one bad pixel would spread through every blur level, so the bloom input is made safe first
  const hp = bloom.materialHighPassFilter;
  hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\(\s*tDiffuse, vUv\s*\);/, 'vec4 texel = texture2D( tDiffuse, vUv ); texel = vec4( texel.r >= 0. && texel.r < 60. ? texel.r : 0., texel.g >= 0. && texel.g < 60. ? texel.g : 0., texel.b >= 0. && texel.b < 60. ? texel.b : 0., 1. );');
  if (!hp.fragmentShader.includes('60.')) console.warn('bloom guard did not apply');
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uKick: { value: 0 }, uSpeed: { value: 0 }, uAsp: { value: 1 }, uTime: U.uTime, uNight: U.uNight, uEclipse: U.uEclipse },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uHurt,uKick,uNight,uEclipse,uSpeed,uAsp,uTime; varying vec2 vUv; float h1(float n){ return fract(sin(n*91.7)*43758.5); }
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
      if(uSpeed>.01){ vec2 q=vec2(c.x*uAsp,c.y+.02)/max(.75,min(uAsp,1.)); float d=length(q), a=atan(q.y,q.x)*22., id=floor(a), f=abs(fract(a)-.5), n=h1(id+floor(uTime*16.)*3.1); // speed lines, only near the rim
        float ln=smoothstep(.5,.0,f*(3.4-2.2*n))*step(.62,n)*smoothstep(.36+.16*h1(id+9.),.78,d); col+=vec3(.92,.97,1.)*ln*uSpeed*.2; }
      col=mix(col,vec3(.75,.05,.08),uHurt*smoothstep(.1,.55,r)*.7);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  // ShaderPass clones uniforms, so point the shared ones back at the live objects
  grade.uniforms.uNight = grade.material.uniforms.uNight = U.uNight;
  grade.uniforms.uTime = grade.material.uniforms.uTime = U.uTime;
  grade.uniforms.uEclipse = grade.material.uniforms.uEclipse = U.uEclipse;
  composer.addPass(grade);
  return {
    bloom, composer, grade: grade.uniforms,
    resize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); grade.uniforms.uAsp.value = w / h; },
    render(dt) {
      bloom.strength = 0.24 + U.uNight.value * 0.4 + U.uEclipse.value * 0.25;
      composer.render(dt);
    },
  };
}
