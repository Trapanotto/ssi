// Shipping orders now remain on their actual vehicle all the way to the hand-off
// in the neighbouring freight building, including during a trailer exchange.
const assert=require('node:assert/strict')
const {S,D}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"import * as S from './stock.js';import * as D from './outbound.js';export {S,D}",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const inventory=new S.Inventory()
let locked=0,checks=0,minGap=1e4,tours=0,peak=0,retained=0,most=[0,0]
const ids=new Map(),stored=new Set(),requests=new Set()
for(let n=0;n<50000;n++){
 const t=182+n*.05
 inventory.advance(t-inventory.time)
 for(const dock of inventory.docks){
  const f=dock.active,a=D.gate(f,t)
  if(a.d!==0)assert(a.door===0&&a.bridge===0)
  if(a.bridge>0)assert(a.door===1&&a.d===0)
  if(f.close<t){
    assert.equal(f.loaded,f.booked)
    assert(f.cursor>=80.479)
    if(t+.05>=f.gone){tours++;assert(f.cursor<83.6||f.close-f.ready>=900,'A lorry leaves half empty')}
  }
  const loads=[]
  for(const u of inventory.units){
    if(u.dock!==dock||t>=u.trip.gone)continue
    if(t<u.go)continue
    const m=u.l.manual
    for(let j=0;j<(m?4:1);j++){
      const [x,y,z]=m?S.casePose(u,t,j):S.palletPose(u,t)
      const key=u.id+'-'+j,slot=D.targetX(u,j)
      if(x<61||Math.abs(z-dock.z)>.001)continue
      if(ids.has(key)){
        const v=Math.abs(x-ids.get(key))*20
        peak=Math.max(peak,v)
        assert(v<3.2,'Jump at '+dock.name+' at '+t+' '+key)
      }
      ids.set(key,x)
      assert(Math.abs(y-.94)<1e-5)
      if(x>=78.54&&x<80.82){
        assert(a.bridge===1&&a.door===1&&f===u.trip,'Bridge not locked at '+t)
        locked++
      }
      if(x>80.82)assert(f===u.trip)
      if(t>=u.sent){
        assert(Math.abs(slot+a.d-x)<1e-5&&u.delivered)
        stored.add(key)
        requests.add(u.id)
        if(a.d>0)retained++
      }
      if(u.order)assert(u.order.sku===u.sku)
      loads.push([x,m?.289:.602])
      checks++
    }
  }
  loads.sort(([x],[y])=>x-y)
  for(let i=1;i<loads.length;i++){
    const [x,w]=loads[i-1],[b,v]=loads[i]
    minGap=Math.min(minGap,b-x-w-v)
    assert(minGap>.12,'Insufficient separation at '+t)
  }
 }
 // Loads of one aisle that need a drawing at the same time.
 for(const l of inventory.lanes)most[+l.manual]=Math.max(most[+l.manual],[...inventory.units].filter(u=>u.l===l).length)
}
console.log({checks,tours,locked,minGap,peak,orders:requests.size,loaded:stored.size,retained,most})
assert(tours>=8&&locked>1000&&retained>6000&&most[0]<24&&most[1]<14&&stored.size>100)
// Everything on the collecting line and in front of both gates keeps clear of everything else, also when shipments go
// the long way to the other gate. The lorries drive one at a time and stay in lanes ten metres apart.
function watch(plant,seconds,each){
 let close=1e4,crossed=[0,0],queued=0
 const seen=new Set()
 for(let n=0;n<seconds*10;n++){
  plant.advance(.1);const t=plant.time,loads=[];each?.(t)
  for(const u of plant.units){
   if(u.state!=='output'||t>=(u.trip?.gone??Infinity))continue
   for(let j=0;j<(u.l.manual?4:1);j++){const p=u.l.manual?S.casePose(u,t,j):S.palletPose(u,t);if(p[0]>54)loads.push([p,u.l.manual?.29:.6,u.l.manual?.29:.473,u])}
   if(u.dock&&!seen.has(u)){seen.add(u);if(u.dock!==plant.docks[+u.l.manual])crossed[+u.l.manual]++}
   if(u.dock&&u.trip!==u.dock.active&&t<u.go)queued++
  }
  for(let k=0;k<loads.length;k++)for(let j=0;j<k;j++){
   const [a,w,h,u]=loads[k],[b,x,z,v]=loads[j],d=Math.max(Math.abs(a[0]-b[0])-w-x,Math.abs(a[2]-b[2])-h-z);close=Math.min(close,d)
   assert(d>=0,'Collision at '+t+' '+u.id+' to '+u.dock?.name+' '+v.id+' to '+v.dock?.name)
  }
  const rolling=plant.docks.map(d=>D.gate(d.active,t).d).filter(d=>d>0&&d<31.6)
  assert(rolling.length<2,'Two lorries on the move at '+t)
 }
 return {close,crossed,queued}
}
{const plant=new S.Inventory({seed:11}),r=watch(plant,5400)
 assert(r.crossed[0]>2&&r.crossed[1]>1,'Nobody uses the other gate while the lorry changes: '+r.crossed);console.log('Reserve gate and yard OK',r)}
// One gate out of service for an hour: what is on its way still gets loaded, everything else leaves by the other gate.
for(const out of [0,1])for(const seed of [11,4711,90210]){
 const plant=new S.Inventory({seed}),normal=new S.Inventory({seed}),dock=plant.docks[out];plant.advance(1800);normal.advance(1800);dock.halt=true
 const from=plant.time,late=new Set(),sent=p=>{const a=p.stats.shipped;return ()=>p.stats.shipped-a},[own,usual]=[sent(plant),sent(normal)]
 const r=watch(plant,3600,()=>{for(const u of plant.units)if(u.dock===dock&&u.buffer>from)late.add(u.id)})
 normal.advance(plant.time-normal.time);const [a,b]=[own(),usual()]
 assert.equal(late.size,0,'sent to a closed gate');assert(r.queued>0,'Nobody waits for the next lorry');assert(a>=b-8,dock.name+' closed: only '+a+' instead of '+b)
 let back=false;dock.halt=false;watch(plant,900,()=>{for(const u of plant.units)back||=u.dock===dock&&u.go>from+3600});assert(back,'The gate stays empty')
 console.log(dock.name+' closed for an hour, seed '+seed+': '+a+' instead of '+b+' shipments',r.close.toFixed(3))
}
// Both gates closed: the aisles fill up and wait. Afterwards all of them go on.
{const plant=new S.Inventory({seed:77});plant.advance(900);for(const d of plant.docks)d.halt=true;plant.advance(1800);const still=plant.stats.shipped;plant.advance(600);assert.equal(plant.stats.shipped,still)
 for(const d of plant.docks)d.halt=false;watch(plant,1800);assert(plant.stats.shipped-still>60,'only '+(plant.stats.shipped-still)+' after both gates were closed')}
// Each load gets a time slot at the junction of its gate, so with orders waiting in every aisle almost five go out in two minutes.
{const full=new S.Inventory(),run=h=>{for(let i=0;i<h*72000;i++){for(const l of full.lanes)l.next=Math.min(l.next,full.time);full.advance(.05)}}
 run(1);const before=full.stats.shipped;run(1.5);const rate=(full.stats.shipped-before)/1.5
 assert(rate>140,'only '+rate+' shipments an hour');console.log('Dock limit OK',rate.toFixed(0),'shipments an hour')}
