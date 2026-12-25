// The governor must settle for every machine speed instead of oscillating.
const assert=require('node:assert/strict')
const {Governor,levels}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({entryPoints:['quality.js'],bundle:true,platform:'node',write:false}).outputFiles[0].text);return module.exports})()
function run(cost,seconds,start=3){
 const g=new Governor(start);let changes=0,late=0
 for(let t=0;t<seconds*1000;){
  // A 60 Hz display never reports less than one refresh interval.
  const ms=Math.max(16.7,cost[g.level])*(1+.06*Math.sin(t*.37));t+=ms
  if(g.sample(ms)){changes++;if(t>seconds*500)late++}
 }
 return {level:g.level,changes,late}
}
const fast=run([3,4,6,9,13],120);assert.equal(fast.level,4);assert.equal(fast.changes,1)
const office=run([9,15,31,55,80],240);assert.equal(office.level,1);assert(office.late<=2,'oscillation')
const middle=run([6,9,15,29,45],240);assert.equal(middle.level,2);assert(middle.late<=2,'oscillation')
const hopeless=run([45,60,90,140,200],60);assert.equal(hopeless.level,0);assert.equal(hopeless.changes,3)
const g=new Governor();for(let i=0;i<200;i++)assert(!g.sample(900));assert.equal(g.level,3)
g.cycle();assert.equal(g.label,'Ultra');for(let i=0;i<4;i++)g.cycle();assert.equal(g.label,'Mobil')
for(let i=0;i<500;i++)assert(!g.sample(70));g.cycle();assert(g.auto)
for(let i=1;i<levels.length;i++)for(const k of ['width','shadow','ao','haze','mirror','detail','occlusion','samples','contact','bloom','blur','fine'])assert(levels[i][k]>=levels[i-1][k])
console.log('Quality governor settles for fast, medium and slow machines',{fast,middle,office,hopeless})
