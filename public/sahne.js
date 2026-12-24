// Arka plandaki buhar: WebGL ile çizilir, fareye tepki verir. WebGL yoksa CSS zemini görünür.
const KOSE = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
const BUHAR = `
precision highp float;
uniform vec2 boyut, fare; uniform float zaman, akis, guc;
float rast(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gurultu(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(rast(i), rast(i + vec2(1, 0)), f.x), mix(rast(i + vec2(0, 1)), rast(i + vec2(1, 1)), f.x), f.y);
}
float katman(vec2 p) {
  float t = 0., g = .5;
  for (int i = 0; i < 5; i++) { t += g * gurultu(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; g *= .5; }
  return t;
}
void main() {
  vec2 uv = gl_FragCoord.xy / boyut.y;
  float y = uv.y;
  vec2 d = uv - fare;
  vec2 p = uv * 1.7 + d * exp(-dot(d, d) * 6.) * .9;
  p.y -= akis;
  vec2 q = vec2(katman(p + zaman * .03), katman(p + vec2(5.2, 1.3) - zaman * .04));
  float f = katman(p * vec2(1.25, .7) + 2.4 * q);
  float s = smoothstep(.36, .82, f) * (1.2 - y * .8) * (1. + guc * .55);
  vec3 renk = mix(vec3(.078, .027, .055), vec3(.40, .085, .25), clamp(s * 1.25, 0., 1.));
  renk = mix(renk, vec3(.74, .22, .27), clamp(pow(s, 2.6) * 1.1 * (1. - y * .75), 0., .5));
  renk += vec3(1., .62, .25) * pow(max(0., 1. - y * 1.9), 3.) * (.16 + guc * .28) * (.4 + f);
  renk += (rast(gl_FragCoord.xy + fract(zaman)) - .5) * .022;
  gl_FragColor = vec4(mix(vec3(.105, .035, .075), renk, .42), 1.); // sakin: buhar geri planda kalsın
}`;

export function sahneKur(tuval) {
  const bos = { puf() {}, guc() {} };
  const gl = tuval.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return bos;
  const program = gl.createProgram();
  for (const [tur, kod] of [[gl.VERTEX_SHADER, KOSE], [gl.FRAGMENT_SHADER, BUHAR]]) {
    const parca = gl.createShader(tur);
    gl.shaderSource(parca, kod);
    gl.compileShader(parca);
    gl.attachShader(program, parca);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { tuval.remove(); return bos; }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'a'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['boyut', 'fare', 'zaman', 'akis', 'guc'].map((ad) => [ad, gl.getUniformLocation(program, ad)]));

  const azalt = matchMedia('(prefers-reduced-motion: reduce)');
  const hedef = { x: 0.8, y: 0.4 };
  const fare = { ...hedef };
  let zaman = 20, akis = 3, guc = 0, taban = 0, onceki = 0, istek = 0;

  function ciz() {
    gl.uniform2f(u.boyut, tuval.width, tuval.height);
    gl.uniform2f(u.fare, fare.x, fare.y);
    gl.uniform1f(u.zaman, zaman);
    gl.uniform1f(u.akis, akis);
    gl.uniform1f(u.guc, guc);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function kare(an) {
    istek = requestAnimationFrame(kare);
    if (an - onceki < 30) return; // saniyede ~30 kare yeter, pili yormaz
    const dt = Math.min((an - onceki) / 1000, 0.1);
    onceki = an;
    guc += (taban - guc) * Math.min(1, dt * 1.6);
    zaman += dt;
    akis += dt * (0.04 + guc * 0.2);
    fare.x += (hedef.x - fare.x) * 0.08;
    fare.y += (hedef.y - fare.y) * 0.08;
    ciz();
  }
  function basla() {
    cancelAnimationFrame(istek);
    if (azalt.matches) ciz(); else if (!document.hidden) istek = requestAnimationFrame(kare);
  }
  function boyutla() {
    const oran = Math.min(0.5, 900 / Math.max(innerWidth, innerHeight)); // buhar yumuşak, düşük çözünürlük belli olmaz
    tuval.width = Math.round(innerWidth * oran);
    tuval.height = Math.round(innerHeight * oran);
    gl.viewport(0, 0, tuval.width, tuval.height);
    ciz();
  }
  addEventListener('resize', boyutla);
  addEventListener('pointermove', (e) => { hedef.x = e.clientX / innerHeight; hedef.y = 1 - e.clientY / innerHeight; }, { passive: true });
  document.addEventListener('visibilitychange', basla);
  azalt.addEventListener('change', basla);
  tuval.addEventListener('webglcontextlost', () => { cancelAnimationFrame(istek); tuval.remove(); });
  boyutla();
  basla();
  return { puf(miktar) { guc = Math.min(2.5, guc + miktar); }, guc(deger) { taban = deger; } };
}
