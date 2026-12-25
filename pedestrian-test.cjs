// Sweep an entire traffic cycle, a blocked conveyor and crossing pedestrians.
const assert=require('node:assert/strict')
function load(path){
 const module={exports:{}}
 eval(require('esbuild').buildSync({entryPoints:[path],platform:'node',bundle:true,write:false}).outputFiles[0].text)
 return module.exports
}
const F=load('flow.js'),{Transit}=load('transit.js')
const sim=new Transit(0)
const position=a=>F.drive(F.mod(a.clock+a.offset,36),-53.2+5.6*Math.floor(a.id/3))
let min=Infinity,personMin=Infinity,stopCount=0,coords
function step(person){
 sim.step(.02,person)
 coords=sim.vehicles.map(position)
 for(let j=0;j<F.lanes*3;j++){
  const [x,z]=coords[j]
  if(person)personMin=Math.min(personMin,Math.hypot(person.x-x,person.z-z))
  for(let k=j+1;k<Math.min(j+10,F.lanes*3);k++){
   const [a,b]=coords[k]
   min=Math.min(min,Math.hypot(x-a,z-b))
  }
 }
}
for(let j=0;j<1800;j++)step()
assert(sim.vehicles.every(a=>Math.abs(sim.time-a.clock)<1e-6),'Delay with clear aisles')
assert(min>1.5)
// Interleave the six load ribs and the five tines at both docking points.
for(const t of [4.78,5.24,16.2,16.87]){
 for(let k=-2.5;k<=2.5;k++)for(let j=-2;j<=2;j++){
  const radius=Math.abs(k)===2.5?.019:.016
  assert(Math.abs(.126*k-.126*j)>radius+.0395)
 }
 assert(F.deckHeight(t)-.143<.593,'Spine intersects comb')
 assert(F.totePose(F.order(0,0),t)[1]===Math.max(.65,F.deckHeight(t)))
}
const load0=F.order(0,0)
for(const [start,x,z] of [[8,-48,2],[13,-42,9.4],[2,-53.2,-2.53]]){
 sim.reset(start)
 const bot=sim.vehicles[0]
 let peak=0,firstStop=null,previous=F.totePose(load0,start),delivered=false
 for(let j=0;j<1950;j++){
   step(j<850?{x,z}:null)
   const age=sim.age(load0,sim.time),p=F.totePose(load0,age)
   if(j<850&&bot.blocked&&bot.rate===0){
    if(firstStop===null)firstStop=bot.clock
    assert(Math.abs(bot.clock-firstStop)<1e-6,'Creep during standstill')
   }
   if(age>5.24&&age<16.2){
    assert(Math.hypot(p[0]-coords[0][0],p[2]-coords[0][1])<1e-6)
    assert(Math.abs(p[1]-F.deckHeight(age))<1e-6)
   }
   peak=Math.max(peak,50*Math.hypot(p[0]-previous[0],p[1]-previous[1],p[2]-previous[2]))
   previous=p
   if(age>23.14)delivered=true
   if(j===849)assert(sim.backpressure&&firstStop!==null)
 }
 assert(delivered&&!sim.backpressure&&peak<5.15,'Discontinuous restart '+peak)
}
console.log('Blocked pickup, cruise and discharge all recovered')
// Ground-level visitor moves laterally, never through a parked chassis.
let person={x:20,z:5}
for(let j=0;j<2350;j++){
 const t=j*.02,x=21*Math.cos(.34*t),z=4+6*Math.sin(.69*t)
 const gap=Math.hypot(x-person.x,z-person.z),s=Math.min(1,.15/Math.max(gap,1e-8))
 const a=person.x+(x-person.x)*s,b=person.z+(z-person.z)*s
 if(coords.every(([u,v])=>Math.hypot(u-a,v-b)>.758))person={x:a,z:b}
 step(person)
 for(const a of sim.vehicles)if(a.blocked&&a.rate===0)stopCount++
}
console.log('Minimum centre distances',min,'between vehicles,',personMin,'to pedestrian')
assert(min>1.15&&stopCount>0&&personMin>=.755)

