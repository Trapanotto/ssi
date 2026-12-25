// The governor must settle for every machine speed instead of oscillating.
const assert=require('node:assert/strict')
const {Governor,levels,picture}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['quality.js'],bundle:true,platform:'node',write:false}).outputFiles[0].text);return module.exports})()
function run(cost,seconds,start=3,card){
 const g=new Governor(start);let changes=0,late=0
 for(let t=0;t<seconds*1000;){
  // A 60 Hz display never reports less than one refresh interval.
  const ms=Math.max(16.7,cost[g.level])*(1+.06*Math.sin(t*.37));t+=ms
  if(g.sample(ms,card?.[g.level])){changes++;if(t>seconds*500)late++}
 }
 return {level:g.level,changes,late}
}
const fast=run([3,4,6,9,13],120);assert.equal(fast.level,4);assert.equal(fast.changes,1)
const office=run([9,15,31,55,80],240);assert.equal(office.level,1);assert(office.late<=2,'oscillation')
const middle=run([6,9,15,29,45],240);assert.equal(middle.level,2);assert(middle.late<=2,'oscillation')
const hopeless=run([45,60,90,140,200],60);assert.equal(hopeless.level,0);assert.equal(hopeless.changes,3)
// A busy processor: a coarser picture does not help, so it must stay fine.
const flat=[40,40,40,40,40],timed=run(flat,240,3,[2,3,4,6,9]),blind=run(flat,240)
assert(timed.level>=3&&timed.late===0,'timed '+JSON.stringify(timed));assert(blind.level>=2&&blind.changes<=6,'blind '+JSON.stringify(blind))
{const g=new Governor(3);for(let i=0;i<4000;i++)g.sample(40,4);assert.equal(g.relief,2,'no relief for the processor');assert(g.level>=3&&g.every===levels[g.level].every+2);for(let i=0;i<20000;i++)g.sample(12,4);assert.equal(g.relief,0)}
assert(run(flat,240,0,[2,3,4,6,9]).level>=3,'stays coarse on a strong card')
assert.equal(run([14,22,38,70,99],240,3,[13,21,37,69,98]).level,1)
// The output never falls below the screen resolution up to Full HD, at any level.
for(const l of levels){for(const [w,h] of [[1920,1080],[1536,864],[1366,768]])assert(picture(l,w,h,1).ratio===1,'soft '+l.name);assert(picture(l,2560,1440,1).ratio>=.75);assert(picture(l,390,844,3).ratio>=2.4,'phone '+l.name);const [a,b]=picture(l,1920,1080,1).inner(1920,1080);assert(a>=960&&b>=540)}
// Small windows and phones keep enough pixels inside, even on the cheapest level.
for(const l of levels)for(const [w,h] of [[562,1218],[1280,720],[985,2133]]){const [a,b]=picture(l,w,h,1).inner(w,h);assert(a<=w&&b<=h&&a*b>=Math.min(w*h,.79e6)-w,'coarse '+l.name+' '+a+'x'+b)}
const g=new Governor();for(let i=0;i<200;i++)assert(!g.sample(900));assert.equal(g.level,3)
g.cycle();assert.equal(g.label,'Ultra');for(let i=0;i<4;i++)g.cycle();assert.equal(g.label,'Sparsam')
for(let i=0;i<500;i++)assert(!g.sample(70));g.cycle();assert(g.auto)
for(let i=1;i<levels.length;i++)for(const k of ['out','scale','shadow','ao','haze','mirror','detail','occlusion','samples','contact','bloom','blur','fine'])assert(levels[i][k]>=levels[i-1][k])
console.log('Quality governor settles for fast, medium and slow machines',{fast,middle,office,hopeless})
