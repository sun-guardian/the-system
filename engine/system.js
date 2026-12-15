/* The System engine: the simulation shared by the page and the scheduled tick.
   Runs in a browser (as window.SystemEngine) or in Node (require). No DOM access. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SystemEngine=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
return function SystemEngine(hooks){
const noop=()=>{};
const HK=Object.assign({log:noop,mlog:noop,realms:noop,transit:noop,collapse:noop,gone:noop,curGone:noop,glitch:noop,nofaith:noop,fx:noop},hooks||{});
const W=3000,H=2000,CS=25,FW=W/CS,FH=H/CS,GC=150,GW=Math.ceil(W/GC),GH=Math.ceil(H/GC),MAXB=1300,TPS=60,EPOCH=1000,MAXGEN=5;
const rnd=Math.random,clamp=(v,a,b)=>v<a?a:v>b?b:v,gauss=()=>(rnd()+rnd()+rnd()-1.5)*1.15,pick=a=>a[rnd()*a.length|0];
const hd=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d};
const pk=(p,k)=>k===1?p:1-Math.pow(1-p,k);
const SY=['ka','ru','vel','os','mi','tha','en','dro','sa','lun','ir','ve','zo','ny','ar','ul','fe','im','ko','re','sil','an','qua','tor','li','ese'];
const word=n=>{let s='';for(let i=0;i<n;i++)s+=pick(SY);return s[0].toUpperCase()+s.slice(1)};
const ADJ=['Glass','Hollow','Bright','Salt','Lantern','Silent','Copper','Velvet','Sunken','Pale','Singing','Broken'];
const NOUN=['Fields','Reef','Basin','Shelf','Gardens','Deep','Narrows','Hollows','Terraces','Shoals'];
const CREEDS=['the Spiral','the Long Quiet','the Open Hand','the Ember Way','the Return','the Bright Count','the Hollow Song','the First Light','the Tide Law'];
const LV=[0,0,140,450,1100,2400],LVN=['','camp','village','town','city','great city'];
const ROLES=['','builder','gatherer','trader','warden'],ROLE={builder:'a builder',gatherer:'a gatherer',trader:'a trader',warden:'a warden'};
const TECH=[
  {id:'farm',k:200,name:'farming',msg:'learned to farm. Their towns now grow their own food'},
  {id:'road',k:550,name:'roads',msg:'learned to build roads between their towns'},
  {id:'wall',k:950,name:'walls',msg:'learned to raise walls'},
  {id:'med',k:1500,name:'medicine',msg:'learned medicine, and now live longer'},
  {id:'arch',k:2200,name:'archives',msg:'began keeping archives, so knowledge no longer dies with the old'},
  {id:'rift',k:3200,name:'riftcraft',msg:'learned riftcraft. They know how to walk between realms'},
  {id:'make',k:6000,name:'worldmaking',msg:'learned worldmaking. They can fold new realities into being'}
];
const TN=Object.fromEntries(TECH.map(t=>[t.id,t.name]));
const knows=(L,t)=>!!L&&!!L.tech&&L.tech.includes(t);
const RA=['Glass','Vesper','Hollow','Lumen','Ashen','Silver','Quiet','Shattered','Amber','Tidal','Endless','Folded','Woven','Drowned'];
const RN=['Expanse','Reach','Deep','Fold','Mire','Veil','Garden','Spiral','Sea','Maze','Bloom','Lattice','Shore','Vault'];
const QUIRKS={swift:'things move fast',gloomy:'everything sees poorly',fertile:'food grows back quickly',hungry:'life burns through energy',tidal:'the food drifts on slow tides',wild:'children rarely resemble their parents',still:'almost nobody hunts'};
const ANCHORS={
  shallows:{id:'shallows',kind:'anchor',name:'The Shallows',blurb:'Warm, rich water. Life comes easily here, and towns rise fast.',blobs:9,regrow:.006,start:5,quirks:[],tint:[176]},
  drift:{id:'drift',kind:'anchor',name:'The Drift',blurb:'Food rides slow currents. Whoever settles here has to keep up.',blobs:6,regrow:.0065,start:5,quirks:['tidal'],tint:[205]},
  ember:{id:'ember',kind:'anchor',name:'The Ember Reach',blurb:'A few bright oases in a starving dark. Every meal is contested.',blobs:4,regrow:.005,start:5,hostile:1,quirks:[],tint:[10]},
  core:{id:'core',kind:'anchor',name:'The Core',blurb:'A realm nobody seeded. Everything that lives here started on its own.',blobs:7,regrow:.0065,start:0,em:3,quirks:[],tint:[268]}
};
const S={emerge:.35,chaos:.35,fert:1,order:.4};
const god={faith:100,align:0};
const COST={spark:40,heal:15,smite:25,rain:.25},RAD={spark:20,rain:75,heal:90,smite:55};

const worlds={},M={t:0,nid:1,chron:[],order:[]},relics={},F={unlocked:false},input={wx:0,wy:0,steer:false,keys:new Set()};
let cur=null,AW=null,jump=null,lastYear=0;
const grid=Array.from({length:GW*GH},()=>[]);

/* ---------- colour ---------- */
function hsl(h,s,l){h=((h%360)+360)%360/360;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return[f(0)*255,f(8)*255,f(4)*255]}
function palette(h){const o=hsl(h,.45,.045);return{b:hsl(h,.5,.075),f:hsl(h,.5,.27),out:`rgb(${o.map(v=>v|0).join(',')})`}}
const col=(h,a=1)=>`hsla(${h|0},72%,68%,${a})`;

/* ---------- genes ---------- */
const rep=g=>80+g.sz*9;
const cost=g=>.035+.016*g.sp*g.sp+.011*g.sz+.00035*g.se+.02*(g.iq||0);
function randGenome(sp,h){return{h:h??rnd()*360,sp:.9+rnd()*1.1,se:60+rnd()*80,sz:2.8+rnd()*2.6,so:rnd(),ag:sp.hostile?.35+rnd()*.65:rnd()*.85,ge:rnd(),iq:rnd()*.6}}
function mutate(g,m){return{h:(g.h+gauss()*m*22+360)%360,sp:clamp(g.sp+gauss()*m*.25,.5,2.6),se:clamp(g.se+gauss()*m*18,30,170),sz:clamp(g.sz+gauss()*m*.6,2,7),so:clamp(g.so+gauss()*m*.15,0,1),ag:clamp(g.ag+gauss()*m*.15,0,1),ge:clamp(g.ge+gauss()*m*.15,0,1),iq:clamp((g.iq||0)+gauss()*m*.12,0,1)}}
const pickRole=g=>g.ag>.62?'warden':g.ge>.6&&g.sp>1.2?'trader':rnd()<.45?'builder':'gatherer';
function meanG(arr){const m={h:0,sp:0,se:0,sz:0,so:0,ag:0,ge:0,iq:0};let c=0,s=0;for(const b of arr){const g=b.g;m.sp+=g.sp;m.se+=g.se;m.sz+=g.sz;m.so+=g.so;m.ag+=g.ag;m.ge+=g.ge;m.iq+=g.iq||0;const a=g.h*Math.PI/180;c+=Math.cos(a);s+=Math.sin(a)}const n=arr.length||1;for(const k in m)m[k]/=n;m.h=(Math.atan2(s,c)*180/Math.PI+360)%360;return m}

/* ---------- helpers ---------- */
const cellIdx=(x,y)=>clamp(y/CS|0,0,FH-1)*FW+clamp(x/CS|0,0,FW-1);
const foodAt=(w,x,y)=>w.food[cellIdx(x,y)];
const year=w=>Math.floor(w.t/100)+1,myear=()=>Math.floor(M.t/100)+1;
const rname=w=>w.spec.name.replace(/^The /,'the ');
const live=()=>M.order.map(id=>worlds[id]).filter(w=>w&&!w.gone);
const genCount=()=>live().filter(w=>w.spec.kind!=='anchor').length;
const fmt=n=>Math.round(n).toLocaleString();
const cap1=s=>s[0].toUpperCase()+s.slice(1);
function log(w,t,you){w.chron.unshift({y:year(w),t,you:you?1:0});if(w.chron.length>150)w.chron.pop();HK.log(w,t,you)}
function mlog(t,you){M.chron.unshift({y:myear(),t,you:you?1:0});if(M.chron.length>150)M.chron.pop();if(AW)AW.m.push(t);HK.mlog(t,you)}
function quirkMods(sp){const q=sp.quirks||[];return{sense:q.includes('gloomy')?.65:1,speed:q.includes('swift')?1.3:1,cost:q.includes('hungry')?1.25:1,regrow:q.includes('fertile')?1.5:1,move:q.includes('tidal')?1:0,chaos:q.includes('wild')?.35:0,still:q.includes('still')?1:0}}
function newLine(w,g,origin,parent=0){const PL=parent&&w.lines[parent];const L={id:w.nid++,name:word(2+(rnd()<.4)),h:g.h,origin,parent,born:w.t,alive:0,peak:0,ann:origin==='founding',dead:false,place:'',k:PL?PL.k*.8:0,tech:PL?[...PL.tech]:[]};w.lines[L.id]=L;return L}
function mk(w,x,y,g,ln,gen,e){
  const L=w.lines[ln];
  const b={id:w.nid++,x:clamp(x,6,W-6),y:clamp(y,6,H-6),vx:0,vy:0,e,age:0,life:(1800+rnd()*1600)*(knows(L,'med')?1.3:1),g,ln,gen,kids:0,kills:0,set:0,role:'',cool:100+rnd()*100,name:word(2),cargo:0,trip:0,goal:0,dead:0,by:0,gone:'',mx:0,my:0,mv:0};
  if(L){L.alive++;if(L.alive>L.peak)L.peak=L.alive}
  return b;
}
function placeOf(w,x,y){let best=null,bd=1e9;for(const b of w.blobs){const d=Math.hypot(x-b.x,y-b.y)/b.r;if(d<bd){bd=d;best=b}}return best?'the '+best.name:'the open water'}
function calcFert(w){
  const f=w.fert;
  for(let cy=0;cy<FH;cy++)for(let cx=0;cx<FW;cx++){
    const x=(cx+.5)*CS,y=(cy+.5)*CS;let v=.035;
    for(const b of w.blobs){const dx=x-b.x,dy=y-b.y;v+=b.s*Math.exp(-(dx*dx+dy*dy)/(b.r*b.r))}
    f[cy*FW+cx]=v>1.1?1.1:v;
  }
}
function moveBlobs(w){for(const b of w.blobs){b.a+=(rnd()-.5)*.4;b.x+=Math.cos(b.a)*b.v*20;b.y+=Math.sin(b.a)*b.v*20;if(b.x<200||b.x>W-200){b.a=Math.PI-b.a;b.x=clamp(b.x,200,W-200)}if(b.y<200||b.y>H-200){b.a=-b.a;b.y=clamp(b.y,200,H-200)}}}
function calcBoost(w){
  const bo=w.boost;bo.fill(0);
  for(const s of w.sets){
    const fm=knows(w.lines[s.ln],'farm')?2:1,rr=Math.ceil(s.r/CS),cx=s.x/CS|0,cy=s.y/CS|0;
    for(let y=Math.max(0,cy-rr);y<=Math.min(FH-1,cy+rr);y++)for(let x=Math.max(0,cx-rr);x<=Math.min(FW-1,cx+rr);x++){
      const d=Math.hypot((x+.5)*CS-s.x,(y+.5)*CS-s.y);if(d<s.r)bo[y*FW+x]+=s.level*.3*fm*(1-d/s.r);
    }
  }
}

/* ---------- realms ---------- */
function genSpec(kind){
  let name,n=0;do{name='The '+pick(RA)+' '+pick(RN)}while(live().some(w=>w.spec.name===name)&&++n<40);
  const qs=Object.keys(QUIRKS),q=[],nq=kind==='pocket'?1+(rnd()<.5?1:0):rnd()<.6?1:0;
  while(q.length<nq){const k=pick(qs);if(!q.includes(k))q.push(k)}
  const life=kind==='pocket'?400+rnd()*800:3000+rnd()*9000;
  const blurb=(kind==='pocket'?'A pocket reality, young and unstable':'A dimension that unfolded on its own')+(q.length?'. Here '+q.map(k=>QUIRKS[k]).join(', and '):'')+'.';
  return{id:'r'+(M.nid++),kind,name,blurb,blobs:kind==='pocket'?2+(rnd()*4|0):4+(rnd()*6|0),regrow:.0045+rnd()*.0035,start:kind==='dimension'&&rnd()<.5?2:0,em:kind==='pocket'?2.5:1.6,hostile:rnd()<.25?1:0,quirks:q,tint:[rnd()*360|0],decay:1/life,born:M.t};
}
function makeWorld(spec,carry=[],cycle=1,blank=false){
  const w={id:spec.id,spec,qm:quirkMods(spec),pal:palette(spec.tint[0]),t:0,food:new Float32Array(FW*FH),fert:new Float32Array(FW*FH),boost:new Float32Array(FW*FH),blobs:[],beings:[],sets:[],routes:[],lines:{},chron:[],nid:1,relic:null,you:0,nl:0,keepers:[],flaws:[],spirits:[],crates:[],rifts:[],ruins:[],outbreak:0,cycle,deja:-1e9,stab:1,dying:0,owed:0};
  if(blank)return w;
  const used=new Set();
  for(let i=0;i<spec.blobs;i++){
    const r=150+rnd()*240;let name,n=0;do{name=pick(ADJ)+' '+pick(NOUN)}while(used.has(name)&&++n<50);used.add(name);
    w.blobs.push({x:r*.7+rnd()*(W-1.4*r),y:r*.7+rnd()*(H-1.4*r),r,s:.55+rnd()*.5,a:rnd()*6.28,v:w.qm.move?.35+rnd()*.35:0,name});
  }
  calcFert(w);w.food.set(w.fert);
  if(spec.kind==='anchor'){const rb=pick(w.blobs),ra=rnd()*6.28;w.relic={x:clamp(rb.x+Math.cos(ra)*rb.r*1.3,60,W-60),y:clamp(rb.y+Math.sin(ra)*rb.r*1.3,60,H-60),found:''}}
  const founders=carry.length?carry:Array.from({length:spec.start||0},(_,i)=>({name:'',g:randGenome(spec,(i/spec.start*360+rnd()*30)%360)}));
  if(founders.length){
    const names=[];
    founders.forEach((c,i)=>{
      const b=w.blobs[i%w.blobs.length],L=newLine(w,c.g,'founding');if(c.name)L.name=c.name;if(c.tech){L.tech=[...c.tech];L.k=c.k||0}names.push(L.name);
      for(let k=0;k<28;k++)w.beings.push(mk(w,b.x+gauss()*b.r*.45,b.y+gauss()*b.r*.45,mutate(c.g,.15),L.id,0,70));
    });
    const list=names.length>1?`${names.slice(0,-1).join(', ')} and ${names.at(-1)}`:names[0];
    if(carry.length)log(w,`Cycle ${cycle} of ${rname(w)} began. The ${list} ${names.length>1?'lines':'line'} carried over from the last cycle. Nobody else remembers it.`);
    else log(w,`${names.length} founding lines drift through ${rname(w)}: the ${list}.`);
  }else log(w,`Nothing lives in ${rname(w)} yet. Whatever appears here will start on its own.`);
  if(spec.kind!=='anchor')log(w,`${spec.name} came into being. ${spec.blurb}`);
  if(w.relic)log(w,`Old songs say a relic lies hidden somewhere in ${rname(w)}.`);
  return w;
}
function addRift(w,to,x,y,kind,sid,life){
  if(x==null){const b=pick(w.blobs),a=rnd()*6.283;x=b?b.x+Math.cos(a)*b.r*.9:W/2;y=b?b.y+Math.sin(a)*b.r*.9:H/2}
  const r={id:w.nid++,x:clamp(x,60,W-60),y:clamp(y,60,H-60),to,kind,sid:sid||0,life:life||(kind==='natural'?10000+rnd()*30000:1e12)};
  w.rifts.push(r);return r;
}
function nearestRift(w,b){let best=null,bd=1e12;for(const r of w.rifts){if(!worlds[r.to]||worlds[r.to].gone)continue;const d=(r.x-b.x)**2+(r.y-b.y)**2;if(d<bd){bd=d;best=r}}return best}
function birth(kind,host,x,y,maker){
  if(genCount()>=MAXGEN)return null;
  const spec=genSpec(kind);if(maker)spec.maker=maker.name;
  const w=makeWorld(spec);worlds[spec.id]=w;M.order.push(spec.id);
  host=host||pick(live().filter(o=>o!==w));
  if(host){const r=addRift(host,w.id,x,y,'natural',0,3e6);addRift(w,host.id,null,null,'natural',0,3e6);if(!maker)log(host,`A rift opened in ${placeOf(host,r.x,r.y)}. On the other side lies a new ${kind==='pocket'?'pocket reality':'dimension'}: ${spec.name}.`)}
  mlog(maker?`The ${maker.name} line folded a new reality into being: ${spec.name}.`:`A new ${kind==='pocket'?'pocket reality':'dimension'} bloomed into being: ${spec.name}.${spec.quirks.length?' Here '+spec.quirks.map(q=>QUIRKS[q]).join(', and ')+'.':''}`);
  if(AW)AW.born.push(spec.name);
  HK.realms();return w;
}
function collapse(w){
  const others=live().filter(o=>o!==w);let esc=0,lost=0;
  for(const b of [...w.beings]){
    if(b.dead||b.crossed)continue;const L=w.lines[b.ln];
    if((b.anom||knows(L,'rift'))&&others.length&&esc<80){const r=nearestRift(w,b);travel(w,b,r?r.to:pick(others).id,true);esc++}else lost++;
  }
  w.gone=1;w.dying=1;
  for(const o of others)o.rifts=o.rifts.filter(r=>r.to!==w.id);
  HK.collapse(w);
  const i=M.order.indexOf(w.id);if(i>=0)M.order.splice(i,1);delete worlds[w.id];HK.gone(w.id);
  mlog(`${w.spec.name} collapsed after ${fmt(w.t/100)} years. ${fmt(lost)} beings were lost${esc?`, and ${esc} who knew the way out escaped`:''}.`);
  if(AW)AW.gone.push(w.spec.name);
  if(cur===w)HK.curGone(w,others);
  HK.realms();
}
function multiYear(years){
  for(const w of live()){
    if(w.spec.kind!=='anchor'){
      w.stab-=w.spec.decay*years;
      if(!w.dying&&w.stab<.12){w.dying=1;log(w,`${cap1(rname(w))} is coming apart. Anyone who knows the way out is leaving.`);mlog(`${w.spec.name} began to collapse.`)}
      if(w.stab<=0){collapse(w);continue}
    }
    if(w.rifts.filter(r=>r.kind==='natural').length<2&&rnd()<pk(.008,years)){const opts=live().filter(o=>o!==w);if(opts.length){const to=pick(opts),r=addRift(w,to.id,null,null,'natural');log(w,`A rift opened in ${placeOf(w,r.x,r.y)}, leading to ${rname(to)}.`)}}
  }
  if(rnd()<pk(.0035,years))birth('pocket');
  if(rnd()<pk(.0007,years))birth('dimension');
}

/* ---------- life ---------- */
function near(x,y,rad,fn){
  const x0=Math.max(0,(x-rad)/GC|0),x1=Math.min(GW-1,(x+rad)/GC|0),y0=Math.max(0,(y-rad)/GC|0),y1=Math.min(GH-1,(y+rad)/GC|0),r2=rad*rad;
  for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++)for(const n of grid[gy*GW+gx]){const dx=n.x-x,dy=n.y-y;if(dx*dx+dy*dy<=r2)fn(n,dx,dy)}
}
function buildGrid(w){for(const c of grid)c.length=0;if(w)for(const b of w.beings)grid[clamp(b.y/GC|0,0,GH-1)*GW+clamp(b.x/GC|0,0,GW-1)].push(b)}
function bounds(b){if(b.x<4){b.x=4;b.vx=-b.vx}else if(b.x>W-4){b.x=W-4;b.vx=-b.vx}if(b.y<4){b.y=4;b.vy=-b.vy}else if(b.y>H-4){b.y=H-4;b.vy=-b.vy}}
const corrupt=n=>{n.cor=1;n.set=0;n.role='';n.goal=0;n.cargo=0};
function act(w,b,sm){
  if(b.dead)return;
  if(b.held){b.x=clamp(input.wx,4,W-4);b.y=clamp(input.wy,4,H-4);b.vx=b.vy=0;return}
  if(b.fly>0){b.x+=b.vx;b.y+=b.vy;b.vx*=.94;b.vy*=.94;bounds(b);if(--b.fly===0){b.e-=b.land;if(b.e<=0)b.dead='thrown'}return}
  const g=b.g,rp=rep(g),qm=w.qm,se=g.se*qm.sense,L=w.lines[b.ln];b.age++;b.cool--;
  if(b.cor){
    let t=null,td=1e12,ax=(rnd()-.5)*.8,ay=(rnd()-.5)*.8;
    near(b.x,b.y,se*1.2,(n,dx,dy)=>{if(n===b||n.dead||n.cor||n.held)return;const d=dx*dx+dy*dy;if(d<td){td=d;t=n}});
    if(t){const d=Math.sqrt(td)||1;ax+=(t.x-b.x)/d*2;ay+=(t.y-b.y)/d*2;if(d<(g.sz+t.g.sz)*1.3+2){if(rnd()<.3)corrupt(t);else{t.e-=4;if(t.e<=0&&!t.dead)t.dead='consumed'}}}
    const sp=g.sp*1.15*qm.speed;b.vx=b.vx*.85+ax*.15*sp;b.vy=b.vy*.85+ay*.15*sp;
    const v=Math.hypot(b.vx,b.vy);if(v>sp){b.vx*=sp/v;b.vy*=sp/v}
    b.x+=b.vx;b.y+=b.vy;bounds(b);b.e-=cost(g)*1.8*qm.cost;return;
  }
  const hunger=clamp(1-b.e/rp,0,1);
  let ax=0,ay=0,boost=1;
  const sr=se*.45,here=foodAt(w,b.x,b.y);let bv=here,fx=0,fy=0,bx=b.x,by=b.y;
  for(let k=0;k<6;k++){const a=k*1.0472+(b.id&7),x=b.x+Math.cos(a)*sr,y=b.y+Math.sin(a)*sr,v=foodAt(w,x,y);if(v>bv+.01){bv=v;fx=Math.cos(a);fy=Math.sin(a);bx=x;by=y}}
  if(bv>b.mv){b.mx=bx;b.my=by;b.mv=bv}else b.mv*=.9995;
  const fk=.3+hunger*1.7;ax+=fx*fk;ay+=fy*fk;
  if(!fx&&!fy&&hunger>.3&&b.mv>here+.15){const dx=b.mx-b.x,dy=b.my-b.y,d=Math.hypot(dx,dy)||1,k=hunger*(.5+(g.iq||0)*1.5);ax+=dx/d*k;ay+=dy/d*k;if(d<20)b.mv=here}
  if(b.dt>0){b.dt--;const dx=b.x-b.dx,dy=b.y-b.dy,d=Math.hypot(dx,dy)||1;if(d<140){const k=(g.iq||0)*1.6*(1-d/140);ax+=dx/d*k;ay+=dy/d*k}}
  let cx=0,cy=0,avx=0,avy=0,kn=0,prey=null,pd=1e9;
  const hunt=!qm.still&&g.ag>.5&&(hunger>.3||b.role==='warden'||b.goal==='raid');
  near(b.x,b.y,se,(n,dx,dy)=>{
    if(n===b||n.dead||n.held)return;
    const d=Math.sqrt(dx*dx+dy*dy)||.01;
    if(d<(g.sz+n.g.sz)*1.6){ax-=dx/d*1.5;ay-=dy/d*1.5}
    if(n.cor){if(g.ag>.6||b.role==='warden'){if(d<pd){prey=n;pd=d}}else{const k=2*(1-d/se);ax-=dx/d*k;ay-=dy/d*k;boost=1.2}return}
    if(hd(g.h,n.g.h)<26){cx+=n.x;cy+=n.y;avx+=n.vx;avy+=n.vy;kn++;if(n.mv>b.mv*1.25&&rnd()<(g.iq||0)*.04){b.mx=n.mx;b.my=n.my;b.mv=n.mv*.95}return}
    if(n.g.ag>.55&&n.g.sz>g.sz*.75&&g.ag<.6){const k=(1-g.ag)*1.8*(1-d/se);ax-=dx/d*k;ay-=dy/d*k;boost=1.2}
    if(hunt&&n.g.sz<g.sz*1.25&&d<pd){prey=n;pd=d}
  });
  if(kn){ax+=(cx/kn-b.x)/se*g.so*1.5;ay+=(cy/kn-b.y)/se*g.so*1.5;ax+=(avx/kn-b.vx)*g.so*.3;ay+=(avy/kn-b.vy)*g.so*.3}
  if(prey){
    const k=g.ag*2.2;ax+=(prey.x-b.x)/pd*k;ay+=(prey.y-b.y)/pd*k;boost=1.25;
    if(pd<(g.sz+prey.g.sz)*1.3+2){const t=Math.min(prey.e,5+g.ag*12);prey.e-=t;b.e+=t*.7;prey.dt=600;prey.dx=b.x;prey.dy=b.y;if(prey.e<=0&&!prey.dead){prey.dead='killed';prey.by=b.ln;b.kills++}}
  }
  for(const k of w.keepers){const dx=k.x-b.x,dy=k.y-b.y,d2=dx*dx+dy*dy,R2=b.anom?170:70;if(d2<R2*R2){const d=Math.sqrt(d2)||1,q=(b.anom?2.6:1.2)*(1-d/R2);ax-=dx/d*q;ay-=dy/d*q;boost=b.anom?1.3:1.15}}
  if(b.anom&&!b.awake&&b.age>2500){b.awake=1;log(w,`${b.name} woke up. It can see the edges of ${rname(w)} now.`)}
  if(b.goal==='rift'){
    const r=w.rifts.find(x=>x.id===b.rift);
    if(!r||!worlds[r.to]){b.goal=0}else{const dx=r.x-b.x,dy=r.y-b.y,d=Math.hypot(dx,dy)||1;ax+=dx/d*2.4;ay+=dy/d*2.4;if(d<14)b.cross=r.to}
  }else if(b.awake){
    const r=nearestRift(w,b);
    if(r){b.goal='rift';b.rift=r.id}
    else{const dX=Math.min(b.x,W-b.x),dY=Math.min(b.y,H-b.y);if(dX<dY)ax+=(b.x<W/2?-1:1)*2.2;else ay+=(b.y<H/2?-1:1)*2.2;if(dX<10||dY<10){const o=live().filter(x=>x!==w);if(o.length)b.cross=pick(o).id}}
  }else if((w.dying&&(b.anom||knows(L,'rift'))&&rnd()<.01)||(knows(L,'rift')&&(g.iq||0)>.7&&!b.set&&rnd()<.000005)){const r=nearestRift(w,b);if(r){b.goal='rift';b.rift=r.id}}
  const s=b.set&&sm.get(b.set);
  if(b.set&&!s){b.set=0;b.role='';if(b.goal!=='rift')b.goal=0;b.cargo=0}
  const mine=w.you===b.id&&(input.steer||input.keys.size);
  if(s&&!mine&&!b.awake&&b.goal!=='rift'){
    const d=Math.hypot(s.x-b.x,s.y-b.y);let to=null,k=1.6;
    if(b.goal==='raid'){const e=sm.get(s.enemy);if(!e)b.goal=0;else{to=e;if(Math.hypot(e.x-b.x,e.y-b.y)<e.r*.35){const t=Math.min(knows(w.lines[e.ln],'wall')?12:25,e.store);e.store-=t;e.raided=(e.raided||0)+t;b.cargo+=t;b.goal='home'}}}
    else if(b.goal==='trade'){const p=sm.get(b.trip);if(!p){b.goal='home'}else{to=p;if(Math.hypot(p.x-b.x,p.y-b.y)<p.r*.3){p.store+=b.cargo*1.25;s.store+=b.cargo*.25;b.cargo=0;b.goal='home'}}}
    else if(b.goal==='home'){to=s;if(d<s.r*.3){s.store+=b.cargo;b.cargo=0;b.goal=0}}
    else if(b.e<rp*.25&&s.store>15){to=s;if(d<s.r*.3){const t=Math.min(30,s.store);s.store-=t;b.e+=t}}
    else if(b.role==='builder'&&b.e>rp*.9){to=s;if(d<s.r*.3){const give=b.e-rp*.55;s.store+=give;b.e-=give}}
    else if(b.role==='trader'&&s.routes.length&&s.store>20&&b.e>rp*.6){to=s;if(d<s.r*.3&&rnd()<.02){b.trip=pick(s.routes);b.cargo=Math.min(25,s.store*.15);s.store-=b.cargo;b.goal='trade'}}
    else if(s.enemy&&(b.role==='warden'||g.ag>.6)&&b.e>rp*.5&&rnd()<.004){b.goal='raid'}
    else if(b.role==='warden'){if(d>s.r*.6){to=s;k=.9}}
    else if(d>s.r*1.2){to=s;k=.6}
    if(to){const dx=to.x-b.x,dy=to.y-b.y,dd=Math.hypot(dx,dy)||1;ax+=dx/dd*k;ay+=dy/dd*k}
  }
  if(w.you===b.id){
    let kx=0,ky=0;
    if(input.keys.has('arrowleft')||input.keys.has('a'))kx--;if(input.keys.has('arrowright')||input.keys.has('d'))kx++;
    if(input.keys.has('arrowup')||input.keys.has('w'))ky--;if(input.keys.has('arrowdown')||input.keys.has('s'))ky++;
    if(kx||ky){const m=Math.hypot(kx,ky);ax=kx/m*3;ay=ky/m*3}
    else if(input.steer){const dx=input.wx-b.x,dy=input.wy-b.y,d=Math.hypot(dx,dy);if(d>3){ax=dx/d*3;ay=dy/d*3}else{ax=0;ay=0}}
  }
  ax+=(rnd()-.5)*.5;ay+=(rnd()-.5)*.5;
  const sp=g.sp*boost*qm.speed*(b.goal&&knows(L,'road')?1.3:1);
  b.vx=b.vx*.85+ax*.15*sp;b.vy=b.vy*.85+ay*.15*sp;
  const v=Math.hypot(b.vx,b.vy);if(v>sp){b.vx*=sp/v;b.vy*=sp/v}
  b.x+=b.vx;b.y+=b.vy;
  for(const f of w.flaws){const dx=b.x-f.x,dy=b.y-f.y;if(dx*dx+dy*dy<f.r*f.r){b.x+=gauss()*2.5;b.y+=gauss()*2.5;if(rnd()<.004){const a=rnd()*6.283,r=rnd()*f.r;b.x=f.x+Math.cos(a)*r;b.y=f.y+Math.sin(a)*r}}}
  bounds(b);
  const ci=cellIdx(b.x,b.y),f=w.food,t=Math.min(f[ci],.012+g.sz*.004);f[ci]-=t;b.e+=t*14;
  if(b.e>rp*1.5)b.e=rp*1.5;
  b.e-=cost(g)*qm.cost*(boost>1?1.3:1)*(b.anom?.6:1);
}
function die(w,b){
  const L=w.lines[b.ln];if(L)L.alive--;
  const ci=cellIdx(b.x,b.y);w.food[ci]=Math.min(1.6,w.food[ci]+.15+Math.max(0,b.e)/120);
  const killer=w.lines[b.by]?.name||'a vanished';
  const C={killed:`killed by the ${killer} line`,deleted:'deleted by the Keepers',smitten:'struck down by your hand',thrown:'thrown to its death by your hand',consumed:'consumed by the corruption'};
  b.gone=C[b.dead]||(b.cor?'burned out by the corruption':b.e<=0?'starved':'died of old age');b.dead=b.dead||1;
  b.held=false;
  if(!b.cor&&w.spirits.length<300)w.spirits.push({x:b.x,y:b.y,vx:(rnd()-.5)*.4,vy:(rnd()-.5)*.4,t:0});
  if(b.dead==='thrown')log(w,`You hurled ${b.name} to its death.`,1);
  if(w.you===b.id){w.you=0;input.steer=false;log(w,`${b.name}, the being you were riding, ${C[b.dead]?'was '+b.gone:b.gone}. You're out.`,1)}
  if(L&&L.alive<=0&&L.ann&&!L.dead){L.dead=true;log(w,`The ${L.name} line died out after ${fmt(Math.max(1,(w.t-L.born)/100))} years.`);if(AW)AW.ext++}
}
function travel(w,b,dest,quiet){
  const w2=worlds[dest],L=w.lines[b.ln];
  if(L){L.alive--;if(L.alive<=0&&L.ann&&!L.dead){L.dead=true;if(!quiet)log(w,`The last of the ${L.name} line left ${rname(w)}.`)}}
  b.crossed=1;b.gone=w2?`crossed into ${rname(w2)}`:'lost between realms';
  b.held=false;
  if(!w2||w2.gone)return null;
  let L2=Object.values(w2.lines).find(x=>L&&x.src===L.name&&x.alive>0),isNew=!L2;
  if(!L2){L2=newLine(w2,b.g,'stranger');if(L){L2.name=L.name;L2.k=L.k*.8;L2.tech=[...L.tech]}L2.ann=true;L2.src=L?L.name:''}
  const back=w2.rifts.find(r=>r.to===w.id),bl=pick(w2.blobs);
  const x=back?back.x+gauss()*24:bl?bl.x+gauss()*bl.r*.5:W/2,y=back?back.y+gauss()*24:bl?bl.y+gauss()*bl.r*.5:H/2;
  const nb=mk(w2,x,y,b.g,L2.id,b.gen,Math.max(40,b.e));
  Object.assign(nb,{name:b.name,anom:b.anom||0,life:b.life,age:b.age,kids:b.kids,kills:b.kills,grp:b.grp||0});
  w2.beings.push(nb);
  HK.transit(w.id,w2.id,w.you===b.id?'you':b.grp?'col':b.anom?'anom':quiet?'esc':'mig');
  if(!quiet){
    if(b.grp){w.grpSeen=w.grpSeen||{};if(!w.grpSeen[b.grp]){w.grpSeen[b.grp]=1;log(w2,`Colonists of the ${L2.name} line arrived from ${rname(w)}.`);if(isNew)mlog(`Colonists of the ${L2.name} line crossed from ${rname(w)} into ${rname(w2)}.`)}}
    else if(b.anom||w.you===b.id){log(w,`${b.name} walked out of ${rname(w)} into ${rname(w2)}.`);log(w2,`A stranger named ${b.name} arrived from ${rname(w)}.`);mlog(`${b.name} crossed from ${rname(w)} into ${rname(w2)}.`)}
  }
  if(w.you===b.id){w.you=0;input.steer=false;jump={id:w2.id,bid:nb.id}}
  return nb;
}
function spark(w,x,y,creator){
  if(x==null){let best=-1,bi=0;for(let k=0;k<14;k++){const i=rnd()*w.food.length|0;if(w.food[i]>best){best=w.food[i];bi=i}}if(best<.4)return;x=(bi%FW+.5)*CS;y=((bi/FW|0)+.5)*CS}
  if(w.beings.length>MAXB-8)return;
  const g=randGenome(w.spec),L=newLine(w,g,creator?'creator':'spark');L.place=placeOf(w,x,y);
  for(let k=0;k<(creator?7:4);k++)w.beings.push(mk(w,x+gauss()*10,y+gauss()*10,mutate(g,.1),L.id,0,75));
  if(creator)log(w,`You sparked a new line of life in ${L.place}: the ${L.name}.`,1);
}
function relicFound(w,f){
  const r=w.relic;r.found=f.name;relics[w.id]=1;f.e=rep(f.g)*1.5;
  const L=w.lines[f.ln],s=f.set&&w.sets.find(x=>x.id===f.set);if(s)s.store+=400;
  const rich=s?`, and ${s.name} grew rich`:'';
  if(w.you===f.id)log(w,`You found the relic of ${rname(w)}${rich}.`,1);
  else log(w,`${f.name} of the ${L?L.name:'lost'} line stumbled on the relic of ${rname(w)}${rich}.`);
  if(w.id==='core')log(w,'The relic of the Core hums, and nothing else happens. Yet.');
  if(!F.unlocked&&['shallows','drift','ember'].every(k=>relics[k])){
    F.unlocked=true;const c=makeWorld(ANCHORS.core);worlds.core=c;M.order.splice(3,0,'core');
    mlog('Somewhere a door opened. A fourth realm, the Core, has appeared.');
  }
  HK.realms();
}
function relicCheck(w){const r=w.relic;if(!r||r.found||w.t%10)return;let f=null;near(r.x,r.y,26,n=>{if(!f&&!n.dead&&!n.gone)f=n});if(f)relicFound(w,f)}
function spawnKeeper(tg){const e=rnd()*4|0,p=rnd();return{x:e===0?0:e===1?W:p*W,y:e===2?0:e===3?H:p*H,vx:0,vy:0,tg,life:120,age:0}}
function keepersStep(w){
  const n=Math.round(S.order*5);
  if(n>0&&w.t%30===0){
    for(const a of w.beings)if(a.anom&&!a.hunted&&a.age>150&&!a.dead){a.hunted=1;log(w,`The system noticed ${a.name}. Keepers are coming.`);for(let i=0;i<n;i++)w.keepers.push(spawnKeeper({t:'b',id:a.id}))}
    for(const f of w.flaws)if(!f.hunted&&f.r>40){f.hunted=1;log(w,`Keepers were sent to seal the flaw in ${placeOf(w,f.x,f.y)}.`);for(let i=0;i<Math.max(1,n>>1);i++)w.keepers.push(spawnKeeper({t:'f',id:f.id}))}
  }
  const sp=2.2+S.order*2.2,cor=w.keepers.some(k=>k.tg.t==='c')?w.beings.filter(b=>b.cor):[];
  for(let i=w.keepers.length-1;i>=0;i--){
    const k=w.keepers[i];let T=null;
    if(k.tg.t==='c'){let bd=1e12;for(const c of cor){if(c.dead)continue;const d=(c.x-k.x)**2+(c.y-k.y)**2;if(d<bd){bd=d;T=c}}}
    else T=k.tg.t==='b'?w.beings.find(b=>b.id===k.tg.id&&!b.dead&&!b.cross):w.flaws.find(f=>f.id===k.tg.id);
    if(!T){k.x+=k.vx;k.y+=k.vy;k.vx*=.97;k.vy*=.97;if(--k.life<=0)w.keepers.splice(i,1);continue}
    if(++k.age>1800){w.keepers.splice(i,1);if(k.tg.t==='b'&&!T.escaped){T.escaped=1;log(w,`The Keepers lost track of ${T.name}.`)}continue}
    const dx=T.x-k.x,dy=T.y-k.y,d=Math.hypot(dx,dy)||1;
    k.vx=k.vx*.8+dx/d*sp*.2;k.vy=k.vy*.8+dy/d*sp*.2;k.x+=k.vx;k.y+=k.vy;
    if(k.tg.t==='c'){if(d<T.g.sz+6)T.dead='deleted'}
    else if(k.tg.t==='b'){if(d<T.g.sz+6){T.dead='deleted';log(w,`The Keepers deleted ${T.name}.`);if(w===cur)HK.glitch(12)}}
    else if(d<T.r){T.r-=.3;if(T.r<8){w.flaws=w.flaws.filter(f=>f!==T);log(w,`Keepers sealed the flaw in ${placeOf(w,T.x,T.y)}.`)}}
  }
}
function flawsStep(w){
  if(w.flaws.length<2&&w.blobs.length&&rnd()<.00025*(.3+S.chaos)){
    const b=pick(w.blobs),f={id:w.nid++,x:clamp(b.x+gauss()*b.r,80,W-80),y:clamp(b.y+gauss()*b.r,80,H-80),r:30,hunted:0,age:0};
    w.flaws.push(f);log(w,`A flaw opened in ${placeOf(w,f.x,f.y)}. Things there stopped obeying the laws.`);
  }
  for(const f of [...w.flaws]){
    if(f.r<170)f.r+=.02*(1.2-S.order);
    if(f.r>=150&&rnd()<.0004){w.flaws=w.flaws.filter(x=>x!==f);const nw=birth('pocket',w,f.x,f.y);if(nw)log(w,`The flaw in ${placeOf(w,f.x,f.y)} tore open into a new pocket reality: ${nw.spec.name}.`);continue}
    if(w.t%10)continue;
    const rr=Math.ceil(f.r/CS),cx=f.x/CS|0,cy=f.y/CS|0;
    for(let y=Math.max(0,cy-rr);y<=Math.min(FH-1,cy+rr);y++)for(let x=Math.max(0,cx-rr);x<=Math.min(FW-1,cx+rr);x++){if(Math.hypot((x+.5)*CS-f.x,(y+.5)*CS-f.y)<f.r){const i=y*FW+x;if(w.food[i]<1.2)w.food[i]=1.2}}
  }
}
function corruptStep(w){
  if(w.t%60)return;
  for(const f of w.flaws){
    f.age=(f.age||0)+60;if(f.age<1500)continue;
    let hit=null;near(f.x,f.y,f.r,n=>{if(!hit&&!n.cor&&!n.dead&&!n.held)hit=n});
    if(hit&&rnd()<.5){corrupt(hit);w.outbreak=1;if(!f.leaked){f.leaked=1;log(w,`Corruption leaked out of the flaw in ${placeOf(w,f.x,f.y)}.`)}}
  }
  const cor=w.beings.filter(b=>b.cor&&!b.dead);
  if(!cor.length){if(w.outbreak){w.outbreak=0;log(w,'The corruption burned itself out.');for(const s of w.sets)s.corHit=0}return}
  w.outbreak=1;
  for(const s of w.sets)if(!s.corHit&&s.cit&&cor.some(b=>(b.x-s.x)**2+(b.y-s.y)**2<s.r*s.r)){s.corHit=1;log(w,`The corruption reached ${s.name}.`)}
  const n=Math.round(S.order*3);for(let i=w.keepers.filter(k=>k.tg.t==='c').length;i<n;i++)w.keepers.push(spawnKeeper({t:'c'}));
}
function spiritsStep(w){
  const wells=w.sets.filter(s=>s.level>=3);
  for(let i=w.spirits.length-1;i>=0;i--){
    const p=w.spirits[i];p.t++;
    let tg=null,td=220*220;for(const s of wells){const d=(s.x-p.x)**2+(s.y-p.y)**2;if(d<td){td=d;tg=s}}
    if(tg){const d=Math.sqrt(td)||1;p.vx=p.vx*.95+(tg.x-p.x)/d*.08;p.vy=p.vy*.95+(tg.y-p.y)/d*.08;if(d<12){w.spirits.splice(i,1);tg.souls=(tg.souls||0)+1;if(tg.souls>=2){tg.souls-=2;reborn(w,tg)}continue}}
    else{p.vx=(p.vx+(rnd()-.5)*.05)*.98;p.vy=(p.vy+(rnd()-.5)*.05)*.98}
    p.x+=p.vx;p.y+=p.vy;if(p.t>700)w.spirits.splice(i,1);
  }
}
function reborn(w,s){
  if(w.beings.length>=MAXB)return;
  const m=w.beings.find(b=>b.set===s.id&&!b.cor&&!b.dead);if(!m||!w.lines[s.ln])return;
  const c=mk(w,s.x+gauss()*8,s.y+gauss()*8,mutate(m.g,S.chaos),s.ln,m.gen+1,70);c.set=s.id;c.role=pickRole(c.g);w.beings.push(c);
  s.reborn=(s.reborn||0)+1;if(s.reborn===50||s.reborn===200||s.reborn===500)log(w,`The spirit well at ${s.name} has brought back ${s.reborn} souls.`);
}
function cratesStep(w){
  if(w.crates.length<2&&w.blobs.length&&rnd()<.0005){const b=pick(w.blobs),c={x:clamp(b.x+gauss()*b.r*.6,40,W-40),y:clamp(b.y+gauss()*b.r*.6,40,H-40),t:0};w.crates.push(c);log(w,`Something fell from above into ${placeOf(w,c.x,c.y)}.`)}
  if(w.t%5)return;
  for(let i=w.crates.length-1;i>=0;i--){
    const c=w.crates[i];c.t+=5;let o=null;near(c.x,c.y,14,n=>{if(!o&&!n.dead&&!n.cor&&!n.held)o=n});
    if(!o){if(c.t>6000)w.crates.splice(i,1);continue}
    w.crates.splice(i,1);openCrate(w,c,o);
  }
}
function openCrate(w,c,o){
  const L=w.lines[o.ln],me=w.you===o.id,r=rnd();let what;
  if(r<.25){what='a feast spilled out';addFood(w,c.x,c.y,1.5)}
  else if(r<.45){what='a swarm of newborns tumbled out';for(let k=0;k<8&&w.beings.length<MAXB;k++)w.beings.push(mk(w,c.x+gauss()*12,c.y+gauss()*12,mutate(o.g,.1),o.ln,o.gen+1,70))}
  else if(r<.6){what='a plague crawled out';corrupt(o);near(c.x,c.y,60,n=>{if(rnd()<.4&&!n.dead&&!n.held)corrupt(n)});w.outbreak=1}
  else if(r<.8){what='a prayer rose out of it and reached you';god.faith=Math.min(999,god.faith+80)}
  else{const s=o.set&&w.sets.find(x=>x.id===o.set);if(s){s.store+=300;what=`a fortune spilled out, and ${s.name} grew rich`}else{o.e=rep(o.g)*1.5;o.life+=800;what='a light poured out that made it stronger'}}
  log(w,`${me?'You opened it':`${o.name} of the ${L?L.name:'lost'} line opened it`}: ${what}.`,me);
}
function abandon(w,s,sm){
  w.sets=w.sets.filter(x=>x!==s);sm.delete(s.id);s.gone=1;
  for(const t of w.sets){t.routes=t.routes.filter(x=>x!==s.id);if(t.enemy===s.id)t.enemy=0}
  w.routes=w.routes.filter(r=>r[0]!==s.id&&r[1]!==s.id);
  w.rifts=w.rifts.filter(r=>!(r.kind==='gate'&&r.sid===s.id));
  w.ruins.push({x:Math.round(s.x),y:Math.round(s.y),name:s.name,level:s.level,t:w.t});if(w.ruins.length>20)w.ruins.shift();
  log(w,`${s.name} was abandoned${(s.raided||0)>200?' after years of raids':''}. Its ruins remain.`);
}
function civ(w,k=1){
  const sm=new Map(w.sets.map(s=>[s.id,s])),hs={};
  for(const b of w.beings){if(b.dead)continue;const a=b.g.h*Math.PI/180,o=hs[b.ln]||(hs[b.ln]={c:0,s:0});o.c+=Math.cos(a);o.s+=Math.sin(a)}
  for(const id in hs){const L=w.lines[id];if(L)L.h=(Math.atan2(hs[id].s,hs[id].c)*180/Math.PI+360)%360}
  let nl=0;
  for(const id in w.lines){
    const L=w.lines[id];
    if(!L.ann&&L.alive>=8){
      L.ann=true;
      if(L.origin==='spark')log(w,`Life sparked on its own in ${L.place} and took hold: the ${L.name} line.`);
      else if(L.origin==='branch')log(w,`The ${L.name} line branched off from the ${w.lines[L.parent]?.name||'older'} line.`);
      else if(L.origin==='creator')log(w,`The ${L.name} line you sparked has taken hold.`,1);
    }
    if(L.alive<=0&&!L.ann&&w.t-L.born>400)delete w.lines[id];
    else if(L.alive<=0&&L.dead&&w.t-L.born>20000&&!w.beings.some(b=>b.ln===L.id))delete w.lines[id];
    else if(L.alive>0&&L.ann)nl++;
  }
  w.nl=nl;
  for(const s of w.sets){s.cit=0;s.sg=0;s.sa=0;s.si=0;s.r=110+s.level*35}
  for(const b of w.beings){
    if(b.cor||b.dead)continue;
    let s=b.set&&sm.get(b.set);
    if(s&&!b.goal&&(b.x-s.x)**2+(b.y-s.y)**2>(s.r*3)**2)s=null;
    if(!s&&b.set){b.set=0;b.role='';if(b.goal!=='rift')b.goal=0;b.cargo=0}
    if(!s&&b.goal!=='rift')for(const t of w.sets)if(t.ln===b.ln&&(b.x-t.x)**2+(b.y-t.y)**2<t.r*t.r){s=t;b.set=t.id;b.role=pickRole(b.g);break}
    if(s){s.cit++;s.sg+=b.g.ge;s.sa+=b.g.ag;s.si+=b.g.iq||0}
  }
  for(const s of [...w.sets]){
    const L=w.lines[s.ln];s.store*=Math.pow(.996,k);
    while(s.level<5&&s.store>=LV[s.level+1]){s.level++;log(w,s.level===3?`${s.name} grew into a town and raised a spirit well. The spirits of the dead nearby will come back to it.`:`${s.name} grew into a ${LVN[s.level]}.`);if(s.level===5&&AW)AW.great++}
    s.bel=(s.bel||0)*Math.pow(.995,k);
    if(!s.wor&&s.bel>.5){s.wor=1;log(w,`${s.name} began to ${god.align<-.35?'fear':'worship'} you${god.align>.35?' as the Gentle Hand':god.align<-.35?' as the Burning Hand':''}.`,1)}
    else if(s.wor&&s.bel<.2){s.wor=0;log(w,`${s.name} stopped believing in you.`,1)}
    if(L&&s.cit)L.k+=s.level*Math.sqrt(s.cit)*(s.si/s.cit)*.09*k*(knows(L,'arch')?1.5:1);
    if(s.cit===0){s.empty=(s.empty||0)+k;if(s.empty>=12)abandon(w,s,sm)}else s.empty=0;
  }
  for(const id in w.lines){
    const L=w.lines[id];if(L.alive<=0)continue;
    if(!knows(L,'arch'))L.k*=Math.pow(.9997,k);
    for(const T of TECH)if(L.k>=T.k&&!L.tech.includes(T.id)){
      L.tech.push(T.id);log(w,`The ${L.name} line ${T.msg}.`);
      if(T.id==='rift'||T.id==='make')mlog(`The ${L.name} line of ${rname(w)} ${T.msg}.`);
      if(AW)AW.tech.push(`The ${L.name} line of ${rname(w)} learned ${T.name}`);
    }
  }
  if(w.sets.length<24&&w.beings.length){
    let found=0;const maxF=k>1?3:1;
    for(let t=0;t<Math.min(150,30*Math.ceil(k))&&found<maxF;t++){
      const b=pick(w.beings);
      if(!b||b.set||b.age<200||b.e<rep(b.g)*.5||b.dead||b.cor||b.goal)continue;
      if(w.sets.some(s=>(s.x-b.x)**2+(s.y-b.y)**2<300*300))continue;
      let n=0,sx=0,sy=0;near(b.x,b.y,90,o=>{if(o.ln===b.ln&&!o.dead){n++;sx+=o.x;sy+=o.y}});
      if(n>=6){
        const L=w.lines[b.ln];if(!L)continue;
        const s={id:w.nid++,x:sx/n,y:sy/n,ln:b.ln,h:L.h,name:word(2)+pick(['','a','is','um','ar']),creed:pick(CREEDS),store:0,level:1,born:w.t,cit:0,empty:0,r:145,routes:[],enemy:0,raided:0,sg:0,sa:0,si:0,bel:0};
        w.sets.push(s);sm.set(s.id,s);found++;
        const ru=w.ruins.findIndex(r=>(r.x-s.x)**2+(r.y-s.y)**2<170*170);
        if(ru>=0){const r=w.ruins[ru];s.store+=r.level*120;w.ruins.splice(ru,1);log(w,`The ${L.name} line founded ${s.name} on the ruins of ${r.name}, keeping ${s.creed}.`)}
        else log(w,`The ${L.name} line founded ${s.name} in ${placeOf(w,s.x,s.y)}, keeping ${s.creed}.`);
      }
    }
  }
  for(let i=0;i<w.sets.length;i++)for(let j=i+1;j<w.sets.length;j++){
    const a=w.sets[i],b=w.sets[j];if(!a.cit||!b.cit)continue;
    if(Math.hypot(a.x-b.x,a.y-b.y)>750)continue;
    const same=a.ln===b.ln,linked=a.routes.includes(b.id),ga=a.sg/a.cit,gb=b.sg/b.cit;
    if(linked){const[hi,lo]=(a.bel||0)>(b.bel||0)?[a,b]:[b,a];lo.bel=(lo.bel||0)+((hi.bel||0)-(lo.bel||0))*Math.min(1,.04*k)}
    if(!linked&&a.routes.length<3&&b.routes.length<3&&(same||ga+gb>.85)&&a.enemy!==b.id&&b.enemy!==a.id&&rnd()<pk(same?.02:.04,k)){a.routes.push(b.id);b.routes.push(a.id);w.routes.push([a.id,b.id]);log(w,`${a.name} and ${b.name} opened a ${knows(w.lines[a.ln],'road')?'road':'trade route'}.`);continue}
    if(!same)for(const [x,y] of [[a,b],[b,a]])if(!x.enemy&&!linked&&x.sa/x.cit>.5&&w.t-(x.truce||-1e9)>2500&&rnd()<pk(.02,k)){x.enemy=y.id;log(w,`Raiders from ${x.name} began striking ${y.name}.`)}
    if(linked&&a.creed!==b.creed&&rnd()<pk(.012,k)){const[hi,lo]=a.level>=b.level?[a,b]:[b,a];lo.creed=hi.creed;log(w,`${cap1(hi.creed)} spread from ${hi.name} to ${lo.name}.`)}
  }
  god.faith=Math.min(999,god.faith+(.3+w.sets.reduce((a,s)=>a+(s.bel||0)*s.cit*.02,0))*k*(w===cur?1:.3));
  for(const s of w.sets)if(s.enemy){const e=sm.get(s.enemy);if(!e)s.enemy=0;else if(rnd()<pk(.008,k)){log(w,`${s.name} made peace with ${e.name}.`);s.enemy=0;s.truce=w.t}}
  w.rifts=w.rifts.filter(r=>{if(!worlds[r.to]||worlds[r.to].gone)return r.kind==='gate';if(r.kind==='natural'){r.life-=30*k;if(r.life<=0){log(w,`The rift to ${rname(worlds[r.to])} closed.`);return false}}return true});
  for(const s of w.sets){
    const L=w.lines[s.ln];
    if(s.level>=4&&knows(L,'rift')){
      let gt=w.rifts.find(r=>r.kind==='gate'&&r.sid===s.id);
      if(gt&&(!worlds[gt.to]||worlds[gt.to].gone)){w.rifts=w.rifts.filter(r=>r!==gt);gt=null}
      if(!gt&&rnd()<pk(.05,k)){const opts=live().filter(o=>o!==w&&!o.dying);if(opts.length){const to=pick(opts);addRift(w,to.id,s.x+s.r*.55,s.y-s.r*.2,'gate',s.id);log(w,`${s.name} opened a gate to ${rname(to)}.`);mlog(`${s.name} in ${rname(w)} opened a gate to ${rname(to)}.`)}}
    }
    if(s.level>=5&&knows(L,'make')&&genCount()<MAXGEN&&rnd()<pk(.0015,k)){
      const nw=birth('dimension',w,s.x+s.r*.6,s.y+s.r*.3,L);
      if(nw){
        const L2=newLine(nw,{h:L.h},'stranger');L2.name=L.name;L2.tech=[...L.tech];L2.k=L.k*.5;L2.ann=true;L2.src=L.name;
        const mem=w.beings.filter(b=>b.ln===L.id&&!b.dead).slice(0,12);
        for(const m of mem){const bl=nw.blobs[0];nw.beings.push(mk(nw,bl.x+gauss()*40,bl.y+gauss()*40,m.g,L2.id,m.gen,90))}
        log(w,`The ${L.name} line of ${s.name} folded a new reality into being: ${nw.spec.name}.`);
        if(AW)AW.made.push(`${L.name} made ${nw.spec.name}`);
      }
    }
  }
  if(k===1)for(const id in w.lines){
    const L=w.lines[id];if(!knows(L,'rift')||L.alive<40||!w.rifts.length||rnd()>=.002)continue;
    const mem=w.beings.filter(b=>b.ln===L.id&&!b.goal&&!b.cor&&!b.held&&!b.dead&&b.role!=='warden');if(mem.length<8)continue;
    const c0=pick(mem),r=nearestRift(w,c0);if(!r)continue;const grp=w.nid++;
    mem.sort((a,b)=>((a.x-c0.x)**2+(a.y-c0.y)**2)-((b.x-c0.x)**2+(b.y-c0.y)**2)).slice(0,8).forEach(b=>{b.goal='rift';b.rift=r.id;b.grp=grp;b.set=0;b.role=''});
    log(w,`Colonists of the ${L.name} line set out for ${rname(worlds[r.to])}.`);
  }
  calcBoost(w);
}
function stepWorld(w){
  w.t++;
  const f=w.food,fe=w.fert,bo=w.boost,rg=w.spec.regrow*w.qm.regrow*S.fert;
  for(let i=0;i<f.length;i++){const d=fe[i]+bo[i]*.25-f[i];f[i]+=d>0?d*rg:d*.003}
  if(w.qm.move&&w.t%20===0){moveBlobs(w);calcFert(w)}
  buildGrid(w);
  const sm=new Map(w.sets.map(s=>[s.id,s]));
  for(const b of w.beings)act(w,b,sm);
  const born=[],alive=[];
  for(const b of w.beings){
    if(b.cross&&!b.dead){travel(w,b,b.cross);continue}
    if(b.crossed)continue;
    if(b.dead||b.e<=0||b.age>b.life){die(w,b);continue}
    alive.push(b);
    if(b.cool<=0&&!b.goal&&!b.cor&&!b.held&&b.e>=rep(b.g)*(b.role==='builder'?1.35:1)&&w.beings.length+born.length<MAXB){
      const ce=b.e*.42;b.e*=.46;b.cool=110+rnd()*60;b.kids++;
      const g=mutate(b.g,S.chaos+w.qm.chaos);let ln=b.ln;const L=w.lines[ln];
      if(L&&hd(g.h,L.h)>30){const NL=newLine(w,g,'branch',ln);NL.place=placeOf(w,b.x,b.y);ln=NL.id}
      const c=mk(w,b.x+gauss()*6,b.y+gauss()*6,g,ln,b.gen+1,ce);
      if(ln===b.ln&&b.set){c.set=b.set;c.role=pickRole(g)}
      if(rnd()<.0002+S.chaos*.0004&&w.beings.filter(x=>x.anom).length<2){c.anom=1;c.g={...g,sp:Math.min(2.9,g.sp+.6),se:Math.min(190,g.se+40)};c.life*=3;log(w,`An anomaly was born: ${c.name} of the ${w.lines[ln]?.name||'lost'} line. It doesn't quite follow the rules.`)}
      born.push(c);
    }
  }
  w.beings=born.length?alive.concat(born):alive;
  if(rnd()<S.emerge*.012*(w.spec.em||1))spark(w);
  keepersStep(w);flawsStep(w);corruptStep(w);spiritsStep(w);cratesStep(w);relicCheck(w);
  if(w.t%30===0)civ(w);
}

/* ---------- unseen time ---------- */
function macroEpoch(w,ticks){
  const yrs=ticks/100,sp=w.spec,qm=w.qm;w.t+=ticks;
  w.keepers.length=0;w.spirits.length=0;
  for(const b of w.beings){b.held=false;if(b.goal!=='rift')b.goal=0;b.cargo=0;b.fly=0}
  const by={};for(const b of w.beings)if(!b.dead&&!b.crossed)(by[b.ln]||(by[b.ln]=[])).push(b);
  let N=0;for(const id in by)N+=by[id].length;
  let fs=0;for(let i=0;i<w.fert.length;i++)fs+=w.fert[i]+w.boost[i]*.25;
  const K=Math.max(40,Math.min(MAXB*.92,fs*sp.regrow*qm.regrow*S.fert*14/(.17*qm.cost)));
  const fit={};let fsum=0;
  for(const id in by){const L=w.lines[id],g=meanG(by[id]);let f=(1+(qm.still?0:.15*g.ag))*(1+.25*g.iq)/cost(g);if(knows(L,'farm'))f*=1.15;if(knows(L,'med'))f*=1.08;fit[id]=f;fsum+=f*by[id].length}
  const fbar=N?fsum/N:1;
  const alive=[];
  for(const b of w.beings){if(b.dead||b.crossed)continue;b.age+=ticks;if(b.cor||b.age>b.life){die(w,b);continue}alive.push(b)}
  const groups={};for(const b of alive)(groups[b.ln]||(groups[b.ln]=[])).push(b);
  const gr=Math.min(1.2,.4*yrs),gens=Math.max(1,ticks/2500),m=(S.chaos+qm.chaos)*Math.min(1.5,Math.sqrt(gens)),branchOf={},born=[];
  let anoms=alive.filter(b=>b.anom).length;
  const smap=new Map(w.sets.map(s=>[s.id,s]));
  for(const id in by){
    const p0=by[id].length,have=groups[id]||[];
    let target=p0+p0*gr*(fit[id]/fbar)*(1-N/K)+gauss()*Math.sqrt(p0)*.7;
    if(p0<6&&rnd()<Math.min(.9,.15*yrs))target=0;
    target=Math.max(0,Math.round(target));
    if(have.length>target){for(let i=have.length-1;i>=target;i--){const b=have[i];if(b.anom||w.you===b.id)continue;b.e=0;b.dead='macro';die(w,b)}}
    else{
      const src=have.length?have:by[id],need=Math.min(target-have.length,MAXB-(alive.length+born.length));
      for(let k=0;k<need;k++){
        const par=pick(src),g=mutate(par.g,m);let ln=par.ln;const L=w.lines[ln];
        if(L&&hd(g.h,L.h)>30){if(!branchOf[ln]){const NL=newLine(w,g,'branch',ln);NL.place=placeOf(w,par.x,par.y);branchOf[ln]=NL.id}ln=branchOf[ln]}
        const s=ln===par.ln&&par.set?smap.get(par.set):null;
        const c=mk(w,(s?s.x:par.x)+gauss()*(s?s.r*.5:40),(s?s.y:par.y)+gauss()*(s?s.r*.5:40),g,ln,par.gen+Math.round(gens),60+rnd()*80);
        c.age=rnd()*Math.min(ticks,c.life)*.6;
        if(s){c.set=s.id;c.role=pickRole(g)}
        if(anoms<2&&rnd()<.0002+S.chaos*.0004){anoms++;c.anom=1;c.g={...g,sp:Math.min(2.9,g.sp+.6),se:Math.min(190,g.se+40)};c.life*=3;log(w,`An anomaly was born: ${c.name} of the ${w.lines[ln]?.name||'lost'} line.`)}
        born.push(c);
      }
    }
  }
  w.beings=alive.filter(b=>!b.dead).concat(born);
  for(const b of w.beings){const s=b.set&&smap.get(b.set);if(s){b.x+=(s.x-b.x)*.3;b.y+=(s.y-b.y)*.3}b.x=clamp(b.x+gauss()*15*Math.min(4,Math.sqrt(yrs)),6,W-6);b.y=clamp(b.y+gauss()*15*Math.min(4,Math.sqrt(yrs)),6,H-6);b.e=Math.max(b.e,rep(b.g)*.6);b.mv=0}
  for(let i=0;i<w.food.length;i++)w.food[i]=w.fert[i]*.8+w.boost[i]*.2;
  if(qm.move)for(let i=0;i<Math.min(50,ticks/20);i++)moveBlobs(w);if(qm.move)calcFert(w);
  const ex=S.emerge*.012*(sp.em||1)*ticks;let ns=Math.min(4,Math.floor(ex)+(rnd()<ex%1?1:0));while(ns-->0)spark(w);
  for(const s of w.sets){
    const L=w.lines[s.ln];s.store+=s.cit*.5*yrs*(knows(L,'farm')?1.3:1)*(1+s.level*.1);
    for(const id of s.routes)if(smap.get(id))s.store+=.3*yrs*s.level;
    const e=s.enemy&&smap.get(s.enemy);if(e){const t=Math.min(e.store,e.store*Math.min(.6,.04*yrs)*(knows(w.lines[e.ln],'wall')?.5:1));e.store-=t;s.store+=t*.8;e.raided=(e.raided||0)+t}
  }
  for(const f of [...w.flaws]){
    f.age=(f.age||0)+ticks;f.r=Math.min(170,f.r+.02*(1.2-S.order)*ticks);
    if(S.order>0&&rnd()<Math.min(1,S.order*yrs/8)){w.flaws=w.flaws.filter(x=>x!==f);log(w,`Keepers sealed the flaw in ${placeOf(w,f.x,f.y)}.`);continue}
    if(f.age>1500&&rnd()<Math.min(.8,.1*yrs)){let n=0;const loss=Math.round(w.beings.length*(.05+rnd()*.15));for(const b of w.beings){if(n>=loss)break;if(!b.anom&&w.you!==b.id&&rnd()<.5){b.dead='consumed';die(w,b);n++}}w.beings=w.beings.filter(b=>!b.dead);log(w,`Corruption leaked out of the flaw in ${placeOf(w,f.x,f.y)} and consumed ${n} beings before it burned out.`)}
    if(f.r>=150&&rnd()<Math.min(.5,.04*yrs)){w.flaws=w.flaws.filter(x=>x!==f);const nw=birth('pocket',w,f.x,f.y);if(nw)log(w,`The flaw in ${placeOf(w,f.x,f.y)} tore open into a new pocket reality: ${nw.spec.name}.`)}
  }
  if(w.flaws.length<2&&w.blobs.length&&rnd()<pk(.00025*(.3+S.chaos),ticks)){const b=pick(w.blobs),f={id:w.nid++,x:clamp(b.x+gauss()*b.r,80,W-80),y:clamp(b.y+gauss()*b.r,80,H-80),r:30,hunted:0,age:0};w.flaws.push(f);log(w,`A flaw opened in ${placeOf(w,f.x,f.y)}. Things there stopped obeying the laws.`)}
  if(w.relic&&!w.relic.found&&w.beings.length&&rnd()<pk(.00003,ticks))relicFound(w,pick(w.beings));
  for(const b of [...w.beings]){
    if(!b.anom||b.dead)continue;
    if(S.order>0&&b.age>150&&rnd()<Math.min(.9,S.order*.08*yrs)){b.dead='deleted';die(w,b);log(w,`The Keepers deleted ${b.name}.`);continue}
    if(!b.awake&&b.age>2500){b.awake=1;log(w,`${b.name} woke up. It can see the edges of ${rname(w)} now.`)}
    if(b.awake&&rnd()<Math.min(.9,.3*yrs)){const r=nearestRift(w,b),o=live().filter(x=>x!==w);if(r||o.length)travel(w,b,r?r.to:pick(o).id)}
  }
  for(const id in w.lines){
    if(w.sentCol===w.t)break;
    const L=w.lines[id];if(!knows(L,'rift')||L.alive<40||!w.rifts.length||rnd()>=pk(.002,ticks/30))continue;
    const mem=w.beings.filter(b=>b.ln===L.id&&!b.dead&&!b.crossed&&b.role!=='warden').slice(0,8);if(mem.length<8)continue;
    const r=nearestRift(w,mem[0]);if(!r)continue;const grp=w.nid++;
    log(w,`Colonists of the ${L.name} line set out for ${rname(worlds[r.to])}.`);
    w.sentCol=w.t;for(const b of mem){b.grp=grp;travel(w,b,r.to)}
  }
  w.beings=w.beings.filter(b=>!b.dead&&!b.crossed);
  w.crates=w.crates.filter(c=>(c.t+=ticks)<6000);
  buildGrid(w);civ(w,ticks/30);
  w.ruins=w.ruins.filter(r=>w.t-r.t<40000);
}

/* ---------- god ---------- */
const sanctify=(w,x,y,rad,amt)=>{for(const s of w.sets)if((s.x-x)**2+(s.y-y)**2<rad*rad)s.bel=Math.min(1,(s.bel||0)+amt)};
const nudge=v=>{god.align=clamp(god.align+v,-1,1)};
function pay(k){const c=COST[k];if(god.faith>=c){god.faith-=c;return true}HK.nofaith();return false}
function addFood(w,x,y,set){const cx=x/CS|0,cy=y/CS|0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){if(dx*dx+dy*dy>9)continue;const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=FW||Y>=FH)continue;const i=Y*FW+X;w.food[i]=set?Math.max(w.food[i],set):Math.min(1.6,w.food[i]+.05)}}
function rain(w,x,y){if(!pay('rain'))return;addFood(w,x,y);sanctify(w,x,y,260,.002);nudge(.0006)}
function miracle(w,k,x,y){
  if(!pay(k))return;
  buildGrid(w);
  const R=RAD[k];HK.fx({x,y,r:R,t:0,c:k==='heal'?'255,210,122':'235,225,255'});
  if(k==='heal'){
    let n=0;near(x,y,R,b=>{if(b.dead)return;b.e=rep(b.g)*1.5;b.cor=0;n++});
    sanctify(w,x,y,260,.06);nudge(.03);
    if(n)log(w,`You healed ${n} ${n===1?'being':'beings'} in ${placeOf(w,x,y)}.`,1);
  }else{
    let n=0,c=0;near(x,y,R,b=>{if(b.dead||b.held)return;if(b.cor)c++;b.dead='smitten';n++});
    sanctify(w,x,y,320,.05);nudge(n&&c===n?-.01:-.05);
    if(n)log(w,c===n?`You burned away ${n} corrupted ${n===1?'being':'beings'}.`:`You struck down ${n} ${n===1?'being':'beings'} in ${placeOf(w,x,y)}.`,1);
  }
}


/* ---------- persistence ---------- */
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)};
const b64d=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u};
const R2=v=>Math.round(v*100)/100,FL=21;
function packRealm(w,lite){
  const B=[],N=[],bs=w.beings.filter(b=>!b.dead&&!b.crossed);
  for(let i=0;i<bs.length;i+=lite?2:1){const b=bs[i],g=b.g;B.push(Math.round(b.x),Math.round(b.y),Math.round(b.e),b.age|0,b.life|0,Math.round(g.h),Math.round(g.sp*100),Math.round(g.se),Math.round(g.sz*100),Math.round(g.so*100),Math.round(g.ag*100),Math.round(g.ge*100),Math.round((g.iq||0)*100),b.ln,b.gen|0,b.set||0,Math.max(0,ROLES.indexOf(b.role)),(b.anom?1:0)|(b.awake?2:0)|(b.cor?4:0)|(b.hunted?8:0),b.kids|0,b.kills|0,b.id);N.push(b.name)}
  const u=new Uint8Array(w.food.length);for(let i=0;i<u.length;i++)u[i]=Math.min(255,w.food[i]/1.6*255);
  const sets=w.sets.map(s=>({id:s.id,x:Math.round(s.x),y:Math.round(s.y),ln:s.ln,h:Math.round(s.h),name:s.name,creed:s.creed,store:Math.round(s.store),level:s.level,born:s.born,cit:s.cit,empty:s.empty||0,r:s.r,routes:s.routes,enemy:s.enemy||0,raided:Math.round(s.raided||0),bel:R2(s.bel||0),wor:s.wor||0,truce:s.truce||0,souls:s.souls||0,reborn:s.reborn||0}));
  const lines={};for(const id in w.lines){const L=w.lines[id];lines[id]={...L,h:Math.round(L.h),k:Math.round(L.k)}}
  return{v:2,spec:w.spec,t:w.t,nid:w.nid,cycle:w.cycle,stab:R2(w.stab),dying:w.dying,owed:w.owed,outbreak:w.outbreak,nl:w.nl,food:b64e(u),
    blobs:w.blobs.map(b=>({...b,x:Math.round(b.x),y:Math.round(b.y),r:Math.round(b.r),s:R2(b.s),a:R2(b.a),v:R2(b.v)})),B,N,lines,sets,routes:w.routes,chron:w.chron.slice(0,lite?40:120),relic:w.relic,
    flaws:w.flaws.map(f=>({...f,x:Math.round(f.x),y:Math.round(f.y),r:R2(f.r)})),rifts:w.rifts.map(r=>({...r,x:Math.round(r.x),y:Math.round(r.y),life:Math.round(Math.min(r.life,1e12))})),ruins:w.ruins,crates:w.crates.map(c=>({x:Math.round(c.x),y:Math.round(c.y),t:c.t}))};
}
function fitPack(w){let d=packRealm(w);if(JSON.stringify(d).length>240000)d=packRealm(w,true);return d}
function unpackRealm(d0){
  const d=JSON.parse(JSON.stringify(d0)),w=makeWorld(d.spec,[],d.cycle||1,true);
  Object.assign(w,{t:d.t||0,nid:d.nid||1,stab:d.stab??1,dying:d.dying||0,owed:d.owed||0,outbreak:d.outbreak||0,nl:d.nl||0,blobs:d.blobs||[],lines:d.lines||{},sets:(d.sets||[]).map(s=>({...s,routes:s.routes||[],sg:0,sa:0,si:0})),routes:d.routes||[],chron:d.chron||[],relic:d.relic||null,flaws:d.flaws||[],rifts:d.rifts||[],ruins:d.ruins||[],crates:d.crates||[]});
  for(const id in w.lines){const L=w.lines[id];L.tech=L.tech||[];L.k=L.k||0;L.alive=0}
  if(d.food){const u=b64d(d.food);for(let i=0;i<u.length&&i<w.food.length;i++)w.food[i]=u[i]/255*1.6}
  calcFert(w);
  const B=d.B||[],N=d.N||[];
  for(let i=0,j=0;i+FL<=B.length;i+=FL,j++){
    const f=B.slice(i,i+FL);
    const b={id:f[20],x:f[0],y:f[1],vx:0,vy:0,e:f[2],age:f[3],life:f[4],g:{h:f[5],sp:f[6]/100,se:f[7],sz:f[8]/100,so:f[9]/100,ag:f[10]/100,ge:f[11]/100,iq:f[12]/100},ln:f[13],gen:f[14],set:f[15],role:ROLES[f[16]]||'',anom:f[17]&1?1:0,awake:f[17]&2?1:0,cor:f[17]&4?1:0,hunted:f[17]&8?1:0,kids:f[18],kills:f[19],name:N[j]||word(2),cool:60,cargo:0,trip:0,goal:0,dead:0,by:0,gone:'',mx:0,my:0,mv:0};
    if(!w.lines[b.ln])w.lines[b.ln]={id:b.ln,name:word(2),h:b.g.h,origin:'founding',parent:0,born:w.t,alive:0,peak:0,ann:true,dead:false,place:'',k:0,tech:[]};
    w.lines[b.ln].alive++;w.beings.push(b);
  }
  calcBoost(w);return w;
}
function packMeta(){return{v:2,savedAt:Date.now(),god:{faith:Math.round(god.faith),align:R2(god.align)},S:{...S},unlocked:F.unlocked,relics:{...relics},cur:cur?cur.id:'shallows',order:[...M.order],mt:M.t,mnid:M.nid,mchron:M.chron.slice(0,100)}}


/* ---------- state, compact realm files, time ---------- */
function restoreMeta(m){Object.assign(S,m.S||{});Object.assign(god,m.god||{});F.unlocked=!!m.unlocked;for(const k in relics)delete relics[k];Object.assign(relics,m.relics||{});M.t=m.mt||0;M.nid=m.mnid||1;M.chron.length=0;M.chron.push(...(m.mchron||[]));M.order.length=0;lastYear=Math.floor(M.t/100)}
function clearWorlds(){for(const k in worlds)delete worlds[k]}
function fresh(){
  clearWorlds();M.t=0;M.nid=1;M.chron.length=0;M.order.length=0;lastYear=0;for(const k in relics)delete relics[k];F.unlocked=false;
  for(const id of ['shallows','drift','ember']){worlds[id]=makeWorld(ANCHORS[id]);M.order.push(id)}
  mlog('The System began. Three anchor realms hold life: the Shallows, the Drift and the Ember Reach. Everything else will have to form on its own.');
  cur=worlds.shallows;return cur;
}
function packAll(){const realms={};for(const w of live())realms[w.id]=packRealm(w);return{meta:packMeta(),realms}}
function restoreAll(meta,realms,lite){
  restoreMeta(meta);clearWorlds();
  for(const id of meta.order||[]){const d=realms[id];if(d){try{worlds[id]=lite?unpackLite(d):unpackRealm(d);M.order.push(id)}catch(e){}}}
  if(!M.order.length)return fresh();
  cur=worlds[meta.cur]||live()[0];return cur;
}
const RG=g=>({h:Math.round(g.h),sp:R2(g.sp),se:Math.round(g.se),sz:R2(g.sz),so:R2(g.so),ag:R2(g.ag),ge:R2(g.ge),iq:R2(g.iq||0)});
const lineHead=L=>({id:L.id,name:L.name,h:Math.round(L.h),origin:L.origin,parent:L.parent||0,born:L.born,ann:L.ann?1:0,place:L.place||'',k:Math.round(L.k||0),tech:L.tech||[],src:L.src||''});
function packLite(w){
  const by={};for(const b of w.beings)if(!b.dead&&!b.crossed&&!b.anom)(by[b.ln]||(by[b.ln]=[])).push(b);
  const lines=[];
  for(const id in w.lines){
    const L=w.lines[id],mem=by[id]||[];if(!mem.length)continue;
    const towns={};let rx=0,ry=0,rn=0,gen=0;
    for(const b of mem){if(b.set)towns[b.set]=(towns[b.set]||0)+1;else{rx+=b.x;ry+=b.y;rn++}if(b.gen>gen)gen=b.gen}
    lines.push({...lineHead(L),pop:mem.length,gen,g:RG(meanG(mem)),towns,roam:rn,cx:rn?Math.round(rx/rn):0,cy:rn?Math.round(ry/rn):0});
  }
  const anoms=w.beings.filter(b=>b.anom&&!b.dead&&!b.crossed).map(b=>({name:b.name,ln:b.ln,x:Math.round(b.x),y:Math.round(b.y),age:b.age|0,life:b.life|0,gen:b.gen|0,awake:b.awake?1:0,hunted:b.hunted?1:0,g:RG(b.g)}));
  for(const a of anoms)if(!lines.some(l=>l.id===a.ln)&&w.lines[a.ln])lines.push({...lineHead(w.lines[a.ln]),pop:0,gen:0,g:a.g,towns:{},roam:0,cx:0,cy:0});
  const d=packRealm(w);delete d.B;delete d.N;delete d.food;
  return{...d,v:3,owed:0,lines,anoms,chron:w.chron.slice(0,60)};
}
function unpackLite(d0){
  const d=JSON.parse(JSON.stringify(d0)),w=makeWorld(d.spec,[],d.cycle||1,true);
  Object.assign(w,{t:d.t||0,nid:d.nid||1,stab:d.stab??1,dying:d.dying||0,owed:0,outbreak:d.outbreak||0,nl:d.nl||0,blobs:d.blobs||[],sets:(d.sets||[]).map(s=>({...s,routes:s.routes||[],sg:0,sa:0,si:0})),routes:d.routes||[],chron:d.chron||[],relic:d.relic||null,flaws:d.flaws||[],rifts:d.rifts||[],ruins:d.ruins||[],crates:d.crates||[]});
  calcFert(w);
  for(const L of d.lines||[]){const{pop,gen,g,towns,roam,cx,cy,...rest}=L;w.lines[L.id]={...rest,ann:!!rest.ann,alive:0,peak:pop||0,dead:false,tech:rest.tech||[],k:rest.k||0}}
  calcBoost(w);for(let i=0;i<w.food.length;i++)w.food[i]=w.fert[i]*.8+w.boost[i]*.2;
  const sm=new Map(w.sets.map(s=>[s.id,s]));
  for(const L of d.lines||[]){
    const parts=Object.entries(L.towns||{}).map(([sid,n])=>[sm.get(+sid),n]);parts.push([null,L.roam||0]);
    for(const[s,n]of parts)for(let i=0;i<n&&w.beings.length<MAXB;i++){
      let x,y;
      if(s){const a=rnd()*6.283,r=Math.sqrt(rnd())*s.r*.8;x=s.x+Math.cos(a)*r;y=s.y+Math.sin(a)*r}
      else if(L.cx){x=L.cx+gauss()*90;y=L.cy+gauss()*90}
      else{const bl=pick(w.blobs);x=bl?bl.x+gauss()*bl.r*.5:W/2;y=bl?bl.y+gauss()*bl.r*.5:H/2}
      const g=mutate(L.g,.25),b=mk(w,x,y,g,L.id,L.gen||0,rep(g)*(.6+rnd()*.6));b.age=rnd()*b.life*.8;
      if(s){b.set=s.id;b.role=pickRole(g)}
      w.beings.push(b);
    }
  }
  for(const a of d.anoms||[]){if(!w.lines[a.ln])continue;const b=mk(w,a.x,a.y,a.g,a.ln,a.gen||0,rep(a.g));Object.assign(b,{name:a.name,age:a.age,life:a.life,anom:1,awake:a.awake||0,hunted:a.hunted||0});w.beings.push(b)}
  return w;
}
const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function afterSteps(steps){
  M.t+=steps;for(const o of live())if(o!==cur)o.owed+=steps;
  const y=Math.floor(M.t/100);if(y>lastYear){multiYear(y-lastYear);lastYear=y}
  const bg=live().find(o=>o!==cur&&o.owed>=EPOCH);if(bg){bg.owed-=EPOCH;macroEpoch(bg,EPOCH);if(cur)buildGrid(cur)}
}
function settle(w){while(w.owed>=EPOCH){w.owed-=EPOCH;macroEpoch(w,EPOCH)}const o=w.owed;w.owed=0;return o}
function* advanceIter(total,maxEpochs=300){
  AW={born:[],gone:[],tech:[],made:[],m:[],ext:0,great:0};
  const ep=Math.max(EPOCH,Math.ceil(total/maxEpochs));let done=0;
  while(done<total){const t=Math.min(ep,total-done);M.t+=t;multiYear(t/100);for(const w of live())macroEpoch(w,t);done+=t;yield done}
  lastYear=Math.floor(M.t/100);if(!cur||cur.gone)cur=live()[0]||null;if(cur)buildGrid(cur);
}
function endAway(){const A=AW;AW=null;return A}
function advance(total,maxEpochs){for(const _ of advanceIter(total,maxEpochs));return endAway()}
function highlights(A){
  const items=[],L=live();
  if(A.born.length)items.push(`${A.born.length===1?'A new realm':A.born.length+' new realms'} formed: ${A.born.slice(-4).join(', ')}${A.born.length>4?' and others':''}.`);
  if(A.gone.length)items.push(`${A.gone.length===1?'A realm':A.gone.length+' realms'} collapsed: ${A.gone.slice(-4).join(', ')}${A.gone.length>4?' and others':''}.`);
  for(const m of A.made.slice(-2))items.push(`Worldmaking: ${m}.`);
  const big=A.tech.filter(t=>/riftcraft|worldmaking/.test(t));for(const t of (big.length?big:A.tech).slice(-4))items.push(`${t}.`);
  const gc=L.reduce((a,w)=>a+w.sets.filter(s=>s.level===5).length,0);if(gc)items.push(`${gc} great ${gc===1?'city stands':'cities stand'} across the multiverse now.`);
  if(A.ext)items.push(`${fmt(A.ext)} ${A.ext===1?'line':'lines'} died out.`);
  items.push(`${L.length} realms are alive now, home to ${fmt(L.reduce((a,w)=>a+w.beings.length,0))} beings in ${fmt(L.reduce((a,w)=>a+w.sets.length,0))} settlements.`);
  return items;
}

return {W,H,CS,FW,FH,GC,MAXB,TPS,EPOCH,MAXGEN,rnd,clamp,gauss,pick,hd,pk,word,LV,LVN,ROLES,ROLE,TECH,TN,knows,QUIRKS,ANCHORS,S,god,COST,RAD,worlds,M,relics,F,input,hsl,palette,col,rep,cost,randGenome,mutate,pickRole,meanG,cellIdx,foodAt,year,myear,rname,live,genCount,fmt,cap1,log,mlog,newLine,mk,placeOf,calcFert,calcBoost,genSpec,makeWorld,addRift,nearestRift,birth,collapse,multiYear,near,buildGrid,act,die,travel,spark,relicFound,keepersStep,flawsStep,stepWorld,civ,macroEpoch,sanctify,nudge,pay,addFood,rain,miracle,packRealm,fitPack,unpackRealm,packMeta,restoreMeta,fresh,packAll,restoreAll,packLite,unpackLite,slug,afterSteps,settle,advanceIter,advance,endAway,highlights,
  get cur(){return cur},setCur(w){cur=w},takeJump(){const j=jump;jump=null;return j}};
};
});
