// Forty minutes of the supporting areas: nothing gets lost, nobody collides, no
// packing line runs out of lids and every vehicle keeps working.
const assert=require('node:assert/strict')
const out=(()=>{const m={exports:{}};new Function('module','exports','require',require('esbuild').buildSync({stdin:{contents:"export * from './ancillary.js'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text)(m,m.exports,require);return m.exports})()
const totes=b=>{let n=[...b.pickers,b.builder].reduce((s,p)=>s+(p.totes||0)+(['full','empty'].includes(p.carry)?1:0),b.kitting.tote===null?0:1);for(const l of b.loads)n+=l.totes;return n}
// Half a day from other starting times: vehicles and people never hold each other up for good, no finished tour is left
// standing. Every tote is in the hall, owed by the carrier at WA 08 or on the way with the pallets of WA 07.
const half=start=>{
 const b=new out.Ancillary(),since=new Map(),full=new Map(),stock=[];let worst=0,lids=99,left=0,balance,most=0
 for(let k=0;k<12*36000;k++){b.step(.1,start+k*.1);for(const m of b.movers){if(!m.blocked){since.delete(m);continue}if(!since.has(m))since.set(m,b.time);const w=b.time-since.get(m);if(w>worst)worst=w;assert(w<300,m.name+' waits for ever for '+m.blocker+' after '+(b.time/3600).toFixed(1)+' h')}lids=Math.min(lids,...b.magazine)
  if(k%600===0){const n=totes(b),all=n+b.owed.totes+(b.docks.pallets.state==='away'?64:0);stock.push(n);assert.equal(all,balance??=all,'totes get lost after '+(b.time/3600).toFixed(1)+' h');most=Math.max(most,b.owed.totes);for(const l of b.lanes){if(!l.ready)full.delete(l);else if(!full.has(l))full.set(l,b.time);else left=Math.max(left,b.time-full.get(l))}}}
 const [first,last]=[stock.slice(0,60),stock.slice(-60)].map(l=>Math.max(...l));assert(most<=160,'the carrier owes '+most+' totes');assert(left<3.5*3600,'a finished tour waits for '+(left/3600).toFixed(1)+' h');assert(b.picked>12*130,'only '+Math.round(b.picked/12)+' totes per hour')
 assert(lids>0,'packing line without lids');assert(b.repaired>80&&b.deliveries>60);console.log('Supporting areas half a day OK from '+start+': longest wait '+Math.round(worst)+' s, at least '+lids+' lids, '+Math.round(b.picked/12)+' totes per hour, stock '+first+' to '+last+', tours wait '+Math.round(left/60)+' min at most')
}
if(process.argv[2]){half(+process.argv[2]);process.exit()}
if(!process.env.MINUTES&&require.main===module)for(const start of [5000,333,1000])require('node:child_process').spawn(process.execPath,[__filename,start],{stdio:'inherit'}).on('exit',code=>{if(code)process.exitCode=1})
const a=new out.Ancillary(),dt=+process.env.DT||.05,minutes=+process.env.MINUTES||40
const places=()=>[...a.fill.flat(),...a.empties.flat(),...a.lanes.flatMap(l=>l.slots),a.stack,a.used,...a.block,...a.store.flat(),...a.supply,...a.parcel.slots,...a.near,...a.yard.slots,...a.kits,...a.train.slots,...Object.values(a.docks).flatMap(d=>d.slots)]
const boxes=()=>{let n=a.loader.carry==='box'?1:0;for(const l of a.loads)n+=l.boxes;for(const c of a.chutes)n+=c.queue.length+c.loop;return n+a.parcels}
const boxesAtStart=boxes();let queue=0,most=0
let near={},still=new Map(a.movers.map(m=>[m,0])),longest={},least=Infinity,previous=new Map(),peak={}
let balance=totes(a),visits=a.docks.pallets.visits+a.docks.cages.visits,shipped=0
for(let k=0;k<minutes*60/dt;k++){
 a.step(dt,+(process.env.START||60)+k*dt)
 for(const m of a.movers){
  const p=previous.get(m)
  if(p){const v=Math.hypot(m.x-p[0],m.z-p[1])/dt;assert(v<2.6,m.name+' jumps '+v+' at '+a.time);peak[m.name]=Math.max(peak[m.name]||0,v)
   assert(Math.abs(Math.atan2(Math.sin(m.a-p[2]),Math.cos(m.a-p[2])))<Math.max(.22,4*dt),m.name+' snaps round at '+a.time+' '+m.state)}
  previous.set(m,[m.x,m.z,m.a])
  still.set(m,m.blocked?still.get(m)+dt:0);longest[m.name]=Math.max(longest[m.name]||0,still.get(m))
 }
 // Nobody turns through the east wall or the conveyor in front of WA 09.
 for(const m of a.movers)for(const [x,z,r] of m.circles()){
  if(m.kind==='cage'||m.kind==='walk'){assert(x+r<79.3||Object.values(a.docks).some(d=>d.s>0&&Math.abs(z-d.z)<1.5),m.name+' in the wall at '+a.time+' '+x+','+z);assert(!(x>62&&x<79&&z+r>24.4&&z<26),m.name+' in the conveyor at '+a.time)}
 }
 for(let i=0;i<a.movers.length;i++)for(let j=i+1;j<a.movers.length;j++){
  // The driver works in and on the route train: see train-test.cjs.
  const p=a.movers[i],q=a.movers[j];if(p.mate===q||Math.hypot(p.x-q.x,p.z-q.z)>(p.kind==='train'||q.kind==='train'?12:5))continue
  for(const [x,z,r] of p.circles())for(const [u,v,s] of q.circles()){const d=Math.hypot(x-u,z-v)-r-s,key=p.name+' / '+q.name;if(d<(near[key]??9))near[key]=d}
 }
 least=Math.min(least,...a.magazine)
 for(const c of a.chutes){queue=Math.max(queue,c.queue.length);c.queue.forEach((b,i)=>{assert(b.s>=-1e-6&&b.s<=out.slide.len+1e-6);if(i)assert(c.queue[i-1].s-b.s>.45,'Cartons overlap on a chute at '+a.time)})}
 if(k%20===0){
  // Every load has exactly one holder, every carton from the sorter is accounted for.
  assert.equal(boxes(),boxesAtStart+a.arrived,'Carton lost at '+a.time)
  const held=[...places().map(p=>p.load),...a.movers.map(m=>m.load)].filter(Boolean)
  assert.equal(new Set(held).size,held.length);assert.equal(held.length,a.loads.size)
  const now=a.docks.pallets.visits+a.docks.cages.visits
  if(now===visits&&a.shipped===shipped)assert.equal(totes(a),balance,'Tote lost at '+a.time)
  most=Math.max(most,[...a.loads].filter(l=>l.type==='cage').length)
  balance=totes(a);visits=now;shipped=a.shipped
 }
}
console.log('longest waits',longest);console.log('clearance',near);console.log('peak',peak)
console.log({picked:a.picked,shipped:a.shipped,trailers:a.deliveries,repaired:a.repaired,lidsLeast:least,cartonsIn:a.arrived,cartonsOut:a.parcels,longestQueue:queue,cages:most,soc:[a.fork1.soc,a.fork2.soc].map(v=>+v.toFixed(2)),states:a.movers.map(m=>m.name+': '+m.state)})
assert(Object.values(near).every(d=>d>-.001),'Vehicles touch')
assert(least>0,'Packing line without lids')
assert(Object.values(longest).every(t=>t<240),'Blocked for too long')
assert(queue<=9,'Chute overflows into the sorter')
assert(a.parcels>40*minutes/40,'Too few cartons leave')
assert(a.picked>40*minutes/40&&a.repaired>2*minutes/40)
module.exports=a
