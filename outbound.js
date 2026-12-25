// WA 03 uses one longitudinal powered lane in a 13.6 m semitrailer.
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
export const runTime=slot=>(slot-60)/lane+lag
export function gate(trip,t){
 const approach=trip.ready-4.4-t,leave=t-trip.close
 const inbound=approach>0
 const d=reach*travel(inbound?approach:leave-4.4,clearTime)
 const cycle=Math.min(-approach,-leave+4.4)
 return {d,door:ease((cycle-.26)/2.44),bridge:ease((cycle-2.86)/1.49),
   state:inbound?'Rückwärts an die Rampe':d>0?'Abfahrt':cycle<2.86?(leave>0?'Tore schliessen':'Tore öffnen'):cycle<4.35?(leave>0?'Brücke einziehen':'Brücke ausfahren'):'Ladebereit'}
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
export class Outbound{
 constructor(){
   this.queue=[];this.count=0;this.departures=0;this.orders=0
   this.last=this.fresh(-45)
 }
 fresh(ready){
   const f={number:++this.count,ready,close:Infinity,gone:Infinity,cursor:92.96,booked:0,loaded:0,orders:0,until:-Infinity}
   this.queue.push(f)
   return f
 }
 finish(t){
   const f=this.last
   f.close=Math.max(t,f.until+.88);f.gone=f.close+4.4+clearTime
   this.last=this.fresh(f.gone+change+clearTime+4.4)
 }
 book(u,t){
   const count=u.l.manual?4:1,pitch=u.l.manual?.785:1.442
   if(this.last.cursor-pitch*count<80.48)this.finish(t)
   const f=this.last
   u.trip=f;u.berth=f.cursor-pitch/2;u.pitch=pitch
   f.cursor-=pitch*count;f.booked+=count;f.orders++
   return f.ready
 }
 get active(){return this.queue[0]}
 update(t){
   const f=this.last
   if(f.orders&&(f.cursor<81.94||t>=f.until+17))this.finish(t)
   if(t>=this.active.gone){
     this.orders+=this.queue.shift().orders
     this.departures++
   }
 }
}
