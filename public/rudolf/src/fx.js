// Pooled effects: one particle draw, terrain rings, light beams and a flash light.
import * as THREE from 'three';
import { heightAt, QUALITY, U, clamp, lerp, rand } from './shared.js';
import { HASH } from './kit.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const OUT = 'gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62);';
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const R = a => (Math.random() - 0.5) * 2 * a, tmpC = new THREE.Color();

export function createFx(scene) {
  const root = new THREE.Group(); scene.add(root);
  const N = QUALITY ? 2000 : 1100;
  const P = { pos: new Float32Array(N * 3), col: new Float32Array(N * 4), size: new Float32Array(N), vel: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), s0: new Float32Array(N), s1: new Float32Array(N), grav: new Float32Array(N), drag: new Float32Array(N), shape: new Float32Array(N) };
  const pg = new THREE.BufferGeometry(), dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
  const aPos = dyn(P.pos, 3), aCol = dyn(P.col, 4), aSize = dyn(P.size, 1), aShape = dyn(P.shape, 1);
  pg.setAttribute('position', aPos); pg.setAttribute('aCol', aCol); pg.setAttribute('aSize', aSize); pg.setAttribute('aShape', aShape);
  const pm = new THREE.ShaderMaterial({ ...ADD, uniforms: { uScale: { value: 600 } },
    vertexShader: `attribute vec4 aCol; attribute float aSize,aShape; uniform float uScale; varying vec4 vC; varying float vS;
      void main(){ vC=aCol; vS=aShape; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(260.,aSize*uScale/max(.5,-m.z)); }`,
    fragmentShader: `varying vec4 vC; varying float vS;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); float a;
        if(vS<.5) a=pow(max(0.,1.-r),2.)*1.1+smoothstep(.35,.0,r)*.9;                      // glow
        else if(vS<1.5){ float s=max(0.,1.-r); a=s*s*.6+s*(.05/(abs(p.x)+.05)+.05/(abs(p.y)+.05))*.55; } // star
        else if(vS<2.5){ a=smoothstep(1.,.2,r); if(a*vC.a<.01) discard; gl_FragColor=vec4(vC.rgb*a*vC.a*.6,a*vC.a*.6); return; }   // snow puff, covers
        else { vec2 q=abs(p); a=step(max(q.x,q.y*1.7),.8); if(a*vC.a<.5) discard; gl_FragColor=vec4(vC.rgb,1.); return; }        // paper confetti
        if(a*vC.a<.004) discard; gl_FragColor=vec4(vC.rgb*a*vC.a,1.); ${OUT} }` });
  const points = new THREE.Points(pg, pm); points.frustumCulled = false; points.renderOrder = 6; root.add(points); let pi = 0;
  function spark(x, y, z, vx, vy, vz, color, gain, life, s0, s1 = 0, o = {}) {
    const i = pi; pi = (pi + 1) % N; P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z; P.vel[i * 3] = vx; P.vel[i * 3 + 1] = vy; P.vel[i * 3 + 2] = vz;
    tmpC.set(color); P.col[i * 4] = tmpC.r * gain; P.col[i * 4 + 1] = tmpC.g * gain; P.col[i * 4 + 2] = tmpC.b * gain;
    P.life[i] = P.max[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.grav[i] = o.g ?? 0; P.drag[i] = o.drag ?? 1.5; P.shape[i] = o.shape ?? 0;
  }
  function burst(p, n, color, { speed = 5, up = 2, life = 0.6, size = 0.28, gain = 1.6, g = -6, drag = 2, shape = 0, spread = 0.2, grow = 0, vel = null } = {}) {
    for (let k = 0; k < n; k++) {
      const a = rand(0, 6.283), e = rand(-0.3, 1), s = speed * rand(0.3, 1), c = Math.sqrt(1 - Math.min(1, e * e));
      spark(p.x + R(spread), p.y + R(spread), p.z + R(spread), Math.cos(a) * c * s + (vel ? vel.x : 0), e * s + up * rand(0.3, 1) + (vel ? vel.y : 0), Math.sin(a) * c * s + (vel ? vel.z : 0), Array.isArray(color) ? color[k % color.length] : color, gain * rand(0.6, 1.2), life * rand(0.5, 1.1), size * rand(0.5, 1.2), grow, { g, drag, shape });
    }
  }
  const PARTY = ['#ff4d4d', '#ffd24d', '#4de08a', '#5ab8ff', '#ff8ad8', '#ffffff'];
  const confetti = (p, n = 60, vel) => burst(p, n, PARTY, { speed: 7, up: 7, life: 2.4, size: 0.2, gain: 1, g: -5, drag: 1.6, shape: 3, grow: 0.12, vel });
  const puff = (x, y, z, n = 6, s = 0.5, sp = 1.2) => { for (let i = 0; i < n; i++) spark(x + R(0.25), y + rand(0, 0.2), z + R(0.25), R(sp), rand(0.3, 1.1) * sp, R(sp), '#c9dcff', 0.62, rand(0.4, 0.8), s * 0.5, s * rand(0.8, 1.4), { g: -1, drag: 2.5, shape: 2 }); };
  function updateParticles(dt) {
    for (let i = 0; i < N; i++) {
      if (P.life[i] <= 0) { P.size[i] = 0; continue; } P.life[i] -= dt; const j = i * 3, k = clamp(P.life[i] / P.max[i]), d = Math.exp(-P.drag[i] * dt);
      P.vel[j] *= d; P.vel[j + 1] = P.vel[j + 1] * d + P.grav[i] * dt; P.vel[j + 2] *= d; P.pos[j] += P.vel[j] * dt; P.pos[j + 1] += P.vel[j + 1] * dt; P.pos[j + 2] += P.vel[j + 2] * dt;
      P.size[i] = lerp(P.s1[i], P.s0[i], k); P.col[i * 4 + 3] = Math.min(1, k * 2.2);
    }
    aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = aShape.needsUpdate = true;
  }
  function pool(n, make, tick) {
    const items = Array.from({ length: n }, () => { const o = make(); o.mesh.visible = false; o.mesh.frustumCulled = false; root.add(o.mesh); o.t = 0; o.d = 0; return o; }); let i = 0;
    return { get(d) { const o = items[i]; i = (i + 1) % n; o.t = 0; o.d = d; o.mesh.visible = true; return o; }, update(dt) { for (const o of items) if (o.mesh.visible) { o.t += dt; if (o.t >= o.d) { o.mesh.visible = false; continue; } tick(o, o.t / o.d); } } };
  }
  // rings that hug the snow
  const RS = 40, RR = 4, decals = pool(8, () => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((RS + 1) * (RR + 1) * 3), uv = [], ix = [];
    for (let r = 0; r <= RR; r++) for (let s = 0; s <= RS; s++) { const a = s / RS * 6.28318; uv.push(Math.cos(a) * r / RR, Math.sin(a) * r / RR); if (r < RR && s < RS) { const k = r * (RS + 1) + s; ix.push(k, k + 1, k + RS + 1, k + 1, k + RS + 2, k + RS + 1); } }
    g.setAttribute('position', dyn(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() } }, vertexShader: VERT,
      fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vUv; void main(){ float r=length(vUv); if(r>1.) discard; float f=1.-pow(1.-uK,2.5); float v=(smoothstep(.12,0.,abs(r-f*.94))+smoothstep(f,f-.7,r)*step(r,f)*.2)*(1.-uK)*1.5; gl_FragColor=vec4(uC*v,1.); ${OUT} }` });
    return { mesh: new THREE.Mesh(g, m), m, pos };
  }, (o, k) => { o.m.uniforms.uK.value = k; });
  function ring(x, z, r, color, d = 0.7, y = null) {
    const o = decals.get(d); let j = 0;
    for (let i = 0; i <= RR; i++) for (let s = 0; s <= RS; s++) { const a = s / RS * 6.28318, px = x + Math.cos(a) * r * i / RR, pz = z + Math.sin(a) * r * i / RR; o.pos[j++] = px; o.pos[j++] = (y ?? heightAt(px, pz)) + 0.12; o.pos[j++] = pz; }
    o.mesh.geometry.attributes.position.needsUpdate = true; o.m.uniforms.uC.value.set(color); o.m.uniforms.uK.value = 0; o.mesh.renderOrder = 4;
  }
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  const beamMat = () => new THREE.ShaderMaterial({ ...ADD, side: THREE.FrontSide, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uT: U.uTime }, vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*vec3(normal.x,0.,normal.z)); vF=abs(dot(n,normalize(vec3(m.x,0.,m.z)))); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uK,uT; uniform vec3 uC; varying vec2 vUv; varying float vF; ${HASH} void main(){ float s=.35+.9*vn(vec2(vUv.x*22.,vUv.y*3.-uT*3.)); float a=pow(clamp(1.-vUv.y,0.,1.),1.7)*pow(clamp(vF,0.,1.),2.)*1.5*s*smoothstep(0.,.12,uK)*smoothstep(1.,.45,uK); gl_FragColor=vec4(uC*a,1.); ${OUT} }` });
  const beams = pool(4, () => { const m = beamMat(); return { mesh: new THREE.Mesh(beamGeo, m), m }; }, (o, k) => { o.m.uniforms.uK.value = k; });
  function beam(p, r, h, color, d) { const o = beams.get(d); o.mesh.position.copy(p); o.mesh.scale.set(r, h, r); o.m.uniforms.uC.value.set(color); o.mesh.renderOrder = 5; }
  const light = new THREE.PointLight('#fff', 0, 18, 1.6); root.add(light); let lk = 0, li = 0;
  const flash = (p, color, i = 40) => { light.position.set(p.x, p.y + 1.6, p.z); light.color.set(color); li = i; lk = 1; };
  return {
    spark, burst, confetti, puff, ring, beam, flash, points,
    shiftZ(d) { for (let i = 2; i < N * 3; i += 3) P.pos[i] += d; },
    setScale(h, fov) { pm.uniforms.uScale.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    update(dt) { updateParticles(dt); decals.update(dt); beams.update(dt); lk = Math.max(0, lk - dt * 2.6); light.intensity = li * lk * lk; },
  };
}
