/* The System in code: drawing the glyphs. They glow like marks on an old screen, standing in their grid while the
   code falls (grid), or each flying on its own while it is decoded (sprites).
   Created by Ryan Yorke. */
(function () {
'use strict';
const Gl = window.Glyphs;
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;out vec4 o;uniform vec2 res;`;
const ATLAS = `uniform sampler2D atlas;const vec2 A=vec2(${Gl.AC}.,${Gl.AR}.);vec2 slot(float id){return vec2(mod(id,A.x),floor(id/A.x));}`;
// red: how lit a glyph is, green: how much of a leading glyph's white it has, blue: how far it has turned to starlight
const GRID = FS + ATLAS + `uniform highp usampler2D grid;uniform vec2 cells,cell;uniform float mixing;
float ink(uint id,vec2 f,vec2 dx,vec2 dy){return textureGrad(atlas,(slot(float(id))+f)/A,dx/A,dy/A).r;}
void main(){
  vec2 g=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/cell;o=vec4(0,0,0,1);
  if(g.y<0.||g.y>=cells.y||g.x>=cells.x)return;
  uvec4 t=texelFetch(grid,ivec2(g),0);if(t.g+t.b<1u)return;
  vec2 f=fract(g),dx=vec2(1./cell.x,0),dy=vec2(0,1./cell.y);
  float m=ink(t.r,f,dx,dy);if(mixing>0.&&t.a!=t.r)m=mix(m,ink(t.a,f,dx,dy),.5);
  o.rg=m*vec2(t.gb)/255.;
}`;
const SPRITE_V = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in vec3 b;uniform vec2 res;uniform float aspect;out vec2 f;flat out vec4 v;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);f=c;v=vec4(a.w,b);
vec2 p=(a.xy+c*vec2(a.z*aspect,a.z))/res*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);}`;
const SPRITE_F = `#version 300 es
precision highp float;out vec4 o;in vec2 f;flat in vec4 v;` + ATLAS + `
void main(){float m=textureGrad(atlas,(slot(v.x)+clamp(f,.01,.99))/A,dFdx(f)/A,dFdy(f)/A).r;o=vec4(m*v.y,m*v.z,m*v.y*v.w,1);}`;
const DOWN = FS + `uniform sampler2D src;
void main(){vec2 u=gl_FragCoord.xy/res,h=.5/res;o=(texture(src,u)*4.+texture(src,u-h)+texture(src,u+h)+texture(src,u+vec2(h.x,-h.y))+texture(src,u-vec2(h.x,-h.y)))/8.;}`;
const UP = FS + `uniform sampler2D src;
void main(){vec2 u=gl_FragCoord.xy/res,h=1./res;o=(texture(src,u+vec2(-2.*h.x,0))+texture(src,u+vec2(2.*h.x,0))+texture(src,u+vec2(0,2.*h.y))+texture(src,u-vec2(0,2.*h.y))+2.*(texture(src,u+h)+texture(src,u-h)+texture(src,u+vec2(h.x,-h.y))+texture(src,u-vec2(h.x,-h.y))))/12.;}`;
const LAST = FS + `uniform sampler2D src,blur;uniform float glow,dpr,solid;
void main(){
  vec2 u=gl_FragCoord.xy/res;vec3 s=texture(src,u).rgb,b=texture(blur,u).rgb;
  float i=s.r*.95+b.r*glow*.55,h=s.g*.9+b.g*glow*.35,star=clamp((s.b+b.b)/(s.r+b.r+.001),0.,1.);
  vec3 hue=mix(vec3(.17,.86,.36),vec3(1.,.84,.62),star);
  vec3 c=mix(hue*.02*solid,hue*mix(vec3(.2,.36,.3),vec3(.3),star),smoothstep(0.,.3,i));c=mix(c,hue,smoothstep(.18,.85,i));c=mix(c,mix(hue,vec3(1),.55),smoothstep(.85,1.5,i));
  c+=mix(hue,vec3(1),.8)*h*.75;c*=1.-solid*.13*(.5+.5*cos(gl_FragCoord.y/dpr*2.0944));
  vec2 v=u*2.-1.;c*=1.-solid*.16*smoothstep(.6,1.9,dot(v,v));
  o=vec4(max(vec3(0),c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.),solid);
}`;

function view(cv, opts) {
  const alpha = !!(opts && opts.alpha), gl = cv.getContext('webgl2', { alpha, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  let P, texGrid, texAtlas, buf, scene, chain = [], W = 0, H = 0, dpr = 1, kind, none, inst;
  function program(vs, fs) {
    const p = gl.createProgram(), u = {};
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(h)) }
    gl.linkProgram(p); for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a) }
    return { p, u };
  }
  function texture(min, mag) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [['MIN_FILTER', min], ['MAG_FILTER', mag], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t }
  function target(w, h) { const t = texture(gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, kind[0], w, h, 0, gl.RGBA, kind[1], null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } }
  function setup() {
    kind = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE];
    P = { grid: program(VS, GRID), sprite: program(SPRITE_V, SPRITE_F), down: program(VS, DOWN), up: program(VS, UP), last: program(VS, LAST) };
    none = gl.createVertexArray(); inst = gl.createVertexArray(); buf = gl.createBuffer();
    gl.bindVertexArray(inst); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    for (const [i, n, o] of [[0, 4, 0], [1, 3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(none); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texAtlas = texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); ink();
    texGrid = texture(gl.NEAREST, gl.NEAREST); scene = null; chain = []; W = H = 0;
  }
  // the glyphs themselves; called again when the hieroglyphs arrive after the rest
  function ink() { gl.bindTexture(gl.TEXTURE_2D, texAtlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, Gl.atlas()); gl.generateMipmap(gl.TEXTURE_2D) }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); const w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr));
    if (w === W && h === H) return;
    W = cv.width = w; H = cv.height = h; for (const x of [scene, ...chain]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f) }
    scene = target(W, H); chain = [1, 2, 3, 4, 5, 6].map(i => target(Math.max(2, W >> i), Math.max(2, H >> i)));
  }
  function pass(p, to, tex) {
    gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); const w = to ? to.w : W, h = to ? to.h : H; gl.viewport(0, 0, w, h); gl.uniform2f(p.u.res, w, h);
    Object.entries(tex).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i) });
  }
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  function finish(glow, solid) {
    chain.forEach((t, i) => { pass(P.down, t, { src: (i ? chain[i - 1] : scene).t }); tri() });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length - 1; i > 0; i--) { pass(P.up, chain[i - 1], { src: chain[i].t }); tri() } gl.disable(gl.BLEND);
    pass(P.last, null, { src: scene.t, blur: chain[0].t }); gl.uniform1f(P.last.u.glow, glow); gl.uniform1f(P.last.u.dpr, dpr); gl.uniform1f(P.last.u.solid, solid); tri();
  }
  // data: four numbers a cell (0 to 255 for the light and the white): glyph, light, white, the glyph it was
  function grid(cols, rows, size, data, mixing, glow) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texGrid); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, cols, rows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, data);
    pass(P.grid, scene, { grid: texGrid, atlas: texAtlas }); gl.uniform2f(P.grid.u.cells, cols, rows); gl.uniform2f(P.grid.u.cell, size * Gl.ASPECT * dpr, size * dpr); gl.uniform1f(P.grid.u.mixing, mixing); tri();
    finish(glow, 1);
  }
  // list: seven numbers a glyph: x, y, height (page pixels), glyph, light, white, starlight. solid: how much of the black behind is left
  function sprites(list, n, glow, solid) {
    pass(P.sprite, scene, { atlas: texAtlas }); gl.uniform2f(P.sprite.u.res, W / dpr, H / dpr); gl.uniform1f(P.sprite.u.aspect, Gl.ASPECT);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(inst); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.bindVertexArray(none);
    finish(glow, solid);
  }
  setup(); resize();
  cv.addEventListener('webglcontextlost', e => e.preventDefault());
  cv.addEventListener('webglcontextrestored', () => { setup(); resize(); if (opts && opts.restored) opts.restored() });
  return { resize, grid, sprites, ink, get lost() { return gl.isContextLost() } };
}
window.Rain = { view };
})();
