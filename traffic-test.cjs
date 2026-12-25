// Standalone fine-grained check of the shared fleet and its payload handoffs.
const assert=require('node:assert/strict')
const F=(()=>{const module={exports:{}};eval(require("esbuild").buildSync({entryPoints:['flow.js'],platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const bots=Array.from({length:F.lanes*3},()=>({position:{set(x,y,z){this.x=x;this.z=z},distanceTo(p){return Math.hypot(this.x-p.x,this.z-p.z)}},rotation:{}}))
let best=Infinity
for(let step=0;step<36*100;step++){
 const t=step/100
 for(let i=0;i<F.lanes;i++){
  const x=-53.2+i*5.6
  for(let j=0;j<3;j++){
   const phase=F.mod(t+F.phase(i)+12*j,36)
   const bot=bots[3*i+j]
   F.traffic(phase,bot,x)
   if(phase>=5.24&&phase<16.2){
    const o=F.order(i,Math.round((t+F.phase(i)-phase)/12))
    const [a,y,b,,heading]=F.totePose(o,phase)
    assert.equal(o.bot,3*i+j)
    assert(Math.hypot(bot.position.x-a,bot.position.z-b)<1e-6)
    assert(Math.abs(bot.rotation.y+Math.PI/2-heading)<1e-6)
    assert(Math.abs(y-F.deckHeight(phase))<1e-6)
   }
  }
 }
 for(let i=0;i<bots.length;i++)for(let j=i+1;j<bots.length;j++)best=Math.min(best,bots[i].position.distanceTo(bots[j].position))
}
assert(best>1.15)
let arcs=0
for(let k=0;k<3600;k++){
 const t=k/100,[x,z,a]=F.drive(t),[px,pz]=F.drive(F.mod(t+.001,36))
 const dx=px-x,dz=pz-z
 assert(Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<.000004,'Sideways drift '+t)
 assert(dx*Math.sin(a)+dz*Math.cos(a)>=-1e-7,'Reversed at '+t)
 if(z< -3.52-F.recess||z>11.42+F.recess){
   const src=z<0
   const d=Math.hypot(x-(src?0:11.2)-F.turnR,z-(src?-3.52-F.recess:11.42+F.recess))
   assert(Math.abs(d-F.turnR)<1e-6,'Arc shape '+t)
   assert(F.deckHeight(t)<.565)
   arcs++
 }
}
assert(arcs>550)
console.log('FastBot payloads aligned, minimum centre distance',best)
