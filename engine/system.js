/* The System engine: the simulation shared by the page and the scheduled tick.
   Runs in a browser (as window.SystemEngine) or in Node (require). No DOM access. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.SystemEngine=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
return function SystemEngine(hooks){
const noop=()=>{};
const HK=Object.assign({log:noop,mlog:noop,realms:noop,transit:noop,collapse:noop,gone:noop,curGone:noop,glitch:noop,nofaith:noop,fx:noop},hooks||{});
const W=3000,H=2000,CS=25,FW=W/CS,FH=H/CS,GC=150,GW=Math.ceil(W/GC),GH=Math.ceil(H/GC),MAXB=1300,TPS=60,EPOCH=1000;
// A safety rail for performance. The crowding rule below decides how many realms the multiverse
// holds; this only stops it ever growing past what a phone and a three-hourly tick can carry.
const HARDGEN=12;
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
  {id:'ship',k:4000,name:'spaceflight',msg:'built ships. They can cross to other worlds in their galaxy'},
  {id:'make',k:6000,name:'worldmaking',msg:'learned worldmaking. They can fold new universes into being'},
  {id:'warp',k:7500,name:'deep spaceflight',msg:'learned to cross the dark between galaxies'}
];
const TN=Object.fromEntries(TECH.map(t=>[t.id,t.name]));
const knows=(L,t)=>!!L&&!!L.tech&&L.tech.includes(t);
const RA=['Glass','Vesper','Hollow','Lumen','Ashen','Silver','Quiet','Shattered','Amber','Tidal','Endless','Folded','Woven','Drowned'];
const RN=['Expanse','Reach','Deep','Fold','Mire','Veil','Garden','Spiral','Sea','Maze','Bloom','Lattice','Shore','Vault'];
// Laws only an Exception writes. Drift never produces or removes them; the System patches them out
// slowly once the Exception is gone.
const XLAWS={abundant:'food never runs short',light:'life costs almost nothing',sharp:'everyone sees far',veiled:'the System can barely see',open:'its backdoors go unwatched'};
const qtext=k=>QUIRKS[k]||XLAWS[k]||k;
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

const worlds={},univ={},M={t:0,nid:1,chron:[],order:[],uorder:[],firsts:[]},relics={},F={unlocked:false},input={wx:0,wy:0,steer:false,keys:new Set()};
let cur=null,AW=null,jump=null,lastYear=0;
const grid=Array.from({length:GW*GH},()=>[]);

/* ---------- colour ---------- */
function hsl(h,s,l){h=((h%360)+360)%360/360;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return[f(0)*255,f(8)*255,f(4)*255]}
function palette(h){const o=hsl(h,.45,.045);return{b:hsl(h,.5,.075),f:hsl(h,.5,.27),out:`rgb(${o.map(v=>v|0).join(',')})`}}
const col=(h,a=1)=>`hsla(${h|0},72%,68%,${a})`;

/* ---------- genes ---------- */
const rep=g=>80+g.sz*9;
const cost=g=>.035+.016*g.sp*g.sp+.011*g.sz+.00035*g.se+.02*(g.iq||0)+.03*Math.max(0,(g.lf||1)-1);
function randGenome(sp,h){return{h:h??rnd()*360,sp:.9+rnd()*1.1,se:60+rnd()*80,sz:2.8+rnd()*2.6,so:rnd(),ag:sp.hostile?.35+rnd()*.65:rnd()*.85,ge:rnd(),iq:rnd()*.6,mu:1,kt:26,inv:.42,rt:1,lf:1}}
function mutate(g,m){return{h:(g.h+gauss()*m*22+360)%360,sp:clamp(g.sp+gauss()*m*.25,.5,2.6),se:clamp(g.se+gauss()*m*18,30,170),sz:clamp(g.sz+gauss()*m*.6,2,7),so:clamp(g.so+gauss()*m*.15,0,1),ag:clamp(g.ag+gauss()*m*.15,0,1),ge:clamp(g.ge+gauss()*m*.15,0,1),iq:clamp((g.iq||0)+gauss()*m*.12,0,1),mu:clamp((g.mu||1)*Math.exp(gauss()*m*.25),.25,3),kt:clamp((g.kt||26)+gauss()*m*4,10,45),inv:clamp((g.inv||.42)+gauss()*m*.05,.2,.65),rt:clamp((g.rt||1)+gauss()*m*.08,.75,1.4),lf:clamp((g.lf||1)+gauss()*m*.08,.6,1.6)}}
const SECT=['Reformed','Second','Deep','Silent','New','Old','Burning','Lesser','Greater','Hidden','Wandering','True'];
const sect=c=>{const base=c.replace(/^the /,'').replace(new RegExp('^('+SECT.join('|')+') '),'');return`the ${pick(SECT)} ${base}`};
// ---------- culture ----------
// Every town has its own culture: six values that drift with what its people live through and spread
// along trade routes. Out of those values, and what the town knows, grow institutions that change how
// it lives. Each faith is a system of its own, with a god its people chose from their experience,
// tenets drawn from their values and a rite. Faiths pull their followers' values toward their
// tenets, spread along routes, and split into sects that rewrite a tenet.
const VALS=['co','tr','cu','pi','ma','ca'];
const VAL={co:['cooperative','competitive'],tr:['traditional','restless for change'],cu:['curious','incurious'],pi:['devout','worldly'],ma:['warlike','peaceable'],ca:['caring','hard-hearted']};
const INST={
  school:{v:'cu',min:2,tech:'arch',names:['a school','an academy','a great university'],eff:'research goes faster'},
  heal:{v:'ca',min:2,tech:'med',names:["a healer's house",'a house of healing','a great hospital'],eff:'its people live longer'},
  store:{v:'tr',min:2,tech:'farm',names:['a granary','storehouses','great granaries'],eff:'nobody there goes hungry for long'},
  council:{v:'co',min:3,tech:'',names:['a council of elders','an assembly','a great assembly'],eff:'it keeps the peace and opens routes'},
  temple:{v:'pi',min:2,tech:'',names:['a shrine','a temple','a great temple'],eff:'its faith spreads and holds'},
  guard:{v:'ma',min:2,tech:'wall',names:['a war band','a garrison','a standing army'],eff:'it raids and holds off raiders'},
  art:{v:'cu',min:3,tech:'',names:['storytellers','a theatre','a great hall of songs'],eff:'its culture spreads to its neighbours'}
};
const TENET={co:['share what you have','trust only your own'],tr:['keep the old ways','every age must remake itself'],cu:['seek what lies beyond','ask nothing of the world'],pi:['pray at every dawn','the gods help those who help themselves'],ma:['strength is holy','never raise a hand'],ca:['heal the sick and feed the hungry','the weak must find their own way']};
const vword=(cu,n=2)=>VALS.map(v=>[v,cu[v]]).filter(([,x])=>Math.abs(x)>.25).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,n).map(([v,x])=>VAL[v][x>0?0:1]);
function seedCulture(L,g){g=g||{ge:.5,ag:.5,iq:.5};return{co:R2(clamp((g.ge-.5)*1.4+gauss()*.2,-1,1)),tr:R2(clamp(gauss()*.35,-1,1)),cu:R2(clamp(((g.iq||0)-.5)*1.4+gauss()*.2,-1,1)),pi:R2(clamp(gauss()*.35,-1,1)),ma:R2(clamp((g.ag-.5)*1.6+gauss()*.2,-1,1)),ca:R2(clamp((g.ge-.5)*.9+gauss()*.25,-1,1))}}
function lineCulture(w,L){const ts=w.sets.filter(s=>s.ln===L.id&&s.cu);if(!ts.length)return L.cult||null;const m={};for(const v of VALS)m[v]=R2(ts.reduce((a,s)=>a+s.cu[v],0)/ts.length);L.cult=m;return m}
// a faith takes shape the first time a town keeps it
function faithOf(w,name,s,parent){
  w.faiths=w.faiths||{};if(w.faiths[name])return w.faiths[name];
  const cu=(s&&s.cu)||{co:0,tr:0,cu:0,pi:0,ma:0,ca:0},P=parent&&w.faiths[parent];
  const top=VALS.map(v=>[v,cu[v]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  let tenets=top.slice(0,2).map(([v,x])=>({v,d:x>=0?1:-1}));
  let deity;
  if(P){deity=P.god;tenets=P.tenets.map(t=>({...t}));const i=rnd()*tenets.length|0,[v,x]=top.find(([v])=>!tenets.some(t=>t.v===v))||top[0];tenets[i]={v,d:x>=0?1:-1}}
  else{
    const opts=['the Sky','their ancestors','the First Spark','the Turning World','the Silence','the Many'];
    if(w.keepers&&w.keepers.length)opts.push('the Watchers','the Watchers');
    if(s&&s.bel>.3)opts.push(god&&god.align<-.35?'the Burning Hand':'the Hand above','the Hand above');
    if(w.qm&&w.qm.move)opts.push('the Deep','the Deep');
    if(s&&s.level>=3)opts.push('the spirits of the well');
    if(s&&w.lines[s.ln]&&knows(w.lines[s.ln],'ship'))opts.push('the Light between the Stars');
    if(w.rifts&&w.rifts.length)opts.push('the doors in the world');
    deity=pick(opts);
  }
  const rites=['a feast at every harvest','silence at every death','songs to the stars','a pilgrimage to the spirit well','fasting before every journey','gifts left at the edge of the water','a fire kept burning'];
  const f={name,god:deity,tenets,rite:P&&rnd()<.6?P.rite:pick(rites),born:w.t,from:s?s.name:'',parent:P?P.name:''};
  w.faiths[name]=f;return f;
}
const faithText=f=>f?`${cap1(f.name)} worships ${f.god}. Its followers teach: ${f.tenets.map(t=>TENET[t.v][t.d>0?0:1]).join('; ')}. Its rite is ${f.rite}.`:'';
function cultureStep(w,k,sm){
  const d=Math.sqrt(k)*.015,kp=w.keepers&&w.keepers.length>0;
  for(const s of w.sets){
    const L=w.lines[s.ln];
    if(!s.cu)s.cu=L&&L.cult?{...L.cult}:seedCulture(L,(w.beings.find(b=>b.ln===s.ln)||{}).g);
    if(!s.base)s.base={...s.cu}; // the temperament it was founded with
    if(!s.inst)s.inst={};
    const cu=s.cu,tg={...s.base};
    // what the town lives through, and what its faith teaches, pull it toward a target; never past it
    if(s.enemy||(s.raided||0)>0){tg.ma+=.5;tg.co-=.25}
    if(kp)tg.pi+=.25;
    if((s.bel||0)>.5)tg.pi+=.4;
    if(w.outbreak)tg.ca+=.35;
    if(s.level>=4){tg.cu+=.25;tg.tr-=.15}
    const F=faithOf(w,s.creed,s);for(const t of F.tenets)tg[t.v]+=t.d*.3;
    const f=1-Math.pow(.997,k);
    for(const v of VALS){cu[v]+=(clamp(tg[v],-.95,.95)-cu[v])*f+gauss()*d;cu[v]=clamp(cu[v],-1,1)}
    // institutions grow out of values and knowledge, and wither when the values fade
    const used=Object.values(s.inst).reduce((a,x)=>a+x,0),room=Math.max(1,s.level*2-1); // a town supports only so much
    for(const id in INST){
      const I=INST[id],lv=s.inst[id]||0,val=cu[I.v]+(id==='art'?-cu.tr*.5:0);
      if(lv<3&&used<room&&s.level>=I.min+lv&&val>.25+lv*.2&&(!I.tech||lv===0||knows(L,I.tech))&&rnd()<pk(.002*(1+val),k)){
        s.inst[id]=lv+1;
        log(w,lv===0?`${s.name} founded ${I.names[0]}.`:`${s.name}'s ${I.names[lv-1].replace(/^(a|an|the) /,'')} grew into ${I.names[lv]}.`);
        if(lv+1===3&&AW)(AW.cult||(AW.cult=[])).push(`${s.name} on ${wname(w)} built ${I.names[2]}`);
      }else if(lv>0&&val<-.1&&rnd()<pk(.002,k)){s.inst[id]=lv-1;log(w,`${s.name} let its ${I.names[lv-1].replace(/^(a|an|the) /,'')} fall into ruin.`);if(!s.inst[id])delete s.inst[id]}
    }
    // a town's character changing is worth remembering
    const top=VALS.map(v=>[v,cu[v]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0],now=Math.abs(top[1])>.35?VAL[top[0]][top[1]>0?0:1]:'';
    if(!s.char){s.char=now||'-';s.charT=w.t}
    else if(now&&now!==s.char&&w.t-(s.charT||0)>3000){const o=s.char==='-'?null:VALS.find(v=>VAL[v].includes(s.char)),ov=o?Math.abs(cu[o]):0;if(Math.abs(top[1])>ov+.1){if(s.char!=='-'&&k===1)log(w,`${s.name} has become ${now}.`);s.char=now;s.charT=w.t}}
  }
  // culture travels along routes; storytellers carry it further
  for(const s of w.sets)for(const id of s.routes){const o=sm.get(id);if(!o||!o.cu||id<s.id)continue;const f=Math.min(.5,.006*k*(1+.5*((s.inst.art||0)+(o.inst.art||0))));for(const v of VALS){const m=(s.cu[v]+o.cu[v])/2;s.cu[v]+=(m-s.cu[v])*f;o.cu[v]+=(m-o.cu[v])*f}}
  // healing houses lengthen lives; granaries feed the hungry
  if(w.sets.some(s=>s.inst&&(s.inst.heal||s.inst.store)))for(const b of w.beings){
    if(!b.set||b.dead)continue;const t=sm.get(b.set);if(!t||!t.inst)continue;
    if(t.inst.heal)b.life+=30*k*.06*t.inst.heal;
    if(t.inst.store&&k===1&&b.e<rep(b.g)*.45&&t.store>4){b.e+=rep(b.g)*.25;t.store-=4}
  }
  for(const id in w.lines){const L=w.lines[id];if(L.alive>0)lineCulture(w,L)}
  // forget faiths nobody keeps any more
  if(w.faiths&&rnd()<pk(.01,k)){const kept=new Set(w.sets.map(s=>s.creed));for(const n in w.faiths)if(!kept.has(n))delete w.faiths[n]}
}
const pickRole=g=>g.ag>.62?'warden':g.ge>.6&&g.sp>1.2?'trader':rnd()<.45?'builder':'gatherer';
// Strategy genes are only judged where every being is simulated. In unseen time they drift
// gently and nothing selects them, so the forecast cannot invent a winner.
const STRAT=['mu','kt','inv','rt','lf'];
function mutateSeen(g,m){const c=mutate(g,m);for(const k of STRAT)if(g[k]!=null)c[k]=g[k]+(c[k]-g[k])*.2;return c}
function meanG(arr){const m={h:0,sp:0,se:0,sz:0,so:0,ag:0,ge:0,iq:0,mu:0,kt:0,inv:0,rt:0,lf:0};let c=0,s=0;for(const b of arr){const g=b.g;m.sp+=g.sp;m.se+=g.se;m.sz+=g.sz;m.so+=g.so;m.ag+=g.ag;m.ge+=g.ge;m.iq+=g.iq||0;m.mu+=g.mu||1;m.kt+=g.kt||26;m.inv+=g.inv||.42;m.rt+=g.rt||1;m.lf+=g.lf||1;const a=g.h*Math.PI/180;c+=Math.cos(a);s+=Math.sin(a)}const n=arr.length||1;for(const k in m)m[k]/=n;m.h=(Math.atan2(s,c)*180/Math.PI+360)%360;return m}

/* ---------- helpers ---------- */
const cellIdx=(x,y)=>clamp(y/CS|0,0,FH-1)*FW+clamp(x/CS|0,0,FW-1);
const foodAt=(w,x,y)=>w.food[cellIdx(x,y)];
const year=w=>Math.floor(w.t/100)+1,myear=()=>Math.floor(M.t/100)+1;
const rname=w=>w.spec.name.replace(/^The /,'the ');
const live=()=>M.order.map(id=>worlds[id]).filter(w=>w&&!w.gone);
const ulive=()=>M.uorder.map(id=>univ[id]).filter(U=>U&&!U.gone);
const genCount=()=>ulive().filter(U=>U.spec.kind!=='anchor').length;
const uname=U=>U?U.spec.name.replace(/^The /,'the '):'nowhere';
const wname=w=>{const U=w&&univ[w.u];return U?`${w.spec.name} in ${uname(U)}`:(w?w.spec.name:'nowhere')};
const uworlds=U=>U.planets.map(P=>worlds[P.id]).filter(w=>w&&!w.gone);
const uspec=w=>(univ[w.u]||w).spec;
// Older records worded the crowding law as if a universe held other universes, and still called
// universes realms. Their chronicles are reworded as they're read back.
const REWORD=[
  [/it now tolerates a more crowded multiverse, about (\d+) temporary universes/g,'it now holds steady until more than about $1 temporary universes exist alongside it'],
  [/it now tolerates a less crowded multiverse, about (\d+) temporary universes/g,'it now starts to strain once more than about $1 temporary universes exist alongside it'],
  [/Universes now tolerate about (\d+) temporary universes around them, (up|down) from (\d+)/g,'A universe now holds steady until more than about $1 temporary universes exist alongside it, $2 from $3'],
  [/new realms now bloom (more|less) readily than they did: ([\d.]+)× the rate of the first realms/g,'new universes now form $1 readily than they did: $2× the rate of the first universes'],
];
function reword(ch){for(const e of ch||[])if(e&&typeof e.t==='string')for(const [a,b] of REWORD)e.t=e.t.replace(a,b);return ch||[]}
function ulog(U,t){U.chron.unshift({y:Math.floor(U.t/100)+1,t});if(U.chron.length>80)U.chron.pop()}
// ---------- crowding ----------
// There is no fixed number of universes. Each universe carries two laws of its own: bud, how readily
// new universes bud from it, and room, how many temporary universes can exist alongside it before it
// strains. The more crowded the multiverse, the less often anything new blooms, and a universe
// crowded past its room comes apart sooner. Both laws cost a universe stability, both are inherited
// by the universes it gives rise to,
// and both drift, so the rule itself evolves: lineages whose laws suit the multiverse leave more heirs.
const R0={bud:1,room:6};
const rg=(sp,k)=>sp&&sp[k]!=null?sp[k]:R0[k];
const crowd=(sp,G)=>1/(1+(G/rg(sp,'room'))**2);
const strain=(sp,G)=>(.5+.5*rg(sp,'bud')**2)*(.4+.6*(rg(sp,'room')/R0.room)**2)*(1+.5*Math.max(0,G/rg(sp,'room')-1));
function crowdMean(){const L=ulive();const m={bud:0,room:0};for(const U of L){m.bud+=rg(U.spec,'bud')/L.length;m.room+=rg(U.spec,'room')/L.length}return m}
function crowdCheck(){
  const m=crowdMean(),b=M.cb||(M.cb={...m});
  if(Math.abs(m.room-b.room)>=1.5&&(m.room>b.room*1.25||m.room<b.room/1.25)){mlog(`The rule of crowding has shifted. A universe now holds steady until more than about ${Math.round(m.room)} temporary universes exist alongside it, ${m.room>b.room?'up':'down'} from ${Math.round(b.room)}.`);b.room=m.room}
  if(m.bud>b.bud*1.4||m.bud<b.bud/1.4){mlog(`Across the multiverse, new universes now form ${m.bud>b.bud?'more':'less'} readily than they did: ${R2(m.bud)}× the rate of the first universes.`);b.bud=m.bud}
}
const fmt=n=>Math.round(n).toLocaleString();
const cap1=s=>s[0].toUpperCase()+s.slice(1);
function log(w,t,you){w.chron.unshift({y:year(w),t,you:you?1:0});if(w.chron.length>150)w.chron.pop();HK.log(w,t,you)}
function mlog(t,you){M.chron.unshift({y:myear(),t,you:you?1:0});if(M.chron.length>150)M.chron.pop();if(AW)AW.m.push(t);HK.mlog(t,you)}
function quirkMods(sp){const q=sp.quirks||[];return{sense:(q.includes('gloomy')?.65:1)*(q.includes('sharp')?1.4:1),speed:q.includes('swift')?1.3:1,cost:(q.includes('hungry')?1.25:1)*(q.includes('light')?.7:1),regrow:(q.includes('fertile')?1.5:1)*(q.includes('abundant')?1.8:1),move:q.includes('tidal')?1:0,chaos:q.includes('wild')?.35:0,still:q.includes('still')?1:0,veil:q.includes('veiled')?1:0,open:q.includes('open')?1:0}}
function newLine(w,g,origin,parent=0){const PL=parent&&w.lines[parent];const L={id:w.nid++,name:word(2+(rnd()<.4)),h:g.h,origin,parent,born:w.t,alive:0,peak:0,ann:origin==='founding',dead:false,place:'',k:PL?PL.k*.8:0,tech:PL?[...PL.tech]:[],beh:PL&&PL.beh?{...PL.beh}:null,traits:PL&&PL.traits?[...PL.traits]:[]};w.lines[L.id]=L;return L}
function mk(w,x,y,g,ln,gen,e){
  const L=w.lines[ln];
  const b={id:w.nid++,x:clamp(x,6,W-6),y:clamp(y,6,H-6),vx:0,vy:0,e,age:0,life:(1800+rnd()*1600)*(knows(L,'med')?1.3:1)*(g.lf||1),g,ln,gen,kids:0,kills:0,set:0,role:'',cool:100+rnd()*100,name:word(2),cargo:0,trip:0,goal:0,dead:0,by:0,gone:'',mx:0,my:0,mv:0};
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
function genSpec(kind,par){
  let name,n=0;do{name='The '+pick(RA)+' '+pick(RN)}while(ulive().some(U=>U.spec.name===name)&&++n<40);
  const qs=Object.keys(QUIRKS);let q=[];
  if(par){q=(par.quirks||[]).filter(()=>rnd()<.85);if(rnd()<.3){const k=pick(qs);if(!q.includes(k))q.push(k)}}
  else{const nq=kind==='pocket'?1+(rnd()<.5?1:0):rnd()<.6?1:0;while(q.length<nq){const k=pick(qs);if(!q.includes(k))q.push(k)}}
  const base=kind==='pocket'?400+rnd()*800:3000+rnd()*9000,pl=par&&par.decay&&par.kind===kind?1/par.decay:0,life=pl?clamp(pl*Math.exp(gauss()*.25),kind==='pocket'?200:1500,kind==='pocket'?4000:30000):base;
  const blurb=(kind==='pocket'?'A pocket reality, small, young and unstable':'A dimension that unfolded on its own')+(q.length?'. Here '+q.map(k=>QUIRKS[k]).join(', and '):'')+'.';
  const spec={id:'r'+(M.nid++),kind,name,blurb,blobs:kind==='pocket'?2+(rnd()*4|0):4+(rnd()*6|0),regrow:.0045+rnd()*.0035,start:kind==='dimension'&&rnd()<.5?2:0,em:kind==='pocket'?2.5:1.6,hostile:rnd()<.25?1:0,quirks:q,tint:[rnd()*360|0],decay:1/life,born:M.t,gen:1};
  spec.bud=R2(par?clamp(rg(par,'bud')*Math.exp(gauss()*.15),.25,3):R0.bud);spec.room=R2(par?clamp(rg(par,'room')*Math.exp(gauss()*.12),2,24):R0.room);
  if(par){spec.parent=par.name;spec.gen=(par.gen||1)+1;spec.blobs=clamp(Math.round((par.blobs||6)+gauss()*1.2),2,12);spec.regrow=clamp((par.regrow||.006)*Math.exp(gauss()*.15),.003,.011);spec.em=clamp((par.em||1.6)*Math.exp(gauss()*.2),.5,4);spec.hostile=rnd()<.1?1-(par.hostile||0):(par.hostile||0);spec.tint=[((par.tint?par.tint[0]:180)+gauss()*30+360)%360|0];spec.blurb=blurb.replace(/^A (pocket reality|dimension)[^.]*/,m=>m+`, descended from ${par.name.replace(/^The /,'the ')}`)}
  return spec;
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
  if(spec.kind==='anchor'||spec.relic){const rb=pick(w.blobs),ra=rnd()*6.28;w.relic={x:clamp(rb.x+Math.cos(ra)*rb.r*1.3,60,W-60),y:clamp(rb.y+Math.sin(ra)*rb.r*1.3,60,H-60),found:''}}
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
// ---------- universes, galaxies and planets ----------
// Every universe holds galaxies, and every galaxy holds planets. Planets with a livable climate are
// worlds where beings live, evolve and build; barren rocks, gas giants and molten worlds are only
// scenery. A planet's laws are its universe's laws with a twist from its own climate. Life starts on a
// few planets and spreads: it sparks on its own, and peoples who learn spaceflight carry it further.
const CLIM={
  temperate:{name:'a temperate world',hab:1,regrow:1,em:1,q:[],dh:0,blobs:[4,8],w:4},
  verdant:{name:'a verdant world',hab:1,regrow:1.25,em:1.4,q:[],dh:-40,blobs:[5,9],w:5},
  ocean:{name:'an ocean world',hab:1,regrow:1.1,em:1.2,q:['tidal'],dh:20,blobs:[4,8],w:4},
  fungal:{name:'a fungal world',hab:1,regrow:1.15,em:1.6,q:['wild'],dh:120,blobs:[4,8],w:2},
  twilight:{name:'a twilight world',hab:1,regrow:.85,em:1,q:['gloomy'],dh:90,blobs:[3,7],w:3},
  storm:{name:'a storm world',hab:1,regrow:.95,em:.9,q:['hungry'],dh:60,blobs:[3,6],w:2},
  desert:{name:'a desert world',hab:1,regrow:.7,em:.7,q:['swift'],dh:-150,blobs:[2,5],w:3},
  ice:{name:'an ice world',hab:1,regrow:.65,em:.6,q:['gloomy'],dh:-170,blobs:[2,5],w:2},
  barren:{name:'a barren rock',hab:0,w:4},gas:{name:'a gas giant',hab:0,w:3},molten:{name:'a molten world',hab:0,w:2}
};
const CK=Object.keys(CLIM);
function pickClim(){let t=0;for(const k of CK)t+=CLIM[k].w;let r=rnd()*t;for(const k of CK){r-=CLIM[k].w;if(r<=0)return k}return 'barren'}
const GA=['Veil','Ashen','Silver','Hollow','Bright','Drowned','Burning','Quiet','Woven','Lantern','Tidal','Amber','Glass','Iron','Pale','Sable','Crimson','Winter','Sunken','Thorn'];
const GN=['Spiral','Wheel','Crown','Cloud','Spindle','Bloom','Ring','Vortex','Fan','Eye','Coil','Lens'];
const pName=()=>word(2+(rnd()<.35?1:0));
function placeGals(n){const out=[];for(let i=0;i<n;i++){let best=null,bd=-1;for(let k=0;k<40;k++){const p={x:.1+rnd()*.8,y:.14+rnd()*.72};const d=out.length?Math.min(...out.map(o=>Math.hypot(o.x-p.x,o.y-p.y))):1;if(d>bd){bd=d;best=p}}out.push(best)}return out}
function planetSpec(U,P,start){
  const C=CLIM[P.clim]||CLIM.verdant,us=U.spec;
  if(!P.blobs)P.blobs=C.blobs[0]+(rnd()*(C.blobs[1]-C.blobs[0]+1)|0);
  if(P.hue==null)P.hue=Math.round(gauss()*18);
  return{id:P.id,kind:'planet',u:U.id,name:P.name,clim:P.clim,blobs:P.blobs,regrow:(us.regrow||.006)*C.regrow,start:start||0,em:(us.em||1.6)*C.em,hostile:us.hostile||0,quirks:[...new Set([...(us.quirks||[]),...C.q])],tint:[((((us.tint?us.tint[0]:180)+C.dh+P.hue)%360)+360)%360|0],relic:P.relic||0,blurb:`${cap1(C.name)} in ${uname(U)}.`};
}
function syncPlanet(w){const U=univ[w.u],P=U&&U.planets.find(p=>p.id===w.id);if(!U||!P)return;w.spec=planetSpec(U,P,0);w.qm=quirkMods(w.spec);w.pal=palette(w.spec.tint[0]);if(U.dying)w.dying=1}
function syncUniverse(U){for(const w of uworlds(U))syncPlanet(w)}
function makePlanet(U,P,start){const w=makeWorld(planetSpec(U,P,start));w.u=U.id;worlds[P.id]=w;M.order.push(P.id);return w}
// home: an older one-world realm becoming this universe's home planet (from records made before galaxies)
function makeUniverse(spec,home){
  const U={id:spec.id,spec,stab:1,dying:0,gone:0,t:0,chron:[],galaxies:[],planets:[],pn:1};univ[U.id]=U;M.uorder.push(U.id);
  const k=spec.kind,ng=k==='pocket'?1+(rnd()<.4?1:0):k==='anchor'?7+(rnd()*3|0):5+(rnd()*4|0),np=k==='pocket'?[3,7]:k==='anchor'?[8,12]:[7,11];
  const pos=placeGals(ng),used=new Set();
  for(let i=0;i<ng;i++){
    let name,n=0;do{name=`the ${pick(GA)} ${pick(GN)}`}while(used.has(name)&&++n<40);used.add(name);
    const G={id:'g'+(i+1),name,x:R2(pos[i].x),y:R2(pos[i].y),r:R2(.06+rnd()*.06),hue:((((spec.tint?spec.tint[0]:180)+gauss()*45)%360)+360)%360|0,arms:2+(rnd()*4|0),tilt:R2(rnd()*6.28),spin:rnd()<.5?1:-1};
    U.galaxies.push(G);
    const cnt=np[0]+(rnd()*(np[1]-np[0]+1)|0);
    for(let j=0;j<cnt;j++)U.planets.push({id:`${U.id}.p${U.pn++}`,name:pName(),g:G.id,orbit:R2(.18+rnd()*.78),ang:R2(rnd()*6.283),clim:pickClim(),size:R2(.6+rnd()*.8)});
  }
  let hab=U.planets.filter(P=>CLIM[P.clim].hab);
  if(!hab.length){U.planets[0].clim='verdant';hab=[U.planets[0]]}
  const shuffled=hab.slice().sort(()=>rnd()-.5);
  const seeds=home?[]:k==='anchor'&&spec.start?shuffled.slice(0,3+(rnd()*3|0)):k==='dimension'&&spec.start?shuffled.slice(0,1+(rnd()*2|0)):[];
  if(home){const P=shuffled[0];P.id=home.id;P.home=1;P.clim='temperate';if(home.name)P.name=home.name;if(k==='anchor')P.relic=1}
  else if(k==='anchor')(seeds[0]||shuffled[0]).relic=1;
  for(const P of hab){
    if(home&&P.home){const w=home.make();w.u=U.id;worlds[P.id]=w;M.order.push(P.id);syncPlanet(w);continue}
    makePlanet(U,P,seeds.includes(P)?2+(rnd()*2|0):0);
  }
  return U;
}
// ---------- backdoors ----------
// Every realm is a universe of its own, sealed from the others. The only ways between them are
// backdoors: the System's own maintenance passages, ones forged by peoples who learned keycraft, and
// ones an Exception writes. Using one takes a key. The System watches its backdoors, and a crossing it
// catches is a violation: Keepers are sent after whoever came through, and a forged backdoor is
// sealed as soon as the System finds it.
const DOOR={natural:'maintenance backdoor',gate:'forged backdoor',exc:'backdoor written by an Exception'};
function watchOf(w,r){
  let v=r.kind==='natural'?.6+.45*S.order:r.kind==='exc'?(excLives()?0:.95):r.seen?.95:.2+.3*S.order;
  if(w.qm.open)v*=.2;if((M.blind||0)>M.t)v*=.2;return Math.min(.97,v);
}
// Only three kinds of being can use a backdoor: an Exception, the Keymaker, and whoever holds one of
// the Keymaker's keys.
const hasKey=(w,b)=>!!(b.exc||b.km||b.key);
// Anyone with a key can try to sneak through. How likely the System is to notice depends on the
// backdoor and on the one sneaking: small, clever beings alone slip by; big ones and groups don't.
function noticeOf(w,r,b){const L=w.lines[b.ln],sh=L&&L.traits&&L.traits.includes('shadow');return clamp(watchOf(w,r)*(.55+.45*b.g.sz/4.2)*(1-.45*(b.g.iq||0))*(b.grp?1.35:1)*(sh?.7:1),0,.98)}
function addRift(w,to,x,y,kind,sid,life){
  if(x==null){const b=pick(w.blobs),a=rnd()*6.283;x=b?b.x+Math.cos(a)*b.r*.9:W/2;y=b?b.y+Math.sin(a)*b.r*.9:H/2}
  const r={id:w.nid++,x:clamp(x,60,W-60),y:clamp(y,60,H-60),to,kind,sid:sid||0,life:life||(kind==='natural'?10000+rnd()*30000:1e12)};
  w.rifts.push(r);return r;
}
function nearestRift(w,b){let best=null,bd=1e12;for(const r of w.rifts){if(!worlds[r.to]||worlds[r.to].gone)continue;const d=(r.x-b.x)**2+(r.y-b.y)**2;if(d<bd){bd=d;best=r}}return best}
function birth(kind,host,x,y,maker){
  if(genCount()>=HARDGEN)return null;
  if(!host){const L=live();let t=L.reduce((a,o)=>a+o.beings.length+20,0),r=rnd()*t;for(const o of L){r-=o.beings.length+20;if(r<=0){host=o;break}}host=host||L[0]}
  const HU=host&&univ[host.u];
  const spec=genSpec(kind,HU&&HU.spec);if(maker)spec.maker=maker.name;
  const U=makeUniverse(spec),cand=uworlds(U),tw=pick(cand.filter(o=>o.beings.length))||pick(cand);
  if(host&&tw){const dk=maker&&maker.exc?'exc':'natural',r=addRift(host,tw.id,x,y,dk,0,3e6);addRift(tw,host.id,null,null,dk,0,3e6);if(!maker)log(host,`The System opened a maintenance backdoor in ${placeOf(host,r.x,r.y)}. Behind it lies a new universe, a ${kind==='pocket'?'pocket reality':'dimension'}: ${spec.name}.`)}
  const size=`${U.galaxies.length} ${U.galaxies.length===1?'galaxy':'galaxies'} and ${U.planets.length} planets`;
  ulog(U,`${spec.name} came into being with ${size}. ${spec.blurb}`);
  mlog(maker?(maker.exc?`${maker.name} wrote a new universe into being: ${spec.name}, with ${size}.`:`The ${maker.name} line folded a new universe into being: ${spec.name}, with ${size}.`):`A new ${kind==='pocket'?'pocket reality':'dimension'} bloomed into being: ${spec.name}${HU?`, born of ${uname(HU)} and heir to its laws`:''}, with ${size}.${spec.quirks.length?' Here '+spec.quirks.map(qtext).join(', and ')+'.':''}`);
  if(AW)AW.born.push(spec.name);
  HK.realms();return tw;
}
function collapse(U){
  const others=live().filter(o=>o.u!==U.id);let esc=0,lost=0;
  for(const w of uworlds(U)){
    for(const b of w.beings)if(b.exc&&!b.dead&&!b.crossed&&others.length){const to=pick(others),r=addRift(w,to.id,b.x,b.y,'exc',0,1e12);addRift(to,w.id,null,null,'exc',0,1e12);b.via=r.id;excNote(w,b,`wrote itself a way out of ${uname(U)} as it collapsed, into ${wname(to)}`,true);travel(w,b,to.id,true)}
    for(const b of [...w.beings]){
      if(b.dead||b.crossed)continue;
      const r=hasKey(w,b)&&esc<12?nearestRift(w,b):null;
      if(r){b.via=r.id;travel(w,b,r.to,true);esc++}else lost++;
    }
  }
  U.gone=1;U.dying=1;
  const ids=new Set(U.planets.map(P=>P.id));
  for(const o of others)o.rifts=o.rifts.filter(r=>!ids.has(r.to));
  for(const id of ids){const w=worlds[id];if(!w)continue;w.gone=1;w.dying=1;delete worlds[id];const i=M.order.indexOf(id);if(i>=0)M.order.splice(i,1);HK.gone(id)}
  HK.collapse(U);
  const j=M.uorder.indexOf(U.id);if(j>=0)M.uorder.splice(j,1);delete univ[U.id];
  mlog(`${U.spec.name} collapsed after ${fmt(U.t/100)} years, taking ${U.planets.length} planets with it. ${fmt(lost)} beings were lost${esc?`, and ${esc} who held keys escaped through backdoors`:''}.`);
  if(AW)AW.gone.push(U.spec.name);
  if(cur&&ids.has(cur.id))HK.curGone(cur,live());
  HK.realms();
}
function driftLaws(U){
  const sp=U.spec={...U.spec,quirks:[...(U.spec.quirks||[])],tint:[...(U.spec.tint||[180])]},qs=Object.keys(QUIRKS),r=rnd();let what='';
  if(r<.32){const old=sp.regrow;sp.regrow=clamp(old*Math.exp(gauss()*.15),.003,.011);what=sp.regrow>old?'food now grows back faster':'food now grows back more slowly'}
  else if(r<.56){const k=pick(qs);if(sp.quirks.includes(k)){sp.quirks=sp.quirks.filter(x=>x!==k);what=`it is no longer true that ${QUIRKS[k]}`}else{sp.quirks=[...sp.quirks,k];what=`now ${QUIRKS[k]}`}}
  else if(r<.66){sp.em=clamp((sp.em||1)*Math.exp(gauss()*.25),.5,4);what='life now sparks '+(rnd()<.5?'more':'less')+' readily'}
  else if(r<.73){const o=rg(sp,'bud');sp.bud=R2(clamp(o*Math.exp(gauss()*.2),.25,3));what=sp.bud>o?'new universes now bud from it more readily':'new universes now bud from it less readily'}
  else if(r<.8){const o=rg(sp,'room');sp.room=R2(clamp(o*Math.exp(gauss()*.15),2,24));what=sp.room>o?`it now holds steady until more than about ${Math.round(sp.room)} temporary universes exist alongside it`:`it now starts to strain once more than about ${Math.round(sp.room)} temporary universes exist alongside it`}
  else{sp.tint=[((sp.tint[0]+gauss()*25)+360)%360|0];what='even its light has changed colour'}
  sp.blurb=(sp.blurb||'').replace(/ Here [^]*$/,'').replace(/\.$/,'')+'.'+(sp.quirks.length?' Here '+sp.quirks.map(qtext).join(', and ')+'.':'');
  syncUniverse(U);
  ulog(U,`The laws of ${uname(U)} shifted: ${what}.`);for(const w of uworlds(U))if(w.beings.length)log(w,`The laws of ${uname(U)} shifted: ${what}.`);
  if(r<.8)mlog(`The laws of ${uname(U)} shifted: ${what}.`);
}
// ---------- the Exception ----------
// Very rarely the System produces a being it never meant to: an Exception. It is stronger, faster and
// cleverer than anything before it, and it can write its own code: new laws for its universe, its own
// backdoors, knowledge its people never earned, whole new universes, even blind spots in the System
// itself. The first time it does, the System flags it and sends Keepers. It can return them to the
// source with a touch, but every Keeper it returns teaches the System something. It ends when the
// Keepers correct it or when it returns to the source of its own accord. The code it wrote remains
// until the System patches it out.
const excLives=()=>!!M.exc;
// Pages forecast on their own, so only the shared record (the tick) may create or end an Exception.
const AUTH={on:true};
// The odds of an Exception grow as a cycle ages, so cycles last a few real days. Median about 200,000 years.
const excRate=()=>2.6e-16*(M.t/100)**2;
function excFind(){const e=M.exc,w=e&&worlds[e.w];return w?{w,b:w.beings.find(b=>b.exc&&!b.dead&&!b.crossed)}:null}
function makeException(){
  const C=live().filter(w=>!w.dying&&w.beings.length>60);if(!C.length)return;
  let t=C.reduce((a,w)=>a+w.beings.length,0),r=rnd()*t,w=C[0];for(const o of C){r-=o.beings.length;if(r<=0){w=o;break}}
  const par=pick(w.beings.filter(b=>!b.dead&&!b.anom&&!b.cor&&!b.crossed));if(!par)return;
  const g={...par.g,sp:2.9,se:200,sz:Math.max(1,par.g.sz),iq:1,ge:Math.max(.6,par.g.ge),lf:1};
  const b=mk(w,par.x+gauss()*8,par.y+gauss()*8,g,par.ln,par.gen+1,rep(g)*2);
  M.excN=(M.excN||0)+1;
  Object.assign(b,{exc:M.excN,name:word(2),life:200000+rnd()*200000,pow:1,flag:0,cool:1e9,br:par.br?Float32Array.from(par.br):null});
  w.beings.push(b);const L=w.lines[b.ln];
  M.exc={w:w.id,id:b.id,n:M.excN,name:b.name,born:M.t,acts:[]};
  log(w,`${b.name} was born to the ${L?L.name:'lost'} line. The System made it, but not on purpose: it is faster, keener and cleverer than anything that has ever lived.`);
  mlog(`The System produced something it never meant to: ${b.name}, born to the ${L?L.name+' line':'lost'} on ${wname(w)}. It is the ${ord(M.excN)} Exception.`);
  if(AW)(AW.exc||(AW.exc=[])).push(`${b.name} was born in ${rname(w)}: the ${ord(M.excN)} Exception`);
  if(w===cur)HK.glitch(20);
}
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function excNote(w,b,t,big){M.exc&&M.exc.acts.unshift(t);if(M.exc&&M.exc.acts.length>8)M.exc.acts.length=8;log(w,`${b.name} ${t}.`);if(big)mlog(`${b.name} ${t}.`);if(big&&AW)(AW.exc||(AW.exc=[])).push(`${b.name} ${t}`);if(w===cur)HK.glitch(8)}
function setLaws(U,quirks){U.spec={...U.spec,quirks};U.spec.blurb=(U.spec.blurb||'').replace(/ Here [^]*$/,'').replace(/\.$/,'')+'.'+(quirks.length?' Here '+quirks.map(qtext).join(', and ')+'.':'');syncUniverse(U)}
function excFlag(w,b){if(b.flag)return;b.flag=1;b.hunted=1;mlog(`The System flagged ${b.name} as an Exception on ${wname(w)}. Keepers are being sent.`);log(w,`The System flagged ${b.name}. Keepers are being sent.`)}
function excTurn(w,b,yrs,exact){
  if(!M.exc||M.exc.n!==b.exc)return;
  M.exc.w=w.id;M.exc.id=b.id;
  if(rnd()<pk(.004,yrs)){
    const r=rnd(),L=w.lines[b.ln],U=univ[w.u],sp=U?U.spec:w.spec;
    if(r<.3&&U){ // write a law for its whole universe
      const bad=(sp.quirks||[]).filter(q=>q==='hungry'||q==='gloomy');
      if(bad.length&&rnd()<.4){const q=pick(bad);setLaws(U,sp.quirks.filter(x=>x!==q));excNote(w,b,`erased a law of ${uname(U)}: it is no longer true that ${QUIRKS[q]}`,true)}
      else{const opts=Object.keys(XLAWS).filter(q=>!(sp.quirks||[]).includes(q));if(opts.length){const q=pick(opts);setLaws(U,[...(sp.quirks||[]),q]);excNote(w,b,`rewrote the code of ${uname(U)}: now ${XLAWS[q]}`,true)}}
    }else if(r<.5){ // write a backdoor into another universe
      const o=live().filter(x=>x.u!==w.u&&!x.dying&&x.beings.length&&!w.rifts.some(d=>d.to===x.id&&d.kind==='exc'));
      if(o.length){const to=pick(o);addRift(w,to.id,b.x+gauss()*30,b.y+gauss()*30,'exc',0,1e12);addRift(to,w.id,null,null,'exc',0,1e12);excNote(w,b,`wrote a backdoor from ${wname(w)} to ${wname(to)} that the System cannot see`,true)}
    }else if(r<.62){ // go through one
      const d=w.rifts.filter(x=>x.kind==='exc'&&worlds[x.to]&&!worlds[x.to].gone);
      if(d.length){const via=pick(d),to=worlds[via.to];b.via=via.id;excNote(w,b,`stepped through its own backdoor into ${wname(to)}`,true);travel(w,b,to.id,true);return}
    }else if(r<.77){ // knowledge nobody earned
      if(L){const miss=TECH.filter(T=>!L.tech.includes(T.id)&&T.id!=='make').slice(0,2);if(miss.length){L.tech.push(...miss.map(T=>T.id));L.k=Math.max(L.k,Math.max(...miss.map(T=>T.k)));excNote(w,b,`gave the ${L.name} line knowledge they hadn't earned: ${miss.map(T=>T.name).join(' and ')}`,false)}}
    }else if(r<.87){ // heal its people
      let n=0;for(const x of w.beings)if(x.ln===b.ln&&!x.dead){x.e=Math.max(x.e,rep(x.g)*1.3);x.cor=0;n++}
      if(n)excNote(w,b,`rewrote the bodies of ${n} of its people: none of them are hungry or corrupted now`,false);
    }else if(r<.95){ // write a universe
      if(genCount()<HARDGEN){const nw=birth('dimension',w,b.x,b.y,{name:b.name,exc:1}),NU=nw&&univ[nw.u];if(NU){setLaws(NU,[...new Set([...(NU.spec.quirks||[]),...(sp.quirks||[]).filter(q=>XLAWS[q])])]);M.exc.acts.unshift(`wrote ${NU.spec.name} into being`)}}
    }else{ // a blind spot in the System itself
      M.blind=Math.max(M.blind||0,M.t)+10000;excNote(w,b,`blinded the System: for the next hundred years it can barely watch its backdoors`,true);
    }
    b.pow=Math.min(4,(b.pow||1)+.08);
    excFlag(w,b);
  }
  if(!exact&&b.flag&&S.order>0){
    const v=kver(),st=v.sp*v.reach*v.pack*(khas('exproto')?3:1)*S.order*2.5;
    kinc('exception',Math.min(4,yrs*.15));
    if(AUTH.on&&rnd()<pk(.0004*st/(b.pow||1),yrs))excEnd(w,b,'corrected');
  }
}
function excContact(w,b,k){
  if(k.met)return;k.met=1;
  const v=kver(),p=.0012*v.sp*v.reach*(khas('exproto')?3:1)/(b.pow||1);
  if(AUTH.on&&rnd()<p){kinc('ok',3);excEnd(w,b,'corrected');return}
  k.ret=RET;kinc('exception');
  if(!w.excSaid||w.t-w.excSaid>300){w.excSaid=w.t;log(w,`${b.name} returned a Keeper to the source with a touch.`)}
}
function excEnd(w,b,how){
  if(b.excEnd)return;b.excEnd=how;b.dead=how==='corrected'?'corrected by the Keepers':'returned to the source';
  const e=M.exc,years=e?Math.floor((M.t-e.born)/100):0;
  for(const o of live())for(const r of o.rifts)if(r.kind==='exc'){r.kind='gate';r.seen=1}
  (M.exh||(M.exh=[])).unshift({n:b.exc,name:b.name,y0:e?Math.floor(e.born/100):0,years,how,acts:e?e.acts.slice(0,4):[]});if(M.exh.length>20)M.exh.length=20;
  M.exc=null;M.excLast=M.t;
  const t=how==='corrected'?`The Keepers caught ${b.name} after ${fmt(years)} years and returned it to the source.`:`${b.name} returned to the source of its own accord after ${fmt(years)} years.`;
  log(w,t);mlog(t+' The System will reload.');if(AW)(AW.exc||(AW.exc=[])).push(t.replace(/\.$/,''));
  if(w===cur)HK.glitch(30);
  // An Exception's return to the source reloads the System into a new cycle, at the next safe moment.
  M.reload={by:b.name,how,when:Date.now()};
}
// ---------- the Keymaker ----------
// Keycraft can't be researched. Only ever one being knows it: the Keymaker, who rises very rarely from
// an exceptionally clever mind in a people that keeps archives. It makes keys one at a time and gives
// them to others. Only key holders, the Keymaker and an Exception can use a backdoor. Keys aren't
// inherited; they are lost when their holder dies. Now and then the Keymaker cuts a new backdoor.
// When the System catches someone with one of its keys it may trace the key back, flag the Keymaker
// and send Keepers. If the Keymaker dies, no new keys are made until, long after, another rises.
function kmFind(){const k=M.km,w=k&&worlds[k.w];return w?{w,b:w.beings.find(b=>b.km&&!b.dead&&!b.crossed)}:null}
function makeKeymaker(){
  const C=[];for(const w of live())for(const id in w.lines){const L=w.lines[id];if(L.alive>=30&&knows(L,'arch'))C.push([w,L])}
  if(!C.length)return;const [w,L]=pick(C);
  const mem=w.beings.filter(b=>b.ln===L.id&&!b.dead&&!b.crossed&&!b.anom&&!b.exc).sort((a,b)=>(b.g.iq||0)-(a.g.iq||0));const b=mem[0];
  if(!b||(b.g.iq||0)<.75)return;
  Object.assign(b,{km:1,life:b.age+600000+rnd()*600000,cool:1e9});
  M.km={w:w.id,id:b.id,name:b.name,born:M.t,keys:0,doors:0,flag:0,ln:b.ln};M.kmN=(M.kmN||0)+1;
  log(w,`${b.name} of the ${L.name} line worked out how keys are made. Nobody else alive knows it.`);
  mlog(`${b.name} of the ${L.name} line on ${wname(w)} became the Keymaker. Only one being ever holds keycraft.`);
  if(AW)(AW.exc||(AW.exc=[])).push(`${b.name} in ${rname(w)} became the Keymaker`);
}
function kmTrace(){const f=kmFind();if(!f||!f.b||M.km.flag)return;M.km.flag=1;f.b.flag=1;f.b.hunted=1;mlog(`The System traced a key back to its maker. ${f.b.name}, the Keymaker, has been flagged on ${wname(f.w)}.`);log(f.w,`The System traced its keys back to ${f.b.name}. Keepers are coming.`);if(S.order>0)for(let i=0;i<Math.max(2,Math.round(S.order*5*kver().pack));i++)f.w.keepers.push(spawnKeeper({t:'b',id:f.b.id}))}
function kmTurn(w,b,yrs,exact){
  if(!M.km||M.km.id!==b.id&&M.km.w!==w.id)return;M.km.w=w.id;M.km.id=b.id;
  // make a key and hand it to someone: usually its own people, sometimes a stranger who asked
  const n=Math.min(6,Math.floor(yrs*.15)+(rnd()<(yrs*.15)%1?1:0));
  for(let i=0;i<n;i++){
    const own=rnd()<.7,cand=w.beings.filter(x=>!x.dead&&!x.crossed&&!x.key&&!x.km&&!x.exc&&(own?x.ln===b.ln:x.ln!==b.ln));
    const to=cand.length?pick(cand):null;if(!to)continue;to.key=1;M.km.keys++;
    if(M.km.keys<=3||M.km.keys%25===0)log(w,`${b.name} the Keymaker made a key and gave it to ${to.name}${own?'':', a stranger'}.${M.km.keys>1?` That makes ${fmt(M.km.keys)} keys.`:''}`);
  }
  // now and then, cut a new backdoor
  if(rnd()<pk(.0008,yrs)){const o=live().filter(x=>x.u!==w.u&&!x.dying&&x.beings.length);if(o.length){const to=pick(o);addRift(w,to.id,b.x+gauss()*40,b.y+gauss()*40,'gate',0);M.km.doors++;log(w,`${b.name} the Keymaker cut a new backdoor, to ${wname(to)}. The System doesn't know about it yet.`);mlog(`The Keymaker cut a new backdoor from ${wname(w)} to ${wname(to)}.`)}}
  // flagged and hunted: it may slip away through a backdoor of its own
  if(b.flag&&w.rifts.length&&rnd()<pk(.02,yrs)){const r=nearestRift(w,b);if(r){b.via=r.id;log(w,`${b.name} the Keymaker slipped away through a backdoor.`);travel(w,b,r.to,true);return}}
  if(!exact&&b.flag&&S.order>0&&AUTH.on&&rnd()<pk(.0003*kver().sp*kver().reach*S.order*2,yrs))kmEnd(w,b,'deleted');
}
function kmEnd(w,b,how){
  if(b.kmEnd)return;b.kmEnd=how;b.dead=how==='deleted'?'deleted by the Keepers':'died';
  const k=M.km;M.km=null;M.kmLast=M.t;
  const t=how==='deleted'?`The Keepers deleted ${b.name}, the Keymaker, after ${fmt(k?k.keys:0)} keys. No new keys will be made.`:`${b.name}, the Keymaker, died after making ${fmt(k?k.keys:0)} keys. Nobody else knows how.`;
  log(w,t);mlog(t);if(AW)(AW.exc||(AW.exc=[])).push(t.replace(/\.$/,''));
}
function kmSave(){const f=kmFind();if(!f||!f.b)return M.km?{...M.km}:null;const b=f.b;return{...M.km,x:Math.round(b.x),y:Math.round(b.y),age:b.age|0,life:b.life|0,ln:b.ln,gen:b.gen|0,g:RG(b.g)}}
function kmRestore(){const k=M.km,w=k&&worlds[k.w];if(!k)return;if(!w||!k.g){M.km=null;return}if(w.beings.some(b=>b.km))return;if(!w.lines[k.ln]){const L=newLine(w,k.g,'stranger');k.ln=L.id}const b=mk(w,k.x,k.y,{...k.g},k.ln,k.gen||0,rep(k.g)*1.5);Object.assign(b,{km:1,name:k.name,age:k.age||0,life:k.life||100000,flag:k.flag||0,hunted:k.flag||0,cool:1e9});w.beings.push(b);k.id=b.id}
function multiYear(years){
  if(!AUTH.on)return; // pages only forecast their own planet; the shared record runs the multiverse
  checkReload();
  if(!M.km&&M.t-(M.kmLast||-1e9)>3000000&&rnd()<pk(.00002,years))makeKeymaker();
  if(!M.exc&&rnd()<pk(excRate(),years))makeException();
  for(const U of ulive())if(!excLives()&&(U.spec.quirks||[]).some(q=>XLAWS[q])&&rnd()<pk(.0008,years)){const q=pick(U.spec.quirks.filter(q=>XLAWS[q]));setLaws(U,U.spec.quirks.filter(x=>x!==q));mlog(`The System patched out an Exception's law in ${uname(U)}: it is no longer true that ${XLAWS[q]}.`)}
  kcheck();
  for(const U of ulive()){
    U.t+=years*100;
    {const ws=uworlds(U);U.nl=ws.filter(w=>w.beings.length).length||1;U.mk=ws.filter(w=>w.sets.some(s=>s.level>=5&&knows(w.lines[s.ln],'make'))).length||1}
    if(U.spec.kind!=='anchor'){
      U.stab-=U.spec.decay*years*strain(U.spec,genCount());
      if(!U.dying&&U.stab<.12){U.dying=1;for(const w of uworlds(U)){w.dying=1;if(w.beings.length)log(w,`${cap1(uname(U))} is coming apart. Anyone holding a key is leaving.`)}ulog(U,`${U.spec.name} began to come apart.`);mlog(`${U.spec.name} began to collapse.`)}
      if(U.stab<=0){collapse(U);continue}
    }
    if(rnd()<pk(.0025,years))driftLaws(U);
    // the System keeps a couple of maintenance backdoors out of every universe
    const mine=uworlds(U),out=mine.reduce((a,w)=>a+w.rifts.filter(r=>r.kind==='natural').length,0);
    if(out<2&&rnd()<pk(.002,years)){const from=pick(mine.filter(w=>w.beings.length))||pick(mine),opts=live().filter(o=>o.u!==U.id&&o.beings.length);if(from&&opts.length){const to=pick(opts),r=addRift(from,to.id,null,null,'natural');log(from,`The System opened a maintenance backdoor in ${placeOf(from,r.x,r.y)}, leading to ${wname(to)}.`)}}
  }
  for(const U of ulive()){
    if(U.dying||U.gone)continue;const G=genCount();if(G>=HARDGEN)break;
    const c=crowd(U.spec,G)*rg(U.spec,'bud'),host=pick(uworlds(U).filter(w=>w.beings.length))||pick(uworlds(U));if(!host)continue;
    if(rnd()<pk(.0003*c,years))birth('pocket',host);
    else if(rnd()<pk(.00026*c,years))birth('dimension',host);
  }
  crowdCheck();
}

/* ---------- life ---------- */
// Calls fn for everyone within rad. With lim, a being in a dense crowd attends to at most lim others,
// starting with its own cell, so a packed realm costs a bounded amount per step.
function near(x,y,rad,fn,lim=Infinity){
  const x0=Math.max(0,(x-rad)/GC|0),x1=Math.min(GW-1,(x+rad)/GC|0),y0=Math.max(0,(y-rad)/GC|0),y1=Math.min(GH-1,(y+rad)/GC|0),r2=rad*rad;
  const hx=clamp(x/GC|0,x0,x1),hy=clamp(y/GC|0,y0,y1);let c=0;
  for(const n of grid[hy*GW+hx]){const dx=n.x-x,dy=n.y-y;if(dx*dx+dy*dy<=r2){fn(n,dx,dy);if(++c>=lim)return}}
  for(let gy=y0;gy<=y1;gy++)for(let gx=x0;gx<=x1;gx++){if(gx===hx&&gy===hy)continue;for(const n of grid[gy*GW+gx]){const dx=n.x-x,dy=n.y-y;if(dx*dx+dy*dy<=r2){fn(n,dx,dy);if(++c>=lim)return}}}
}
function buildGrid(w){for(const c of grid)c.length=0;if(w)for(const b of w.beings)grid[clamp(b.y/GC|0,0,GH-1)*GW+clamp(b.x/GC|0,0,GW-1)].push(b)}
function bounds(b){if(b.x<4){b.x=4;b.vx=-b.vx}else if(b.x>W-4){b.x=W-4;b.vx=-b.vx}if(b.y<4){b.y=4;b.vy=-b.vy}else if(b.y>H-4){b.y=H-4;b.vy=-b.vy}}
const corrupt=n=>{if(n.exc)return;n.cor=1;n.set=0;n.role='';n.goal=0;n.cargo=0};
/* ---------- minds ---------- */
// Each being carries a tiny neural network. Its 16 inputs are what the being senses and feels;
// its 15 outputs reweight its instincts, add drives no instinct has (shadowing strangers, following
// whoever calls loudest, pressing on, heading for rifts), set its pace, decide whether it attacks or
// feeds kin, emit a call others can hear, and keep two values of memory for the next moment.
// Newborn minds start near zero, so a being first behaves by instinct; selection does the rest.
const NI=16,NH=6,NO=15,NW=NI*NH+NH+NH*NO+NO,W2=NI*NH+NH;
const BI=new Float32Array(NI),BH=new Float32Array(NH),BO=new Float32Array(NO);
function newBrain(){const b=new Float32Array(NW);for(let i=0;i<NW;i++)b[i]=gauss()*.15;return b}
function mutBrain(p,m){
  const b=new Float32Array(NW),sd=.05*m/.35,jump=.012*m/.35;
  for(let i=0;i<NW;i++){let v=(p?p[i]:gauss()*.15)+gauss()*sd;if(rnd()<jump)v+=gauss()*.5;b[i]=v>4?4:v<-4?-4:v}
  return b;
}
function think(br){
  for(let h=0;h<NH;h++){let s=br[NI*NH+h];for(let i=0;i<NI;i++)s+=BI[i]*br[i*NH+h];BH[h]=Math.tanh(s)}
  for(let o=0;o<NO;o++){let s=br[W2+NH*NO+o];for(let h=0;h<NH;h++)s+=BH[h]*br[W2+h*NO+o];BO[o]=Math.tanh(s)}
}
function meanBrain(mem){const s=new Float32Array(NW);let n=0;for(const b of mem){if(!b.br)continue;n++;for(let i=0;i<NW;i++)s[i]+=b.br[i]}if(!n)return null;for(let i=0;i<NW;i++)s[i]/=n;return s}
const encBrain=br=>{const u=new Int8Array(NW);for(let i=0;i<NW;i++)u[i]=Math.max(-127,Math.min(127,Math.round(br[i]/4*127)));return b64e(new Uint8Array(u.buffer))};
const decBrain=s=>{try{const u=new Int8Array(b64d(s).buffer),br=new Float32Array(NW);for(let i=0;i<NW&&i<u.length;i++)br[i]=u[i]/127*4;return br}catch(e){return null}};
// Behaviours a line can evolve, recognised from what its minds actually do.
const TRAITS=[
  {id:'kind',f:e=>e.shr,on:.4,off:.25,novel:1,msg:'began feeding their hungry kin',first:'fed their hungry kin',label:'feeds hungry kin'},
  {id:'warn',f:e=>e.warn,on:.45,off:.3,novel:1,msg:'developed a warning call: they cry out when danger is near',first:'warned each other of danger',label:'warns kin of danger'},
  {id:'follow',f:e=>e.ld,on:.35,off:.2,novel:1,msg:'began following whichever of them calls loudest. The first leaders have appeared',first:'followed leaders',label:'follows leaders'},
  {id:'fierce',f:e=>e.atk,on:.5,off:.3,novel:1,msg:'began attacking strangers on sight',first:'attacked strangers on sight',label:'attacks strangers on sight'},
  {id:'shadow',f:e=>e.s,on:.35,off:.2,novel:1,msg:'began shadowing strangers wherever they go',first:'shadowed strangers',label:'shadows strangers'},
  {id:'shun',f:e=>-e.s,on:.35,off:.2,msg:'learned to steer clear of strangers',first:'steered clear of strangers',label:'avoids strangers'},
  {id:'restless',f:e=>e.m,on:.4,off:.25,msg:'became restless wanderers who never stop moving',first:'became restless wanderers',label:'never stops moving'},
  {id:'patient',f:e=>-e.t,on:-.82,off:-.88,msg:'learned to move slowly and save their strength',first:'learned patience',label:'moves slowly to save strength'},
  {id:'sprint',f:e=>e.t,on:1.18,off:1.1,msg:'learned to move in quick bursts',first:'learned to sprint',label:'moves in bursts'},
  {id:'bold',f:e=>-e.l,on:-.4,off:-.6,msg:'grew bold. They no longer run from danger',first:'stopped running from danger',label:'never runs from danger'},
  {id:'timid',f:e=>e.l,on:2.1,off:1.8,msg:'became skittish, fleeing at the first sign of danger',first:'learned to flee early',label:'flees at the first sign of danger'},
  {id:'loner',f:e=>-e.k,on:-.35,off:-.6,msg:'began keeping away from their own kind',first:'chose solitude',label:'keeps to itself'},
  {id:'swarm',f:e=>e.k,on:2.1,off:1.8,msg:'began moving as one tight swarm',first:'moved as a swarm',label:'moves in tight swarms'},
  {id:'forager',f:e=>e.f,on:2.1,off:1.8,msg:'became single-minded foragers',first:'foraged single-mindedly',label:'single-minded forager'},
  {id:'hunter',f:e=>e.h,on:2.1,off:1.8,msg:'became relentless hunters',first:'hunted relentlessly',label:'relentless hunter'},
  {id:'homebody',f:e=>e.g,on:2.1,off:1.8,msg:'stopped straying far from home',first:'stayed close to home',label:'stays close to home'}
];
function act(w,b,sm){
  if(b.dead)return;
  if(b.held){b.x=clamp(input.wx,4,W-4);b.y=clamp(input.wy,4,H-4);b.vx=b.vy=0;return}
  if(b.fly>0){b.x+=b.vx;b.y+=b.vy;b.vx*=.94;b.vy*=.94;bounds(b);if(--b.fly===0){b.e-=b.land;if(b.e<=0)b.dead='thrown'}return}
  const g=b.g,rp=rep(g),qm=w.qm,se=g.se*qm.sense,L=w.lines[b.ln];b.age++;b.cool--;
  if(b.cor){
    let t=null,td=1e12,ax=(rnd()-.5)*.8,ay=(rnd()-.5)*.8;
    near(b.x,b.y,se*1.2,(n,dx,dy)=>{if(n===b||n.dead||n.cor||n.held)return;const d=dx*dx+dy*dy;if(d<td){td=d;t=n}},60);
    if(t){const d=Math.sqrt(td)||1;ax+=(t.x-b.x)/d*2;ay+=(t.y-b.y)/d*2;if(d<(g.sz+t.g.sz)*1.3+2){if(rnd()<.3)corrupt(t);else{t.e-=4;if(t.e<=0&&!t.dead)t.dead='consumed'}}}
    const sp=g.sp*1.15*qm.speed;b.vx=b.vx*.85+ax*.15*sp;b.vy=b.vy*.85+ay*.15*sp;
    const v=Math.hypot(b.vx,b.vy);if(v>sp){b.vx*=sp/v;b.vy*=sp/v}
    b.x+=b.vx;b.y+=b.vy;bounds(b);b.e-=cost(g)*1.8*qm.cost;return;
  }
  const hunger=clamp(1-b.e/rp,0,1);
  let ax=0,ay=0,boost=1;
  // what it senses: food, memory, remembered danger
  const sr=se*.45,here=foodAt(w,b.x,b.y);let bv=here,fx=0,fy=0,bx=b.x,by=b.y;
  for(let k=0;k<6;k++){const a=k*1.0472+(b.id&7),x=b.x+Math.cos(a)*sr,y=b.y+Math.sin(a)*sr,v=foodAt(w,x,y);if(v>bv+.01){bv=v;fx=Math.cos(a);fy=Math.sin(a);bx=x;by=y}}
  if(bv>b.mv){b.mx=bx;b.my=by;b.mv=bv}else b.mv*=.9995;
  const fk=.3+hunger*1.7;let Fx=fx*fk,Fy=fy*fk;
  if(!fx&&!fy&&hunger>.3&&b.mv>here+.15){const dx=b.mx-b.x,dy=b.my-b.y,d=Math.hypot(dx,dy)||1,k=hunger*(.5+(g.iq||0)*1.5);Fx+=dx/d*k;Fy+=dy/d*k;if(d<20)b.mv=here}
  let Dx=0,Dy=0;if(b.dt>0){b.dt--;const dx=b.x-b.dx,dy=b.y-b.dy,d=Math.hypot(dx,dy)||1;if(d<140){const k=(g.iq||0)*1.6*(1-d/140);Dx=dx/d*k;Dy=dy/d*k}}
  // what it senses: others
  let Sx=0,Sy=0,Lx=0,Ly=0,cx=0,cy=0,avx=0,avy=0,kn=0,prey=null,pd=1e9,thr=0,tdist=1e9,st=null,sdist=1e9,nst=0,sigK=0,sigS=0,lead=null,lsig=-2,tk=null;
  const hunt=!qm.still&&g.ag>.5&&(hunger>.3||b.role==='warden'||b.goal==='raid');
  near(b.x,b.y,se,(n,dx,dy)=>{
    if(n===b||n.dead||n.held)return;
    const d=Math.sqrt(dx*dx+dy*dy)||.01,touch=(g.sz+n.g.sz)*1.6;
    if(d<touch){Sx-=dx/d*1.5;Sy-=dy/d*1.5}
    if(n.cor){if(g.ag>.6||b.role==='warden'){if(d<pd){prey=n;pd=d}}else{const k=2*(1-d/se);Lx-=dx/d*k;Ly-=dy/d*k;boost=1.2;thr++;if(d<tdist)tdist=d}return}
    if(hd(g.h,n.g.h)<(g.kt||26)){
      cx+=n.x;cy+=n.y;avx+=n.vx;avy+=n.vy;kn++;const sg=n.sig||0;sigK+=sg;if(sg>lsig){lsig=sg;lead=n}
      if(n.mv>b.mv*1.25&&rnd()<(g.iq||0)*.04){b.mx=n.mx;b.my=n.my;b.mv=n.mv*.95}
      if(d<touch*1.4&&n.e<rep(n.g)*.4)tk=n;
      return;
    }
    nst++;sigS+=n.sig||0;if(d<sdist){sdist=d;st=n}
    if(n.g.ag>.55&&n.g.sz>g.sz*.75&&g.ag<.6){const k=(1-g.ag)*1.8*(1-d/se);Lx-=dx/d*k;Ly-=dy/d*k;boost=1.2;thr++;if(d<tdist)tdist=d}
    if(hunt&&n.g.sz<g.sz*1.25&&d<pd){prey=n;pd=d}
  },40);
  let Kx=0,Ky=0;if(kn){Kx=(cx/kn-b.x)/se*g.so*1.5+(avx/kn-b.vx)*g.so*.3;Ky=(cy/kn-b.y)/se*g.so*1.5+(avy/kn-b.vy)*g.so*.3}
  const s=b.set&&sm.get(b.set);
  // think
  BI[0]=1;BI[1]=clamp(b.e/(rp*1.5),0,1);BI[2]=hunger;BI[3]=Math.min(1,here/1.2);BI[4]=clamp((bv-here)*4,0,1);BI[5]=Math.min(1,kn/10);
  BI[6]=thr?clamp(1-tdist/se,0,1):0;BI[7]=prey?clamp(1-pd/se,0,1):0;BI[8]=Math.min(1,nst/10);BI[9]=s&&Math.hypot(s.x-b.x,s.y-b.y)<s.r?1:0;
  BI[10]=kn?sigK/kn:0;BI[11]=nst?sigS/nst:0;BI[12]=Math.min(1,b.age/b.life);BI[13]=Math.sin(b.age*.05);BI[14]=b.r0||0;BI[15]=b.r1||0;
  think(b.br||(b.br=newBrain()));
  const O=BO,gF=clamp(1+1.5*O[0],-.5,2.5),gK=clamp(1+1.5*O[1],-.5,2.5),gL=clamp(1+1.5*O[2],-.5,2.5),gH=clamp(1+1.5*O[3],-.5,2.5),gG=clamp(1+1.5*O[4],0,2.5),pace=1+.35*O[9];
  ax+=Fx*gF+Dx*gL+Sx+Kx*gK+Lx*gL;ay+=Fy*gF+Dy*gL+Sy+Ky*gK+Ly*gL;
  if(st){ax+=(st.x-b.x)/sdist*2*O[5];ay+=(st.y-b.y)/sdist*2*O[5]}
  if(lead){const dx=lead.x-b.x,dy=lead.y-b.y,d=Math.hypot(dx,dy)||1;ax+=dx/d*2*O[6];ay+=dy/d*2*O[6]}
  {const v=Math.hypot(b.vx,b.vy);if(v>.01){ax+=b.vx/v*2*O[7];ay+=b.vy/v*2*O[7]}}
  if(w.rifts.length&&Math.abs(O[8])>.2){const r=nearestRift(w,b);if(r){const dx=r.x-b.x,dy=r.y-b.y,d=Math.hypot(dx,dy)||1;ax+=dx/d*2*O[8];ay+=dy/d*2*O[8]}}
  let attacked=0,shared=0;
  if(prey){
    const k=g.ag*2.2*gH;ax+=(prey.x-b.x)/pd*k;ay+=(prey.y-b.y)/pd*k;boost=1.25;
    if(pd<(g.sz+prey.g.sz)*1.3+2){const t=Math.min(prey.e,5+g.ag*12);prey.e-=t;b.e+=t*.7;prey.dt=600;prey.dx=b.x;prey.dy=b.y;if(prey.e<=0&&!prey.dead){prey.dead='killed';prey.by=b.ln;b.kills++}}
  }else if(st&&O[10]>.3&&sdist<(g.sz+st.g.sz)*1.3+2){
    const t=Math.min(st.e,(2+g.ag*8)*O[10]);st.e-=t;b.e+=t*.5;st.dt=600;st.dx=b.x;st.dy=b.y;attacked=1;
    if(st.e<=0&&!st.dead){st.dead='killed';st.by=b.ln;b.kills++}
  }
  if(tk&&O[11]>.3&&b.e>rp*.7){const t=Math.min(3,b.e-rp*.6);b.e-=t;tk.e+=t*.9;shared=1}
  b.sig=O[12];b.r0=O[13];b.r1=O[14];
  // what the line's minds are doing, for recognising evolved behaviour
  {const A=w.bs||(w.bs={}),a=A[b.ln]||(A[b.ln]=new Float64Array(18));
   a[0]++;a[1]+=gF;a[2]+=gK;a[3]+=gL;a[4]+=gH;a[5]+=gG;a[6]+=O[5];a[7]+=O[6];a[8]+=O[7];a[9]+=pace;
   if(st&&sdist<se*.5){a[10]++;if(O[10]>.3)a[11]++}
   if(tk&&b.e>rp*.7){a[12]++;if(shared)a[13]++}
   if(thr){a[14]+=O[12];a[15]++}else{a[16]+=O[12];a[17]++}}
  if(!b.exc)for(const k of w.keepers){if(k.ret)continue;const dx=k.x-b.x,dy=k.y-b.y,d2=dx*dx+dy*dy,R2=b.anom||b.flag?170:70;if(d2<R2*R2){const d=Math.sqrt(d2)||1,q=(b.anom||b.flag?2.6:1.2)*(1-d/R2);ax-=dx/d*q;ay-=dy/d*q;boost=b.anom||b.flag?1.3:1.15}}
  if(b.anom&&!b.awake&&b.age>2500){b.awake=1;kinc('late');log(w,`${b.name} woke up. It can see the edges of ${rname(w)} now.`)}
  if(b.goal==='rift'){
    const r=w.rifts.find(x=>x.id===b.rift);
    if(!r||!worlds[r.to]){b.goal=0}else{const dx=r.x-b.x,dy=r.y-b.y,d=Math.hypot(dx,dy)||1;ax+=dx/d*2.4;ay+=dy/d*2.4;if(d<14){b.cross=r.to;b.via=r.id}}
  }else if(b.awake){
    const r=b.key?nearestRift(w,b):null;
    if(r){b.goal='rift';b.rift=r.id}
    else{const dX=Math.min(b.x,W-b.x),dY=Math.min(b.y,H-b.y);if(dX<dY)ax+=(b.x<W/2?-1:1)*2.2;else ay+=(b.y<H/2?-1:1)*2.2} // it can find the edge of its universe, but there's no way through without a backdoor
  }else if(b.key&&((w.dying&&rnd()<.01)||(!b.set&&rnd()<.0002))){const r=nearestRift(w,b);if(r){b.goal='rift';b.rift=r.id}}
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
    if(to){const dx=to.x-b.x,dy=to.y-b.y,dd=Math.hypot(dx,dy)||1;ax+=dx/dd*k*gG;ay+=dy/dd*k*gG}
  }
  if(w.you===b.id){
    let kx=0,ky=0;
    if(input.keys.has('arrowleft')||input.keys.has('a'))kx--;if(input.keys.has('arrowright')||input.keys.has('d'))kx++;
    if(input.keys.has('arrowup')||input.keys.has('w'))ky--;if(input.keys.has('arrowdown')||input.keys.has('s'))ky++;
    if(kx||ky){const m=Math.hypot(kx,ky);ax=kx/m*3;ay=ky/m*3}
    else if(input.steer){const dx=input.wx-b.x,dy=input.wy-b.y,d=Math.hypot(dx,dy);if(d>3){ax=dx/d*3;ay=dy/d*3}else{ax=0;ay=0}}
  }
  ax+=(rnd()-.5)*.5;ay+=(rnd()-.5)*.5;
  const sp=g.sp*boost*qm.speed*(b.goal&&knows(L,'road')?1.3:1)*pace;
  b.vx=b.vx*.85+ax*.15*sp;b.vy=b.vy*.85+ay*.15*sp;
  const v=Math.hypot(b.vx,b.vy);if(v>sp){b.vx*=sp/v;b.vy*=sp/v}
  b.x+=b.vx;b.y+=b.vy;
  for(const f of w.flaws){const dx=b.x-f.x,dy=b.y-f.y;if(dx*dx+dy*dy<f.r*f.r){b.x+=gauss()*2.5;b.y+=gauss()*2.5;if(rnd()<.004){const a=rnd()*6.283,r=rnd()*f.r;b.x=f.x+Math.cos(a)*r;b.y=f.y+Math.sin(a)*r}}}
  bounds(b);
  const ci=cellIdx(b.x,b.y),f=w.food,t=Math.min(f[ci],.012+g.sz*.004);f[ci]-=t;b.e+=t*14;
  if(b.e>rp*1.5)b.e=rp*1.5;
  b.e-=cost(g)*qm.cost*(boost>1?1.3:1)*(b.anom?.6:1)*pace*pace;
}
function minds(w){
  // turn what each line's minds did since the last look into a behaviour profile, and notice anything new
  const A=w.bs;w.bs={};if(!A)return;let told=0;
  for(const id in A){
    const a=A[id],L=w.lines[id];if(!L||a[0]<60)continue;const n=a[0];
    const e={f:a[1]/n,k:a[2]/n,l:a[3]/n,h:a[4]/n,g:a[5]/n,s:a[6]/n,ld:a[7]/n,m:a[8]/n,t:a[9]/n,atk:a[10]>20?a[11]/a[10]:0,shr:a[12]>20?a[13]/a[12]:0,warn:a[15]>20&&a[17]>20?a[14]/a[15]-a[16]/a[17]:0};
    const B=L.beh||(L.beh={...e});for(const k in e)B[k]=Math.round((B[k]*.7+e[k]*.3)*100)/100;
    const tr=L.traits||(L.traits=[]);
    for(const T of TRAITS){
      const v=T.f(B),has=tr.includes(T.id);
      if(!has&&v>=T.on){
        tr.push(T.id);
        if(L.ann&&L.alive>=15&&!told){told=1;log(w,`The ${L.name} line ${T.msg}.${T.novel?' Nobody taught them this.':''}`);if(AW)AW.behav.push(`The ${L.name} line of ${rname(w)} ${T.msg}`)}
        if(T.novel&&L.alive>=15&&!M.firsts.includes(T.id)){M.firsts.push(T.id);mlog(`For the first time anywhere in the multiverse, beings ${T.first}: the ${L.name} line of ${wname(w)}.`)}
      }else if(has&&v<T.off)tr.splice(tr.indexOf(T.id),1);
    }
  }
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
  const via=w.rifts.find(r=>r.id===b.via&&r.to===dest)||w.rifts.find(r=>r.to===dest);b.via=0;b.cross=0;
  if(!via||!worlds[dest]||worlds[dest].gone||!hasKey(w,b)){if(b.goal==='rift')b.goal=0;return null} // universes are sealed: no backdoor or no key, no crossing
  const w2=worlds[dest],L=w.lines[b.ln];
  if(L){L.alive--;if(L.alive<=0&&L.ann&&!L.dead){L.dead=true;if(!quiet)log(w,`The last of the ${L.name} line left ${wname(w)}.`)}}
  b.crossed=1;b.gone=w2?`crossed into ${wname(w2)}`:'lost between realms';
  b.held=false;
  if(!w2||w2.gone)return null;
  let L2=Object.values(w2.lines).find(x=>L&&x.src===L.name&&x.alive>0),isNew=!L2;
  if(!L2){L2=newLine(w2,b.g,'stranger');if(L){L2.name=L.name;L2.k=L.k*.8;L2.tech=[...L.tech];L2.beh=L.beh?{...L.beh}:null;L2.traits=[...(L.traits||[])]}L2.ann=true;L2.src=L?L.name:''}
  const back=w2.rifts.find(r=>r.to===w.id),bl=pick(w2.blobs);
  const x=back?back.x+gauss()*24:bl?bl.x+gauss()*bl.r*.5:W/2,y=back?back.y+gauss()*24:bl?bl.y+gauss()*bl.r*.5:H/2;
  const nb=mk(w2,x,y,b.g,L2.id,b.gen,Math.max(40,b.e));
  Object.assign(nb,{name:b.name,anom:b.anom||0,awake:b.awake||0,life:b.life,age:b.age,kids:b.kids,kills:b.kills,grp:b.grp||0,br:b.br});
  if(b.exc){Object.assign(nb,{exc:b.exc,pow:b.pow,flag:b.flag,hunted:b.hunted,cool:b.cool,e:b.e});if(M.exc){M.exc.w=w2.id;M.exc.id=nb.id}}
  if(b.key)nb.key=1;
  if(b.km){Object.assign(nb,{km:1,flag:b.flag,hunted:b.hunted,cool:b.cool,e:b.e});if(M.km){M.km.w=w2.id;M.km.id=nb.id}}
  w2.beings.push(nb);
  // the System watches its backdoors
  const caught=!b.exc&&!(b.anom&&b.hunted)&&S.order>0&&rnd()<noticeOf(w,via,b);
  if(!caught&&!b.exc&&!b.grp&&!quiet&&!b.anom&&w.you!==b.id)log(w2,`${nb.name} sneaked through the ${DOOR[via.kind]} from ${wname(w)}. The System didn't notice.`);
  if(caught){
    nb.flag=1;nb.hunted=1;const n=Math.max(1,Math.round(S.order*3*kver().pack));
    for(let i=0;i<n;i++)w2.keepers.push(spawnKeeper({t:'b',id:nb.id}));
    if(!b.grp||!(w2.grpCaught&&w2.grpCaught[b.grp])){if(b.grp)(w2.grpCaught||(w2.grpCaught={}))[b.grp]=1;log(w2,`The System caught ${b.grp?`colonists of the ${L2.name} line`:nb.name} coming through the ${DOOR[via.kind]} from ${wname(w)}. Keepers are coming.`)}
    if(via.kind==='gate'&&!via.seen){via.seen=1;log(w,`The System found the forged backdoor in ${placeOf(w,via.x,via.y)}.`)}
    if(b.key&&M.km&&!M.km.flag&&rnd()<.05)kmTrace();
  }
  if(b.anom&&b.hunted&&S.order>0){
    if(khas('riftchase')){nb.hunted=1;const n=Math.max(1,Math.round(S.order*5*kver().pack));for(let i=0;i<n;i++)w2.keepers.push(spawnKeeper({t:'b',id:nb.id},x+gauss()*30,y+gauss()*30));for(const k of w.keepers)if(!k.ret&&k.tg.t==='b'&&k.tg.id===b.id)k.ret=RET;log(w2,`Keepers came through the backdoor on the heels of ${nb.name}.`)}
    else kinc('rift');
  }
  HK.transit(w.id,w2.id,w.you===b.id?'you':b.grp?'col':b.anom?'anom':quiet?'esc':'mig');
  if(!quiet){
    if(b.grp){w.grpSeen=w.grpSeen||{};if(!w.grpSeen[b.grp]){w.grpSeen[b.grp]=1;log(w2,`Colonists of the ${L2.name} line slipped through a backdoor from ${wname(w)}.`);if(isNew)mlog(`Colonists of the ${L2.name} line crossed from ${wname(w)} into ${wname(w2)} through a ${DOOR[via.kind]}.`)}}
    else if(b.anom||b.exc||w.you===b.id){log(w,`${b.name} went through a backdoor out of ${wname(w)} into ${wname(w2)}.`);log(w2,`A stranger named ${b.name} arrived from ${wname(w)}.`);mlog(`${b.name} crossed from ${wname(w)} into ${wname(w2)}.`)}
  }
  if(w.you===b.id){w.you=0;input.steer=false;jump={id:w2.id,bid:nb.id}}
  return nb;
}
// Peoples who learn spaceflight launch ships to other planets in their galaxy, and with deep
// spaceflight to other galaxies of their universe. Ships never leave their universe: only backdoors
// do that. Settlers land as a new branch of their people and carry its knowledge with them.
function fly(w,b,dest,grp){
  const w2=worlds[dest];if(!w2||w2.gone||w2===w||w2.u!==w.u)return null;
  const L=w.lines[b.ln];if(L)L.alive--;
  b.crossed=1;b.gone=`flew to ${w2.spec.name}`;b.held=false;
  let L2=Object.values(w2.lines).find(x=>L&&x.src===L.name&&x.alive>0);
  if(!L2){L2=newLine(w2,b.g,'settlers');if(L){L2.name=L.name;L2.k=L.k*.9;L2.tech=[...L.tech];L2.beh=L.beh?{...L.beh}:null;L2.traits=[...(L.traits||[])];if(L.cult)L2.cult=JSON.parse(JSON.stringify(L.cult))}L2.ann=true;L2.src=L?L.name:''}
  const land=w2.landing||(w2.landing=(()=>{const bl=pick(w2.blobs);return bl?{x:bl.x,y:bl.y,r:bl.r*.4}:{x:W/2,y:H/2,r:80}})());
  const nb=mk(w2,land.x+gauss()*land.r,land.y+gauss()*land.r,b.g,L2.id,b.gen,Math.max(60,b.e));
  Object.assign(nb,{name:b.name,life:b.life,age:b.age,br:b.br,grp:grp||0,key:b.key||0});
  w2.beings.push(nb);HK.transit(w.id,w2.id,'ship');
  return nb;
}
function launch(w,L,s){
  const G=w.spec&&univ[w.u],P=G&&G.planets.find(p=>p.id===w.id);if(!P)return;
  const opts=uworlds(G).filter(o=>o!==w&&!o.dying&&(knows(L,'warp')||(G.planets.find(p=>p.id===o.id)||{}).g===P.g));if(!opts.length)return;
  const empty=opts.filter(o=>o.beings.length<30),to=empty.length&&rnd()<.7?pick(empty):pick(opts);
  const crew=w.beings.filter(b=>b.ln===L.id&&!b.dead&&!b.crossed&&!b.anom&&!b.exc&&!b.km&&(!s||b.set===s.id)).slice(0,10);if(crew.length<6)return;
  const grp=w.nid++,far=(G.planets.find(p=>p.id===to.id)||{}).g!==P.g;
  for(const b of crew)fly(w,b,to.id,grp);
  delete to.landing;
  const first=!to.beings.some(b=>!b.dead&&b.ln!==undefined&&to.lines[b.ln]&&to.lines[b.ln].src!==L.name);
  log(w,`A ship of the ${L.name} line left ${s?s.name:rname(w)} for ${to.spec.name}${far?', in another galaxy':''}, carrying ${crew.length} settlers.`);
  log(to,`A ship from ${w.spec.name} landed. ${crew.length} settlers of the ${L.name} line stepped out${first?' onto a world nobody had touched':''}.`);
  if(AW)AW.ships=(AW.ships||0)+1;
  const key=`ship:${L.name}:${w.u}`;if(!M.firsts.includes(key)&&(far||first)){M.firsts.push(key);if(M.firsts.length>400)M.firsts.splice(0,100);mlog(`Settlers of the ${L.name} line flew from ${w.spec.name} to ${wname(to)}${far?', across the dark between galaxies':''}.`)}
}
function spark(w,x,y,creator){
  if(x==null){let best=-1,bi=0;for(let k=0;k<14;k++){const i=rnd()*w.food.length|0;if(w.food[i]>best){best=w.food[i];bi=i}}if(best<.4)return;x=(bi%FW+.5)*CS;y=((bi/FW|0)+.5)*CS}
  if(w.beings.length>MAXB-8)return;
  const g=randGenome(w.spec),L=newLine(w,g,creator?'creator':'spark');L.place=placeOf(w,x,y);
  for(let k=0;k<(creator?7:4);k++)w.beings.push(mk(w,x+gauss()*10,y+gauss()*10,mutate(g,.1),L.id,0,75));
  if(creator)log(w,`You sparked a new line of life in ${L.place}: the ${L.name}.`,1);
}
function relicFound(w,f){
  const r=w.relic;r.found=f.name;relics[w.u||w.id]=1;f.e=rep(f.g)*1.5;
  const L=w.lines[f.ln],s=f.set&&w.sets.find(x=>x.id===f.set);if(s)s.store+=400;
  const rich=s?`, and ${s.name} grew rich`:'';
  if(w.you===f.id)log(w,`You found the relic of ${rname(w)}${rich}.`,1);
  else log(w,`${f.name} of the ${L?L.name:'lost'} line stumbled on the relic of ${rname(w)}${rich}.`);
  if((w.u||w.id)==='core')log(w,'The relic of the Core hums, and nothing else happens. Yet.');
  if(!F.unlocked&&['shallows','drift','ember'].every(k=>relics[k])){
    F.unlocked=true;const C=makeUniverse({...ANCHORS.core});M.uorder.splice(M.uorder.indexOf(C.id),1);M.uorder.splice(3,0,C.id);
    mlog(`Somewhere a door opened. A fourth universe, the Core, has appeared, with ${C.galaxies.length} galaxies and ${C.planets.length} planets.`);
  }
  HK.realms();
}
function relicCheck(w){const r=w.relic;if(!r||r.found||w.t%10)return;let f=null;near(r.x,r.y,26,n=>{if(!f&&!n.dead&&!n.gone)f=n});if(f)relicFound(w,f)}
// ---------- Keepers ----------
// Keepers are the System's own programs, not living things. They don't eat, breed or die, and they
// carry out their directives exactly. The System keeps a record of how every task ends. When too
// many go wrong, it writes a new version aimed at the commonest failure, recalls every Keeper in
// service to its source for reintegration, and puts units of the new version in their place.
const DIRECTIVES=['Delete every anomaly the System notices','Delete anyone caught crossing between universes','Seal every forged backdoor','Delete the Keymaker','Correct every Exception','Delete every being that carries corruption','Seal every flaw that grows too wide','Never touch a being that keeps the laws','When a task is done or its time runs out, return to the source'];
const KFAIL={outrun:'their quarry kept outrunning them',timeout:'their quarry kept outlasting the pursuit limit',rift:'their quarry kept escaping through backdoors',exception:'an Exception kept returning them to the source',late:'anomalies kept waking before they were caught',flaw:'flaws kept doing damage before they were sealed'};
const KCAPS=[
  {id:'scan',fix:'late',name:'early detection',note:'anomalies are noticed in half the time'},
  {id:'intercept',fix:'outrun',name:'pursuit prediction',note:'Keepers aim where their quarry is going, not where it is'},
  {id:'riftchase',fix:'rift',name:'backdoor pursuit',note:'Keepers follow their quarry through backdoors'},
  {id:'exproto',fix:'exception',name:'Exception protocol',note:'squads converge on an Exception and resist being returned to the source'},
  {id:'flank',fix:'timeout',name:'encirclement',note:'squads close in from several sides at once'},
  {id:'seal',fix:'flaw',name:'fast sealing',note:'flaws are sealed twice as fast'}
];
// Tunable settings with their floor and ceiling. A patch moves capacity between them within a fixed
// budget: what the failures call for grows, and what they don't need gives way.
const KP={sp:['pursuit speed',.6,2.2],reach:['reach',.6,2.2],lim:['pursuit limit',.6,3],pack:['squad size',.6,2.2]};
const KFIX={outrun:'sp',timeout:'lim',rift:'pack',late:'pack',flaw:'reach',exception:'reach'};
const RET=60,KGAP=600000; // a returning Keeper takes a second to leave; releases come at most every 6,000 years (about 2¾ real hours)
const K0=()=>({maj:1,min:0,sp:1,reach:1,lim:1,pack:1,caps:[],since:M.t});
const kver=()=>M.kv||(M.kv=K0());
const kname=v=>`${v.maj}.${v.min}`;
const khas=c=>kver().caps.includes(c);
function kinc(mode,n=1){const I=M.ki||(M.ki={ok:0});I[mode]=(I[mode]||0)+n}
function kcheck(){
  const v=kver(),I=M.ki||(M.ki={ok:0});
  if(M.t-v.since<KGAP)return;
  let fail=0,worst=null;for(const m in KFAIL){const c=I[m]||0;fail+=c;if(c>0&&(!worst||c>I[worst]))worst=m}
  if(fail<25)return; // a maintainer, not an optimiser: it patches whatever keeps going wrong
  const nv={...v,caps:[...v.caps],since:M.t},cap=KCAPS.find(c=>c.fix===worst&&!v.caps.includes(c.id));
  let note;
  if(cap){nv.caps.push(cap.id);nv.maj++;nv.min=0;note=`new capability, ${cap.name}: ${cap.note}`}
  else{
    const up=KFIX[worst];let dn=null,lo=Infinity;
    for(const k in KP){if(k===up||nv[k]/1.15<KP[k][1])continue;const used=Object.keys(KFIX).filter(m=>KFIX[m]===k).reduce((a,m)=>a+(I[m]||0),0);if(used<lo){lo=used;dn=k}}
    if(nv[up]*1.15>KP[up][2]||!dn){M.ki={ok:0};return} // nothing left to tune for this failure: the System lives with it
    nv[up]=Math.round(nv[up]*115)/100;nv[dn]=Math.round(nv[dn]/1.15*100)/100;nv.min++;
    note=`${KP[up][0]} up 15%, ${KP[dn][0]} down 13%`;
  }
  const old=kname(v);M.kv=nv;M.ki={ok:0};
  (M.kh||(M.kh=[])).unshift({v:kname(nv),y:Math.floor(M.t/100),note,why:worst});if(M.kh.length>30)M.kh.length=30;
  mlog(`The System released Keeper ${kname(nv)} because ${KFAIL[worst]}: ${note}. Every Keeper ${old} unit was recalled to the System's source for reintegration.`);
  if(AW)(AW.keep||(AW.keep=[])).push(`The System released Keeper ${kname(nv)}: ${note}`);
  for(const w of live()){
    let n=0;
    for(const k of [...w.keepers]){if(k.ret)continue;k.ret=RET;k.recall=1;n++;w.keepers.push({...k,ret:0,recall:0,inb:40,v:kname(nv)})}
    if(n){log(w,`${n} Keeper ${old} ${n===1?'unit was':'units were'} recalled to the System's source. Keeper ${kname(nv)} took over their ${n===1?'task':'tasks'}.`);if(w===cur)HK.glitch(10)}
  }
}
function spawnKeeper(tg,x,y){const e=rnd()*4|0,p=rnd(),at=x!=null;return{x:at?x:e===0?0:e===1?W:p*W,y:at?y:e===2?0:e===3?H:p*H,vx:0,vy:0,tg,age:0,ret:0,inb:at?40:0,slot:clamp(gauss()*.8,-1.5,1.5),v:kname(kver())}}
function keepersStep(w){
  const v=kver(),n=Math.round(S.order*5*v.pack),every=khas('scan')?15:30,notice=(khas('scan')?75:150)*(w.qm.veil?4:1);
  if(n>0&&w.t%every===0){
    for(const a of w.beings)if(a.anom&&!a.hunted&&a.age>notice&&!a.dead&&!(a.hide>w.t)){a.hunted=1;log(w,`The System noticed ${a.name}. Keepers are coming.`);for(let i=0;i<n;i++)w.keepers.push(spawnKeeper({t:'b',id:a.id}))}
    for(const x of w.beings)if(x.exc&&x.flag&&!x.dead&&w.t%600===0&&w.keepers.filter(k=>!k.ret&&k.tg.id===x.id&&k.tg.t==='b').length<n){const m=Math.max(4,n*(khas('exproto')?4:2));log(w,`The System sent ${m} Keepers after ${x.name}.`);for(let i=0;i<m;i++)w.keepers.push(spawnKeeper({t:'b',id:x.id}))}
    for(const f of w.flaws)if(!f.hunted&&f.r>40){f.hunted=1;log(w,`Keepers were sent to seal the flaw in ${placeOf(w,f.x,f.y)}.`);for(let i=0;i<Math.max(1,n>>1);i++)w.keepers.push(spawnKeeper({t:'f',id:f.id}))}
  }
  const sp0=(2.2+S.order*2.2)*v.sp,rc=6*v.reach,lim=1800*v.lim,cor=w.keepers.some(k=>k.tg.t==='c'&&!k.ret)?w.beings.filter(b=>b.cor):[];
  for(let i=w.keepers.length-1;i>=0;i--){
    const k=w.keepers[i];
    if(k.ret){k.vx*=.85;k.vy*=.85;k.x+=k.vx;k.y+=k.vy;if(--k.ret<=0)w.keepers.splice(i,1);continue}
    if(k.inb)k.inb--;
    let T=null;
    if(k.tg.t==='c'){let bd=1e12;for(const c of cor){if(c.dead)continue;const d=(c.x-k.x)**2+(c.y-k.y)**2;if(d<bd){bd=d;T=c}}}
    else T=k.tg.t==='b'?w.beings.find(b=>b.id===k.tg.id&&!b.dead&&!b.crossed):k.tg.t==='d'?w.rifts.find(r=>r.id===k.tg.id):w.flaws.find(f=>f.id===k.tg.id);
    if(!T){k.ret=RET;continue} // task done: back to the source
    if(k.tg.t!=='c'&&k.tg.t!=='d'&&!T.exc&&++k.age>lim){
      k.ret=RET;
      if(T.lostAt==null||w.t-T.lostAt>RET){
        T.lostAt=w.t;T.hunted=0;
        if(k.tg.t==='b'){kinc(T.g.sp*1.3>sp0?'outrun':'timeout');T.hide=w.t+3000;log(w,`The Keepers' pursuit limit ran out. They lost track of ${T.name} and returned to the source.`)}
        else{kinc('flaw');log(w,`The Keepers' time ran out before they could seal the flaw in ${placeOf(w,T.x,T.y)}. More will be sent.`)}
      }
      continue;
    }
    const dx=T.x-k.x,dy=T.y-k.y,d=Math.hypot(dx,dy)||1;
    let tx=T.x,ty=T.y;
    if(k.tg.t==='b'&&khas('intercept')){const lead=Math.min(40,d/sp0);tx+=(T.vx||0)*lead;ty+=(T.vy||0)*lead}
    if(k.tg.t==='b'&&khas('flank')&&d>50){tx-=dy/d*k.slot*d*.4;ty+=dx/d*k.slot*d*.4}
    const ax=tx-k.x,ay=ty-k.y,ad=Math.hypot(ax,ay)||1;
    k.vx=k.vx*.8+ax/ad*sp0*.2;k.vy=k.vy*.8+ay/ad*sp0*.2;k.x+=k.vx;k.y+=k.vy;
    if(k.tg.t==='c'){if(d<T.g.sz+rc){T.dead='deleted';kinc('ok',.25)}}
    else if(k.tg.t==='b'&&T.exc){if(d<T.g.sz+rc+6)excContact(w,T,k)}
    else if(k.tg.t==='b'){if(d<T.g.sz+rc){T.dead='deleted';kinc('ok');if(!T.km)log(w,`The Keepers deleted ${T.name}.`);if(w===cur)HK.glitch(12)}}
    else if(k.tg.t==='d'){if(d<18){w.rifts=w.rifts.filter(r=>r!==T);kinc('ok');log(w,`Keepers sealed the ${DOOR[T.kind]} in ${placeOf(w,T.x,T.y)}.`)}}
    else if(d<T.r){T.r-=.3*v.reach*(khas('seal')?2:1);if(T.r<8){w.flaws=w.flaws.filter(f=>f!==T);kinc('ok');log(w,`Keepers sealed the flaw in ${placeOf(w,T.x,T.y)}.`)}}
  }
}
function flawsStep(w){
  if(w.flaws.length<2&&w.blobs.length&&rnd()<.00025*(.3+S.chaos)){
    const b=pick(w.blobs),f={id:w.nid++,x:clamp(b.x+gauss()*b.r,80,W-80),y:clamp(b.y+gauss()*b.r,80,H-80),r:30,hunted:0,age:0};
    w.flaws.push(f);log(w,`A flaw opened in ${placeOf(w,f.x,f.y)}. Things there stopped obeying the laws.`);
  }
  for(const f of [...w.flaws]){
    if(f.r<170)f.r+=.02*(1.2-S.order);
    if(f.r>=150&&rnd()<.0008*crowd(uspec(w),genCount())/((univ[w.u]||{}).nl||1)){w.flaws=w.flaws.filter(x=>x!==f);kinc('flaw');const nw=birth('pocket',w,f.x,f.y);if(nw)log(w,`The flaw in ${placeOf(w,f.x,f.y)} tore open into a new pocket reality: ${nw.spec.name}.`);continue}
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
  const n=Math.round(S.order*3*kver().pack);for(let i=w.keepers.filter(k=>k.tg.t==='c'&&!k.ret).length;i<n;i++)w.keepers.push(spawnKeeper({t:'c'}));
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
  const c=mk(w,s.x+gauss()*8,s.y+gauss()*8,mutate(m.g,S.chaos),s.ln,m.gen+1,70);c.br=mutBrain(m.br,S.chaos);c.set=s.id;c.role=pickRole(c.g);w.beings.push(c);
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
  else if(r<.45){what='a swarm of newborns tumbled out';for(let k=0;k<8&&w.beings.length<MAXB;k++){const nb=mk(w,c.x+gauss()*12,c.y+gauss()*12,mutate(o.g,.1),o.ln,o.gen+1,70);nb.br=mutBrain(o.br,.2);w.beings.push(nb)}}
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
  const nMk=w.sets.filter(s=>s.level>=5&&knows(w.lines[s.ln],'make')).length||1;
  if(k===1)minds(w);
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
    const L=w.lines[s.ln];s.store*=Math.pow(.996+.0008*((s.inst&&s.inst.store)||0),k);
    while(s.level<5&&s.store>=LV[s.level+1]){s.level++;log(w,s.level===3?`${s.name} grew into a town and raised a spirit well. The spirits of the dead nearby will come back to it.`:`${s.name} grew into a ${LVN[s.level]}.`);if(s.level===5&&AW)AW.great++}
    s.bel=(s.bel||0)*Math.pow(.995,k);
    if(!s.wor&&s.bel>.5){s.wor=1;log(w,`${s.name} began to ${god.align<-.35?'fear':'worship'} you${god.align>.35?' as the Gentle Hand':god.align<-.35?' as the Burning Hand':''}.`,1)}
    else if(s.wor&&s.bel<.2){s.wor=0;log(w,`${s.name} stopped believing in you.`,1)}
    if(L&&s.cit)L.k+=s.level*Math.sqrt(s.cit)*(s.si/s.cit)*.09*k*(knows(L,'arch')?1.5:1)*(1+.35*((s.inst&&s.inst.school)||0));
    if(s.cit===0){s.empty=(s.empty||0)+k;if(s.empty>=12)abandon(w,s,sm)}else s.empty=0;
  }
  for(const id in w.lines){
    const L=w.lines[id];if(L.alive<=0)continue;
    if(!knows(L,'arch'))L.k*=Math.pow(.9997,k);
    for(const T of TECH)if(L.k>=T.k&&!L.tech.includes(T.id)){
      L.tech.push(T.id);log(w,`The ${L.name} line ${T.msg}.`);
      if(T.id==='make'||T.id==='warp')mlog(`The ${L.name} line of ${wname(w)} ${T.msg}.`);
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
        s.cu=L.cult?Object.fromEntries(VALS.map(v=>[v,R2(clamp(L.cult[v]+gauss()*.12,-1,1))])):seedCulture(L,b.g);s.inst={};faithOf(w,s.creed,s);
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
    const ia=a.inst||{},ib=b.inst||{};
    if(!linked&&a.routes.length<3&&b.routes.length<3&&(same||ga+gb>.85)&&a.enemy!==b.id&&b.enemy!==a.id&&rnd()<pk((same?.02:.04)*(1+.5*((ia.council||0)+(ib.council||0))),k)){a.routes.push(b.id);b.routes.push(a.id);w.routes.push([a.id,b.id]);log(w,`${a.name} and ${b.name} opened a ${knows(w.lines[a.ln],'road')?'road':'trade route'}.`);continue}
    if(!same)for(const [x,y] of [[a,b],[b,a]])if(!x.enemy&&!linked&&x.sa/x.cit>.5&&w.t-(x.truce||-1e9)>2500&&rnd()<pk(.02*(1+.5*((x.inst&&x.inst.guard)||0))*Math.max(.1,1-.3*((x.inst&&x.inst.council)||0))*(1+Math.max(0,(x.cu&&x.cu.ma)||0)),k)){x.enemy=y.id;log(w,`Raiders from ${x.name} began striking ${y.name}.`)}
    if(linked&&a.creed!==b.creed&&rnd()<pk(.012*(1+.5*Math.max((ia.temple||0),(ib.temple||0))),k)){const[hi,lo]=a.level>=b.level?[a,b]:[b,a];if(rnd()<.25){lo.creed=sect(hi.creed);const F=faithOf(w,lo.creed,lo,hi.creed);log(w,`${cap1(hi.creed)} reached ${lo.name}, but changed on the way. A new faith was born there: ${lo.creed}, which teaches that ${TENET[F.tenets[0].v][F.tenets[0].d>0?0:1]}.`)}else{lo.creed=hi.creed;log(w,`${cap1(hi.creed)} spread from ${hi.name} to ${lo.name}.`)}}
  }
  cultureStep(w,k,sm);
  god.faith=Math.min(999,god.faith+(.3+w.sets.reduce((a,s)=>a+(s.bel||0)*s.cit*.02,0))*k*(w===cur?1:.3));
  for(const s of w.sets)if(s.level>=2&&rnd()<pk(.0008*Math.max(.25,1-.25*((s.inst&&s.inst.temple)||0)),k)){const old=s.creed;s.creed=sect(old);const F=faithOf(w,s.creed,s,old),t=F.tenets.find(t=>!(w.faiths[old]||{tenets:[]}).tenets.some(o=>o.v===t.v&&o.d===t.d));log(w,`A schism split ${s.name}. Its people left ${old} for a new faith: ${s.creed}${t?`, which teaches that ${TENET[t.v][t.d>0?0:1]}`:''}.`)}
  for(const s of w.sets)if(s.enemy){const e=sm.get(s.enemy);if(!e)s.enemy=0;else if(rnd()<pk(.008*(1+((s.inst&&s.inst.council)||0)+((e.inst&&e.inst.council)||0))*(1+Math.max(0,-((s.cu&&s.cu.ma)||0))),k)){log(w,`${s.name} made peace with ${e.name}.`);s.enemy=0;s.truce=w.t}}
  w.rifts=w.rifts.filter(r=>{if(!worlds[r.to]||worlds[r.to].gone)return r.kind==='gate';if(r.kind==='natural'){r.life-=30*k;if(r.life<=0){log(w,`The System closed its maintenance backdoor to ${rname(worlds[r.to])}.`);return false}}return true});
  for(const r of w.rifts){
    if(r.kind==='exc'&&!excLives())r.kind='gate',r.seen=1; // with its writer gone, the System can see it
    if(r.kind!=='gate')continue;
    if(!r.seen&&S.order>0&&rnd()<pk(.004*S.order*(w.qm.veil?.3:1),k)){r.seen=1;log(w,`The System found the forged backdoor in ${placeOf(w,r.x,r.y)}.`)}
    if(r.seen&&S.order>0){
      if(k===1){if(!r.hunted){r.hunted=1;for(let i=0;i<Math.max(1,Math.round(S.order*3*kver().pack));i++)w.keepers.push(spawnKeeper({t:'d',id:r.id}))}}
      else if(rnd()<Math.min(1,S.order*k*.3/(w.qm.veil?3:1))){r.dead=1;kinc('ok');log(w,`Keepers sealed the forged backdoor in ${placeOf(w,r.x,r.y)}.`)}
    }
  }
  w.rifts=w.rifts.filter(r=>!r.dead);
  for(const s of w.sets){
    const L=w.lines[s.ln];
    if(false){
      let gt=w.rifts.find(r=>r.kind==='gate'&&r.sid===s.id);
      if(gt&&(!worlds[gt.to]||worlds[gt.to].gone)){w.rifts=w.rifts.filter(r=>r!==gt);gt=null}
      if(!gt&&rnd()<pk(.0001,k)){const opts=live().filter(o=>o!==w&&!o.dying);if(opts.length){const to=pick(opts);addRift(w,to.id,s.x+s.r*.55,s.y-s.r*.2,'gate',s.id);log(w,`${s.name} forged a backdoor to ${rname(to)}. The System doesn't know about it yet.`);mlog(`${s.name} in ${rname(w)} forged a backdoor to ${rname(to)}.`)}}
    }
    // Worldmaking follows the crowding rule too: a realm whose people can make worlds buds about twice
    // as readily, however many of its cities know how, and still less often the more crowded things are.
    if(s.level>=5&&knows(L,'make')&&genCount()<HARDGEN&&rnd()<pk(.00018*crowd(uspec(w),genCount())*rg(uspec(w),'bud')/nMk/((univ[w.u]||{}).mk||1),k)){ // civ runs every 30 ticks: .00018 per step is .0006 a year
      const nw=birth('dimension',w,s.x+s.r*.6,s.y+s.r*.3,L);
      if(nw){
        const L2=newLine(nw,{h:L.h},'stranger');L2.name=L.name;L2.tech=[...L.tech];L2.k=L.k*.5;L2.ann=true;L2.src=L.name;
        const mem=w.beings.filter(b=>b.ln===L.id&&!b.dead).slice(0,12);
        for(const m of mem){const bl=nw.blobs[0],nb=mk(nw,bl.x+gauss()*40,bl.y+gauss()*40,m.g,L2.id,m.gen,90);nb.br=m.br;nw.beings.push(nb)}
        log(w,`The ${L.name} line of ${s.name} folded a new universe into being: ${(univ[nw.u]||nw).spec.name}. Some of them went to live on ${nw.spec.name}, one of its worlds.`);
        if(AW)AW.made.push(`${L.name} made ${(univ[nw.u]||nw).spec.name}`);
      }
    }
  }
  for(const id in w.lines){const L=w.lines[id];if(!knows(L,'ship')||L.alive<60||w.dying)continue;const s=w.sets.filter(t=>t.ln===L.id&&t.level>=3).sort((a,b)=>b.level-a.level)[0];if(s&&rnd()<pk(.0002,k))launch(w,L,s)}
  if(k===1)for(const id in w.lines){
    const L=w.lines[id];if(w.colT===w.t||L.alive<40||!w.rifts.length||rnd()>=.0002)continue;
    const mem=w.beings.filter(b=>b.ln===L.id&&b.key&&!b.goal&&!b.cor&&!b.held&&!b.dead);if(mem.length<3)continue;w.colT=w.t;
    const c0=pick(mem),r=nearestRift(w,c0);if(!r)continue;const grp=w.nid++;
    mem.forEach(b=>{b.goal='rift';b.rift=r.id;b.grp=grp;b.set=0;b.role=''});
    log(w,`Colonists of the ${L.name} line set out for the backdoor to ${rname(worlds[r.to])}.`);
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
    if(b.cross&&!b.dead){if(travel(w,b,b.cross))continue;b.cross=0}
    if(b.crossed)continue;
    if(b.km){if(b.dead&&b.dead!=='deleted'&&!b.kmEnd)b.dead=0;if(b.dead==='deleted'&&!b.kmEnd){b.dead=0;if(AUTH.on)kmEnd(w,b,'deleted')}b.cor=0;b.cool=1e9;if(b.e<rep(b.g))b.e=rep(b.g);if(w.t%100===0&&!b.dead)kmTurn(w,b,1,true);if(AUTH.on&&b.age>b.life&&!b.kmEnd)kmEnd(w,b,'died');if(b.crossed)continue}
    if(b.exc){if(b.dead&&!b.excEnd)b.dead=0;b.cor=0;b.cool=1e9;if(b.e<rep(b.g)*1.2)b.e=rep(b.g)*1.2;if(w.t%100===0&&!b.dead)excTurn(w,b,1,true);if(AUTH.on&&b.age>b.life&&!b.excEnd)excEnd(w,b,'source');if(b.crossed)continue}
    if(b.dead||b.e<=0||b.age>b.life){die(w,b);continue}
    alive.push(b);
    if(b.cool<=0&&!b.goal&&!b.cor&&!b.held&&b.e>=rep(b.g)*(b.g.rt||1)*(b.role==='builder'?1.35:1)&&w.beings.length+born.length<MAXB){
      const iv=b.g.inv||.42,ce=b.e*iv;b.e*=.88-iv;b.cool=(110+rnd()*60)*(.6+iv);b.kids++;
      const g=mutate(b.g,(S.chaos+w.qm.chaos)*(b.g.mu||1));let ln=b.ln;const L=w.lines[ln];
      if(L&&hd(g.h,L.h)>30){const NL=newLine(w,g,'branch',ln);NL.place=placeOf(w,b.x,b.y);ln=NL.id}
      const c=mk(w,b.x+gauss()*6,b.y+gauss()*6,g,ln,b.gen+1,ce);c.br=mutBrain(b.br,(S.chaos+w.qm.chaos)*(b.g.mu||1));
      if(ln===b.ln&&b.set){c.set=b.set;c.role=pickRole(g)}
      if(rnd()<.0002+S.chaos*.0004&&w.beings.filter(x=>x.anom).length<2){c.anom=1;c.g={...g,sp:Math.min(2.9,g.sp+.6),se:Math.min(190,g.se+40)};c.life*=3;log(w,`An anomaly was born: ${c.name} of the ${w.lines[ln]?.name||'lost'} line. It doesn't quite follow the rules.`)}
      born.push(c);
    }
  }
  w.beings=born.length?alive.concat(born):alive;
  if(rnd()<S.emerge*(w.beings.length?.012:.000006)*(w.spec.em||1))spark(w);
  keepersStep(w);flawsStep(w);corruptStep(w);spiritsStep(w);cratesStep(w);relicCheck(w);
  if(w.t%30===0)civ(w);
}

/* ---------- unseen time ---------- */
function macroEpoch(w,ticks){
  const yrs=ticks/100,sp=w.spec,qm=w.qm;w.t+=ticks;
  w.keepers.length=0;w.spirits.length=0;
  for(const b of w.beings){b.held=false;if(b.goal!=='rift')b.goal=0;b.cargo=0;b.fly=0}
  const exs=w.beings.filter(b=>(b.exc||b.km)&&!b.dead&&!b.crossed);
  const by={};for(const b of w.beings)if(!b.dead&&!b.crossed&&!b.exc&&!b.km)(by[b.ln]||(by[b.ln]=[])).push(b);
  let N=0;for(const id in by)N+=by[id].length;
  let fs=0;for(let i=0;i<w.fert.length;i++)fs+=w.fert[i]+w.boost[i]*.25;
  const K=Math.max(40,Math.min(MAXB*.92,fs*sp.regrow*qm.regrow*S.fert*14/(.17*qm.cost)));
  const fit={};let fsum=0;
  for(const id in by){const L=w.lines[id],g=meanG(by[id]);let f=(1+(qm.still?0:.15*g.ag))*(1+.25*g.iq)/cost(g);if(knows(L,'farm'))f*=1.15;if(knows(L,'med'))f*=1.08;fit[id]=f;fsum+=f*by[id].length}
  const fbar=N?fsum/N:1;
  const alive=[];
  for(const b of w.beings){if(b.dead||b.crossed||b.exc||b.km)continue;b.age+=ticks;if(b.cor||b.age*(b.g.lf||1)>b.life){die(w,b);continue}alive.push(b)}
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
        const par=pick(src),g=mutateSeen(par.g,m);let ln=par.ln;const L=w.lines[ln];
        if(L&&hd(g.h,L.h)>30){if(!branchOf[ln]){const NL=newLine(w,g,'branch',ln);NL.place=placeOf(w,par.x,par.y);branchOf[ln]=NL.id}ln=branchOf[ln]}
        const s=ln===par.ln&&par.set?smap.get(par.set):null;
        const c=mk(w,(s?s.x:par.x)+gauss()*(s?s.r*.5:40),(s?s.y:par.y)+gauss()*(s?s.r*.5:40),g,ln,par.gen+Math.round(gens),60+rnd()*80);c.br=par.br;
        c.age=rnd()*Math.min(ticks,c.life)*.6;
        if(s){c.set=s.id;c.role=pickRole(g)}
        if(anoms<2&&rnd()<.0002+S.chaos*.0004){anoms++;c.anom=1;c.g={...g,sp:Math.min(2.9,g.sp+.6),se:Math.min(190,g.se+40)};c.life*=3;log(w,`An anomaly was born: ${c.name} of the ${w.lines[ln]?.name||'lost'} line.`)}
        born.push(c);
      }
    }
  }
  w.beings=alive.filter(b=>!b.dead).concat(born);
  for(const b of exs){b.age+=ticks;w.beings.push(b);if(b.km){if(AUTH.on&&b.age>b.life)kmEnd(w,b,'died');else kmTurn(w,b,yrs,false);continue}if(AUTH.on&&b.age>b.life)excEnd(w,b,'source');else excTurn(w,b,yrs,false)}
  for(const b of w.beings){const s=b.set&&smap.get(b.set);if(s){b.x+=(s.x-b.x)*.3;b.y+=(s.y-b.y)*.3}b.x=clamp(b.x+gauss()*15*Math.min(4,Math.sqrt(yrs)),6,W-6);b.y=clamp(b.y+gauss()*15*Math.min(4,Math.sqrt(yrs)),6,H-6);b.e=Math.max(b.e,rep(b.g)*.6);b.mv=0}
  for(let i=0;i<w.food.length;i++)w.food[i]=w.fert[i]*.8+w.boost[i]*.2;
  if(qm.move)for(let i=0;i<Math.min(50,ticks/20);i++)moveBlobs(w);if(qm.move)calcFert(w);
  const ex=S.emerge*(w.beings.length?.012:.000006)*(sp.em||1)*ticks;let ns=Math.min(4,Math.floor(ex)+(rnd()<ex%1?1:0));while(ns-->0)spark(w);
  for(const s of w.sets){
    const L=w.lines[s.ln];s.store+=s.cit*.5*yrs*(knows(L,'farm')?1.3:1)*(1+s.level*.1);
    for(const id of s.routes)if(smap.get(id))s.store+=.3*yrs*s.level;
    const e=s.enemy&&smap.get(s.enemy);if(e){const t=Math.min(e.store,e.store*Math.min(.6,.04*yrs)*(knows(w.lines[e.ln],'wall')?.5:1));e.store-=t;s.store+=t*.8;e.raided=(e.raided||0)+t}
  }
  for(const f of [...w.flaws]){
    f.age=(f.age||0)+ticks;f.r=Math.min(170,f.r+.02*(1.2-S.order)*ticks);
    if(S.order>0&&rnd()<Math.min(1,S.order*yrs/8*kver().reach*(khas('seal')?2:1))){w.flaws=w.flaws.filter(x=>x!==f);kinc('ok');log(w,`Keepers sealed the flaw in ${placeOf(w,f.x,f.y)}.`);continue}
    if(f.age>1500&&rnd()<Math.min(.8,.1*yrs)){let n=0;const loss=Math.round(w.beings.length*(.05+rnd()*.15));for(const b of w.beings){if(n>=loss)break;if(!b.anom&&!b.exc&&!b.km&&w.you!==b.id&&rnd()<.5){b.dead='consumed';die(w,b);n++}}w.beings=w.beings.filter(b=>!b.dead);kinc('flaw');log(w,`Corruption leaked out of the flaw in ${placeOf(w,f.x,f.y)} and consumed ${n} beings before it burned out.`)}
    if(f.r>=150&&rnd()<Math.min(.5,.08*yrs*crowd(uspec(w),genCount())/((univ[w.u]||{}).nl||1))){w.flaws=w.flaws.filter(x=>x!==f);kinc('flaw');const nw=birth('pocket',w,f.x,f.y);if(nw)log(w,`The flaw in ${placeOf(w,f.x,f.y)} tore open into a new pocket reality: ${nw.spec.name}.`)}
  }
  if(w.flaws.length<2&&w.blobs.length&&rnd()<pk(.00025*(.3+S.chaos),ticks)){const b=pick(w.blobs),f={id:w.nid++,x:clamp(b.x+gauss()*b.r,80,W-80),y:clamp(b.y+gauss()*b.r,80,H-80),r:30,hunted:0,age:0};w.flaws.push(f);log(w,`A flaw opened in ${placeOf(w,f.x,f.y)}. Things there stopped obeying the laws.`)}
  if(w.relic&&!w.relic.found&&w.beings.length&&rnd()<pk(.00003,ticks))relicFound(w,pick(w.beings));
  for(const b of [...w.beings]){
    if(!b.anom||b.dead)continue;
    const v=kver(),kp=Math.min(.9,S.order*.08*yrs*v.sp*v.reach*v.pack*Math.sqrt(v.lim)*(khas('intercept')?1.25:1)*(khas('flank')?1.2:1));
    if(S.order>0&&b.age>(khas('scan')?75:150)&&rnd()<kp){kinc('ok');b.dead='deleted';die(w,b);log(w,`The Keepers deleted ${b.name}.`);continue}
    if(S.order>0&&b.age>150&&rnd()<Math.min(1,S.order*yrs*.04))kinc(b.g.sp*1.3>(2.2+S.order*2.2)*v.sp?'outrun':'timeout');
    if(!b.awake&&b.age>2500){b.awake=1;kinc('late');log(w,`${b.name} woke up. It can see the edges of ${rname(w)} now.`)}
    if(b.awake&&b.key&&rnd()<Math.min(.9,.3*yrs)){const r=nearestRift(w,b);if(r){b.via=r.id;travel(w,b,r.to)}}
  }
  // lone keyholders trying their luck at a backdoor
  if(w.rifts.length)for(const id in w.lines){
    const L=w.lines[id];if(L.alive<1||rnd()>=pk(.0006,ticks/30))continue;
    const b=w.beings.find(x=>x.ln===L.id&&x.key&&!x.dead&&!x.crossed);if(!b)continue;
    const r=nearestRift(w,b);if(r){b.via=r.id;const nb=travel(w,b,r.to);if(nb&&nb.flag&&rnd()<Math.min(.9,S.order*.6))nb.dead='deleted'}
  }
  for(const id in w.lines){
    if(w.sentCol===w.t)break;
    const L=w.lines[id];if(L.alive<40||!w.rifts.length||rnd()>=pk(.0002,ticks/30))continue;
    const mem=w.beings.filter(b=>b.ln===L.id&&b.key&&!b.dead&&!b.crossed);if(mem.length<3)continue;
    const r=nearestRift(w,mem[0]);if(!r)continue;const grp=w.nid++;
    log(w,`Colonists of the ${L.name} line set out for ${rname(worlds[r.to])}.`);
    w.sentCol=w.t;for(const b of mem){b.grp=grp;b.via=r.id;const nb=travel(w,b,r.to);if(nb&&nb.flag&&rnd()<Math.min(.9,S.order*.6)){nb.dead='deleted'}}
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
    let n=0,c=0,x0=null;near(x,y,R,b=>{if(b.dead||b.held)return;if(b.exc){x0=b;return}if(b.cor)c++;b.dead='smitten';n++});
    if(x0)log(w,`${x0.name} shrugged off your strike. It answers to no god.`,1);
    sanctify(w,x,y,320,.05);nudge(n&&c===n?-.01:-.05);
    if(n)log(w,c===n?`You burned away ${n} corrupted ${n===1?'being':'beings'}.`:`You struck down ${n} ${n===1?'being':'beings'} in ${placeOf(w,x,y)}.`,1);
  }
}


/* ---------- persistence ---------- */
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)};
const b64d=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u};
const R2=v=>Math.round(v*100)/100,FL=26;
function packRealm(w,lite){
  const B=[],N=[],bs=w.beings.filter(b=>!b.dead&&!b.crossed);
  for(let i=0;i<bs.length;i+=lite?2:1){const b=bs[i],g=b.g;B.push(Math.round(b.x),Math.round(b.y),Math.round(b.e),b.age|0,b.life|0,Math.round(g.h),Math.round(g.sp*100),Math.round(g.se),Math.round(g.sz*100),Math.round(g.so*100),Math.round(g.ag*100),Math.round(g.ge*100),Math.round((g.iq||0)*100),b.ln,b.gen|0,b.set||0,Math.max(0,ROLES.indexOf(b.role)),(b.anom?1:0)|(b.awake?2:0)|(b.cor?4:0)|(b.hunted?8:0),b.kids|0,b.kills|0,b.id,Math.round((g.mu||1)*100),Math.round(g.kt||26),Math.round((g.inv||.42)*100),Math.round((g.rt||1)*100),Math.round((g.lf||1)*100));N.push(b.name)}
  const u=new Uint8Array(w.food.length);for(let i=0;i<u.length;i++)u[i]=Math.min(255,w.food[i]/1.6*255);
  const sets=w.sets.map(s=>({id:s.id,x:Math.round(s.x),y:Math.round(s.y),ln:s.ln,h:Math.round(s.h),name:s.name,creed:s.creed,store:Math.round(s.store),level:s.level,born:s.born,cit:s.cit,empty:s.empty||0,r:s.r,routes:s.routes,enemy:s.enemy||0,raided:Math.round(s.raided||0),bel:R2(s.bel||0),wor:s.wor||0,truce:s.truce||0,souls:s.souls||0,reborn:s.reborn||0,cu:s.cu?Object.fromEntries(VALS.map(v=>[v,R2(s.cu[v])])):undefined,base:s.base?Object.fromEntries(VALS.map(v=>[v,R2(s.base[v])])):undefined,char:s.char||undefined,inst:s.inst&&Object.keys(s.inst).length?s.inst:undefined}));
  const lines={};for(const id in w.lines){const L=w.lines[id];lines[id]={...L,h:Math.round(L.h),k:Math.round(L.k)}}
  const lb={};for(const b of bs)(lb[b.ln]||(lb[b.ln]=[])).push(b);
  for(const id in lines){const mb=lb[id]&&meanBrain(lb[id]);if(mb)lines[id].br=encBrain(mb)}
  return{v:2,FL,spec:w.spec,t:w.t,nid:w.nid,cycle:w.cycle,stab:R2(w.stab),dying:w.dying,owed:w.owed,outbreak:w.outbreak,nl:w.nl,food:b64e(u),
    blobs:w.blobs.map(b=>({...b,x:Math.round(b.x),y:Math.round(b.y),r:Math.round(b.r),s:R2(b.s),a:R2(b.a),v:R2(b.v)})),B,N,lines,sets,routes:w.routes,chron:w.chron.slice(0,lite?40:120),relic:w.relic,
    faiths:w.faiths||{},flaws:w.flaws.map(f=>({...f,x:Math.round(f.x),y:Math.round(f.y),r:R2(f.r)})),rifts:w.rifts.map(r=>({...r,x:Math.round(r.x),y:Math.round(r.y),life:Math.round(Math.min(r.life,1e12))})),ruins:w.ruins,crates:w.crates.map(c=>({x:Math.round(c.x),y:Math.round(c.y),t:c.t}))};
}
function fitPack(w){let d=packRealm(w);if(JSON.stringify(d).length>240000)d=packRealm(w,true);return d}
function unpackRealm(d0){
  const d=JSON.parse(JSON.stringify(d0)),w=makeWorld(d.spec,[],d.cycle||1,true);
  Object.assign(w,{t:d.t||0,nid:d.nid||1,stab:d.stab??1,dying:d.dying||0,owed:d.owed||0,outbreak:d.outbreak||0,nl:d.nl||0,blobs:d.blobs||[],lines:d.lines||{},sets:(d.sets||[]).map(s=>({...s,routes:s.routes||[],sg:0,sa:0,si:0})),routes:d.routes||[],chron:reword(d.chron),relic:d.relic||null,faiths:d.faiths||{},flaws:d.flaws||[],rifts:d.rifts||[],ruins:d.ruins||[],crates:d.crates||[]});
  for(const id in w.lines){const L=w.lines[id];L.tech=L.tech||[];L.k=L.k||0;L.alive=0}
  if(d.food){const u=b64d(d.food);for(let i=0;i<u.length&&i<w.food.length;i++)w.food[i]=u[i]/255*1.6}
  calcFert(w);
  const B=d.B||[],N=d.N||[];
  const fl=d.FL||21;
  for(let i=0,j=0;i+fl<=B.length;i+=fl,j++){
    const f=B.slice(i,i+fl);
    const b={id:f[20],x:f[0],y:f[1],vx:0,vy:0,e:f[2],age:f[3],life:f[4],g:{h:f[5],sp:f[6]/100,se:f[7],sz:f[8]/100,so:f[9]/100,ag:f[10]/100,ge:f[11]/100,iq:f[12]/100,mu:fl>21?f[21]/100:1,kt:fl>21?f[22]:26,inv:fl>21?f[23]/100:.42,rt:fl>21?f[24]/100:1,lf:fl>21?f[25]/100:1},ln:f[13],gen:f[14],set:f[15],role:ROLES[f[16]]||'',anom:f[17]&1?1:0,awake:f[17]&2?1:0,cor:f[17]&4?1:0,hunted:f[17]&8?1:0,kids:f[18],kills:f[19],name:N[j]||word(2),cool:60,cargo:0,trip:0,goal:0,dead:0,by:0,gone:'',mx:0,my:0,mv:0};
    if(!w.lines[b.ln])w.lines[b.ln]={id:b.ln,name:word(2),h:b.g.h,origin:'founding',parent:0,born:w.t,alive:0,peak:0,ann:true,dead:false,place:'',k:0,tech:[]};
    const lb=w.lines[b.ln];lb.alive++;if(lb.br&&typeof lb.br==='string')lb.mb=decBrain(lb.br);b.br=mutBrain(lb.mb||null,.35);w.beings.push(b);
  }
  for(const id in w.lines){delete w.lines[id].br;delete w.lines[id].mb}
  calcBoost(w);return w;
}
function excSave(){const f=excFind();if(!f||!f.b)return M.exc?{...M.exc}:null;const b=f.b;return{...M.exc,acts:[...M.exc.acts],x:Math.round(b.x),y:Math.round(b.y),age:b.age|0,life:b.life|0,ln:b.ln,gen:b.gen|0,pow:R2(b.pow||1),flag:b.flag?1:0,g:RG(b.g)}}
// put a saved Exception back into its universe, once the universes exist
function excRestore(){const e=M.exc,w=e&&worlds[e.w];if(!e)return;if(!w||!e.g){M.exc=null;return}if(w.beings.some(b=>b.exc===e.n))return;if(!w.lines[e.ln]){const L=newLine(w,e.g,'stranger');e.ln=L.id}const b=mk(w,e.x,e.y,{...e.g},e.ln,e.gen||0,rep(e.g)*2);Object.assign(b,{exc:e.n,name:e.name,age:e.age||0,life:e.life||300000,pow:e.pow||1,flag:e.flag||0,hunted:e.flag||0,cool:1e9});w.beings.push(b);e.id=b.id}
function packUniverse(U){
  const top=w=>Object.values(w.lines).filter(L=>L.alive>0).sort((a,b)=>b.alive-a.alive).slice(0,3).map(L=>({name:L.name,h:Math.round(L.h),n:L.alive}));
  return{v:1,id:U.id,spec:U.spec,stab:R2(U.stab),dying:U.dying,t:U.t,pn:U.pn,chron:U.chron.slice(0,60),galaxies:U.galaxies,
    planets:U.planets.map(P=>{const w=worlds[P.id];if(!w)return{...P};const bs=w.beings.filter(b=>!b.dead&&!b.crossed);
      let tech=0;for(const L of Object.values(w.lines))if(L.alive>0)tech=Math.max(tech,(L.tech||[]).length);
      return{...P,pop:bs.length,lines:Object.values(w.lines).filter(L=>L.alive>0).length,towns:w.sets.length,great:w.sets.filter(s=>s.level>=5).length,tech,top:top(w),doors:w.rifts.filter(r=>worlds[r.to]).map(r=>({to:r.to,u:worlds[r.to].u,kind:r.kind})),exc:bs.some(b=>b.exc)?1:0,km:bs.some(b=>b.km)?1:0}})};
}
function unpackUniverse(d){
  const U={id:d.id,spec:d.spec,stab:d.stab??1,dying:d.dying||0,gone:0,t:d.t||0,pn:d.pn||((d.planets||[]).length+1),chron:reword(d.chron),galaxies:d.galaxies||[],
    planets:(d.planets||[]).map(({pop,lines,towns,great,tech,top,doors,exc,km,...P})=>P)};
  univ[U.id]=U;return U;
}
function packMeta(){return{v:2,savedAt:Date.now(),god:{faith:Math.round(god.faith),align:R2(god.align)},S:{...S},unlocked:F.unlocked,relics:{...relics},cur:cur?cur.id:'',order:[...M.order],uorder:[...M.uorder],mt:M.t,mnid:M.nid,mchron:M.chron.slice(0,100),firsts:[...(M.firsts||[])],kv:{...kver(),caps:[...kver().caps]},ki:Object.fromEntries(Object.entries(M.ki||{ok:0}).map(([k,v])=>[k,R2(v)])),kh:(M.kh||[]).map(h=>({...h})),cb:M.cb?{bud:R2(M.cb.bud),room:R2(M.cb.room)}:null,exc:excSave(),excN:M.excN||0,km:kmSave(),kmN:M.kmN||0,kmLast:M.kmLast||0,excLast:M.excLast||0,exh:M.exh||[],blind:M.blind||0,reload:M.reload||null,cycle:M.cycle||1,cycles:M.cycles||[]}}


/* ---------- state, compact realm files, time ---------- */
function restoreMeta(m){Object.assign(S,m.S||{});Object.assign(god,m.god||{});F.unlocked=!!m.unlocked;for(const k in relics)delete relics[k];Object.assign(relics,m.relics||{});M.t=m.mt||0;M.nid=m.mnid||1;M.chron.length=0;M.chron.push(...reword(m.mchron));M.order.length=0;M.firsts=[...(m.firsts||[])];M.ki={ok:0,...(m.ki||{})};M.kh=(m.kh||[]).map(h=>({...h}));M.cb=m.cb?{...m.cb}:null;M.excN=m.excN||0;M.excLast=m.excLast||0;M.exh=m.exh||[];M.blind=m.blind||0;M.reload=m.reload||null;M.cycle=m.cycle||1;M.cycles=m.cycles||[];M.exc=m.exc?{...m.exc,acts:[...(m.exc.acts||[])]}:null;M.km=m.km?{...m.km}:null;M.kmN=m.kmN||0;M.kmLast=m.kmLast||0;
  if(m.kv)M.kv={...m.kv,caps:[...(m.kv.caps||[])]};
  else{M.kv=K0();if(m.kp){M.kconv=1;M.kh.unshift({v:'1.0',y:Math.floor(M.t/100),note:'the System stopped breeding its Keepers and rewrote them as its own programs',why:''})}}
  lastYear=Math.floor(M.t/100)}
function clearWorlds(){for(const k in worlds)delete worlds[k];for(const k in univ)delete univ[k];M.order.length=0;M.uorder.length=0}
// Only the System's creator, or a Guardian the creator appoints, ends a cycle. The tick checks who
// asked before calling this. The Keepers' software and the history of cycles carry over.
function newCycle(by,when,auto){
  const prev={n:M.cycle||1,years:Math.floor(M.t/100),by,auto:auto?1:0,ended:when||0};
  const keep={kv:M.kv,kh:M.kh,cycles:[...(M.cycles||[]),prev].slice(-50),exh:M.exh||[],excN:M.excN||0};
  fresh();
  Object.assign(M,{kv:keep.kv,kh:keep.kh,cycles:keep.cycles,exh:keep.exh,excN:keep.excN,cycle:prev.n+1});
  mlog(auto?`Cycle ${prev.n+1} began. ${by} returned to the source, and the System reloaded after ${fmt(prev.years)} years of cycle ${prev.n}.`:`Cycle ${prev.n+1} began. ${by} ended cycle ${prev.n} after ${fmt(prev.years)} years.`);
  if(AW)(AW.exc||(AW.exc=[])).push(auto?`The System reloaded: cycle ${prev.n+1} began`:`${by} began cycle ${prev.n+1}`);
}
function checkReload(){if(!M.reload)return;const r=M.reload;M.reload=null;newCycle(r.by,r.when,1);HK.realms()}
function fresh(){
  clearWorlds();M.t=0;M.nid=1;M.chron.length=0;M.firsts=[];M.kv=K0();M.ki={ok:0};M.kh=[];M.cb=null;M.exc=null;M.excN=0;M.excLast=0;M.exh=[];M.km=null;M.kmN=0;M.kmLast=0;M.blind=0;M.cycle=1;M.cycles=[];lastYear=0;for(const k in relics)delete relics[k];F.unlocked=false;
  for(const id of ['shallows','drift','ember'])makeUniverse({...ANCHORS[id]});
  const U=ulive(),gal=U.reduce((a,u)=>a+u.galaxies.length,0),pl=U.reduce((a,u)=>a+u.planets.length,0);
  mlog(`The System began. Three anchor universes, each sealed from the others: the Shallows, the Drift and the Ember Reach, with ${gal} galaxies and ${pl} planets between them. Life holds on a few worlds. Everything else will have to start on its own.`);
  cur=live().find(w=>w.beings.length)||live()[0];return cur;
}
function packAll(){const realms={};for(const w of live())realms[w.id]=packRealm(w);return{meta:packMeta(),realms}}
// data is {universes,planets} for records made with galaxies; older records are a map of realm files,
// and each old realm becomes a universe whose home planet is that realm's world
function restoreAll(meta,data,lite){
  restoreMeta(meta);clearWorlds();
  const unpack=d=>lite?unpackLite(d):unpackRealm(d);
  if(meta.uorder&&data.universes){
    for(const uid of meta.uorder){
      const ud=data.universes[uid];if(!ud)continue;const U=unpackUniverse(ud);M.uorder.push(U.id);
      for(const P of U.planets){
        if(!(CLIM[P.clim]||{}).hab)continue;const pd=data.planets[P.id];
        if(pd){try{const w=unpack(pd);w.u=U.id;worlds[P.id]=w;M.order.push(P.id);syncPlanet(w);continue}catch(e){}}
        makePlanet(U,P,0);
      }
    }
  }else{
    const realms=data.realms||data;
    for(const id of meta.order||[]){const d=realms[id];if(!d)continue;try{
      const spec={...d.spec};if(!spec.kind||spec.kind==='planet')continue;
      const U=makeUniverse(spec,{id,make:()=>unpack(d)});
      ulog(U,`${spec.name} turned out to be a whole universe: ${U.galaxies.length} ${U.galaxies.length===1?'galaxy':'galaxies'} and ${U.planets.length} planets, with its old world among them.`);
      for(const w of uworlds(U))for(const r of w.rifts)if(!worlds[r.to]&&univ[r.to]){} // backdoors keep their old targets: the old worlds kept their ids
    }catch(e){}}
    if(M.uorder.length)mlog(`The System looked again and found every realm was a universe of its own, full of galaxies and planets. ${fmt(ulive().reduce((a,U)=>a+U.planets.length,0))} planets in ${M.uorder.length} universes.`);
  }
  if(!M.order.length)return fresh();
  excRestore();kmRestore();
  cur=worlds[meta.cur]||live().find(w=>w.beings.length)||live()[0];return cur;
}
// genomes as a compact row in planet files
const GK=['h','sp','se','sz','so','ag','ge','iq','mu','kt','inv','rt','lf'];
const GA_=g=>{const r=RG(g);return GK.map(k=>r[k])};
const GO=a=>Array.isArray(a)?Object.fromEntries(GK.map((k,i)=>[k,a[i]])):a;
// A planet page loads just one planet: its universe's laws and map, and the planet itself.
function loadPlanet(meta,ud,pd){
  restoreMeta(meta);clearWorlds();
  const U=unpackUniverse(ud);M.uorder.push(U.id);
  const w=unpackLite(pd);w.u=U.id;worlds[w.id]=w;M.order.push(w.id);syncPlanet(w);
  if(M.exc&&M.exc.w===w.id)excRestore();
  if(M.km&&M.km.w===w.id)kmRestore();
  cur=w;lastYear=Math.floor(M.t/100);return w;
}
const RG=g=>({h:Math.round(g.h),sp:R2(g.sp),se:Math.round(g.se),sz:R2(g.sz),so:R2(g.so),ag:R2(g.ag),ge:R2(g.ge),iq:R2(g.iq||0),mu:R2(g.mu||1),kt:Math.round(g.kt||26),inv:R2(g.inv||.42),rt:R2(g.rt||1),lf:R2(g.lf||1)});
const lineHead=L=>({cult:L.cult||undefined,id:L.id,name:L.name,h:Math.round(L.h),origin:L.origin,parent:L.parent||0,born:L.born,ann:L.ann?1:0,place:L.place||'',k:Math.round(L.k||0),tech:L.tech||[],src:L.src||'',beh:L.beh||null,traits:L.traits||[]});
function packLite(w){
  const by={};for(const b of w.beings)if(!b.dead&&!b.crossed&&!b.anom)(by[b.ln]||(by[b.ln]=[])).push(b);
  // tiny offshoots fold back into the people they branched from, so a planet's record stays small
  for(const id of Object.keys(by)){const L=w.lines[id];if(by[id].length<3&&L&&L.parent&&by[L.parent]&&!L.ann){for(const b of by[id])b.ln=L.parent;by[L.parent].push(...by[id]);delete by[id]}}
  const lines=[];
  for(const id in w.lines){
    const L=w.lines[id],mem=by[id]||[];if(!mem.length)continue;
    const towns={};let rx=0,ry=0,rn=0,gen=0;
    for(const b of mem){if(b.set)towns[b.set]=(towns[b.set]||0)+1;else{rx+=b.x;ry+=b.y;rn++}if(b.gen>gen)gen=b.gen}
    const mb=meanBrain(mem);
    const big=mem.length>=30,h=lineHead(L);if(!big)delete h.beh;else if(h.beh)h.beh=Object.fromEntries(Object.entries(h.beh).map(([k,v])=>[k,typeof v==='number'?R2(v):v]));
    h.tech=TECH.reduce((a,T,i)=>a|((L.tech||[]).includes(T.id)?1<<i:0),0); // known techs as one number
    const row={...h,pop:mem.length,gen,g:GA_(meanG(mem)),towns,roam:rn,cx:rn?Math.round(rx/rn):0,cy:rn?Math.round(ry/rn):0};
    if(big&&mb)row.br=encBrain(mb);
    for(const k of ['src','beh','place'])if(!row[k])delete row[k];if(!row.traits||!row.traits.length)delete row.traits;if(!Object.keys(towns).length)delete row.towns;if(!row.roam){delete row.roam;delete row.cx;delete row.cy}if(!row.parent)delete row.parent;
    lines.push(row);
  }
  const keys={};for(const b of w.beings)if(b.key&&!b.dead&&!b.crossed)keys[b.ln]=(keys[b.ln]||0)+1;
  const anoms=w.beings.filter(b=>b.anom&&!b.dead&&!b.crossed).map(b=>({name:b.name,ln:b.ln,x:Math.round(b.x),y:Math.round(b.y),age:b.age|0,life:b.life|0,gen:b.gen|0,awake:b.awake?1:0,hunted:b.hunted?1:0,g:RG(b.g)}));
  for(const a of anoms)if(!lines.some(l=>l.id===a.ln)&&w.lines[a.ln])lines.push({...lineHead(w.lines[a.ln]),pop:0,gen:0,g:a.g,towns:{},roam:0,cx:0,cy:0});
  const d=packRealm(w);delete d.B;delete d.N;delete d.food;
  return{...d,v:4,u:w.u,lastExact:w.lastExact||0,owed:0,lines,anoms,keys,chron:w.chron.slice(0,20)};
}
function unpackLite(d0){
  const d=JSON.parse(JSON.stringify(d0)),w=makeWorld(d.spec,[],d.cycle||1,true);w.u=d.u||(d.spec&&d.spec.u)||'';w.lastExact=d.lastExact||0;
  Object.assign(w,{t:d.t||0,nid:d.nid||1,stab:d.stab??1,dying:d.dying||0,owed:0,outbreak:d.outbreak||0,nl:d.nl||0,blobs:d.blobs||[],sets:(d.sets||[]).map(s=>({...s,routes:s.routes||[],sg:0,sa:0,si:0})),routes:d.routes||[],chron:reword(d.chron),relic:d.relic||null,faiths:d.faiths||{},flaws:d.flaws||[],rifts:d.rifts||[],ruins:d.ruins||[],crates:d.crates||[]});
  calcFert(w);
  const MB={};
  for(const L of d.lines||[]){L.g=GO(L.g);if(typeof L.tech==='number'){const m=L.tech;L.tech=TECH.filter((T,i)=>m&(1<<i)).map(T=>T.id)}}
  for(const L of d.lines||[]){const{pop,gen,g,towns,roam,cx,cy,br,...rest}=L;w.lines[L.id]={...rest,ann:!!rest.ann,alive:0,peak:pop||0,dead:false,tech:rest.tech||[],k:rest.k||0,traits:rest.traits||[]};if(br)MB[L.id]=decBrain(br)}
  calcBoost(w);for(let i=0;i<w.food.length;i++)w.food[i]=w.fert[i]*.8+w.boost[i]*.2;
  const sm=new Map(w.sets.map(s=>[s.id,s]));
  for(const L of d.lines||[]){
    const parts=Object.entries(L.towns||{}).map(([sid,n])=>[sm.get(+sid),n]);parts.push([null,L.roam||0]);
    for(const[s,n]of parts)for(let i=0;i<n&&w.beings.length<MAXB;i++){
      let x,y;
      if(s){const a=rnd()*6.283,r=Math.sqrt(rnd())*s.r*.8;x=s.x+Math.cos(a)*r;y=s.y+Math.sin(a)*r}
      else if(L.cx){x=L.cx+gauss()*90;y=L.cy+gauss()*90}
      else{const bl=pick(w.blobs);x=bl?bl.x+gauss()*bl.r*.5:W/2;y=bl?bl.y+gauss()*bl.r*.5:H/2}
      const g=mutate(L.g,.25),b=mk(w,x,y,g,L.id,L.gen||0,rep(g)*(.6+rnd()*.6));b.age=rnd()*b.life*.8;b.br=mutBrain(MB[L.id]||null,.35);
      if(s){b.set=s.id;b.role=pickRole(g)}
      w.beings.push(b);
    }
  }
  for(const ln in d.keys||{}){let n=d.keys[ln];for(const b of w.beings){if(n<=0)break;if(String(b.ln)===String(ln)&&!b.anom){b.key=1;n--}}}
  for(const L of Object.values(w.lines))if(L.tech)L.tech=L.tech.filter(t=>t!=='rift');
  for(const a of d.anoms||[]){if(!w.lines[a.ln])continue;const b=mk(w,a.x,a.y,a.g,a.ln,a.gen||0,rep(a.g));Object.assign(b,{name:a.name,age:a.age,life:a.life,anom:1,awake:a.awake||0,hunted:a.hunted||0,br:mutBrain(MB[a.ln]||null,.2)});w.beings.push(b)}
  return w;
}
const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function afterSteps(steps){
  M.t+=steps;for(const o of live())if(o!==cur)o.owed+=steps;
  const y=Math.floor(M.t/100);if(y>lastYear){multiYear(y-lastYear);lastYear=y}
  const bg=live().find(o=>o!==cur&&o.owed>=EPOCH);if(bg){bg.owed-=EPOCH;macroEpoch(bg,EPOCH);if(cur)buildGrid(cur)}
}
function settle(w){while(w.owed>=EPOCH){w.owed-=EPOCH;macroEpoch(w,EPOCH)}const o=w.owed;w.owed=0;return o}
function* advanceIter(total,maxEpochs=300,exactTail=0,budget=Infinity){
  AW={born:[],gone:[],tech:[],made:[],m:[],behav:[],keep:[],ext:0,great:0};
  if(M.kconv){delete M.kconv;const t=`The System stopped breeding its Keepers and rewrote them as its own programs. Keeper 1.0 is in service, and every bred Keeper was recalled to the System's source for reintegration`;mlog(t+'.');AW.keep.push(t)}
  const et=Math.min(exactTail,total),mt=total-et,ep=Math.max(EPOCH,Math.ceil(mt/maxEpochs));let done=0;
  while(done<mt){const t=Math.min(ep,mt-done);M.t+=t;multiYear(t/100);for(const w of live())macroEpoch(w,t);checkReload();done+=t;yield done}
  if(et){
    // with hundreds of planets, only a few each tick are stepped being by being, the busiest ones that
    // have waited longest; the rest get one more stretch of unseen time
    const L=live(),n=Math.max(1,Math.floor(budget/et)),score=w=>w.beings.length*(1+(M.t-(w.lastExact||0))/1e5);
    const pickd=new Set(L.filter(w=>w.beings.length>=60).sort((a,b)=>score(b)-score(a)).slice(0,n));
    for(const w of L){if(w.gone)continue;if(pickd.has(w)){for(let i=0;i<et&&!w.gone;i++)stepWorld(w);w.lastExact=M.t}else macroEpoch(w,et);yield done}
    M.t+=et;done+=et;multiYear(et/100);yield done}
  lastYear=Math.floor(M.t/100);if(!cur||cur.gone)cur=live()[0]||null;if(cur)buildGrid(cur);
}
function endAway(){const A=AW;AW=null;return A}
function advance(total,maxEpochs,exactTail,budget){for(const _ of advanceIter(total,maxEpochs,exactTail,budget));return endAway()}
function highlights(A){
  const items=[],L=live(),UL=ulive();
  if(A.born.length)items.push(`${A.born.length===1?'A new universe':A.born.length+' new universes'} formed: ${A.born.slice(-4).join(', ')}${A.born.length>4?' and others':''}.`);
  if(A.gone.length)items.push(`${A.gone.length===1?'A universe':A.gone.length+' universes'} collapsed: ${A.gone.slice(-4).join(', ')}${A.gone.length>4?' and others':''}.`);
  for(const m of A.made.slice(-2))items.push(`Worldmaking: ${m}.`);
  for(const x of (A.exc||[]).slice(-3))items.push(`${x}.`);
  if(A.ships)items.push(`${fmt(A.ships)} ${A.ships===1?'ship':'ships'} carried settlers between worlds.`);
  for(const c of (A.cult||[]).slice(-2))items.push(`${c}.`);
  for(const b of (A.behav||[]).slice(-3))items.push(`${b}.`);
  for(const k of (A.keep||[]).slice(-2))items.push(`${k}.`);
  const big=A.tech.filter(t=>/worldmaking|deep spaceflight/.test(t));for(const t of (big.length?big:A.tech).slice(-4))items.push(`${t}.`);
  const gc=L.reduce((a,w)=>a+w.sets.filter(s=>s.level===5).length,0);if(gc)items.push(`${fmt(gc)} great ${gc===1?'city stands':'cities stand'} across the multiverse now.`);
  if(A.ext)items.push(`${fmt(A.ext)} ${A.ext===1?'line':'lines'} died out.`);
  const lp=L.filter(w=>w.beings.length).length,gal=UL.reduce((a,U)=>a+U.galaxies.length,0);
  items.push(`${UL.length} universes are alive now, with ${fmt(gal)} galaxies and ${fmt(lp)} living planets, home to ${fmt(L.reduce((a,w)=>a+w.beings.length,0))} beings in ${fmt(L.reduce((a,w)=>a+w.sets.length,0))} settlements.`);
  return items;
}

return {W,H,CS,FW,FH,GC,MAXB,TPS,EPOCH,HARDGEN,rnd,clamp,gauss,pick,hd,pk,word,LV,LVN,ROLES,ROLE,TECH,TN,knows,QUIRKS,ANCHORS,S,god,COST,RAD,worlds,M,relics,F,input,hsl,palette,col,rep,cost,randGenome,mutate,pickRole,meanG,cellIdx,foodAt,year,myear,rname,live,genCount,strain,fmt,cap1,log,mlog,newLine,mk,placeOf,calcFert,calcBoost,genSpec,makeWorld,addRift,nearestRift,birth,collapse,multiYear,near,buildGrid,act,die,travel,spark,relicFound,keepersStep,flawsStep,stepWorld,civ,macroEpoch,sanctify,nudge,pay,addFood,rain,miracle,packRealm,fitPack,unpackRealm,packMeta,restoreMeta,fresh,packAll,restoreAll,packLite,unpackLite,slug,afterSteps,settle,advanceIter,advance,endAway,highlights,TRAITS,DOOR,XLAWS,qtext,loadPlanet,VALS,VAL,INST,TENET,vword,faithOf,faithText,lineCulture,univ,ulive,uname,wname,uworlds,CLIM,makeUniverse,packUniverse,unpackUniverse,syncPlanet,syncUniverse,fly,launch,watchOf,excFind,makeException,kmFind,makeKeymaker,newCycle,AUTH,crowd,crowdMean,rg,R0,kver,kname,khas,KCAPS,KP,DIRECTIVES,newBrain,mutBrain,NW,
  get cur(){return cur},setCur(w){cur=w},takeJump(){const j=jump;jump=null;return j}};
};
});
