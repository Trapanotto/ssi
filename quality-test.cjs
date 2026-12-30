// The governor must settle for every machine speed instead of oscillating.
const assert=require('node:assert/strict')
const code=require('esbuild').buildSync({entryPoints:['quality.js'],bundle:true,platform:'node',write:false}).outputFiles[0].text
const load=()=>{const module={exports:{}};new Function('module','exports',code)(module,module.exports);return module.exports}
const {Governor,levels,picture}=load()
function run(cost,seconds,start=4,card){
 const g=new Governor(start);let changes=0,late=0
 for(let t=0;t<seconds*1000;){
  // A 60 Hz display never reports less than one refresh interval.
  const ms=Math.max(16.7,cost[g.level])*(1+.06*Math.sin(t*.37));t+=ms
  if(g.sample(ms,card?.[g.level])){changes++;if(t>seconds*500)late++}
 }
 return {level:g.level,changes,late}
}
const fast=run([2,3,4,6,9,13],120);assert.equal(fast.level,5);assert.equal(fast.changes,1)
const office=run([6,9,15,31,55,80],240);assert.equal(office.level,2);assert(office.late<=2,'oscillation')
const middle=run([4,6,9,15,29,45],240);assert.equal(middle.level,3);assert(middle.late<=2,'oscillation')
const hopeless=run([30,45,60,90,140,200],60);assert.equal(hopeless.level,0);assert.equal(hopeless.changes,4)
// A busy processor: a coarser picture does not help, so it must stay fine.
const flat=[40,40,40,40,40,40],timed=run(flat,240,4,[1,2,3,4,6,9]),blind=run(flat,240)
assert(timed.level>=4&&timed.late===0,'timed '+JSON.stringify(timed));assert(blind.level>=3&&blind.changes<=6,'blind '+JSON.stringify(blind))
{const g=new Governor(4);for(let i=0;i<4000;i++)g.sample(40,4);assert.equal(g.relief,2,'no relief for the processor');assert(g.level>=4&&g.every===levels[g.level].every+2);for(let i=0;i<20000;i++)g.sample(12,4);assert.equal(g.relief,0)}
assert(run(flat,240,0,[1,2,3,4,6,9]).level>=4,'stays coarse on a strong card')
assert.equal(run([9,14,22,38,70,99],240,4,[8,13,21,37,69,98]).level,2)
// The output never falls below the screen resolution up to Full HD, at any level but the simplest.
for(const l of levels.slice(1)){for(const [w,h] of [[1920,1080],[1536,864],[1366,768]])assert(picture(l,w,h,1).ratio===1,'soft '+l.name);assert(picture(l,2560,1440,1).ratio>=.75);assert(picture(l,390,844,3).ratio>=2.4,'phone '+l.name);const [a,b]=picture(l,1920,1080,1).inner(1920,1080);assert(a>=960&&b>=540)}
{const l=levels[0];for(const [w,h] of [[1366,768],[1280,720]])assert(picture(l,w,h,1).ratio===1);const p=picture(l,412,900,2.6),[a,b]=p.inner(412*p.ratio,900*p.ratio);assert(p.ratio>1.6&&a*b>3.5e5&&a*b<4e5,'simplest level on a phone '+[p.ratio,a,b])}
// Small windows and phones keep enough pixels inside, even on the cheaper levels.
for(const l of levels.slice(1))for(const [w,h] of [[562,1218],[1280,720],[985,2133]]){const [a,b]=picture(l,w,h,1).inner(w,h);assert(a<=w&&b<=h&&a*b>=Math.min(w*h,.79e6)-w,'coarse '+l.name+' '+a+'x'+b)}
const g=new Governor();for(let i=0;i<200;i++)assert(!g.sample(900));assert.equal(g.level,4)
g.cycle();assert.equal(g.label,'Ultra');for(let i=0;i<5;i++)g.cycle();assert.equal(g.label,'Einfach')
for(let i=0;i<500;i++)assert(!g.sample(70));g.cycle();assert(g.auto)
for(let i=1;i<levels.length;i++)for(const k of ['out','scale','shadow','ao','haze','mirror','detail','occlusion','samples','contact','bloom','blur','fine'])assert(levels[i][k]>=levels[i-1][k])
// Phones: the frame loop leaves pictures out, so a capped device reports multiples of its display interval.
function phone(cost,seconds,start=1,hz=60){
 const g=new Governor(start,3,true),beat=1000/hz;let changes=0,late=0,first=0
 for(let t=0;t<seconds*1000;){
  const load=cost(g.level,g.rate,t),need=g.rate?1000/g.rate-6.5:0;let ms=Math.ceil(load/beat-.01)*beat;while(ms<need)ms+=beat
  t+=ms;if(g.sample(ms)){changes++;first||=t;if(t>seconds*500)late++}
 }
 return {level:g.level,rate:g.rate,changes,late,first,auto:g.auto}
}
{
 const list=a=>k=>a[k],strong=phone(list([3,5,8,13]),120),medium=phone(list([12,21,28,45]),600),poor=phone(list([26,48,70,99]),300),dead=phone(list([300,420,600,900]),60)
 assert(strong.level===3&&strong.rate===60&&strong.changes===2,'strong '+JSON.stringify(strong))
 assert(medium.rate===30&&medium.level===2&&medium.late<=4,'medium '+JSON.stringify(medium))
 assert(poor.rate===30&&poor.level===0&&poor.late<=4,'poor '+JSON.stringify(poor));assert(poor.first<1500,'slow to react '+poor.first)
 assert(dead.level===0||dead.changes>1,'dead '+JSON.stringify(dead))
 // A display with 120 Hz is held at 60, and warmth after five minutes leads to a steady 30.
 const quick=phone(list([3,5,8,13]),60,1,120);assert(quick.level===3&&quick.rate===60)
 const warm=phone((k,r,t)=>[3,5,8,13][k]*(t>3e5?2.3:1),900);assert(warm.rate===30&&warm.level>=2&&warm.late<=6,'warm '+JSON.stringify(warm))
 // A short jam while starting is no reason to stay at 30.
 const jam=phone((k,r,t)=>t<4000?30:[3,5,8,13][k],120);assert(jam.rate===60&&jam.level===3,'jam '+JSON.stringify(jam))
 const p=new Governor(1,3,true);p.cycle();assert.equal(p.label,'Mittel');for(let i=0;i<4;i++)p.cycle();assert(p.auto&&p.level===1&&p.rate===60)
 console.log('Phones',{strong,medium,poor,warm})
}
// One switch for weak devices, and a memory that may be missing or full of rubbish.
{
 const {weak,settledGovernor,remember}=load(),card=name=>({getExtension:()=>null,getParameter:()=>name,RENDERER:1})
 assert.equal(weak(),false);assert.equal(weak(card('Mali-G57')),true);assert.equal(weak(),true)
 assert.equal(load().weak(card('ANGLE (Intel, Intel(R) HD Graphics 520)')),true);assert.equal(load().weak(card('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)')),false);assert.equal(load().weak(card('Apple M4')),false)
 const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}},put=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true})
 put('document',{});put('localStorage',store());put('sessionStorage',store())
 const M=load(),mali=card('Mali-G57');let g=M.settledGovernor(mali);assert(g.level===2&&g.top===3&&g.thrifty);g.level=3;g.rate=30;M.remember(g);M.alive()
 g=load().settledGovernor(mali);assert(g.level===3&&g.rate===30&&g.auto)
 g=load().settledGovernor(mali);assert(g.level===0,'a page that died comes back at the bottom')
 localStorage.setItem('ssi-grafik','{');M.alive();assert.equal(load().settledGovernor(card('Apple M4')).level,4)
 put('localStorage',undefined);put('sessionStorage',undefined);M.remember(g);M.alive();assert.equal(load().settledGovernor(mali).level,2)
 delete globalThis.document;delete globalThis.localStorage;delete globalThis.sessionStorage
}
console.log('Quality governor settles for fast, medium and slow machines',{fast,middle,office,hopeless})
