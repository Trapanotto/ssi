// Shipping orders now remain on their actual vehicle all the way to the hand-off
// in the neighbouring freight building, including during a trailer exchange.
const assert=require('node:assert/strict')
const {S,D}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"import * as S from './stock.js';import * as D from './outbound.js';export {S,D}",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const inventory=new S.Inventory(),dock=inventory.shipping
let locked=0,checks=0,minGap=1e4,tours=0,aborted=0,peak=0,containers=0,retained=0
const ids=new Map(),stored=new Set(),requests=new Set()
for(let n=0;n<50000;n++){
 const t=182+n*.05
 inventory.advance(t-inventory.time)
 const f=dock.active,a=D.gate(f,t)
 if(a.d!==0)assert(a.door===0&&a.bridge===0)
 if(a.bridge>0)assert(a.door===1&&a.d===0)
 if(f.close<t){
   assert.equal(f.loaded,f.booked)
   assert(f.cursor>=80.48)
   if(t+.05>=f.gone)tours++
 }
 const loads=[]
 for(const u of inventory.units){
   if(!u.trip||t>=u.trip.gone)continue
   if(u.trip!==f&&t<u.go){aborted++;continue}
   if(t<u.go)continue
   const m=u.l.manual
   for(let j=0;j<(m?4:1);j++){
     const [x,y,z]=m?S.casePose(u,t,j):S.palletPose(u,t)
     const key=u.id+'-'+j,slot=D.targetX(u,j)
     if(x<61||Math.abs(z-111)>.001)continue
     if(ids.has(key)){
       const v=Math.abs(x-ids.get(key))*20
       peak=Math.max(peak,v)
       assert(v<3.2,'Jump on WA 19 at '+t+' '+key)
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
 containers=Math.max(containers,[...inventory.units].filter(u=>u.l.manual&&u.l.i!==4).length)
}
console.log({checks,tours,locked,minGap,peak,orders:requests.size,loaded:stored.size,retained,containers,queueSamples:aborted})
assert(tours>=10&&locked>1000&&retained>6000&&containers<32&&stored.size>100&&aborted>0)
// The six aisles share one way to the dock. Each load gets a time slot at the junction, so with orders waiting in
// every aisle more than two a minute get through.
{const full=new S.Inventory(),run=h=>{for(let i=0;i<h*72000;i++){for(const l of full.lanes)l.next=Math.min(l.next,full.time);full.advance(.05)}}
 run(1);const before=full.stats.shipped;run(1.5);const rate=(full.stats.shipped-before)/1.5
 assert(rate>120,'only '+rate+' shipments an hour');console.log('Dock limit OK',rate.toFixed(0),'shipments an hour')}
