// The fleet and all belts next to it: free, with somebody in the way, and with a pedestrian who walks about.
const assert=require('node:assert/strict')
const F=(()=>{const module={exports:{}};new Function('module','exports',require('esbuild').buildSync({stdin:{contents:"export * from './flow.js';export * from './transit.js'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(module,module.exports);return module.exports})()
const sim=new F.Transit(0),h=.02
let min=Infinity,personMin=Infinity,stopCount=0,edge=Infinity
// Every tote between the retrieval lift and the storage lift: never through another one, without a jump, a jolt or a
// step back, and not on a machine that is about to move.
const orders=new Map(),order=(i,n)=>{const k=i*1e5+n;if(!orders.has(k))orders.set(k,F.order(i,n));return orders.get(k)}
let seen=new Map()
function totes(){
 const list=[],now=new Map()
 for(let i=0;i<F.lanes;i++)for(let n=Math.floor((sim.time+F.phase(i)-150)/12);n<(sim.time+F.phase(i)+55)/12;n++){
  const o=order(i,n),r=o.trip,t=sim.time-o.at;if(t<F.liftOpen-r.lead||t>=(r.outbound?r.shelved:F.outTime))continue
  const age=sim.age(o,t),p=F.totePose(o,age),q=Math.abs(Math.sin(p[4])),c=Math.abs(Math.cos(p[4])),e={o,t,age,p,w:.694*c+.495*q,d:.694*q+.495*c},key=i*1e5+n,was=seen.get(key)
  assert(age<=t+1e-9);list.push(e);now.set(key,e)
  if(was){
   e.v=[0,1,2].map(a=>(p[a]-was.p[a])/h);assert(Math.hypot(...e.v)<(age===t?5.1:3.01),'tote too fast '+[i,n,age,...e.v]);assert(age>=was.age-1e-9,'tote runs backwards '+[i,n,was.age,age])
   // With somebody right in front of it a bot stops dead.
   if(was.v&&age!==t&&!sim.vehicles[o.bot].near&&!sim.vehicles[o.escort].near){const a=Math.hypot(e.v[0]-was.v[0],e.v[2]-was.v[2])/h;assert(a<14,'tote jolts '+[i,n,age,t,a])}
  }
  if(t>=F.liftGone-r.lead&&t<0)assert(p[2]>=-6.13||age>0,'the lift leaves with a tote on its edge '+p[2])
  if(t<F.insideTime+1&&t>=F.insideTime)assert(age===t,'the station works without its tote')
  if(r.outbound&&t>41.7&&age<r.up)assert(p[2]<18.91,'the next tote meets this one in the corner '+[i,n,t,p[2]])
  if(r.storing&&t>=r.shelved-F.storeLead)assert(age===t,'the storage lift leaves without its tote')
 }
 for(const [k,a] of list.entries())for(let j=k+1;j<list.length;j++){const b=list[j],x=Math.abs(a.p[0]-b.p[0])-(a.w+b.w)/2,z=Math.abs(a.p[2]-b.p[2])-(a.d+b.d)/2;if(x<-.003&&z<0){if(Math.abs(a.p[1]-b.p[1])>.325)continue;edge=Math.min(edge,-1);assert(z>-.003,'totes push into one another '+[a.o.i,a.o.n,a.age,a.p.slice(0,3),b.o.i,b.o.n,b.age,b.p.slice(0,3)])}else if(x<-.003)edge=Math.min(edge,z)}
 seen=now
}
function step(person,look=true){
 sim.step(h,person)
 const l=sim.vehicles
 for(let j=0;j<l.length;j++){
  if(person)personMin=Math.min(personMin,Math.hypot(person.x-l[j].x,person.z-l[j].z))
  for(let k=j+1;k<l.length;k++){const x=l[j].x-l[k].x,z=l[j].z-l[k].z;if(x*x+z*z<min*min)min=Math.hypot(x,z)}
 }
 if(look)totes()
}
for(let j=0;j<4800;j++)step(null,j%4===0?(seen.clear(),true):false)
assert(sim.vehicles.every(a=>Math.abs(sim.time-a.clock)<1e-6),'Delay with clear aisles')
assert(min>1.6)
const free=min
// Somebody stands in front of an aisle, in the field, at a station and at the return line. The totes that wait at the
// stations cover a short stop, a long one slows the plant down.
let worst=0
for(const [start,x,z] of [[8,-48,2],[13,-42,9.4],[2,-53.2,-2.53],[40,-14,5.4],[71,-17.4,10.6]])for(const [stay,held] of [[10,false],[60,true]]){
 sim.reset(start);seen.clear();const person={x,z}
 let pace=1,lost=0,stopped=null,halt=null
 for(let j=0;j<(stay+170)/h;j++){
  const from=sim.time;step(j*h<stay?person:null)
  const ran=(sim.time-from)/h;assert(Math.abs(ran-pace)<.13,'plant freezes from one picture to the next '+pace+' to '+ran);pace=ran;lost+=h*(1-ran)
  if(j*h<stay){const a=halt??=sim.vehicles.find(a=>a.blocked&&a.rate===0);if(a&&a.blocked&&a.rate===0){stopped??=a.clock;assert(Math.abs(a.clock-stopped)<1e-6,'Creep during standstill')}else if(a)halt=stopped=null}
 }
 assert(held?lost<40:lost<1e-6,'plant lost '+lost+' s');worst=Math.max(worst,lost)
 assert(!sim.disturbed&&sim.vehicles.every(a=>Math.abs(sim.time-a.clock)<1e-6),'not back in the timetable')
}
console.log('Blocked pickup, cruise and discharge all recovered, at most',worst.toFixed(1),'s lost in a minute')
// Ground-level visitor moves laterally, never through a parked chassis.
let person={x:20,z:5}
for(let j=0;j<2350;j++){
 const t=j*h,x=21*Math.cos(.34*t),z=4+6*Math.sin(.69*t)
 const gap=Math.hypot(x-person.x,z-person.z),s=Math.min(1,.15/Math.max(gap,1e-8))
 const a=person.x+(x-person.x)*s,b=person.z+(z-person.z)*s
 if(sim.vehicles.every(v=>Math.hypot(v.x-a,v.z-b)>.758))person={x:a,z:b}
 step(person)
 for(const a of sim.vehicles)if(a.blocked&&a.rate===0)stopCount++
}
console.log('Minimum centre distances',free,'free,',min,'with somebody in the way,',personMin,'to pedestrian, closest totes',edge)
assert(min>1.3&&stopCount>0&&personMin>=.755)
