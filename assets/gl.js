/* A small WebGL kit for The System's 3D views: point clouds, lines, lit spheres and glows, an orbit
   camera that works with a mouse or fingers, and projection for picking and labels.
   Created by Ryan Yorke. */
(function () {
'use strict';

// ---------- matrices (column-major, like WebGL expects)
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]) }
function lookAt(e, c, u) {
  let z0 = e[0] - c[0], z1 = e[1] - c[1], z2 = e[2] - c[2], l = Math.hypot(z0, z1, z2) || 1; z0 /= l; z1 /= l; z2 /= l;
  let x0 = u[1] * z2 - u[2] * z1, x1 = u[2] * z0 - u[0] * z2, x2 = u[0] * z1 - u[1] * z0; l = Math.hypot(x0, x1, x2) || 1; x0 /= l; x1 /= l; x2 /= l;
  const y0 = z1 * x2 - z2 * x1, y1 = z2 * x0 - z0 * x2, y2 = z0 * x1 - z1 * x0;
  return new Float32Array([x0, y0, z0, 0, x1, y1, z1, 0, x2, y2, z2, 0, -(x0 * e[0] + x1 * e[1] + x2 * e[2]), -(y0 * e[0] + y1 * e[1] + y2 * e[2]), -(z0 * e[0] + z1 * e[1] + z2 * e[2]), 1]);
}
function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]) }

// ---------- shaders (GLSL ES 1.00, so they run on WebGL 1 and 2)
const PTS_VS = `
attribute vec3 p; attribute vec3 d; attribute vec4 c; attribute float s;
uniform mat4 V, P, Mo; uniform float k, D, S, minS, maxS, amul;
varying vec4 vc;
void main(){
  vec4 e = V * Mo * vec4((p + D * d) * S, 1.0);
  gl_Position = P * e;
  float z = max(0.0001, -e.z), ps = s * k / z;
  vc = c; vc.a *= amul;
  if (ps < minS) { vc.a *= ps / minS; ps = minS; }
  gl_PointSize = min(ps, maxS);
}`;
const PTS_FS = `
precision mediump float;
varying vec4 vc; uniform float hard;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q);
  if (r > 1.0) discard;
  float a = mix(exp(-r * 3.5), 1.0 - smoothstep(0.55, 1.0, r), hard) * vc.a;
  gl_FragColor = vec4(vc.rgb * a, a);
}`;
const LN_VS = `attribute vec3 p; attribute vec4 c; uniform mat4 V, P, Mo; varying vec4 vc; void main(){ gl_Position = P * V * Mo * vec4(p, 1.0); vc = c; }`;
const LN_FS = `precision mediump float; varying vec4 vc; void main(){ gl_FragColor = vec4(vc.rgb * vc.a, vc.a); }`;
// billboards: lit spheres (kind 0), soft glows (kind 1), dark holes with a rim (kind 2), glowing stars (kind 3), rings (kind 4),
// small soft-edged dots (kind 5)
const BB_VS = `
attribute vec3 ctr; attribute vec2 cor; attribute float rad; attribute vec4 c; attribute float kind;
uniform mat4 V, P;
varying vec2 q; varying vec4 vc; varying float vk; varying vec3 vctr;
void main(){
  vec4 e = V * vec4(ctr, 1.0); e.xy += cor * rad; gl_Position = P * e;
  q = cor; vc = c; vk = kind; vctr = (V * vec4(ctr, 1.0)).xyz;
}`;
const BB_FS = `
precision mediump float;
varying vec2 q; varying vec4 vc; varying float vk; varying vec3 vctr;
uniform vec3 light;
void main(){
  float r2 = dot(q, q);
  if (vk < 0.5) {
    if (r2 > 1.0) discard;
    vec3 n = vec3(q, sqrt(1.0 - r2));
    vec3 L = normalize(light - vctr);
    float lam = max(dot(n, L), 0.0);
    float rim = pow(1.0 - n.z, 3.0) * 0.5;
    vec3 col = vc.rgb * (0.06 + 0.94 * lam) + vc.rgb * rim * lam;
    gl_FragColor = vec4(col, 1.0);
  } else if (vk < 1.5) {
    if (r2 > 1.0) discard;
    float a = exp(-r2 * 4.0) * vc.a;
    gl_FragColor = vec4(vc.rgb * a, a);
  } else if (vk < 2.5) {
    if (r2 > 1.0) discard;
    float edge = smoothstep(0.55, 0.62, r2) * (1.0 - smoothstep(0.62, 1.0, r2));
    gl_FragColor = vec4(vc.rgb * edge * vc.a, r2 < 0.6 ? 1.0 : edge * vc.a);
  } else if (vk < 3.5) {
    if (r2 > 1.0) discard;
    float mu = sqrt(1.0 - r2);
    gl_FragColor = vec4(vc.rgb * (0.55 + 0.45 * pow(mu, 0.6)) + vec3(0.25) * pow(mu, 4.0), 1.0);
  } else if (vk < 4.5) {
    float ring = smoothstep(0.62, 0.72, r2) * (1.0 - smoothstep(0.85, 1.0, r2));
    if (ring <= 0.0) discard;
    gl_FragColor = vec4(vc.rgb * ring * vc.a, ring * vc.a);
  } else {
    float a = (1.0 - smoothstep(0.5, 1.0, r2)) * vc.a;
    if (a <= 0.0) discard;
    gl_FragColor = vec4(vc.rgb * a, a);
  }
}`;

// globes: a textured sphere with relief, lit by its star. mode 0 rocky (texture alpha holds the height
// of the ground, sea level at one half), 1 molten (alpha marks lava, which glows), 2 giant, 3 clouds,
// 4 a plain moon
const GL_VS = `
attribute vec3 p; attribute vec3 nrm; attribute vec2 uv;
uniform mat4 V, P, Mo; uniform float R;
varying vec2 vuv; varying vec3 vn; varying vec3 vw; varying vec3 vo;
void main(){
  vec4 w = Mo * vec4(p * R, 1.0);
  vw = w.xyz; vn = normalize((Mo * vec4(nrm, 0.0)).xyz); vuv = uv; vo = p;
  gl_Position = P * V * w;
}`;
const GL_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vuv; varying vec3 vn; varying vec3 vw; varying vec3 vo;
uniform sampler2D tex; uniform vec3 L, eye, tint, shallow, deep; uniform float mode, detail, alpha, amb; uniform vec4 rim;
// a square of the surface drawn by a close look instead (centre, two sides, and the tangent of its half-width)
uniform vec3 clipC, clipE1, clipE2; uniform float clipT;
// a close look's slope of the ground at every pixel (rgb: the way the ground faces, in the world's frame; a: how
// much of it to use), so ridges and valleys catch the light more finely than the mesh's points allow
uniform sampler2D nmap; uniform float useN; uniform mat4 Mn;
// light given off by what is on the ground (the towns of a world with minds): rgb by night, and a: how much of
// it still shows by day
uniform sampler2D emap; uniform float useE;
float hash(vec3 q){ q = fract(q * 0.3183099 + 0.1); q *= 17.0; return fract(q.x * q.y * q.z * (q.x + q.y + q.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  if (clipT > 0.0) { vec3 q = normalize(vo); float c = dot(q, clipC); if (c > 0.0) { vec3 s = q / c; if (max(abs(dot(s, clipE1)), abs(dot(s, clipE2))) < clipT * 0.998) discard; } }
  vec4 t = texture2D(tex, vuv);
  if (mode > 3.5) t = vec4(tint, 0.0);
  vec3 N = normalize(vn), Vd = normalize(eye - vw);
  if (useN > 0.5) { vec4 nm = texture2D(nmap, vuv); vec3 nw = normalize((Mn * vec4(nm.rgb * 2.0 - 1.0, 0.0)).xyz); N = normalize(mix(N, nw, nm.a)); }
  float d = dot(N, L), day = smoothstep(-0.1, 0.25, d);
  if (mode > 2.5 && mode < 3.5) { float a = t.a * (0.2 + 0.8 * day) * alpha; gl_FragColor = vec4(t.rgb * (0.06 + 0.94 * max(d, 0.0)) * a, a); return; }
  vec3 col = t.rgb;
  if (detail > 0.0) { float n = noise(vo * 90.0) * 0.6 + noise(vo * 300.0) * 0.4; col *= 1.0 + detail * (n - 0.5); }
  // rocky worlds keep the height of the ground in alpha (sea level at one half): the coast is drawn
  // where the blended height crosses sea level, so it stays a smooth curve however close you look
  float w = 0.0;
  if (mode < 0.5) {
    w = 1.0 - smoothstep(0.494, 0.506, t.a);
    vec3 sea = mix(shallow, deep, sqrt(clamp((0.5 - t.a) * 2.0, 0.0, 1.0)));
    col = mix(col, sea, w);
  }
  // (amb: how much of the night side shows, as if by starlight; at least a little)
  float a0 = max(amb, 0.03); vec3 lit = col * (a0 + (1.0 - a0) * max(d, 0.0));
  if (w > 0.0) { vec3 H = normalize(L + Vd); lit += vec3(1.0, 0.96, 0.88) * pow(max(dot(N, H), 0.0), 70.0) * 0.6 * day * w; }
  if (mode > 0.5 && mode < 1.5) lit += vec3(1.0, 0.4, 0.1) * t.a * (0.7 + 0.3 * noise(vo * 40.0));
  if (useE > 0.5) { vec4 em = texture2D(emap, vuv); lit += em.rgb * ((1.0 - day) + em.a * day * 0.6); }
  float rf = pow(1.0 - max(dot(N, Vd), 0.0), 2.5);
  lit += rim.rgb * rim.a * rf * (0.2 + 0.8 * day);
  gl_FragColor = vec4(lit, 1.0);
}`;

function compile(gl, vs, fs) {
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const a = {}, u = {}, na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES), nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n) }
  for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n) }
  return { p, a, u };
}

// ---------- the renderer
function View(canvas, opts) {
  opts = opts || {};
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.keep }) || canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: !!opts.keep });
  if (!gl) throw new Error('WebGL is not available on this device.');
  const pts = compile(gl, PTS_VS, PTS_FS), ln = compile(gl, LN_VS, LN_FS), bb = compile(gl, BB_VS, BB_FS), glb = compile(gl, GL_VS, GL_FS);
  const maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;
  const cam = new Camera();
  const I16 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  let W = 1, H = 1, dpr = 1, V = null, P = null, PV = null;
  const view = { gl, cam, canvas, maxPt, shift: { x: 0, y: 0 }, get W() { return W }, get H() { return H }, get dpr() { return dpr } };

  view.resize = function () {
    dpr = Math.min(opts.maxDpr || 2, window.devicePixelRatio || 1);
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  view.begin = function (bg) {
    bg = bg || [.012, .055, .05];
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const m = cam.matrices(W, H); V = m.V; P = m.P;
    // shift the picture so the scene sits in the middle of the space the panels leave free
    P[8] -= 2 * view.shift.x / W; P[9] += 2 * view.shift.y / H;
    PV = mul(P, V);
  };
  // a buffer of points: positions (3 per point), optional displacement (3), colours (4, 0-1), sizes (1)
  view.points = function (data) {
    const n = data.p.length / 3, mk = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b };
    const o = { n, p: mk(data.p), d: mk(data.d || new Float32Array(n * 3)), c: mk(data.c), s: mk(data.s), D: 0, S: 1, model: I16, hard: 0, visible: true, k: data.k || 1 };
    o.update = (key, arr) => { gl.bindBuffer(gl.ARRAY_BUFFER, o[key]); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW) };
    o.free = () => ['p', 'd', 'c', 's'].forEach(k => gl.deleteBuffer(o[k]));
    return o;
  };
  const bind = (loc, buf, size) => { if (loc === undefined || loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0) };
  view.drawPoints = function (o, u) {
    if (!o.visible || !o.n) return; u = u || {};
    gl.useProgram(pts.p); if (u.depth) { gl.enable(gl.DEPTH_TEST); gl.depthMask(false) } else gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, u.over ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); // u.over: laid over what is behind (smoke, dust) instead of adding light
    gl.uniformMatrix4fv(pts.u.V, false, V); gl.uniformMatrix4fv(pts.u.P, false, P); gl.uniformMatrix4fv(pts.u.Mo, false, u.model || o.model);
    gl.uniform1f(pts.u.k, (u.k || o.k) * H * dpr / (2 * Math.tan(cam.fov / 2)));
    gl.uniform1f(pts.u.D, u.D != null ? u.D : o.D); gl.uniform1f(pts.u.S, u.S != null ? u.S : o.S);
    gl.uniform1f(pts.u.minS, (u.minS || 1.2) * dpr); gl.uniform1f(pts.u.maxS, Math.min(maxPt, (u.maxS || 48) * dpr)); gl.uniform1f(pts.u.hard, u.hard != null ? u.hard : o.hard); gl.uniform1f(pts.u.amul, u.amul != null ? u.amul : 1);
    bind(pts.a.p, o.p, 3); bind(pts.a.d, o.d, 3); bind(pts.a.c, o.c, 4); bind(pts.a.s, o.s, 1);
    gl.drawArrays(gl.POINTS, 0, o.n);
    for (const k of ['p', 'd', 'c', 's']) if (pts.a[k] >= 0) gl.disableVertexAttribArray(pts.a[k]);
    gl.depthMask(true);
  };
  // textures: RGBA pixels (alpha kept exactly as given), repeating around the globe (or, with edge: true,
  // stopping at their edges, for a patch)
  view.texture = function (data, w, h, edge) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const pot = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
    if (pot) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot && !edge ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  view.freeTexture = function (t) { if (t) gl.deleteTexture(t) };
  const blank = view.texture(new Uint8Array([128, 128, 255, 0]), 1, 1);
  // a mesh: positions, normals, texture coordinates and triangles
  view.mesh = function (m) {
    const mk = (arr, type) => { const b = gl.createBuffer(); gl.bindBuffer(type || gl.ARRAY_BUFFER, b); gl.bufferData(type || gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b };
    return { p: mk(m.p), n: mk(m.n), uv: mk(m.uv), idx: mk(m.idx, gl.ELEMENT_ARRAY_BUFFER), count: m.idx.length, free() { for (const k of ['p', 'n', 'uv', 'idx']) gl.deleteBuffer(this[k]) } };
  };
  // u: { model, R, tex, mode, L (towards the star), rim [r,g,b,a], detail, tint }
  view.drawMesh = function (o, u) {
    gl.useProgram(glb.p); gl.enable(gl.DEPTH_TEST);
    if (u.mode === 3) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false) } else { gl.disable(gl.BLEND); gl.depthMask(true) }
    gl.uniformMatrix4fv(glb.u.V, false, V); gl.uniformMatrix4fv(glb.u.P, false, P); gl.uniformMatrix4fv(glb.u.Mo, false, u.model || I16);
    gl.uniform1f(glb.u.R, u.R || 1); gl.uniform1f(glb.u.mode, u.mode || 0); gl.uniform1f(glb.u.detail, u.detail || 0); gl.uniform1f(glb.u.alpha, u.alpha != null ? u.alpha : 1);
    const cl = u.clip; gl.uniform1f(glb.u.clipT, cl ? cl.tanH : 0);
    if (cl) { gl.uniform3f(glb.u.clipC, cl.c[0], cl.c[1], cl.c[2]); gl.uniform3f(glb.u.clipE1, cl.e1[0], cl.e1[1], cl.e1[2]); gl.uniform3f(glb.u.clipE2, cl.e2[0], cl.e2[1], cl.e2[2]) }
    const L = u.L || [1, 0, 0], e = cam.eye(); gl.uniform3f(glb.u.L, L[0], L[1], L[2]); gl.uniform3f(glb.u.eye, e[0], e[1], e[2]);
    const t = u.tint || [1, 1, 1]; gl.uniform3f(glb.u.tint, t[0], t[1], t[2]);
    const r = u.rim || [0, 0, 0, 0]; gl.uniform4f(glb.u.rim, r[0], r[1], r[2], r[3]);
    if (glb.u.amb) gl.uniform1f(glb.u.amb, u.amb || 0);
    const sh = u.shallow || [.17, .46, .62], dp = u.deep || [.03, .12, .32]; gl.uniform3f(glb.u.shallow, sh[0], sh[1], sh[2]); gl.uniform3f(glb.u.deep, dp[0], dp[1], dp[2]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, u.nmap || blank); gl.uniform1i(glb.u.nmap, 1); gl.uniform1f(glb.u.useN, u.nmap ? 1 : 0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, u.emap || blank); gl.uniform1i(glb.u.emap, 2); gl.uniform1f(glb.u.useE, u.emap ? 1 : 0);
    gl.uniformMatrix4fv(glb.u.Mn, false, u.model || I16);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, u.tex || null); gl.uniform1i(glb.u.tex, 0);
    bind(glb.a.p, o.p, 3); bind(glb.a.nrm, o.n, 3); bind(glb.a.uv, o.uv, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.idx); gl.drawElements(gl.TRIANGLES, o.count, gl.UNSIGNED_SHORT, 0);
    for (const k of ['p', 'nrm', 'uv']) gl.disableVertexAttribArray(glb.a[k]);
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
  };
  // lines: pairs of points (gl.LINES), colours per point
  view.lines = function (p, c) {
    const mk = arr => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b };
    return { n: p.length / 3, p: mk(p), c: mk(c), model: I16, free() { gl.deleteBuffer(this.p); gl.deleteBuffer(this.c) } };
  };
  view.drawLines = function (o, u) {
    if (!o.n) return; u = u || {};
    gl.useProgram(ln.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(ln.u.V, false, V); gl.uniformMatrix4fv(ln.u.P, false, P); gl.uniformMatrix4fv(ln.u.Mo, false, u.model || o.model);
    bind(ln.a.p, o.p, 3); bind(ln.a.c, o.c, 4); gl.drawArrays(u.strip ? gl.LINE_STRIP : gl.LINES, 0, o.n);
    gl.disableVertexAttribArray(ln.a.p); gl.disableVertexAttribArray(ln.a.c);
  };
  // billboards, rebuilt each frame (there are only ever a few dozen): {p:[x,y,z], r, c:[r,g,b,a], kind}
  const bbBuf = { ctr: gl.createBuffer(), cor: gl.createBuffer(), rad: gl.createBuffer(), c: gl.createBuffer(), kind: gl.createBuffer() };
  view.drawBillboards = function (list, light) {
    if (!list.length) return;
    // far ones first, so near spheres cover far glows
    const dist = b => { const e = cam.eye(); return (b.p[0] - e[0]) ** 2 + (b.p[1] - e[1]) ** 2 + (b.p[2] - e[2]) ** 2 };
    list = list.slice().sort((a, b) => dist(b) - dist(a));
    const n = list.length * 6, ctr = new Float32Array(n * 3), cor = new Float32Array(n * 2), rad = new Float32Array(n), col = new Float32Array(n * 4), kind = new Float32Array(n);
    const C = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    list.forEach((b, i) => { for (let v = 0; v < 6; v++) { const j = i * 6 + v; ctr.set(b.p, j * 3); cor.set(C[v], j * 2); rad[j] = b.r; col.set(b.c, j * 4); kind[j] = b.kind || 0 } });
    const up = (k, a) => { gl.bindBuffer(gl.ARRAY_BUFFER, bbBuf[k]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW) };
    up('ctr', ctr); up('cor', cor); up('rad', rad); up('c', col); up('kind', kind);
    gl.useProgram(bb.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix4fv(bb.u.V, false, V); gl.uniformMatrix4fv(bb.u.P, false, P);
    const L = light || [0, 0, 0], le = [V[0] * L[0] + V[4] * L[1] + V[8] * L[2] + V[12], V[1] * L[0] + V[5] * L[1] + V[9] * L[2] + V[13], V[2] * L[0] + V[6] * L[1] + V[10] * L[2] + V[14]];
    gl.uniform3f(bb.u.light, le[0], le[1], le[2]);
    bind(bb.a.ctr, bbBuf.ctr, 3); bind(bb.a.cor, bbBuf.cor, 2); bind(bb.a.rad, bbBuf.rad, 1); bind(bb.a.c, bbBuf.c, 4); bind(bb.a.kind, bbBuf.kind, 1);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    for (const k of ['ctr', 'cor', 'rad', 'c', 'kind']) gl.disableVertexAttribArray(bb.a[k]);
  };
  // where a point in space lands on screen (CSS pixels), and how far it is from the camera
  view.project = function (p, model) {
    let x = p[0], y = p[1], z = p[2];
    if (model) { const m = model; const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14]; x = X; y = Y; z = Z }
    const m = PV, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    return { x: (cx / cw * .5 + .5) * W, y: (1 - (cy / cw * .5 + .5)) * H, w: cw };
  };
  // pixels per unit of size at a distance (for picking radii and label offsets)
  view.scaleAt = w => H / (2 * Math.tan(cam.fov / 2)) / Math.max(1e-6, w);
  view.resize();
  return view;
}

// ---------- the camera: orbits a target
function Camera() { this.target = [0, 0, 0]; this.dist = 100; this.yaw = .7; this.pitch = .35; this.fov = 50 * Math.PI / 180; this.min = .01; this.max = 1e6; this.fly = null }
Camera.prototype.eye = function () { const t = this.target, c = Math.cos(this.pitch); return [t[0] + this.dist * c * Math.sin(this.yaw), t[1] + this.dist * Math.sin(this.pitch), t[2] + this.dist * c * Math.cos(this.yaw)] };
Camera.prototype.matrices = function (W, H) { return { V: lookAt(this.eye(), this.target, [0, 1, 0]), P: persp(this.fov, W / H, this.dist * .002, Math.max(this.dist * 50 + 10, this.far || 0)) } };
Camera.prototype.flyTo = function (target, dist, ms) { this.fly = { t0: performance.now(), ms: ms || 1100, from: this.target.slice(), to: target.slice(), d0: this.dist, d1: dist != null ? dist : this.dist } };
Camera.prototype.tick = function (now) {
  const f = this.fly; if (!f) return false;
  const a = Math.min(1, (now - f.t0) / f.ms), e = a < .5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2;
  for (let i = 0; i < 3; i++) this.target[i] = f.from[i] + (f.to[i] - f.from[i]) * e;
  this.dist = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * e);
  if (a >= 1) this.fly = null; return true;
};

// ---------- controls: drag to turn, wheel or pinch to zoom, two fingers to move, tap to pick
// o.surface: the radius of a world the camera circles (its centre is the target). Then turning and zooming go
// by the camera's height above that surface: dragging moves the ground under the pointer about as far as the
// pointer moves, and each step of zoom changes the height by the same share, however close you are.
function Controls(canvas, cam, o) {
  o = o || {};
  // vy, vp: how fast the view is turning (radians a millisecond), from the last moments of a drag
  const ptrs = new Map(); let lastPinch = 0, lastMid = null, down = null, vy = 0, vp = 0, idle = performance.now(), lastMove = 0, lastTick = performance.now();
  canvas.style.touchAction = 'none';
  const height = () => Math.max(1e-4, cam.dist - (o.surface || 0)), perPx = () => 2 * Math.tan(cam.fov / 2) / (canvas.clientHeight || 1);
  // how far one pixel of dragging turns the camera
  const turn = () => o.surface ? Math.min(.006, 1.2 * height() * perPx()) : .006;
  const zoomBy = f => { cam.dist = o.surface ? o.surface + height() * f : cam.dist * f; cam.dist = Math.max(cam.min, Math.min(cam.max, cam.dist)) };
  // move the target in the screen's plane, so the scene follows the fingers
  const pan = (dx, dy) => {
    const s = (o.surface ? height() : cam.dist) * perPx(), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
    for (let i = 0; i < 3; i++) cam.target[i] += (-right[i] * dx + up[i] * dy) * s;
  };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; idle = performance.now(); cam.fly = null; vy = vp = 0 });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) { if (o.onHover) o.onHover(e.clientX, e.clientY); return }
    const p = ptrs.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; idle = performance.now();
    if (down) down.moved += Math.abs(dx) + Math.abs(dy);
    if (ptrs.size === 1) {
      if (e.shiftKey || e.button === 2) pan(dx, dy);
      else {
        const k = turn(), now = performance.now(), dt = Math.max(4, Math.min(100, now - (lastMove || now - 16))), a = Math.min(1, dt / 50);
        cam.yaw -= dx * k; cam.pitch = Math.max(-1.52, Math.min(1.52, cam.pitch + dy * k));
        vy += (-dx * k / dt - vy) * a; vp += (dy * k / dt - vp) * a; lastMove = now;
      }
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], dist = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastPinch) zoomBy(lastPinch / dist);
      if (lastMid) pan(mid.x - lastMid.x, mid.y - lastMid.y);
      lastPinch = dist; lastMid = mid;
    }
  });
  const up = e => {
    ptrs.delete(e.pointerId); if (ptrs.size < 2) { lastPinch = 0; lastMid = null }
    // letting go after holding still leaves the view where it is; a quick flick glides on briefly
    if (!ptrs.size && performance.now() - lastMove > 70) vy = vp = 0;
    if (!ptrs.size) lastMove = 0;
    if (down && ptrs.size === 0) { if (down.moved < 8 && performance.now() - down.t < 500 && o.onTap) o.onTap(e.clientX, e.clientY); down = null }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', e => { if (!ptrs.size && o.onLeave) o.onLeave() });
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.fly = null; idle = performance.now(); zoomBy(Math.exp(e.deltaY * (o.surface ? .0016 : .0012))) }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  return {
    // gentle drift after letting go, and a slow turn when nobody's touching it
    tick(now) {
      const dt = Math.min(100, now - lastTick); lastTick = now;
      if (!ptrs.size && (vy || vp)) { cam.yaw += vy * dt; cam.pitch = Math.max(-1.52, Math.min(1.52, cam.pitch + vp * dt)); const d = Math.pow(.9, dt / 16.7); vy *= d; vp *= d; if (Math.abs(vy) + Math.abs(vp) < 1e-7) vy = vp = 0 }
      if (o.auto && now - idle > 6000 && !cam.fly && !ptrs.size) cam.yaw += o.auto;
    },
    busy: () => ptrs.size > 0,
  };
}

function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]) }
function translate(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]) }
window.GLKit = { View, Camera, Controls, mul, rotY, rotX, translate, persp, lookAt };
})();
