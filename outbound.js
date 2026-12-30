// WA 03 and WA 04 use one longitudinal powered lane in a 13.6 m semitrailer each.
// Reserve the complete order before releasing its first unit at the merge.
// All times are simulation seconds, all positions are absolute metres.
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const f=clamp(x);return f*f*(3-2*f)}
function travel(t,d){
 const f=clamp(t/d)
 return f<.15?f*f/.255:f>.85?1-(1-f)**2/.255:(f-.075)/.85
}
// Reversing at walking pace, loads at the speed of a pallet conveyor.
const clearTime=30,reach=31.6,change=1.6,lane=1.25,lag=.8
export const dockX=80.21
// Cases or pallets of one shipment and the length that each takes in the trailer. A lorry waits a quarter of an
// hour at most until nothing more of its own goods would fit.
const pieces=manual=>manual?[4,.779]:[1,1.442],patience=900
export const runTime=slot=>(slot-60)/lane+lag
export function gate(trip,t){
 const approach=trip.ready-4.4-t,leave=t-trip.close
 const inbound=approach>0
 const d=reach*travel(inbound?approach:t-trip.leave,clearTime)
 const cycle=Math.min(-approach,-leave+4.4)
 return {d,door:ease((cycle-.26)/2.44),bridge:ease((cycle-2.86)/1.49),
   state:inbound?approach>clearTime?'Nächstes Fahrzeug erwartet':'Rückwärts an die Rampe':d>0?'Abfahrt':cycle<0?'Warten auf freien Hof':cycle<2.86?(leave>0?'Tore schliessen':'Tore öffnen'):cycle<4.35?(leave>0?'Brücke einziehen':'Brücke ausfahren'):'Ladebereit'}
}
export function targetX(u,j){
 return u.trip?u.berth-u.pitch*j:86
}
export function shipment(u,q,j){
 const slot=targetX(u,j),end=runTime(slot)
 // Identical acceleration and cruise velocity until each load starts braking.
 // Different end positions must not change the following distance at entry.
 const k=Math.max(0,Math.min(end,q)),a=lag
 const x=k<a?60+lane*k*k/(2*a):k>end-a?slot-lane*(end-k)**2/(2*a):60+lane*(k-a/2)
 return x
}
// Both gates share the yard, where only one lorry moves at a time. Every drive is booked ahead in the first gap.
export class Court{
 constructor(){this.drives=[]}
 take(from){
   for(const a of this.drives)if(Math.abs(from-a)<clearTime+change)from=a+clearTime+change
   this.drives=[...this.drives.filter(a=>a>from-600),from].sort((a,b)=>a-b)
   return from
 }
}
export class Outbound{
 constructor(name,z,manual,court){
   Object.assign(this,{name,z,manual,court})
   // Halted: nothing more is sent here. What is on its way will still be loaded.
   this.halt=false;this.free=0;this.waits=[]
   this.queue=[];this.count=0;this.departures=0;this.orders=0
   this.last=this.fresh(-45)
 }
 fresh(ready){
   const f={number:++this.count,ready,close:Infinity,leave:Infinity,gone:Infinity,cursor:92.96,booked:0,loaded:0,orders:0,until:-Infinity}
   this.queue.push(f)
   return f
 }
 fits(manual){const [n,pitch]=pieces(manual);return this.last.cursor-pitch*n>80.479}
 finish(t){
   const f=this.last
   f.close=Math.max(t,f.until+.88);f.leave=this.court.take(f.close+4.4);f.gone=f.leave+clearTime
   this.last=this.fresh(this.court.take(f.gone+change)+clearTime+4.4)
 }
 // When a shipment could be loaded: in the lorry at the gate, or else in the next one.
 ready(manual,t){return this.fits(manual)?this.last.ready:Math.max(t,this.last.until+.88)+2*(clearTime+4.4)+change}
 book(u,t){
   const [count,pitch]=pieces(u.l.manual)
   if(!this.fits(u.l.manual))this.finish(t)
   const f=this.last
   u.dock=this;u.trip=f;u.berth=f.cursor-pitch/2;u.pitch=pitch
   f.cursor-=pitch*count;f.booked+=count;f.orders++
   return f.ready
 }
 get active(){return this.queue[0]}
 // Seconds that the last shipments have waited for their time slot.
 get wait(){return this.waits.reduce((a,b)=>a+b,0)/Math.max(1,this.waits.length)}
 update(t){
   const f=this.last
   if(f.orders&&(!this.fits(this.manual)||t>=f.ready+patience))this.finish(t)
   if(t>=this.active.gone){
     this.orders+=this.queue.shift().orders
     this.departures++
   }
 }
}
