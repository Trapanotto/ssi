// Cross-belt sorter: every parcel reaches a chute of its tour without a jump, chutes never overfill,
// cages are neither lost nor filled twice, none waits longer than an hour, nobody waits for ever,
// people keep clear of each other and of visitors.
const assert=require('node:assert/strict')
const load=()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:`export * from './sorter.js';export * as L from './packline.js'`,resolveDir:__dirname},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error'}).outputFiles[0].text);return module.exports}
const S=load(),{L,Sorter}=S,dt=.05,sum=(l,f)=>l.reduce((n,q)=>n+f(q),0),near=(a,b,e=1e-6)=>Math.abs(a-b)<e
// ---- Site
{
 let [x0,z0]=S.around(0);for(let s=.01;s<=S.lap+.001;s+=.01){const [x,z]=S.around(s);assert(Math.hypot(x-x0,z-z0)<.0101,'gap in the ring');x0=x;z0=z}
 // The parcel starts where the belt ends and arrives with the place, direction and speed of the ring.
 const a=S.merging(0),b=S.merging(1),c=S.merging(.999),[x,z,t]=S.around(S.mergeS);assert(near(a.x,L.rest[0])&&near(a.z,L.rest[1])&&near(a.y,L.heightAt(L.full.long),.02));assert(near(b.x,x)&&near(b.z,z)&&near(b.y,L.ringY)&&near(b.a,t));assert(near((b.x-c.x)/.001,S.gain,.01)&&near(b.z,c.z,1e-4))
 assert(S.chutes.length===38&&new Set(S.chutes.map(c=>c.code)).size===38&&S.tours.length===12);for(const t of S.tours){const l=S.chutes.filter(c=>c.tour===t.k);assert(l.length===S.perTour&&l.every(c=>c.side===(t.dock?1:-1)&&Math.abs(c.x-l[1].x)<1.6),'chutes of tour '+(t.k+1))}assert(S.scanS>S.mergeS+.5&&S.chutes.every(c=>c.s-S.drift>S.scanS+.5));for(const c of S.chutes){const [x,z]=S.around(c.s);assert(near(x,c.x)&&near(z,S.ring.z+c.side*S.ring.r),'chute '+c.k);assert(c.s-S.drift>S.mergeS+1||c.side>0)}
 for(const side of [-1,1]){const l=S.chutes.filter(c=>c.side===side).map(c=>c.x).sort((a,b)=>a-b);for(let i=1;i<l.length;i++)assert(l[i]-l[i-1]>=S.chuteW+.25);assert(l[0]-S.chuteW/2>S.ring.x0-1&&l.at(-1)+S.chuteW/2<S.ring.x1+1)}
 const spots=[];for(let n=0;n<S.perCage;n++){const q=S.lies(n);assert(Math.abs(q.x)+.165<.34&&Math.abs(q.d)+.185<.38&&q.y+.24<1.86,'parcel sticks out of the cage');spots.push(q)}
 spots.forEach((p,i)=>spots.slice(0,i).forEach(q=>assert(Math.abs(p.x-q.x)>=.33||Math.abs(p.d-q.d)>=.37||Math.abs(p.y-q.y)>=.24,'parcels in each other')))
 assert(S.across(-1,S.aisle)-.4>64.2&&S.across(1,S.aisle)+.4<87.4,'aisle too close to the wall or the columns')
}
// A feed in place of packing line 5: one parcel every 'every' seconds.
function plant(every){
 const feed={n:0,due:0,list:[],get ready(){return this.list[0]??null},take(){return this.list.shift()}},s=new Sorter(dt,feed)
 return {s,feed,eye:null,step(){if((feed.due-=dt)<=0&&feed.list.length<200){feed.due+=every;feed.list.push({id:++feed.n,items:[{sku:{id:1},n:1+feed.n%5}],label:9,shut:true})}s.eye=this.eye;s.step()}}
}
const cagesOf=s=>s.cages
function run(p,hours,each){
 const {s,feed}=p,last=new Map(),people=s.people,seen=new Map();let jump=0,fast=0,apart=9,laps=0
 const filled=()=>sum(cagesOf(s),c=>c.n),start=filled(),count=cagesOf(s).length
 for(let n=0;n<hours*3600/dt;n++){
  each?.(n*dt,p);p.step()
  // Nothing jumps: neither on the ring nor between belt, ring and chute.
  s.load.forEach((q,k)=>{if(q)check(q,k)});for(const c of s.chutes){assert(c.queue.length<=S.room,'chute overfilled');c.queue.forEach((q,i)=>{assert(q.chute===c.k&&q.tour===c.tour,'wrong chute');check(q);if(i&&q.phase==='chute')assert(c.queue[i-1].s-q.s>S.spacing-.15,'parcels in each other on chute '+c.k+' '+(c.queue[i-1].s-q.s))})}
  function check(q,k){const a=s.place(q,1,k),b=last.get(q.id)??{x:L.rest[0],y:L.restY,z:L.rest[1]},d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);jump=Math.max(jump,d);assert(d<2.3*dt,'jumps '+d.toFixed(3)+' m, '+q.phase);last.set(q.id,a);laps=Math.max(laps,q.laps)}
  for(const m of people){fast=Math.max(fast,Math.hypot(m.x-m.x0,m.z-m.z0)/dt);for(const o of people)if(o!==m)apart=Math.min(apart,Math.hypot(o.x-m.x,o.z-m.z))}
  for(const m of s.stackers)if(m.box)last.delete(m.box.id)
  if(n%100===0)audit()
 }
 function audit(){
  assert.equal(s.stats.taken,s.parcels.length+s.stats.placed,'parcel lost');assert.equal(filled(),start+s.stats.placed-s.stats.sent,'cage contents changed');assert.equal(cagesOf(s).length,count+s.stats.brought-s.stats.shipped,'cage lost')
  for(const c of cagesOf(s))assert(c.n>=0&&c.n<=S.perCage,'cage overfilled')
  for(const q of s.docks){assert(q.cages.length<=S.hold);let full=true;for(const c of q.cages){assert(full||!c.n,'full cage behind an empty one');full=c.n>0}if(q.state!=='Verladung')assert(!q.busy,'door closes in front of the loader')}
 }
 audit();assert(fast<1.4,'too fast '+fast);assert(apart>.75,'people touch '+apart);return {s,feed,jump,laps,apart}
}
// A cage that is moved keeps clear of everything that stands around it.
function cageClear(s,m){
 if(!m.cage)return 9
 const at=(u,v)=>[m.x+Math.cos(m.a)*u+Math.sin(m.a)*v,m.z-Math.sin(m.a)*u+Math.cos(m.a)*v],corners=[[-.36,-S.grip-.40],[.36,-S.grip-.40],[-.36,-S.grip+.40],[.36,-S.grip+.40]].map(q=>at(...q));let best=9
 const box=(x,z,w,d)=>{for(const [u,v] of corners)best=Math.min(best,Math.max(Math.abs(u-x)-w/2,Math.abs(v-z)-d/2))}
 for(const c of s.chutes)if(c.cage)box(c.x,S.across(c.side,S.cageAt),.72,.80);for(const p of [...s.docks.flatMap(d=>d.places),...s.empties])if(p.cage)box(p.x,p.z,.80,.72)
 for(const q of s.docks){q.cages.forEach((c,k)=>{const b=S.berth(k);box(b.x,q.z+b.z,.80,.72)});for(const e of [-1,1]){box(83.95,q.z+e*1.32,7.9,.10);box(79.5,q.z+e*1.78,.5,.2);box(78.46,q.z+e*2.365,.2,.2)}box(87.95,q.z,.1,2.7);if(q.door<.99)box(79.3,q.z,.1,3.3)}box(79.9,80,.2,6)
 const o=m===s.runner?s.loader:s.runner;box(o.x,o.z,.5,.5)
 box((S.ring.x0+S.ring.x1)/2,S.ring.z,S.ring.x1-S.ring.x0+2*S.ring.r+1.2,2*S.ring.r+1.2);box(0,64,200,.4);return best
}
const parts={
 // Two hours as from packing line 5.
 normal(){let clear=9;const {s,jump,apart}=run(plant(12),2,(t,p)=>{clear=Math.min(clear,cageClear(p.s,p.s.runner),cageClear(p.s,p.s.loader))});assert(s.stats.placed>570&&s.stats.again===0&&s.stats.cages>=15&&s.stats.shipped>0,JSON.stringify(s.stats));assert(clear>.02,'cage hits something '+clear)
  console.log(`Sorter normal OK: ${s.stats.placed} parcels, ${s.stats.cages} cages exchanged, moved cages ${clear.toFixed(2)} m clear, people ${apart.toFixed(2)} m apart, step ${(jump/dt).toFixed(2)} m/s`)},
 // Far more than the two people can stack: chutes fill, parcels go round again, nothing is lost and it clears.
 overload(){const p=plant(2.6);let full=0;const {s,laps}=run(p,1.75,(t,p)=>{if(t>2700)p.feed.due=9;full=Math.max(full,p.s.full)});assert(full>1&&s.stats.again>20&&laps>=2,JSON.stringify([full,s.stats,laps]));assert(s.parcels.length<4&&p.feed.list.length===0,'does not clear '+s.parcels.length);console.log(`Sorter overload OK: up to ${full} full chutes, ${s.stats.again} extra laps, everything cleared`)},
 // The ring stops in the middle of taking on and throwing off, and goes on from there.
 halt(){let stood=0,held=null;const {s}=run(plant(5),.6,(t,{s})=>{s.halt=t%400>300;if(t%400>303&&s.halt){const w=s.way;if(held!==null)assert.equal(w,held,'ring moves');held=w;stood++}else held=null});assert(stood>5000&&s.stats.sorted>200,JSON.stringify([stood,s.stats]));console.log('Sorter halt OK: '+s.stats.sorted+' parcels sorted between five stops')},
 // A cage goes when it is full or its first parcel is an hour old. The next chute of the tour takes over: one cage of a tour
 // fills at a time, nothing has to go round meanwhile, and what is on its way still fits in.
 tours(){let oldest=0,early=0,two=0;const was=new Map(),n=new Map();const {s}=run(plant(14),5,(t,{s})=>{
   for(const c of s.chutes){const q=was.get(c);if(q&&!c.cage){const age=s.time-q.since;assert(q.n>0&&q.tour===c.tour&&(q.n===S.perCage||age>S.limit-S.ahead-1),'taken too early '+[q.n,age]);oldest=Math.max(oldest,age);early+=q.n<S.perCage;n.set(c.k,(n.get(c.k)??0)+1)}was.set(c,c.cage);if(c.tour===null)assert(!c.cage&&!c.queue.length&&!c.due,'reserve in use');else assert(c.due>=c.queue.length&&(c.cage?.n??0)+c.due<=S.perCage,'more on the way than fits in')}
   for(const t of s.tours){const l=t.chutes.filter(c=>c.cage?.n>0&&s.left(c)>0);assert(l.length<2,'two cages of tour '+(t.k+1)+' fill');two=Math.max(two,t.chutes.filter(c=>c.due).length)}})
  assert(s.stats.again===0&&early>20&&two<3&&oldest<S.limit+240&&n.size>30&&s.stats.cages>50,JSON.stringify([s.stats,oldest,early,two,n.size]));console.log(`Sorter tours OK: ${s.stats.cages} cages, ${early} of them by the clock, at most ${(oldest/60).toFixed(1)} min after the first parcel, all chutes in turn`)},
 // Whatever is missing or in the way at the start: cages, places, lorries. It always gets going again.
 jam(){
  const all=(l,f)=>l.forEach((p,k)=>{p.cage=f(k)}),full=t=>({n:S.perCage,tour:t,since:0}),shutUp=q=>Object.assign(q,{cages:[],d:1,door:0,bridge:0,state:'Tor geschlossen'})
  const cases={
   'no empty cage, both docks closed, all chutes full':s=>{s.docks.forEach(shutUp);all(s.empties,()=>null);for(const d of s.docks)all(d.places,()=>null);for(const c of s.chutes)if(c.cage)c.cage=full(c.tour)},
   'no cage at any chute, none in stock':s=>{s.docks.forEach(shutUp);all(s.empties,()=>null);for(const d of s.docks)all(d.places,()=>null);for(const c of s.chutes)c.cage=null},
   'no cage at any chute, two lorries just loaded':s=>{all(s.empties,()=>null);s.docks.forEach((q,k)=>{all(q.places,()=>null);Object.assign(q,{cages:k?[full(6)]:[],d:0,door:1,bridge:1,state:'Verladung',since:0})});for(const c of s.chutes)c.cage=null},
   'every place taken, both docks closed':s=>{s.docks.forEach(shutUp);all(s.empties,()=>({n:0,tour:null,since:0}));s.docks.forEach((d,k)=>all(d.places,()=>full(k*6)));for(const c of s.chutes)if(c.cage)c.cage=full(c.tour)},
   'a single full cage in the lorry and nothing more for long':(s,p)=>{s.docks.forEach(shutUp);p.feed.due=5400;all(s.docks[0].places,()=>null);all(s.docks[1].places,k=>k?null:full(7));for(const c of s.chutes)if(c.cage)c.cage.n=0}}
  for(const [name,set] of Object.entries(cases)){
   const p=plant(14);set(p.s,p);let first=0;const {s}=run(p,3,(t,{s})=>{if(!first&&s.tours.every(t=>t.chutes.some(c=>s.takes(c))))first=t}),n=s.stats
   assert(first<2400&&n.lorries>=3&&n.shipped>=12&&n.placed>(name.startsWith('a')?200:600)&&s.load.filter(Boolean).length<30&&p.feed.list.length<3,name+' '+JSON.stringify([first,n,p.feed.list.length]))
  }
  console.log('Sorter jam OK: '+Object.keys(cases).length+' blocked starts, each one clears')},
 // Docks over a long time: cages come and go with the lorries only, every lorry leaves loaded, empty cages never run out.
 docks(){const p=plant(9);let dry=0,open=0,gone=null;const was=new Map();const {s}=run(p,4,(t,{s})=>{
   dry+=s.empties.every(q=>!q.cage);for(const q of s.docks){const o=was.get(q)??'';if(o==='Verladung'&&q.state==='Tor schliesst'){assert(q.cages.length>=S.least||s.time-q.since>S.limit,'leaves half empty');assert(q.cages.every(c=>c.n>0&&S.tours[c.tour].name&&S.tours[c.tour].dock===s.docks.indexOf(q)),'wrong lorry');gone=t}was.set(q,q.state);assert(q.d===0||q.door<.001,'door open without a lorry')}
   if(s.zone&&s.zone!==s.runner)assert(s.runner.x<S.corridor-1||s.runner.x>S.passX-.2,'two people between the places');open=Math.max(open,...s.docks.map(q=>q.cages.length))}),n=s.stats
  assert(n.lorries>=5&&n.shipped>=40&&n.brought>=36&&dry*dt<300,JSON.stringify([n,dry*dt,open]));console.log(`Sorter docks OK: ${n.lorries} lorries, ${n.shipped} full cages out, ${n.brought} empty ones in, at most ${open} in one lorry`)},
 // A visitor stands in the way of the person with the cage.
 visitor(){const p=plant(5);let hold=0,times=0,near_=9,still=0,from=0,who=null;run(p,1,(t,p)=>{const m=p.eye?who:times%2?p.s.loader:p.s.runner;if(!p.eye&&m.cage&&times<6&&hold--<0&&Math.hypot(m.x-m.x0,m.z-m.z0)>.05){const u=[(m.x-m.x0),(m.z-m.z0)],l=Math.hypot(...u);p.eye={x:m.x+u[0]/l*3,z:m.z+u[1]/l*3,dx:0,dz:1,low:true};hold=600;times++;from=still;who=m}
  if(p.eye){near_=Math.min(near_,Math.hypot(m.x-p.eye.x,m.z-p.eye.z));still+=m.x===m.x0&&m.z===m.z0&&m.a===m.a0;if(--hold<=0){if((still-from)*dt<12)times--;p.eye=null;hold=600}}});assert(times>=4&&near_>.95&&still*dt>times*15,[times,near_,still*dt].join());console.log('Sorter visitor OK: waited '+times+' times, '+near_.toFixed(2)+' m away')}
}
const only=process.argv.slice(2)
if(only.length)for(const k of only)parts[k]()
else for(const k of Object.keys(parts))require('node:child_process').spawn(process.execPath,[__filename,k],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
