// The giant himself as she sees him over the land: one closed dark outline, head, beard, shoulders and arms, with burning eyes. A single flat picture far behind; nothing bends in it and nothing can come apart.
export function createFigure(THREE, U) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 16).translate(0, -5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: U.uNoise, uTime: U.uTime }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform float uTime; varying vec2 q;
    float cap(vec2 p, vec2 a, vec2 b, float r, float s) { vec2 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * h) - mix(r, s, h); }
    float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
    float man(vec2 p) { p.x = abs(p.x); float d = (length(p / vec2(1., 1.22)) - 1.) * .95; d = min(d, cap(p, vec2(1., .05), vec2(1.02, -.2), .13, .1)); // head, ears
      d = smin(d, cap(p, vec2(0., -.8), vec2(0., -2.5), .82, .28), .35); d = smin(d, cap(p, vec2(0., -1.2), vec2(0., -2.2), .75, .95), .4); // beard, neck
      d = smin(d, cap(p, vec2(.4, -2.35), vec2(3., -2.95), .62, .92), .7); d = smin(d, cap(p, vec2(0., -3.6), vec2(0., -9.), 2.7, 2.1), .8); // shoulders, chest
      d = smin(d, cap(p, vec2(3.25, -3.1), vec2(4.05, -6.3), .86, .68), .3); return smin(d, cap(p, vec2(4.05, -6.3), vec2(3.7, -9.6), .66, .5), .2); }
    void main() { float n = texture2D(uNoise, q * .075).r - .5, n2 = texture2D(uNoise, q * .31).b - .5, up = smoothstep(-.6, .5, q.y) + smoothstep(-3.4, -2.2, q.y) * step(1.3, abs(q.x)); vec2 p = q + vec2(0., .03 * sin(uTime * .52)); float d = man(p) + n * .16 + n2 * (.05 + .22 * up), a = smoothstep(.03, -.03, d); // trees grow on his head and his shoulders
      vec2 e = vec2(.02, .02); float g = man(p + e) - man(p - e), rim = smoothstep(-.30, -.02, d) * smoothstep(-.01, .05, g); // the moon stands to his right
      vec3 c = mix(vec3(.0035, .0075, .019), vec3(.016, .030, .062), smoothstep(-2., -9., p.y)); c += vec3(.030, .055, .105) * rim;
      vec2 b = vec2(abs(p.x), p.y); float nose = smoothstep(.20, .05, abs(p.x) - .06 * (0.4 - p.y)) * smoothstep(.12, 0., p.y) * smoothstep(-.52, -.38, p.y); c += vec3(.006, .012, .024) * (nose + smoothstep(.12, .0, abs(b.y - .30 + b.x * .05)) * smoothstep(.85, .55, b.x)); // brows and nose, just to be guessed
      vec2 v = b - vec2(.42, .06); v.y -= v.x * .22; float eye = smoothstep(1.1, .75, length(v / vec2(.21, .085))), glow = exp(-length(v * vec2(1., 1.5)) * 6.5); c += vec3(9., 3.3, .55) * eye + vec3(.42, .13, .02) * glow; gl_FragColor = vec4(c, a); }` }));
  m.renderOrder = -2; m.frustumCulled = false; m.visible = false; return m;
}
