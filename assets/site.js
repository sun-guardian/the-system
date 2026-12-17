// Shared by every page of The System: where the record lives, the clock, links between levels,
// the chronicle, the Laws panel and watching for new records.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString();
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s;
const ordn=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TPS=60;

// The record (multiverse.json) is served with the pages. Universes and planets live on the
// repository's state branch, which GitHub serves raw; each record names the exact snapshot it
// belongs to, so a page never mixes a new record with an old snapshot. Running locally, both come
// from this folder.
const onPages=/\.github\.io$/.test(location.hostname);
const owner=onPages?location.hostname.split('.')[0]:'';
const repo=onPages?(location.pathname.split('/').filter(Boolean)[0]||''):'';
const STATE=onPages?`https://raw.githubusercontent.com/${owner}/${repo}/state/`:'state/';
const stateBase=meta=>onPages&&meta&&meta.stateSha?`https://raw.githubusercontent.com/${owner}/${repo}/${meta.stateSha}/`:STATE;
const HISTORY=onPages?`https://github.com/${owner}/${repo}/commits/main`:'';

async function getJSON(u,ver){const r=await fetch(u+(u.includes('?')?'&':'?')+'v='+(ver||Date.now()),{cache:'no-store'});if(!r.ok)throw new Error(r.status+' '+u);return r.json()}
const param=k=>new URLSearchParams(location.search).get(k);
const uniURL=u=>`universe.html?u=${encodeURIComponent(u)}`;
const galURL=(u,g)=>`galaxy.html?u=${encodeURIComponent(u)}&g=${encodeURIComponent(g)}`;
const planetURL=(u,p)=>`planet.html?u=${encodeURIComponent(u)}&p=${encodeURIComponent(p)}`;
async function loadMeta(){return getJSON('multiverse.json')}
async function loadUniverse(meta,u){const e=(meta.universes||[]).find(x=>x.id===u);if(!e)throw new Error('That universe is gone.');return getJSON((meta.uniOn==='state'?stateBase(meta):'')+'universes/'+e.file,meta.savedAt)}
async function loadPlanetData(meta,p){return getJSON(stateBase(meta)+'planets/'+encodeURIComponent(p)+'.json',meta.savedAt)}

// the multiverse clock: the record's year, carried forward on the real clock at 1×
const yearNow=meta=>Math.floor(((meta.mt||0)+Math.max(0,Date.now()-(meta.savedAt||Date.now()))/1000*TPS)/100)+1;
// Universe stability, carried forward from the record on the real clock. Every universe that isn't an
// anchor loses sa*(1+.5*max(0,G/rm-1)) of its stability a year, where G counts those universes, so
// each collapse eases the strain on the rest. What can't be foreseen (new universes forming, laws
// drifting, an Exception's rewrites) waits for the next record.
const MSY=100/TPS*1000; // real milliseconds in a year
function project(meta,now){
  const U=(meta&&meta.universes)||[],out={},T=meta&&meta.savedAt||now,yrs=Math.max(0,(now-T)/MSY);
  for(const u of U)out[u.id]={stab:u.stab??1,dying:!!u.dying,gone:0,goneAt:0,rate:0,left:Infinity,eta:0,known:u.kind==='anchor'||u.sa!=null};
  const mov=U.filter(u=>u.kind!=='anchor'&&u.sa!=null);let G=meta&&meta.G!=null?meta.G:U.filter(u=>u.kind!=='anchor').length,t=0;
  const rate=u=>u.sa*(1+.5*Math.max(0,G/(u.rm||6)-1)),alive=new Set(mov.map(u=>u.id));
  for(let guard=0;guard<200;guard++){
    let first=null,dt=Infinity;for(const u of mov)if(alive.has(u.id)){const d=Math.max(0,out[u.id].stab)/rate(u);if(d<dt){dt=d;first=u}}
    const step=Math.min(dt,yrs-t);for(const u of mov)if(alive.has(u.id))out[u.id].stab-=rate(u)*step;t+=step;
    if(!first||t>=yrs)break;
    const o=out[first.id];o.stab=0;o.gone=1;o.goneAt=T+t*MSY;alive.delete(first.id);G--;
  }
  for(const u of mov){const o=out[u.id];if(o.gone)continue;o.rate=rate(u);o.left=o.stab/o.rate;o.eta=now+o.left*MSY;o.dying=o.dying||o.stab<.12}
  return out;
}
// how long, in real time, until a moment
function until(ms){const m=Math.max(0,ms)/60000;if(m<1)return'under a minute';if(m<90)return`${Math.round(m)} minute${Math.round(m)===1?'':'s'}`;const h=m/60;if(h<36)return`${Math.floor(h)} hour${Math.floor(h)===1?'':'s'}${Math.round(m%60)?`, ${Math.round(m%60)} minutes`:''}`;return`${Math.round(h/24)} days`}
function dur(ms){const m=Math.round(ms/60000);if(m<1)return'under a minute';if(m<60)return`${m} minute${m===1?'':'s'}`;const h=Math.floor(m/60);if(h<48)return`${h} hour${h===1?'':'s'}`;return`${Math.floor(h/24)} days`}

function crumbs(items){
  const n=$('crumbs');if(!n)return;
  n.innerHTML=items.map((c,i)=>i===items.length-1?`<span aria-current="page">${esc(c.label)}</span>`:`<a href="${c.href}">${esc(c.label)}</a><span aria-hidden="true">›</span>`).join('');
}
function chronicle(el,entries,label){
  el.innerHTML=(entries||[]).slice(0,120).map(e=>`<li class="${e.you?'you':''}"><span class="y">${label||'Yr'} ${fmt(e.y)}</span><span>${esc(e.t)}</span></li>`).join('')||'<li><span></span><span class="s">Nothing yet.</span></li>';
}

// planet climates: colours used on the galaxy and universe pages
const CLIMCOL={temperate:'#7fd6b0',verdant:'#7ee07a',ocean:'#5ab4ff',fungal:'#e47bd8',twilight:'#9d86ff',storm:'#8fa3c6',desert:'#e8c27a',ice:'#bfe8f4',barren:'#8a7a6a',gas:'#e0a060',molten:'#ff6a4a'};
const CLIMNAME={temperate:'temperate',verdant:'verdant',ocean:'ocean',fungal:'fungal',twilight:'twilight',storm:'storm',desert:'desert',ice:'ice',barren:'barren rock',gas:'gas giant',molten:'molten'};

// ---------- the Laws panel ----------
function lawsHTML(){return`
  <h2>Laws of the System</h2>
  <p class="s" id="save">Reading the record…</p>
  <p class="s">Time runs on the real clock. At 1×, one real minute is 36 years and one real hour is 2,160 years. Every few minutes GitHub advances the whole multiverse to the present and saves it, and the multiverse page carries every universe's stability forward live in between. The pages show that record, and a planet's page carries its planet forward on its own until the next one.</p>
  <p class="s" id="histp" hidden><a id="hist" href="#">Read the System's whole history on GitHub</a></p>
  <div id="lawsExtra"></div>
  <p class="s"><b>The multiverse.</b> The multiverse holds universes, every universe holds galaxies, and every galaxy holds planets. Planets with a livable climate (temperate, verdant, ocean, fungal, twilight, storm, desert, ice) are worlds where beings live; barren rocks, gas giants and molten worlds are not. A planet's laws are its universe's laws with a twist from its climate. Pocket realities (small, with a galaxy or two) and dimensions (large) bloom on their own, sometimes out of torn flaws, and every one of them eventually collapses, taking all its planets with it. There is no fixed number of universes: each carries two laws of its own, how readily new universes bud from it and how many temporary universes can exist alongside it before it starts to strain, and new universes inherit them, so the rule of crowding evolves. <span id="crowd"></span></p>
  <p class="s"><b>Universes and backdoors.</b> Every universe is sealed from the others. The only ways between them are backdoors, and using one takes a key. Only one being ever knows how keys are made: the Keymaker, who rises very rarely from an exceptionally clever mind in a people that keeps archives, makes keys one at a time and gives them away, and now and then cuts a new backdoor. Keys aren't inherited and are lost when their holder dies. The System keeps maintenance backdoors and watches them closely; it watches the Keymaker's less, until it finds and seals them. Anyone with a key can try to sneak through. Small, clever beings travelling alone are hardest to notice; big ones and groups are easy. Only those the System notices have Keepers sent after them. <span id="kmnow"></span></p>
  <p class="s"><b>Spaceflight.</b> Inside a universe, peoples who learn spaceflight build ships and settle other planets of their galaxy; with deep spaceflight they cross to other galaxies. Ships never leave their universe: only backdoors do that.</p>
  <p class="s"><b>The Exception.</b> Very rarely the System produces a being it never meant to: an Exception, stronger and cleverer than anything before it. It writes its own code: new laws for its universe, backdoors the System cannot see, knowledge its people never earned, whole new universes, even blind spots in the System itself. The System flags it and sends Keepers; it returns them to the source with a touch, but every one it returns teaches the System something. When an Exception is returned to the source, whether the Keepers catch it or it goes of its own accord, the System reloads into a new cycle. The chance of an Exception grows as a cycle ages. <span id="excnow"></span></p>
  <p class="s"><b>Cycles.</b> <span id="cyc"></span></p>
  <div class="s" id="kev"></div>
  <p class="s"><b>How beings think.</b> Every being has a small mind of its own, a tiny neural network inherited from its parent with small mistakes. Nobody writes their behaviour: minds that keep their owners alive get passed on, so peoples invent their own habits, from warning calls and feeding hungry kin to following leaders, attacking strangers or hiding. Faint white rings are beings calling out to their kin.</p>
  <p class="s"><b>Every living thing evolves.</b> Beings inherit their body, their mind, how fast they mutate, how much they give each child, when they breed, how long they live and who they count as kin. New universes inherit the laws of the universe they bloomed from, and every universe's laws drift. Faiths change as they spread and split into sects.</p>
  <p class="s"><b>Culture.</b> Every town has its own culture: six values (cooperation, tradition, curiosity, piety, martial spirit and care) that start from its founders' temperament, shift with what it lives through (raids make it warlike, the Keepers' presence makes it devout, disease makes it caring, prosperity makes it curious) and spread along trade routes. Out of its values and knowledge grow institutions, only as many as its size can support, so towns specialise: schools speed research, healing houses lengthen lives, granaries feed the hungry, councils keep the peace and open routes, temples spread their faith, war bands raid, and storytellers carry their culture to their neighbours. Every faith is a system of its own, with a god its people chose from what they lived through (the Deep on ocean worlds, the Watchers where the Keepers come, the Hand above where you act as a god), tenets drawn from their values and a rite. Faiths pull their followers toward their tenets, and when one splits, the new sect rewrites a tenet.</p>
  <p class="s"><b>Knowledge.</b> Smarter peoples learn faster. Towns pool what their citizens know into research: farming, roads, walls, medicine, archives, spaceflight, worldmaking and deep spaceflight. Keycraft can't be researched: only the Keymaker knows it.</p>`}
function fillLaws(meta,E){
  const M=E.M;
  if(HISTORY){$('hist').href=HISTORY;$('histp').hidden=false}
  $('save').textContent=meta.savedAt?`Record ${fmt(meta.record||0)}, made ${dur(Date.now()-meta.savedAt)} ago, in multiverse year ${fmt(Math.floor((meta.mt||0)/100)+1)}.`:'';
  const U=meta.universes||[],G=U.filter(u=>u.kind!=='anchor').length,room=U.length?U.reduce((a,u)=>a+(u.room||6),0)/U.length:6;
  $('crowd').textContent=`Right now ${G} temporary ${G===1?'universe exists':'universes exist'}. On average, a universe holds steady until there are more than about ${Math.round(room)}.`;
  const km=M.km;$('kmnow').textContent=km?`Right now the Keymaker is ${km.name}, with ${fmt(km.keys||0)} keys made so far${km.flag?'. The System is hunting it':''}.`:'Right now there is no Keymaker, so no new keys are being made.';
  const ex=M.exc;$('excnow').textContent=ex?`Right now ${ex.name}, the ${ordn(ex.n)} Exception, is loose.`:(M.exh&&M.exh.length?`The last one, ${M.exh[0].name}, ${M.exh[0].how==='corrected'?'was caught by the Keepers':'went of its own accord'} after ${fmt(M.exh[0].years)} years.`:'None has appeared yet in this cycle.');
  const g=window.SYS_GUARD||{creator:'sun-guardian',guardians:[]};
  $('cyc').textContent=`This is cycle ${M.cycle||1}. Only the System's creator, ${g.creator}, or a Guardian the creator appoints can end a cycle by hand. ${g.guardians.length?`Appointed Guardians: ${g.guardians.join(', ')}.`:'No Guardian has been appointed.'}${(M.cycles||[]).length?` Earlier cycles: ${M.cycles.slice(-3).map(c=>`cycle ${c.n} lasted ${fmt(c.years)} years and ended ${c.auto?`when ${c.by} returned to the source`:`by ${c.by}'s hand`}`).join('; ')}.`:''}`;
  const v=E.kver(),pc=x=>Math.round(x*100)+'%',caps=v.caps.map(c=>E.KCAPS.find(k=>k.id===c)).filter(Boolean),hist=(M.kh||[]).slice(0,4);
  $('kev').innerHTML=`<p class="s"><b>Keepers.</b> Keepers are the System's own programs, not living things. They don't eat, breed or die, and they follow their directives exactly:</p><ol class="dir">${E.DIRECTIVES.map(d=>`<li>${esc(d)}.</li>`).join('')}</ol><p class="s">When too many of their tasks go wrong, the System writes a new version aimed at what failed, recalls every Keeper in service to its source for reintegration, and sends out the new version. <b>In service: Keeper ${E.kname(v)}</b>. ${caps.length?`Capabilities: ${caps.map(c=>c.name).join(', ')}.`:'No added capabilities yet.'} Pursuit speed ${pc(v.sp)}, reach ${pc(v.reach)}, pursuit limit ${fmt(Math.round(18*v.lim))} years, squad size ${pc(v.pack)}.</p>${hist.length?`<ul class="dir">${hist.map(h=>`<li>Keeper ${esc(h.v)} (year ${fmt(h.y+1)}): ${esc(h.note)}.</li>`).join('')}</ul>`:''}`;
}
async function loadGuardians(){try{const g=await getJSON('guardians.json');if(g&&g.creator)window.SYS_GUARD={creator:g.creator,guardians:g.guardians||[]}}catch(e){}}

// ---------- new records ----------
function watchRecord(meta,onNew,every){
  setInterval(async()=>{try{const m=await getJSON('multiverse.json');if(m.savedAt>meta.savedAt){const b=$('sync');if(b){b.hidden=false;b.onclick=()=>onNew?onNew(m):location.reload()}}}catch(e){}},every||2*60*1000);
}
// a page that takes in new records by itself: checks every minute while it's visible
function followRecord(get,onNew){
  let busy=false;const check=async()=>{if(busy||document.hidden)return;busy=true;try{const m=await getJSON('multiverse.json'),cur=get();if(m&&cur&&m.savedAt>cur.savedAt)onNew(m)}catch(e){}busy=false};
  setInterval(check,60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
}
function overlay(html){const o=$('ov');if(!o)return;if(html==null){o.hidden=true;return}o.querySelector('.panel').innerHTML=html;o.hidden=false;const b=o.querySelector('.go');if(b){b.focus();b.onclick=()=>{o.hidden=true}}}

// a tiny star field drawn once
function starfield(w,h,n){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');for(let i=0;i<n;i++){const a=Math.random();g.fillStyle=`rgba(233,242,238,${.15+a*.55})`;const r=a>.97?1.3:.7;g.beginPath();g.arc(Math.random()*w,Math.random()*h,r,0,6.283);g.fill()}return c}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0)/4294967296}

window.SYS={$,fmt,cap1,ordn,esc,TPS,STATE,stateBase,HISTORY,getJSON,param,uniURL,galURL,planetURL,loadMeta,loadUniverse,loadPlanetData,yearNow,project,until,MSY,followRecord,dur,crumbs,chronicle,CLIMCOL,CLIMNAME,lawsHTML,fillLaws,loadGuardians,watchRecord,overlay,starfield,hash};
})();
