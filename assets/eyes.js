/* The System: a town seen in 3D, from where someone in it stands.
   Created by Ryan Yorke. Ryan Yorke is the author of The System, of its story, and of this code.

   The town view (town.html) lays a town out in metres and lives everyone's day in it. This draws that same town
   from inside it: its buildings, streets, gardens and lamps built as solid shapes, its sky (or the sea over it) lit
   by its sun, and its beings as the bodies their species' record gives them, each with their own markings. Nothing
   here decides anything: it only shows what the town view says is so.

   Eyes.create(canvas, { phone }) -> { town(T), render(view), pick(x, y), ... }. Positions here are x east, y up and
   z south, so a point (x, y) on the town's map is (x, height, -y) here. */
(function () {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const hash = (...a) => { let h = 2166136261; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } h ^= 124; h = Math.imul(h, 16777619) } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0 };
const h01 = (...a) => hash(...a) / 4294967296;
const lin = c => c.map(v => Math.pow(clamp(v, 0, 255) / 255, 2.2));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k), a[2] + b[2] * (k == null ? 1 : k)],
  len: a => Math.hypot(a[0], a[1], a[2]), nor: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
// ---------- matrices (column-major)
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o };
function look(e, t, up) { const z = V.nor(V.sub(e, t)), x = V.nor(V.cross(up, z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]) }
function persp(f, a, n, r) { const k = 1 / Math.tan(f / 2); return new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]) }
function ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]) }
// ---------- smooth noise over the ground, for hills
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }; return lerp(lerp(q(xi, yi), q(xi + 1, yi), u), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), u), v) }
const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1, y * 2.1) * .3 + vn(x * 4.3, y * 4.3) * .2;

// ============================================================ shaders
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uSVP; uniform vec3 uEye, uSun, uSunCol, uAmbT, uAmbB, uFogL, uFogH; uniform float uTime, uSea, uDen, uNight, uLit, uSh, uSurf;
uniform vec4 uPL[8]; uniform vec3 uPC[8]; uniform sampler2DShadow uShadow;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2; }
// sunlight gathered into moving lines by the waves above
float caus(vec2 p){ p*=.42; float t=uTime*.32,c=0.; vec2 q=p; mat2 m=mat2(.8,.6,-.6,.8);
  for(int i=0;i<3;i++){ q=m*q*1.35+vec2(sin(q.y*1.7+t*1.3+float(i)*2.),cos(q.x*1.6-t*1.1+float(i)*1.3))*.55; c+=pow(1.-abs(sin(q.x+t*.4)*cos(q.y-t*.3)),5.); }
  return c*.55; }
vec3 fogCol(vec3 d){ float up=smoothstep(-.35,.85,d.y); vec3 c=mix(uFogL,uFogH,up); float s=max(dot(d,uSun),0.); return c+uSunCol*(uSea>.5?pow(s,5.)*.1:pow(s,8.)*.12); }
`;
const LIGHT = `
float shadow(vec3 p, vec3 n){ if(uSh<.5) return 1.; vec4 q=uSVP*vec4(p+n*.09,1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.; float e=1./float(textureSize(uShadow,0).x),r=0.; s.z-=.0009;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) r+=texture(uShadow,vec3(s.xy+vec2(float(i),float(j))*e*1.2,s.z)); r/=9.; vec2 b=smoothstep(vec2(0.),vec2(.08),s.xy)*smoothstep(vec2(0.),vec2(.08),1.-s.xy); return mix(1.,r,b.x*b.y); }
vec3 light(vec3 alb, vec3 n, vec3 p, float gloss){
  float sh=shadow(p,n), nl=max(dot(n,uSun),0.); vec3 sun=uSunCol*nl*sh;
  if(uSea>.5) sun*=.5+1.05*caus(p.xz+uSun.xz/max(uSun.y,.3)*(-p.y));
  vec3 c=alb*(mix(uAmbB,uAmbT,n.y*.5+.5)+sun), v=normalize(uEye-p);
  c+=uSunCol*sh*gloss*pow(max(dot(n,normalize(v+uSun)),0.),40.);
  for(int i=0;i<8;i++){ vec3 l=uPL[i].xyz-p; float d2=dot(l,l),r=uPL[i].w; if(r>0.){ float a=max(0.,1.-d2/(r*r)); l=normalize(l); c+=uPC[i]*a*a/(1.+d2*.22)*(alb*(max(dot(n,l),0.)*.85+.15)+gloss*pow(max(dot(n,normalize(v+l)),0.),30.)); } }
  return c; }
vec3 fog(vec3 c, vec3 p){ vec3 d=p-uEye; float l=length(d); d/=max(l,1e-4); if(uSea>.5) c*=exp(-l*vec3(.021,.0055,.0035)); return mix(fogCol(d),c,exp(-pow(l*uDen,1.35))); }
`;
const SOLID_VS = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec4 aM; out vec3 vP,vN,vC; out vec4 vM;
void main(){ vec3 p=aP; if(aM.z>3.5&&aM.z<4.5){ float k=aM.w; p.x+=sin(uTime*.9+p.x*.4+p.z*.3)*.06*k*(uSea>.5?3.:1.); p.z+=cos(uTime*.7+p.z*.5)*.05*k*(uSea>.5?3.:1.); } vP=p; vN=aN; vC=aC; vM=aM; gl_Position=uVP*vec4(p,1.); }`;
// what a surface is made of: 0 plain · 1 a wall with windows · 2 a roof, laid in courses · 3 a wall without windows · 4 leaves · 5 something that gives light
const SOLID_FS = HEAD + LIGHT + `in vec3 vP,vN,vC; in vec4 vM; out vec4 o;
void main(){ vec3 n=normalize(vN),c=vC,e=vec3(0.); float m=vM.z,d=length(uEye-vP),gl=.02,near=1.-smoothstep(12.,60.,d);
  if(!gl_FrontFacing&&m<4.5) n=-n;
  if(m>.5&&m<1.5){ float cell=uSea>.5?2.6:2.3; vec2 g=vec2(vM.x/cell,vM.y/3.1),id=floor(g),f=fract(g)-.5; float sd=floor(vM.w*997.+.5),r=h21(id+sd),w;
    if(uSea>.5){ vec2 q=f*vec2(cell,3.1); float a=length(q*vec2(1.,.82)); w=1.-smoothstep(.62,.68,a); float rim=smoothstep(.62,.68,a)*(1.-smoothstep(.78,.84,a)); c=mix(c,c*1.45+.015,rim*.8); }
    else { vec2 q=abs(f*vec2(cell,3.1)); w=(1.-smoothstep(.52,.56,q.x))*(1.-smoothstep(.74,.78,q.y)); float fr=(1.-smoothstep(.62,.66,q.x))*(1.-smoothstep(.84,.88,q.y))-w; c=mix(c,c*1.35+.02,clamp(fr,0.,1.)*.8); if(w>.5&&(q.x<.03||abs(q.y-.1)<.03)) w=.25; }
    if(id.y<.5&&vM.y<.4) w=0.;
    float on=step(r,uLit*(.25+.75*uNight)*(uSea>.5?.85:.75)); vec3 warm=mix(vec3(1.,.62,.28),mix(vec3(.45,.95,.9),vec3(1.,.85,.6),h11(r*91.)),uSea>.5?.6:.25);
    vec3 vr=normalize(uEye-vP); vec2 par=f+vec2(dot(vr,normalize(cross(vec3(0.,1.,0.),n))),vr.y)*-.28; float inner=(.5+.6*smoothstep(-.5,.45,par.y))*(1.-.55*step(par.y,-.2))*(.8+.35*vn(par*6.+id*3.)); float some=step(.72,h11(r*57.)); inner*=1.-.62*some*smoothstep(.17,.12,length((par-vec2(.12*sin(uTime*.13+r*40.),-.06))*vec2(1.,.8))); vec3 v=normalize(uEye-vP); float fres=pow(1.-max(dot(n,v),0.),3.);
    vec3 glass=mix(vec3(.012,.02,.028),fogCol(reflect(-v,n))*.9,.12+.6*fres); float vary=.78+.44*fbm(vM.xy*.9+sd*.1); c*=mix(1.,vary*(.9+.2*vn(vM.xy*7.)),near);
    vec3 wall=light(c,n,vP,gl); vec3 win=light(vec3(.02),n,vP,.25)+glass+on*warm*inner*(.16+.62*uNight)*(.55+.8*h11(r*17.)); o=vec4(fog(mix(wall,win,w),vP),1.); return; }
  if(m>1.5&&m<2.5){ float row=fract(vM.y*2.2),k=floor(vM.y*2.2),col=fract(vM.x*1.6+mod(k,2.)*.5); c*=mix(1.,(.8+.25*row)*(.88+.24*h21(vec2(floor(vM.x*1.6+mod(k,2.)*.5),k)))*(1.-.25*step(.94,col)),near); }
  else if(m>2.5&&m<3.5){ c*=mix(1.,.86+.28*fbm(vM.xy*2.2+vM.w*13.),near); }
  else if(m>3.5&&m<4.5){ c*=.8+.4*vn(vP.xz*2.3+vP.y); n=normalize(n+.35*vec3(vn(vP.yz*4.)-.5,0.,vn(vP.xy*4.)-.5)); c*=1.+.35*max(0.,dot(normalize(vP-uEye),uSun)); }
  else if(m>5.5){ float q=length((vM.xy-vec2(0.,.35))*vec2(.95,.7)); e=vC*(.1+.62*uNight)*(1.15-.85*smoothstep(0.,1.,q)); c=vC*.04; }
  else if(m>4.5){ e=vC*(vM.w>0.?vM.w:1.)*(.12+uNight*1.5); c=vC*.4; }
  else c*=mix(1.,.9+.2*fbm(vP.xz*1.7+vP.y*1.3),near);
  o=vec4(fog(light(c,n,vP,gl)+e,vP),1.); }`;
const GROUND_VS = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; out vec3 vP,vN; void main(){ vP=aP; vN=aN; gl_Position=uVP*vec4(aP,1.); }`;
const GROUND_FS = HEAD + LIGHT + `in vec3 vP,vN; out vec4 o; uniform sampler2D uMap; uniform vec4 uBox; uniform vec3 uGround,uLeaf; uniform float uAge,uWet,uCold;
void main(){ vec3 n=normalize(vN); vec2 q=vP.xz; float d=length(uEye-vP),near=1.-smoothstep(6.,45.,d),f=fbm(q*.13),g=fbm(q*1.7),h=fbm(q*6.);
  vec3 c=uGround*(.72+.5*f)*(1.+near*(g-.5)*.5+near*(h-.5)*.35); c=mix(c,uLeaf*(.7+.5*g),smoothstep(.5,.72,fbm(q*.05+4.))*(uSea>.5?.35:.6));
  if(uSea>.5) c*=1.+near*.16*sin(q.y*3.1+sin(q.x*.7)*1.6+g*3.);   // (ripples in the sand)
  float gl=.02; vec2 uv=(q-uBox.xy)/uBox.zw; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 t=texture(uMap,uv); vec3 b=pow(t.rgb,vec3(2.2)); b*=.88+.24*g;
    if(uAge>1.5){ vec2 s=q*(uAge>2.5?.8:1.25); s.x+=mod(floor(s.y),2.)*.5; vec2 e=abs(fract(s)-.5); float jn=smoothstep(.44,.49,max(e.x,e.y)); b*=mix(1.,(1.-.32*jn)*(.9+.2*h21(floor(s))),near*t.a); }
    c=mix(c,b,t.a*smoothstep(.25,.75,t.a+(g-.5)*.3)); gl=mix(gl,.06,t.a); }
  if(uWet>.01){ float pud=smoothstep(.56,.66,fbm(q*.35+9.))*uWet; c*=1.-.35*uWet; gl+=.25*uWet+pud; n=normalize(mix(n,vec3(0.,1.,0.)+vec3(vn(q*9.+uTime*2.)-.5,0.,vn(q*9.-uTime*2.)-.5)*.05,pud)); if(pud>.02) c=mix(c,fogCol(reflect(normalize(vP-uEye),n))*.8,pud*.6); }
  c=mix(c,vec3(.75,.8,.88),uCold*smoothstep(.3,.6,f+g*.3)*step(uSea,.5));
  o=vec4(fog(light(c,n,vP,gl),vP),1.); }`;
const WATER_FS = HEAD + LIGHT + `in vec3 vP,vN; out vec4 o; void main(){ vec2 q=vP.xz; float t=uTime; vec2 w=vec2(vn(q*.6+t*.5)-.5+(vn(q*2.1-t*.8)-.5)*.5,vn(q*.6-t*.4+9.)-.5+(vn(q*2.3+t*.7)-.5)*.5); vec3 v=normalize(vP-uEye); float d=length(vP-uEye); vec3 n=normalize(vec3(w.x*.32/(1.+d*.02),1.,w.y*.32/(1.+d*.02)));
  float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.); vec3 r=reflect(v,n); r.y=abs(r.y); vec3 c=mix(vec3(.01,.055,.07)*(uAmbT*2.+uSunCol*.4),fogCol(r),f); c+=uSunCol*pow(max(dot(r,uSun),0.),220.)*3.; for(int i=0;i<8;i++){ vec3 l=normalize(uPL[i].xyz-vP); if(uPL[i].w>0.) c+=uPC[i]*pow(max(dot(r,l),0.),60.)*.25; } o=vec4(fog(c,vP),1.); }`;
// capsules and balls: the parts of a body, from a (radius ra) to b (radius rb)
const PART_VS = HEAD + `layout(location=0) in vec4 aV; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iC; out vec3 vP,vN,vC; out float vE;
void main(){ vec3 ax=iB.xyz-iA.xyz; float L=length(ax); vec3 w=L>1e-4?ax/L:vec3(0.,1.,0.),u=normalize(abs(w.y)<.95?cross(w,vec3(0.,1.,0.)):cross(w,vec3(1.,0.,0.))),v=cross(w,u); vec3 n=u*aV.x+v*aV.y+w*aV.z; float r=aV.w>.5?iB.w:iA.w; vec3 p=(aV.w>.5?iB.xyz:iA.xyz)+n*r; vP=p; vN=n; vC=iC.rgb; vE=iC.w; gl_Position=uVP*vec4(p,1.); }`;
const PART_FS = HEAD + LIGHT + `in vec3 vP,vN,vC; in float vE; out vec4 o; void main(){ vec3 n=normalize(vN),v=normalize(uEye-vP); float rim=pow(1.-max(dot(n,v),0.),3.); vec3 c=light(vC,n,vP,.05)+rim*(uAmbT*.5+uSunCol*.12)*.5+vC*vE; o=vec4(fog(c,vP),1.); }`;
// arms, fronds and ribbons: a tapering tube that sways, hanging or trailing or growing
const ARM_VS = HEAD + `layout(location=0) in vec3 aV; layout(location=1) in vec4 iA; layout(location=2) in vec4 iD; layout(location=3) in vec4 iC; layout(location=4) in vec4 iE; out vec3 vP,vN; out vec4 vC; out float vU;
vec3 at(float u){ float L=iA.w,ph=iD.w,am=iE.y; vec3 d=iD.xyz,s=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t=cross(d,s); float a=u*u*am*L; float T=uTime*iE.z; return iA.xyz+d*L*u+s*sin(T+ph+u*3.4)*a+t*cos(T*.83+ph*1.7+u*2.9)*a+vec3(0.,-iE.w*L*u*u,0.); }
void main(){ float u=aV.z; vec3 c=at(u),dc=normalize(at(u+.03)-at(u-.03)+1e-5),s=normalize(cross(dc,abs(dc.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t=cross(dc,s),n=s*aV.x+t*aV.y; float flat_=iE.w<-.5?.18:1.; vec3 p=c+(s*aV.x+t*aV.y*flat_)*iE.x*(1.-u*.86); vP=p; vN=n; vC=iC; vU=u; gl_Position=uVP*vec4(p,1.); }`;
const ARM_FS = HEAD + LIGHT + `in vec3 vP,vN; in vec4 vC; in float vU; out vec4 o; void main(){ vec3 n=normalize(vN),v=normalize(uEye-vP); float f=pow(1.-abs(dot(n,v)),2.); vec3 c=light(vC.rgb,n,vP,.05)+vC.rgb*max(0.,dot(-v,uSun))*uSunCol*.25; float a=vC.a; if(a<.99){ c+=vC.rgb*(.12+.5*f)*(uAmbT+.12); a=clamp(a*(.45+.9*f)*(1.-vU*.5),0.,1.); } o=vec4(fog(c,vP),a); }`;
// a bell, or a mantle: the body of the many-armed, clear or not, with the band of its people round it
const BELL_VS = HEAD + `layout(location=0) in vec2 aV; layout(location=1) in vec4 iA; layout(location=2) in vec4 iU; layout(location=3) in vec4 iC; layout(location=4) in vec4 iB; layout(location=5) in vec4 iG; out vec3 vP,vN; out vec4 vC,vB,vG; out vec2 vQ;
vec3 prof(float s,float a,float pu){ float th=s*2.35; float r=sin(min(th,1.9))*(s>.8?1.-(s-.8)*1.1:1.),y=cos(th); r*=1.+pu*smoothstep(.2,1.,s)*.16; y*=1.-pu*.09; return vec3(cos(a)*r,y,sin(a)*r); }
void main(){ float w=iA.w,h=iU.w,pu=sin(iG.w); vec3 q=prof(aV.x,aV.y,pu),qa=prof(aV.x+.01,aV.y,pu),qb=prof(aV.x,aV.y+.01,pu); vec3 y=normalize(iU.xyz),x=normalize(abs(y.y)<.95?cross(y,vec3(0.,1.,0.)):cross(y,vec3(1.,0.,0.))),z=cross(x,y); vec3 S=vec3(w,h,w); q*=S; qa*=S; qb*=S; vec3 n=normalize(cross(qb-q,qa-q)+1e-6); if(dot(n,q)<0.) n=-n; if(aV.x<.005) n=vec3(0.,1.,0.);
  vP=iA.xyz+x*q.x+y*q.y+z*q.z; vN=x*n.x+y*n.y+z*n.z; vC=iC; vB=iB; vG=iG; vQ=aV; gl_Position=uVP*vec4(vP,1.); }`;
const BELL_FS = HEAD + LIGHT + `in vec3 vP,vN; in vec4 vC,vB,vG; in vec2 vQ; out vec4 o;
void main(){ vec3 n=normalize(vN),v=normalize(uEye-vP); float f=pow(1.-abs(dot(n,v)),1.7),band=smoothstep(.70,.73,vQ.x)*(1.-smoothstep(.80,.83,vQ.x)); vec3 c=vC.rgb;
  float rib=.5+.5*cos(vQ.y*(8.+floor(vB.w*7.))); c*=.86+.28*rib*smoothstep(.15,.6,vQ.x); float sp=smoothstep(.62,.72,vn(vec2(vQ.y*2.2+vB.w*40.,vQ.x*7.+vB.w*17.))); c=mix(c,c*.55+vG.rgb*.12,sp*.6); c=mix(c,vB.rgb,band*.92);
  vec3 l=light(c,n,vP,.35); float a=vC.a;
  if(a<.99){ l*=mix(.62,1.,uNight); l+=c*(uAmbT*.35+.05)*(.3+f); l+=vG.rgb*(.05+.34*f)*(.3+.9*uNight); a=clamp((mix(.26,1.05,f)*.5*mix(1.25,1.,uNight)+band*.55+sp*.16)*vC.a*2.,0.,1.); }
  o=vec4(fog(l,vP),a); }`;
// lights and motes, always facing you
const GLOW_VS = HEAD + `layout(location=0) in vec2 aV; layout(location=1) in vec4 iA; layout(location=2) in vec4 iC; uniform vec3 uRt,uUp; out vec2 vQ; out vec4 vC; void main(){ vec3 p=iA.xyz+(uRt*aV.x+uUp*aV.y)*abs(iA.w); float l=length(iA.xyz-uEye); vec3 at=uSea>.5?exp(-l*vec3(.016,.0055,.004)):vec3(1.); vQ=aV; vC=vec4(iC.rgb*at*exp(-pow(l*uDen*.8,1.35)),iC.w); gl_Position=uVP*vec4(p,1.); }`;
const GLOW_FS = HEAD + `in vec2 vQ; in vec4 vC; out vec4 o; void main(){ float r=length(vQ); if(r>1.) discard; float g; if(vC.w<.5) g=pow(1.-r,2.6)+smoothstep(.16,.05,r)*1.4; else if(vC.w<1.5) g=smoothstep(1.,.2,r)*.8; else if(vC.w<2.5) g=smoothstep(.75,.9,r)*(1.-smoothstep(.9,1.,r))+smoothstep(.35,.1,length(vQ-vec2(-.35,.4)))*.7; else g=pow(1.-abs(vQ.x),4.)*(1.-abs(vQ.y)); o=vec4(vC.rgb*g,0.); }`;
const SKY_VS = `#version 300 es
precision highp float; layout(location=0) in vec2 aV; out vec2 vQ; void main(){ vQ=aV; gl_Position=vec4(aV,.99999,1.); }`;
const SKY_FS = HEAD + `in vec2 vQ; out vec4 o; uniform vec3 uRt,uUp,uFw; uniform vec2 uTan; uniform float uCloud;
void main(){ vec3 d=normalize(uFw+uRt*vQ.x*uTan.x+uUp*vQ.y*uTan.y),c=fogCol(d);
  if(uSea>.5){ if(d.y>.02){ float t=(uSurf-uEye.y)/d.y; vec2 p=uEye.xz+d.xz*t; float w=caus(p*.11)*.8+caus(p*.034+5.)*.7,see=exp(-t*uDen*.62),win=smoothstep(.55,.8,d.y); c+=(uSunCol*vec3(.7,1.,.95)*(.06+w*.5)+uAmbT*w*.8)*see*(.3+.45*win); vec3 sd=normalize(vec3(uSun.x*.66,uSun.y+.35,uSun.z*.66)); float s=max(dot(d,sd),0.); c+=uSunCol*(pow(s,14.)*.12+pow(s,60.)*.24+pow(s,420.)*2.2)*(.5+w*.7)*see*1.5; } }
  else { float s=max(dot(d,uSun),0.); if(d.y>-.02){ vec2 p=d.xz/(d.y+.12)*1.4+uTime*.006; float k=smoothstep(1.-uCloud,1.35-uCloud*.6,fbm(p*1.3)+.35*vn(p*5.)); vec3 cl=mix(uAmbT*1.5,uSunCol*.55+uAmbT*1.3,.4+.6*pow(s,2.)); c+=uSunCol*(smoothstep(.9994,.9997,s)*14.+pow(s,400.)*1.2)*(1.-k); 
      vec2 sg=d.xz/(abs(d.y)+.35)*90.,g=floor(sg); float st=step(.994,h21(g))*(.3+h21(g+3.))*smoothstep(.32,.05,length(fract(sg)-.5)); c+=vec3(.9,.95,1.)*st*uNight*(1.-k)*smoothstep(.02,.25,d.y)*.9; c=mix(c,cl,k*.85*smoothstep(0.,.18,d.y)); } }
  o=vec4(c,1.); }`;
const DEP_FS = `#version 300 es
precision highp float; void main(){}`;
// ---------- the eye itself: what it attends to is sharp and the rest softens; light blooms, and shafts fall through water
const DOWN_FS = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec2 u=vQ*.5+.5; o=(texture(uT,u)*4.+texture(uT,u+uPx*vec2(1,1))+texture(uT,u+uPx*vec2(-1,1))+texture(uT,u+uPx*vec2(1,-1))+texture(uT,u+uPx*vec2(-1,-1)))/8.; }`;
const UP_FS = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o; uniform sampler2D uT,uB; uniform vec2 uPx; void main(){ vec2 u=vQ*.5+.5; vec4 s=vec4(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uT,u+uPx*vec2(float(i),float(j)))*(i==0?2.:1.)*(j==0?2.:1.); o=mix(texture(uB,u),s/16.,.58); }`;
const RAYS_FS = HEAD + `in vec2 vQ; out vec4 o; uniform sampler2D uT,uZ; uniform vec3 uRt,uUp,uFw; uniform vec2 uTan,uNF; uniform float uSteps;
void main(){ vec2 u=vQ*.5+.5; vec4 c=texture(uT,u); float z=texture(uZ,u).r*2.-1.,D=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); vec3 d=uFw+uRt*vQ.x*uTan.x+uUp*vQ.y*uTan.y; float r=0.;
  if(uSea>.5){ float M=min(D,70.),j=h21(gl_FragCoord.xy); vec3 sd=normalize(uSun+vec3(0.,.35,0.)); for(float i=0.;i<uSteps;i++){ float t=M*(i+j)/uSteps; vec3 p=uEye+d*t; vec2 q=p.xz+sd.xz/sd.y*(uSurf-p.y); r+=pow(caus(q*.2),2.)*exp(-t*.03)*(.35+.65*smoothstep(0.,28.,p.y+6.)); } r*=M/70./uSteps*1.7; }
  o=vec4(c.rgb,r); }`;
const OUT_FS = HEAD + `in vec2 vQ; out vec4 o; uniform sampler2D uT,uZ,uB1,uB2,uRy; uniform vec2 uNF,uRes; uniform float uFocus,uLid,uSoft,uFade;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vQ*.5+.5; float z=texture(uZ,u).r*2.-1.,D=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x)); float coc=clamp(abs(1./uFocus-1./D)*uFocus*(D<uFocus?.5:.6)-.2,0.,.85)*uSoft; vec2 q=vQ*vec2(uRes.x/uRes.y,1.)*.72; coc=clamp(coc+dot(q,q)*.09*uSoft,0.,1.);
  vec3 s=texture(uT,u).rgb,b1=texture(uB1,u).rgb,b2=texture(uB2,u).rgb; vec3 c=mix(s,b1,smoothstep(.04,.6,coc)); c=mix(c,b2,smoothstep(.55,1.,coc)*.55); c+=(b2-.12)*step(.12,b2)*.22; c+=uSunCol*min(texture(uRy,u).a,.8)*.36;
  c=aces(c*(uSea>.5?1.2:.92)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.42); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uSea>.5?1.12:.76); float vg=1.-dot(vQ,vQ)*.17; c*=vg; c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.014;
  float lid=1.03-uLid*1.12+.22*(1.-vQ.x*vQ.x)*(1.-uLid); c*=uLid<.002?1.:1.-smoothstep(lid-.16,lid+.02,abs(vQ.y)); o=vec4(c*uFade,1.); }`;

// ============================================================ solid shapes, gathered into one mesh
class Mesh {
  constructor() { this.a = []; this.i = []; this.n = 0 }
  v(p, n, c, m) { this.a.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m[0], m[1], m[2], m[3]); return this.n++ }
  quad(a, b, c, d, col, m, uv) { const n = V.nor(V.cross(V.sub(b, a), V.sub(d, a))), q = uv || [[0, 0], [1, 0], [1, 1], [0, 1]], k = [a, b, c, d].map((p, i) => this.v(p, n, col, [q[i][0], q[i][1], m, uv ? uv.s || 0 : 0])); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]) }
  tri(a, b, c, col, m, uv) { const n = V.nor(V.cross(V.sub(b, a), V.sub(c, a))), q = uv || [[0, 0], [1, 0], [0, 1]], k = [a, b, c].map((p, i) => this.v(p, n, col, [q[i][0], q[i][1], m, 0])); this.i.push(...k) }
  // a box, its walls measured in metres so windows and stones keep their size
  box(x0, y0, z0, x1, y1, z1, col, m, s, top) {
    const w = x1 - x0, d = z1 - z0, h = y1 - y0, U = (a, b) => Object.assign([[0, 0], [a, 0], [a, b], [0, b]], { s }), t = top || col;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, m, U(w, h)); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, m, U(w, h));
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, m, U(d, h)); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, m, U(d, h));
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, m === 1 ? 3 : m, U(w, d));
  }
  // rings of points joined into a skin: rows[j] = { y, r(a) -> [x, z] }, smooth-shaded
  loft(rows, seg, col, m, s, wind) {
    const ang = [], ref = rows[Math.min(1, rows.length - 1)].at, n0 = seg * 6; { let l = [0], p = ref(0); for (let i = 1; i <= n0; i++) { const q = ref(i / n0 * TAU); l.push(l[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q } for (let i = 0, j = 0; i <= seg; i++) { const w = l[n0] * i / seg; while (j < n0 - 1 && l[j + 1] < w) j++; ang.push(l[n0] < 1e-3 ? i / seg * TAU : (j + clamp((w - l[j]) / Math.max(1e-6, l[j + 1] - l[j]), 0, 1)) / n0 * TAU) } }
    const P = rows.map(q => { const l = []; for (let i = 0; i <= seg; i++) { const a = ang[i], k = q.at(a); l.push([k[0], q.y, k[1]]) } return l }), base = this.n; let per = [0];
    const mid = P[Math.min(1, P.length - 1)]; for (let i = 1; i <= seg; i++) per.push(per[i - 1] + V.len(V.sub(mid[i], mid[i - 1])));
    const fit = m === 1 ? 2.6 : 1, tot = Math.max(fit, Math.round(per[seg] / fit) * fit); per = per.map(v => v / (per[seg] || 1) * tot);
    P.forEach((l, j) => l.forEach((p, i) => { const e = V.sub(P[j][i < seg ? i + 1 : 1], P[j][i > 0 ? i - 1 : seg - 1]), f = V.sub(P[Math.min(P.length - 1, j + 1)][i], P[Math.max(0, j - 1)][i]); let n = V.nor(V.cross(f, e)); if (!isFinite(n[0]) || V.len(e) < 1e-4) n = [0, 1, 0]; this.v(p, n, rows[j].col || col, [per[i], rows[j].v == null ? p[1] : rows[j].v, rows[j].m == null ? m : rows[j].m, s || 0]) }));
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; this.i.push(a, c, b, b, c, d) }
  }
  blob(c, r, col, m, w, k, seg) { const S = seg || 7, rows = []; for (let j = 0; j <= S; j++) { const t = j / S * Math.PI; rows.push({ y: c[1] - Math.cos(t) * r[1], at: a => { const q = Math.sin(t) * (1 + (k ? (h01(k, j, Math.round(a / TAU * S * 1.4) % Math.round(S * 1.4)) - .5) * .35 : 0)); return [c[0] + Math.cos(a) * r[0] * q, c[2] + Math.sin(a) * r[2] * q] } }) } this.loft(rows, Math.round(S * 1.4), col, m, w) }
  tube(a, b, ra, rb, col, m, seg) { const d = V.nor(V.sub(b, a)), u = V.nor(V.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), w = V.cross(d, u), n = seg || 7, base = this.n; for (const [c, r] of [[a, ra], [b, rb]]) for (let i = 0; i <= n; i++) { const t = i / n * TAU, q = V.add([u[0] * Math.cos(t), u[1] * Math.cos(t), u[2] * Math.cos(t)], w, Math.sin(t)); this.v(V.add(c, q, r), q, col, [i, 0, m, 1]) } for (let i = 0; i < n; i++) this.i.push(base + i, base + i + n + 1, base + i + 1, base + i + 1, base + i + n + 1, base + i + n + 2) }
}

// ---------- finding a way: a map of where there's room, and the shortest way over it round everything in between.
// It covers x from x0 to -x0 and y from y0 to -y0, in squares c metres wide
class Ways {
  constructor(x0, y0, c) { this.x0 = x0; this.y0 = y0; this.c = c; this.w = Math.round(-2 * x0 / c) + 1; this.h = Math.round(-2 * y0 / c) + 1; const n = this.w * this.h; this.g = new Uint8Array(n); this.cost = new Float64Array(n).fill(Infinity); this.from = new Int32Array(n) }
  block(b, m) { const { x0, y0, c, w, h, g } = this; for (let j = Math.max(0, Math.ceil((b.y0 - m - y0) / c)); j <= Math.min(h - 1, Math.floor((b.y1 + m - y0) / c)); j++) for (let i = Math.max(0, Math.ceil((b.x0 - m - x0) / c)); i <= Math.min(w - 1, Math.floor((b.x1 + m - x0) / c)); i++) g[j * w + i] = 1 }
  round(x, y, r) { const { x0, y0, c, w, h, g } = this; for (let j = Math.max(0, Math.ceil((y - r - y0) / c)); j <= Math.min(h - 1, Math.floor((y + r - y0) / c)); j++) for (let i = Math.max(0, Math.ceil((x - r - x0) / c)); i <= Math.min(w - 1, Math.floor((x + r - x0) / c)); i++) if (Math.hypot(i * c + x0 - x, j * c + y0 - y) <= r) g[j * w + i] = 1 }
  where(f) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) if (f(i * this.c + this.x0, j * this.c + this.y0)) this.g[j * this.w + i] = 1 }
  // anywhere shut in on every side counts as built on: what's left all joins up, so there is always a way
  settle() { const { w, h, g } = this, id = new Int32Array(g.length), Q = new Int32Array(g.length); let k = 0, best = 0, most = 0; for (let s = 0; s < g.length; s++) { if (g[s] || id[s]) continue; k++; let a = 0, b = 0; Q[b++] = s; id[s] = k; while (a < b) { const c = Q[a++], x = c % w; if (x && !g[c - 1] && !id[c - 1]) id[Q[b++] = c - 1] = k; if (x < w - 1 && !g[c + 1] && !id[c + 1]) id[Q[b++] = c + 1] = k; if (c >= w && !g[c - w] && !id[c - w]) id[Q[b++] = c - w] = k; if (c < w * (h - 1) && !g[c + w] && !id[c + w]) id[Q[b++] = c + w] = k } if (b > most) { most = b; best = k } } for (let s = 0; s < g.length; s++) if (id[s] !== best) g[s] = 1; return this }
  cell(x, y) { const i = Math.round((x - this.x0) / this.c), j = Math.round((y - this.y0) / this.c); return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i }
  free(x, y) { const c = this.cell(x, y); return c >= 0 && !this.g[c] }
  straight(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (this.c * .45)); for (let i = 1; i <= n; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true }
  near(x, y, far) { if (this.free(x, y)) return [x, y]; for (let r = this.c; r < (far || 14); r += this.c) { const n = Math.max(8, Math.ceil(r * 6)), o = h01(x, y, r) * TAU; for (let k = 0; k < n; k++) { const a = o + k / n * TAU, q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; if (this.free(...q)) return q } } return null }
  // the way from a to b, as the corners to turn at (or null, if there is none)
  way(a, b) { const s = this.seek(a, b); let r; while (!(r = s.next()).done); return r.value }
  // the same, a little at a time, so a long search can be spread over many frames (one at a time: they share the map)
  *seek(a, b) {
    const A = this.near(...a, 60), B = this.near(...b, 60); if (!A || !B) return null; const lead = this.free(...a) ? [] : [A]; if (this.straight(A, B)) return lead.concat([B]); const { w, g, cost, from, c: z } = this, s = this.cell(...A), e = this.cell(...B), ex = e % w, ey = (e / w) | 0, H = [], K = [], seen = [s]; cost[s] = 0; from[s] = -1;
    const put = (c, k) => { let i = H.length; H.push(c); K.push(k); while (i) { const q = (i - 1) >> 1; if (K[q] <= k) break; H[i] = H[q]; K[i] = K[q]; i = q } H[i] = c; K[i] = k }, take = () => { const r = H[0], c = H.pop(), k = K.pop(), n = H.length; if (n) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= n) break; if (q + 1 < n && K[q + 1] < K[q]) q++; if (K[q] >= k) break; H[i] = H[q]; K[i] = K[q]; i = q } H[i] = c; K[i] = k } return r };
    const est = c => { const dx = Math.abs(c % w - ex), dy = Math.abs(((c / w) | 0) - ey); return (Math.max(dx, dy) + .414 * Math.min(dx, dy)) * 1.3 }; put(s, est(s)); let ok = false, n0 = 0;
    while (H.length) { if (++n0 % 400 === 0) yield; const c = take(); if (c === e) { ok = true; break } const x = c % w; for (const [dx, dy, l] of STEPS) { if (x + dx < 0 || x + dx >= w) continue; const n = c + dx + dy * w; if (n < 0 || n >= g.length || g[n] || dx && dy && (g[c + dx] || g[c + dy * w])) continue; const k = cost[c] + l; if (k < cost[n]) { if (cost[n] === Infinity) seen.push(n); cost[n] = k; from[n] = c; put(n, k + est(n)) } } }
    const P = []; if (ok) for (let c = e; c >= 0; c = from[c]) P.push([c % w * z + this.x0, ((c / w) | 0) * z + this.y0]); for (const c of seen) cost[c] = Infinity; if (!ok) return null; P.reverse(); P[P.length - 1] = B;
    const out = lead; let i = 0, at = A; while (i < P.length - 1) { yield; let j = Math.min(P.length - 1, i + 120); while (j > i + 1 && !this.straight(at, P[j])) j--; out.push(at = P[j]); i = j } return out;
  }
}
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

window.Eyes = { Ways, V, h01, hash, clamp, lerp, smooth, lin, fbm, mul, look, persp, ortho, Mesh, HEAD, SOLID_VS, SOLID_FS, GROUND_VS, GROUND_FS, WATER_FS, PART_VS, PART_FS, ARM_VS, ARM_FS, BELL_VS, BELL_FS, GLOW_VS, GLOW_FS, SKY_VS, SKY_FS, DEP_FS, DOWN_FS, UP_FS, RAYS_FS, OUT_FS };
})();
