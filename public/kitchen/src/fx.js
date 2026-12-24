// Small pooled effects: steam, sparks, drops, hearts, coins and confetti. One draw call.
import * as THREE from 'three';
import { QUALITY, clamp, lerp, U } from './shared.js';

const R = (a = 1, b) => (b === undefined ? (Math.random() - 0.5) * 2 * a : a + Math.random() * (b - a)), C = new THREE.Color();
export function createFx(scene) {
  const N = QUALITY ? 900 : 520, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), dat = new Float32Array(N * 3), v = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), s0 = new Float32Array(N), s1 = new Float32Array(N), grav = new Float32Array(N), drag = new Float32Array(N), al = new Float32Array(N), spin = new Float32Array(N), floor = new Float32Array(N);
  const g = new THREE.BufferGeometry(), dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage), aP = dyn(pos, 3), aC = dyn(col, 4), aD = dyn(dat, 3); g.setAttribute('position', aP); g.setAttribute('aCol', aC); g.setAttribute('aD', aD);
  const scale = { value: 600 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uScale: scale, uEve: U.uEve },
    vertexShader: 'attribute vec4 aCol; attribute vec3 aD; uniform float uScale; varying vec4 vC; varying vec2 vD; void main(){ vC=aCol; vD=aD.yz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(260.,aD.x*uScale/max(.3,-m.z)); }',
    fragmentShader: `varying vec4 vC; varying vec2 vD; uniform float uEve;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float cs=cos(vD.y),sn=sin(vD.y); if(vD.x>1.5) p=vec2(cs*p.x-sn*p.y,sn*p.x+cs*p.y); float r=length(p),a=0.,add=0.; vec3 c=vC.rgb;
        if(vD.x<.5){ a=pow(max(0.,1.-r),1.6)*vC.a; c*=mix(1.,.62,uEve); }                                       // steam
        else if(vD.x<1.5){ a=(pow(max(0.,1.-r),2.)+smoothstep(.35,0.,r))*vC.a; add=1.; }                        // glow
        else if(vD.x<2.5){ a=smoothstep(1.,.75,r)*vC.a; c+=.35*smoothstep(.5,0.,length(p-vec2(-.3,-.35))); }     // drop, crumb
        else if(vD.x<3.5){ vec2 q=vec2(p.x*1.15,-p.y*1.1+.18); float k=q.x*q.x+q.y*q.y-.42; float h=k*k*k-q.x*q.x*q.y*q.y*q.y; a=smoothstep(.012,-.006,h)*vC.a; c+=.3*smoothstep(.35,0.,length(p-vec2(-.35,-.35))); } // heart
        else if(vD.x<4.5){ float f=abs(cos(vD.y*2.)); vec2 q=gl_PointCoord*2.-1.; q.x/=max(.18,f); float rr=length(q); a=smoothstep(1.,.88,rr)*vC.a; c=mix(c*.72,c*1.25,smoothstep(.75,.6,rr)*(.6+.4*q.y*-1.)); } // coin
        else { a=step(abs(p.x),.55)*step(abs(p.y),.35)*vC.a; }                                                   // confetti
        if(a<.004) discard; gl_FragColor=vec4(c*a,a*(1.-add*.75));
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8; scene.add(mesh); let n = 0;
  function add(kind, x, y, z, vx, vy, vz, color, a, l, a0, a1, o = {}) { const i = n; n = (n + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; v[i * 3] = vx; v[i * 3 + 1] = vy; v[i * 3 + 2] = vz; C.set(color); col[i * 4] = C.r * (o.gain ?? 1); col[i * 4 + 1] = C.g * (o.gain ?? 1); col[i * 4 + 2] = C.b * (o.gain ?? 1); al[i] = a; life[i] = max[i] = l; s0[i] = a0; s1[i] = a1; grav[i] = o.g ?? 0; drag[i] = o.drag ?? 1; spin[i] = o.spin ?? 0; dat[i * 3 + 1] = kind; dat[i * 3 + 2] = R(3); floor[i] = o.floor ?? -9; }
  return {
    setScale(h, fov) { scale.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    steam(x, y, z, k = 1, s = 0.2) { add(0, x + R(0.06), y, z + R(0.06), R(0.05), R(0.25, 0.45) * k, R(0.05), '#ffffff', 0.34 * Math.min(1, k), R(1.1, 1.8), s * 0.5, s * 1.9, { drag: 0.6 }); },
    smoke(x, y, z) { add(0, x + R(0.08), y, z + R(0.08), R(0.08), R(0.4, 0.7), R(0.08), '#4a4448', 0.4, R(1, 1.6), 0.14, 0.5, { drag: 0.6 }); },
    chimney(x, y, z) { add(0, x, y, z, 0.25 + R(0.08), R(0.5, 0.8), R(0.1), '#ffffff', 0.4, R(3, 4.5), 0.35, 1.7, { drag: 0.15 }); },
    spit(x, y, z, c = '#ffd27a') { add(1, x + R(0.14), y, z + R(0.14), R(0.5), R(0.7, 1.5), R(0.5), c, 0.9, R(0.2, 0.42), 0.035, 0.01, { g: -5 }); },
    drops(x, y, z, c, k = 8, sp = 1) { for (let i = 0; i < k; i++) add(2, x + R(0.03), y, z + R(0.05), R(0.7) * sp, R(0.5, 1.5) * sp, R(0.7) * sp, c, 1, R(0.3, 0.6), R(0.012, 0.03), 0.006, { g: -6, floor: y - 0.06 }); },
    sparkle(x, y, z, k = 12, c = '#ffe08a', r = 0.25) { for (let i = 0; i < k; i++) { const a = R(3.14), s = R(0.3, 1.1); add(1, x + Math.cos(a) * r * 0.4, y + R(0.05), z + Math.sin(a) * r * 0.4, Math.cos(a) * s, R(0.3, 1.2), Math.sin(a) * s, c, 1, R(0.4, 0.8), R(0.05, 0.13), 0, { drag: 2.5, gain: 1.3 }); } },
    hearts(x, y, z, k = 3) { for (let i = 0; i < k; i++) add(3, x + R(0.18), y + i * 0.08, z + R(0.1), R(0.15), R(0.5, 0.8), R(0.1), i & 1 ? '#ff7f9c' : '#ee2f55', 1, R(1.1, 1.6), 0.19, 0.12, { drag: 0.8 }); },
    coins(x, y, z, k = 6) { for (let i = 0; i < k; i++) add(4, x + R(0.1), y, z + R(0.1), R(0.8), R(1.8, 2.8), R(0.8), '#ffc43a', 1, R(0.7, 1), 0.13, 0.11, { g: -6, spin: R(5, 11), drag: 0.4 }); },
    confetti(x, y, z, k = 40) { for (let i = 0; i < k; i++) add(5, x + R(0.5), y, z + R(0.5), R(2.2), R(2, 4.6), R(2.2), ['#dc4f3c', '#ffd23c', '#2f9a8c', '#ff86bd', '#9a78ee', '#ffffff'][i % 6], 1, R(1.4, 2.6), 0.085, 0.07, { g: -3.2, spin: R(7), drag: 1.6 }); },
    dust(x, y, z, k = 8) { for (let i = 0; i < k; i++) { const a = i / k * 6.28; add(0, x + Math.cos(a) * 0.3, y + 0.05, z + Math.sin(a) * 0.3, Math.cos(a) * 0.7, 0.15, Math.sin(a) * 0.7, '#f3e3c4', 0.45, 0.55, 0.14, 0.34, { drag: 3 }); } },
    update(dt) {
      let any = false;
      for (let i = 0; i < N; i++) { if (life[i] <= 0) { dat[i * 3] = 0; continue; } any = true; life[i] -= dt; const j = i * 3, k = clamp(life[i] / max[i]), d = Math.exp(-drag[i] * dt); v[j] *= d; v[j + 1] = v[j + 1] * d + grav[i] * dt; v[j + 2] *= d; pos[j] += v[j] * dt; pos[j + 1] += v[j + 1] * dt; pos[j + 2] += v[j + 2] * dt; if (pos[j + 1] < floor[i]) { pos[j + 1] = floor[i]; v[j] = v[j + 1] = v[j + 2] = 0; } dat[j] = life[i] > 0 ? lerp(s1[i], s0[i], k) : 0; dat[j + 2] += spin[i] * dt; col[i * 4 + 3] = al[i] * Math.min(1, k * 2.5) * (dat[j + 1] < 0.5 ? Math.min(1, (1 - k) * 5) : 1); }
      mesh.visible = any; if (any) aP.needsUpdate = aC.needsUpdate = aD.needsUpdate = true;
    },
  };
}
