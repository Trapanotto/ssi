import {parcelDoors,PalletDoor,leg,legTime,boxPeriod,pause,early,spare,inFront,inbound,inPitch,inDrive,stock} from './loading.js'
import {perTote,articleSize,columns,layout,forward,pitch,frontStop,behind,rowAt,blocks,assortment,articleIndex} from './refill.js'
import {stays} from './transfer.js'
import {speed,H,levels,level,rounds,serving,handover,turnTime,turn,racked,front,lifted,storeLead,storePlaces,storeX,storeBelt,liftZ,places,inletZ,enterTime,insideTime,outTime,backX,sideways,cornerTime,splitX,fillX,rackFeed,rackZ,returnTime,fillBeat,halt,fast,dockZ,inlet,splitAt,feedOut,feedPlaces,rising,toRear,gatePhase,toteNumber,nextVisit,lastVisit} from './circuit.js'
import {combOut,combIn,pickUp,setDown} from './net.js'
import {net} from './fleet.js'
import {along} from './belts.js'
export {along}
export {perTote,blocks,assortment,articleIndex}
export {speed,H,levels,level,places,inletZ,enterTime,insideTime,liftZ,combOut,combIn,splitX,fillX,rackFeed,dockZ,inlet,splitAt,returnTime,fillBeat,halt,net,serving}
export {toteCount,takes,bay,toRear,storeBelt,outTime,cornerTime,nextVisit,lastVisit,shuttleAt,fork,turn,turnTime,handover,front,rear,storeLift,storeLead,storeX,storePlaces,backX,backPlaces,rounds,leaving} from './circuit.js'
export {berths} from './loading.js'
// One continuous, clocked flow. All offsets of an order are seconds relative to its beat at the pick station.
// Distances and elevations are in metres. Twelve shuttle aisles and twelve pick stations. A network of bots connects
// them, see net.js, and circuit.js says when which tote is where. Every fourth station shares a packing line, the last
// packing line feeds the palletising robots.
export const lanes=12, lines=4
export const packs=[-16,-9,-2,5], cells=[30,39,48]
export const mod=(n,m)=>((n%m)+m)%m
export const clamp=t=>Math.min(1,Math.max(t,0))
export const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
// A trapezoidal velocity profile for travel on the shuttle rails.
function ramp(t,a,b,h=.125){
 const s=clamp((t-a)/(b-a))
 return (s<h?s*s/(2*h):s>1-h?1-h-(1-s)**2/(2*h):s-h*.5)/(1-h)
}
// With this offset every merge receives one load per second.
export const phase=i=>3*i
export const arrival=(i,n)=>n*12-phase(i)
export const lineTime=(t,i)=>mod(t+phase(i),12)
// Rendering slots per station, enough for the longest life of an order: until its pallet stands in the trailer.
// A multiple of eight: every slot always holds the same place in the pattern, so half of them need no carton.
export const poolSize=104
// A rendering slot takes over its order when the journey of the article begins.
const since=[]
export const startAt=i=>since[i]??=Math.min(...Array.from({length:perTote*blocks},(_,n)=>order(i,n).start))
// The next pick from the tote of an order, and the number of that tote.
export const nextJob=o=>order(...nextVisit(o.i,o.n))
export const toteID=toteNumber
export const picked=(i,n)=>serving(i,n).taken
export const palletBeat=blocks*fillBeat
// The empty pallet of a dock reaches the robot just in time. It waits on the lift of the cell for less than one
// filling, so there is no need for a magazine.
const bases=[]
export const supplyBase=k=>bases[k]??=gatePhase(k)+fillBeat*Math.floor((loadEpoch(k)-palletBeat-lowerAt(k)-1-gatePhase(k))/fillBeat)
export const fillNumber=(i,n)=>Math.round((arrival(i,n)+serving(i,n).filled-supplyBase(serving(i,n).gate))/fillBeat)
// The eight visits that empty the tote of filling f at dock k.
export function visits(k,f){
 const t=supplyBase(k)+fillBeat*f,first=rounds.find(r=>!r.taken&&r.gate===k&&Math.abs(mod(t-arrival(r.j,r.m)-r.filled+1,96)-1)<.5),l=[[first.j,Math.round((t-first.filled+phase(first.j))/12)]]
 while(l.length<perTote)l.push(nextVisit(...l.at(-1)))
 return l
}
export const drained=o=>o.picked===perTote-1
export function returnPhase(o,q){
 const empty=drained(o),r=o.trip
 if(q<outTime)return empty?'Leeren Behälter ausschleusen':'Angebrochenen Behälter ausschleusen'
 if(empty){
  if(q<returnTime)return 'Leerbehälterheber'
  if(q<splitAt(o.i)-9)return 'Leergut auf der Hochbahn'
  if(q<splitAt(o.i))return 'Leerbehälter prüfen'
  if(q<r.until-1.2)return 'Verteilen zum Wareneingang'
  return q<r.until?'Wiederbefüllen':'Wiederbefüllt · zurück zu Flexi'
 }
 if(q<r.up)return 'Rückgabeband · wartet auf FastBot '+(201+o.escort)
 if(q<r.down)return 'FastBot '+(201+o.escort)+' · zurück ins Flexi'
 if(q<r.shelved)return 'Einlagerheber · Gasse '+(1+rounds[r.tote].i)
 return 'Zurück im Flexi · Gasse '+(1+rounds[r.tote].i)
}
// A quarter of the orders of line 1 leaves the collecting line at southX for the cross-belt sorter in the annex, one
// about every 32 seconds. What does not find room there, see 'stays', goes to the parcel doors in turn.
export const southX=23.4
export const southOf=(i,slot)=>i%lines===0&&slot===mod(Math.floor(i/lines)+2,lines)
// Orders from two stores: these cartons leave for the put-to-light wall while they are still open, one every 96 seconds. Two
// aisles take turns, one for each parcel door, so both lorries miss the same. What does not find room there stays, see above.
export const crossX=-22
export const crossOf=(i,n,slot)=>mod(Math.floor(n/8),2)?i===5&&slot===3:i===6&&slot===3
export const crossAt=o=>o.packAt+(crossX-o.pack)/speed
const elsewhere=(i,n,slot)=>southOf(i,slot)||crossOf(i,n,slot)
const crossed=(i,n)=>{const {slot}=lineItem(i,n);return crossOf(i,n,slot)&&order(i,n).cross}
// Lines 1 and 2 have a parcel door each. Two lanes of line 3 fill up the one, the third lane the other, so both lorries
// leave with the same load. Line 4 builds pallets.
const discharge=(i,n)=>i%lines===3?35:(southOf(i,lineItem(i,n).slot)?Math.floor(n/8)+Math.floor(i/lines):i===10?1:i%lines)%2?45:25
// Small consignments of the third packing line leave the sorter over four chutes.
export const chuteZ=[23.2,21.6,20,18.4],chuteX=62
export const chuteOf=(i,n,slot)=>i%lines===2&&slot%4===0?mod(Math.floor(i/lines)+slot/4+Math.floor(n/8),4):-1
export const pickTime=26
export const dropTime=27.09,releaseTime=27.265
export const cartTime=37.5
export const liftX=i=>-42+5.6*i-1.93
export const packTime=i=>cartTime+(liftX(i)+46+2.8+46+packs[i%lines])/speed
export const outletTime=i=>packTime(i)+22.8
export const sortTime=i=>outletTime(i)+((i%lines===3?cells[Math.floor(i/lines)]-2.15:62)-packs[i%lines])/speed
export const gripTime=i=>sortTime(i)+9.5
// Four customer orders share eight source totes per aisle. Consecutive totes
// contain different articles and share one open carton until the final pick.
const waves=[[3,1,2,2],[2,3,1,2],[1,2,3,2],[2,1,2,3],[3,2,2,1],[2,2,1,3]]
const manifest=Array.from({length:lanes},(_,i)=>{
 const slots=[]
 for(const [slot,count] of waves[(Math.floor(i/lines)+i+1)%6].entries()){
   const first=slots.length,last=first+count-1
   for(let part=0;part<count;part++)slots.push({slot,count,part,terminal:part===count-1,offset:.161*(part-(count-1)*.5),lag:(last-first-part)*12})
 }
 return slots
})
export const lineItem=(i,n)=>manifest[i][mod(n,8)]
export const totesAt=(t,i,origin)=>Math.floor((t+phase(i)-origin)/12)
const unitNumber=(i,n)=>String(i+1).padStart(2,'0')+'-'+String(100000+n)
const manifestId=(i,n)=>'CH-'+unitNumber(i,n-lineItem(i,n).part)
export const filled=(o,t)=>Math.max(0,Math.min(o.count,o.part+1+Math.floor((t-releaseTime)/12)))

// FCFS reservations in the three accumulation zones and at the sealer.
// Empty slots stay empty. A control scan can hold the station for 8 extra
// seconds. The next carton waits upstream, even if its own scan is short.
// Four-second discharge windows keep the four lines interleaved at the sorter.
function planLine(k){
 const input=Array(24).fill(null),output=Array(24).fill(null),byCell=[-Infinity,-Infinity,-Infinity]
 let prev=null
 // Warm up with two preceding waves for reservations crossing cycle boundaries.
 for(let j=-48;j<48;j++){
  const row=mod(j,3),i=k+row*lines,n=Math.floor(j/3)
  const item=lineItem(i,n)
  if(!item.terminal)continue
  const t=4*j
  const inspect=item.count===3&&row===(k+1)%3?8:item.count===2&&item.slot===k%4?4:0
  // Only the palletising robots of line 4 need 12 seconds between two cartons.
  const wait=Math.max(0,(prev?.out??-Infinity)+4-t,k===3?byCell[row]+12-t:0)
  const out=t+wait+inspect
  const c=Math.max(t+8,prev?.d??-Infinity)
  const b=Math.max(t+6.5,prev?.c??-Infinity)
  const a=Math.max(t+5,prev?.b??-Infinity)
  const d=t+9.5+wait
  if(a>t+5.8||a+1.5>b+1e-7||b+1.5>c+1e-7||c+1.5>d+1e-7)throw Error('Pack buffer capacity exceeded '+k+' / '+j)
  prev={a,b,c,d,out}
  byCell[row]=out
  if(j>=0&&j<24){
   const ticket={i,n,a:a-t,b:b-t,c:c-t,d:d-t,inspect,wait,delay:out-t}
   input[j]=ticket
   if(output[mod(out/4,24)])throw Error('Duplicate discharge window')
   output[mod(out/4,24)]=ticket
  }
  if(j>=24&&input[j-24].delay!==out-t)throw Error('Unstable pack schedule')
 }
 return {input,output}
}
export const plans=packs.map((_,k)=>planLine(k))
export const packingTicket=(i,n)=>plans[i%lines].input[mod(3*n+Math.floor(i/lines),24)]
const palletDelay=i=>packingTicket(i,7).delay
// While the trailer at one parcel door is exchanged, the sorter sends its cartons to the other. What comes on top of the
// timetable changes over a little earlier.
const sorted=(i,n)=>{const {part,count,lag}=lineItem(i,n);return arrival(i,n)+sortTime(i)+lag+packingTicket(i,n-part+count-1).delay}
const opened={25:240+boxPeriod/2+pause,45:240+pause}
function doorOf(i,n){
 const door=discharge(i,n);if(door===35)return door
 return mod(sorted(i,n)+(47.8-door+24)/speed-opened[door],boxPeriod)>=boxPeriod-pause-(elsewhere(i,n,lineItem(i,n).slot)?spare:0)?70-door:door
}
function cartonsTo(z){
 const list=[]
 for(let i=0;i<lanes;i++)if(i%lines!==3)for(let n=0;n<boxPeriod/12;n++){
  const item=lineItem(i,n)
  if(item.terminal&&chuteOf(i,n,item.slot)<0&&!elsewhere(i,n,item.slot)&&doorOf(i,n)===z)list.push({key:i*1000+n,s:mod(sorted(i,n)+(47.8-z)/speed-opened[z]+early,boxPeriod)-early})
 }
 return {z,opened:opened[z],events:list}
}
let parcels
const bothDoors=()=>parcels??=parcelDoors([25,45].map(cartonsTo),speed,62)
const boxKey=(i,n)=>i*1000+mod(n,boxPeriod/12)
// Cartons that were turned away and leave with lorry k of door z.
function added(z,k){
 const list=[]
 for(const id of stays.keys()){
  const [,a,b]=id.split('-'),i=a-1,n=b-100000+lineItem(i,b-100000).count-1
  if(doorOf(i,n)===z){const s=sorted(i,n)+(47.8-z)/speed-opened[z]+early-k*boxPeriod;if(s>=0&&s<boxPeriod)list.push({key:boxKey(i,n),s:s-early})}
 }
 return list
}
// The plan of a parcel door for the lorry that stands there at the time t, without a time the one of the timetable.
const changed=new Map()
export function boxDoor(z,t){
 const j=z===25?0:1,{bays,plan}=bothDoors();if(t===undefined||!stays.size)return bays[j]
 const k=Math.floor((t-opened[z]+early)/boxPeriod),key=2*k+j,old=changed.get(key);if(old?.news===stays.news)return old.bay
 const more=added(z,k),bay=!more.length?bays[j]:old?.more===more.length?old.bay:plan(j,more)
 changed.delete(key);changed.set(key,{news:stays.news,more:more.length,bay});if(changed.size>8)changed.delete(changed.keys().next().value)
 return bay
}
// The way of the two loaders to the other door and back.
let met=[]
export function errands(t){
 const now=[25,45].map(z=>boxDoor(z,t)),{bays,errands,meet}=bothDoors();if(now.every((b,k)=>b===bays[k]))return errands
 if(now.some((b,k)=>b!==met[k]?.home))met=meet(now);return met
}
// Twelve cartons on a pallet, three layers of four. A layer takes one pattern of 96 seconds, and the three robots
// begin one pattern apart.
export const layers=3,layerRise=.2735,perPallet=4*layers,cartonBase=.529,stackHeight=layers*layerRise
const begins=[0,1,2]
export const layerOf=(i,n)=>mod(Math.floor(n/8)-begins[Math.floor(i/lines)],layers)
let bay35
// Departure of a pallet from the second strap, counted from the moment it is complete.
const bound=cell=>10+legs(cell).reduce((s,d)=>s+legTime(d),0)+2*strapTime
export function palletDoor(){
 if(bay35)return bay35
 const starts=cells.map((c,k)=>loadEpoch(k)+bound(c))
 // The lorry leaves with a pallet of the lane whose articles are followed. The next one of that lane finds the
 // new trailer open, only the other two robots deliver into the queue.
 return bay35=new PalletDoor(strapX-strapAt[1],starts,starts[Math.floor(rounds.find(r=>!r.taken&&r.j%lines===3).j/lines)]+1,palletBeat)
}
export function order(i,n){
 const item=lineItem(i,n),{part,count,lag}=item,first=n-part,last=first+count-1
 const at=arrival(i,n),trip=serving(i,n);let lot=[i,n];for(let l=trip.taken;l;l--)lot=lastVisit(...lot)
 const dock=serving(...lot).gate,fill=fillNumber(...lot),receipt=supplyBase(dock)+palletBeat*Math.floor(fill/blocks)
 // The aisle the tote comes from, the beat of that aisle, and the turns of the shuttle that put it there and fetch it.
 const aisle=trip.i,K=Math.round((at-trip.lead-handover(aisle,0))/12),stored=K-4*trip.turns,l=levels[mod(K,4)]
 // The aisle to which it goes back, and the turn of the shuttle there.
 const goal=rounds[trip.tote].i,into=Math.round((at+trip.shelved-handover(goal,0))/12)
 const cell=cells[Math.floor(i/lines)],pallet=i%lines===3,ticket=packingTicket(i,last)
 const shift=lag+ticket.delay,sortAt=sortTime(i)+shift,gripAt=sortAt+9.5
 const layer=pallet?layerOf(i,n):0,loadedAt=pallet?gripTime(i)+(7-mod(n,8)+8*(layers-1-layer))*12+palletDelay(i):0
 const chute=chuteOf(i,n,item.slot),id=manifestId(i,n),away=!stays.has(id),south=away&&southOf(i,item.slot),cross=away&&crossOf(i,n,item.slot)
 const door=south||cross?null:doorOf(i,first+count-1)
 // A pallet ends at its place in the trailer, a carton in the hands of the loader or where it leaves the hall.
 const end=south?sortAt-(62-southX)/speed:cross?packTime(i)+lag+(crossX-packs[i%lines])/speed:pallet?palletDoor().end(Math.floor(i/lines),arrival(i,n)+loadedAt+bound(cell))-arrival(i,n):chute>=0?sortAt+(47.8-chuteZ[chute])/speed:sortAt+(47.8-door)/speed+boxDoor(door,arrival(i,n)+sortAt+(47.8-door)/speed).stay(boxKey(i,first+count-1))
 // The journey of an article begins with its pallet, or when the hands leave the tote that still holds it.
 const start=trip.taken?arrival(...lastVisit(i,n))+releaseTime:receipt+leaveAt
 return {...item,i,n,first,last,id,unit:String(1001+toteID(i,n)),dock,fill,picked:trip.taken,receipt,
  unitIndex:mod(fill,blocks)*perTote+trip.taken,article:4820+articleIndex(dock,fill),ticket,layer,
  start:start-at,at,end,cartStart:22-part*12,packAt:packTime(i)+lag,sortAt,gripAt,loadedAt,
  // From and until these moments the tote belongs to this order, before and after that to the ones of its other visits.
  trip,from:trip.from,until:trip.until,aisle,K,stored,goal,into,x:-53.2+aisle*5.6,sx:-42+i*5.6,bin:turn(aisle,stored).to,level:l,top:level(l),
  put:turn(aisle,stored).put+1.5-turnTime*trip.turns-trip.lead,fetch:turn(aisle,K-4).fetch-turnTime-trip.lead,laid:trip.shelved+turn(goal,into).put+1.5,
  cell,pack:packs[i%lines],door,chute,south,cross,pallet,bot:net.driver(trip.n,at-trip.ahead),escort:net.driver(trip.second.n,at+60-trip.second.ahead)}
}
// Find a reservation by its output time. A robot stays parked for empty windows.
export function cellTask(i,elapsed){
 let latest=-Infinity,slot,layer,until=Infinity
 for(let n=0;n<8;n++){
  const ticket=packingTicket(i,n)
  if(!ticket)continue
  const since=elapsed-12*n-ticket.delay,age=mod(since,96)
  until=Math.min(until,96-age)
  if(-age>latest){latest=-age;slot=lineItem(i,n).slot;layer=layerOf(i,n+8*Math.floor(since/96))}
 }
 return {age:-latest,slot,layer,until}
}
export function packState(o,p){
 const r=o.ticket
 if(p<3)return 'Zuführung'
 if(p<r.d){
   if((p>=r.a&&p<r.b-1.5)||(p>=r.b&&p<r.c-1.5)||(p>=r.c&&p<r.d-1.5))return 'Warten auf Freigabe'
   return 'Einlauf'
 }
 if(p<r.d+r.inspect)return 'Kontrollwägung'
 if(p<10.12+r.delay)return 'Deckel aufsetzen'
 if(p<10.6+r.delay)return 'Anpressen'
 return 'Auslauf'
}
// Portal coordinates from the scheduled closure time. A cap is lifted from
// the magazine, carried above the side guides and pressed on at rest.
export const magazineX=-.915, magazineY=1.234, capPitch=.053, capTop=.008
export const capPickup=7.94, capSeat=10.12, capRelease=10.29
export function closer(s){
 const across=ease(s,8.46,9.38)-ease(s,10.77,11.31)
 const down=ease(s,7.32,7.85)-ease(s,capPickup,8.44)
 const press=ease(s,9.58,capSeat)-ease(s,capRelease,10.76)
 return {x:magazineX*(1-across),y:1.575-(1.575-magazineY)*down-(1.575-1.131)*press,
    feed:ease(s,8.1,8.8),clamp:ease(s,9.5,9.73)-ease(s,10.32,10.56)}
}
export function capPose(o,t,cart=cartonPose(o,t)){
 const s=t-o.packAt-o.ticket.delay
 if(s>=capSeat)return above(cart,.264)
 const a=closer(Math.max(s,capPickup))
 return [o.pack+a.x,a.y,36]
}
// The comb is supported from the conveyor end. The load deck passes below the fingers first, then lifts between them.
// From the comb into the station, in station time: up the incline to the first free place, on when the tote ahead
// leaves, and through the gate over the turntable. How a late tote closes up is up to transit.js.
export const belt=.65
// Behind the front lift, in seconds since it accepted the tote: from the platform over the belt to the comb. Two more
// totes find room on that belt if the vehicle is late. The lift leaves for the next one at liftGone.
export const outPlaces=[combOut,-4.70,-5.55,liftZ],liftOpen=3.15,transferIn=4.78,liftGone=5.39
export const outWay=[[liftOpen,transferIn-liftOpen,.125,liftZ,combOut]]
export const swivel=z=>ease(z,16.53,17.64)
export function stationPose(sx,t,way=rounds[0].inbound){
 const z=along(way,t)
 const align=ease(t,23.14,23.79)-ease(t,29.38,29.9)
 const tilt=ease(t,23.77,24.8)-ease(t,28.6,29.38)
 const bed=p=>.65+.56*clamp((p-11.8)/4.21)
 const h0=bed(z-.349),h1=bed(z+.349)
 const incline=-Math.atan2(h1-h0,.698)
 const turned=swivel(z)
 return [sx+sourceX*align,(h0+h1)*.5+(pickY-1.21)*tilt+.036*Math.sin(Math.PI*turned),z+(pickZ-19.68)*tilt,pickAngle*tilt,Math.PI/2*(1-turned),incline]
}
// Keep both bottom edges riding the rollers when crossing a change in slope.
// The outbound belts reach working height before the telescopic conveyor begins.
export const rampLength=10.2,returnRamp=8.9
function dockRamp(x,z,d,length,from,to,half){
 const h=a=>mix(from,to,clamp(a/length))
 const left=h(d-half),right=h(d+half)
 return [x,(left+right)/2,z,0,0,Math.atan2(right-left,2*half)]
}
export function emptyLift(t){return 1.21+(4.85-1.21)*ease(t,31.15,33.74)}
// The return line runs beside the infeed: level at the comb, up to the height of the station and across to it.
const backBed=z=>.65+.56*clamp((z-12.24)/3.77)
export function backPose(sx,z){
 const h0=backBed(z-.349),h1=backBed(z+.349),turned=swivel(z)
 return [sx+backX,(h0+h1)*.5+.036*Math.sin(Math.PI*turned),z,0,Math.PI/2*(1-turned),-Math.atan2(h1-h0,.698)]
}
// The belt from the comb to the storage lift, d metres behind the comb.
export const storeBed=d=>belt+(storeBelt-belt)*clamp((d-.38)/.44)
// Way covered after s of T seconds, at an even speed first and then braking to a stop.
function coast(s,T,d,a){const v=a*(T-Math.sqrt(T*T-2*d/a));return s<T-v/a?v*Math.max(0,s):d-a*Math.max(0,T-s)**2/2}
const turnRound=Math.PI/2
export function totePose(o,t){
 const {x,sx,i,top,trip:r}=o,f=t+r.lead
 if(f<0){
  const w=f+turnTime*r.turns
  if(!r.taken){
   // Filled at the gate, along the line to the rear lift, and up. There it waits for the shuttle.
   const z=inlet(r.gate),q=t-r.filled,up=q-toRear(r.gate,o.aisle)
   if(q<feedOut)return [q<halt[1]?fillX:rackFeed-coast(feedOut-q,feedOut-halt[1],rackFeed-fillX,1.5),H,z]
   if(up<0)return [q<feedOut+(z-rackZ)/fast?rackFeed:x+up*speed,H,Math.max(rackZ,z-(q-feedOut)*fast)]
   if(w<turn(o.aisle,o.stored).take)return [x,mix(H,top,ease(up,...rising)),mix(rackZ,-57.09,clamp(up*fast/1.41))]
  }
  const [dx,z]=racked(o.aisle,o.stored,w);return [x+dx,top,z]
 }
 if(f<transferIn)return [x,mix(top,belt,ease(f,0,3.14)),along(outWay,f),0,turnRound*ease(f,.55,2.5)]
 const s=t+r.ahead
 if(s<r.there+setDown){const [a,b,yaw]=r.at(s),y=r.deck(s);return [a,s>=0&&s<r.there?y:Math.max(belt,y),b,0,yaw+turnRound]}
 if(t<outTime)return stationPose(sx,t,r.inbound)
 if(drained(o))return emptyPose(o,t)
 if(t<cornerTime)return [sx+along([sideways],t),1.21,inletZ]
 if(t<r.up)return backPose(sx,along(r.outbound,t))
 const h=r.second,u=t-60+h.ahead,ax=-53.2+5.6*o.goal
 if(u<h.turn+setDown){const [a,b,yaw]=h.at(u),y=h.deck(u);return [a,u>=h.turned&&u<h.turn?y:Math.max(belt,y),b,0,yaw-turnRound]}
 const g=t-r.shelved+storeLead,high=level(levels[mod(o.into,4)])
 if(g<0){const z=along(r.storing,t),h0=storeBed(combOut-z-.349),h1=storeBed(combOut-z+.349);return [ax+storeX,(h0+h1)/2,z,0,turnRound,Math.atan2(h1-h0,.698)]}
 if(t<r.shelved){const [dx,y,z,yaw]=lifted(g,high);return [ax+dx,y,z,0,yaw]}
 const [dx,z]=racked(o.goal,o.into,t-r.shelved);return [ax+dx,high,z]
}
// An empty tote: up from the station, along the high line, down the incline to the splitter and to its gate. There it
// waits until it stands below the gripper.
function emptyPose(o,t){
 const {sx,i,trip:r}=o
 if(t<returnTime)return [sx+1.19*ease(t,outTime,31.15),emptyLift(t),18.3+Math.min(1.38,(returnTime-t)*fast)]
 const d=(t-returnTime)*speed,w=sx+1.19-rackFeed
 if(d<w)return [sx+1.19-d,4.85,18.3]
 if((d-w)*fast/speed<23.3)return [rackFeed,4.85,18.3-(d-w)*fast/speed]
 if(t<splitAt(i)){const a=d-w-23.3*speed/fast;return dockRamp(rackFeed-a,-5,a-.61,returnRamp,4.85,H,.35)}
 return [along(r.feeding,t),H,Math.max(inlet(r.exit),-5-(t-splitAt(i))*fast)]
}
// The raised insert carries the light articles near the rim. On inclination
// they slide a short distance into the front stop before the hand arrives.
export const pickY=1.284,pickZ=20.346,pickAngle=.61,insert=.16,stockHeight=insert+.076
export const sourceX=.3805, cartonZ=20.86
// Place of article s in its tote at visit l, along and across the tote. The fingers push the neighbours aside,
// and what lay behind the taken article slides down into its place.
export function spot(l,s,t){
 const q=t-pickTime,c=columns[s],a=layout[l],z=l?1:ease(q,-1.79,-1.16)
 if(forward(s,l))return [mix(a.rest[c],a.held[c],ease(q,-.52,-.3)),mix(rowAt[0],frontStop,z)]
 return [(c-1.5)*pitch,mix(rowAt[1],frontStop-behind,z)+(perTote-1-s===l?behind*clamp((q-.29)/.37)**2:0)]
}
// Where the hands find the article of visit l, along the tote.
export const gripX=l=>layout[l].held[columns[l]]
const fallHeight=.5*9.81*(releaseTime-dropTime)**2
export function pickPose(sx,t,offset=0,from=0){
 const q=t-pickTime,extract=ease(q,0,.34),clear=ease(q,.3,.61)
 const align=ease(q,.36,.96),lower=ease(q,.5,dropTime-pickTime)
 const h=stockHeight+.181*extract,cs=Math.cos(pickAngle),sn=Math.sin(pickAngle)
 const y=mix(mix(pickY+h*cs-frontStop*sn,1.545,clear),.909+fallHeight,lower)
 const z=mix(pickZ+h*sn+frontStop*cs,cartonZ,clear)
 const fall=.5*9.81*Math.max(0,Math.min(t,releaseTime)-dropTime)**2
 return [sx+sourceX+mix(from,offset,align),y-fall,z,pickAngle*(1-clear)]
}
// Both hands clamp the article at its sides. The operator steps in front of the
// tote, because the far arm would not reach it from the waiting position.
export function grasp(t,offset,from=0){
 const q=t-pickTime,forward=ease(q,-1.1,-.14)-ease(q,.2,.96)
 // The feet stand halfway between the place in the tote and the one in the carton, the trunk sways from one to the other.
 const step=ease(q,-1.55,-.8)-ease(q,2.4,3.2),here=.75*from,there=.5*offset,stride=.19+(here+there)/2
 const shift=(here-there)*(.5-ease(q,.36,.96))*step
 const box=pickPose(0,Math.max(pickTime,Math.min(t,dropTime)),offset,from)
 return {
  x:.155+stride*step+shift,z:21.39-.041*forward,shift,stride,box,
  // The trunk stays inclined (within the ergonomic limit) until the release.
  lean:.045+.107*forward+.055*(ease(q,.6,1.02)-ease(q,1.25,2.1)),
  // Distance above the grip along the article, and clearance at each side. The hands close in above the
  // tote already, because there is just room for the fingers between two articles.
  hover:.075*(1-ease(q,-.9,-.5))+.095*(1-ease(q,-.52,-.06))+.16*ease(t,dropTime+.05,dropTime+.66),
  open:.0335*(1-ease(q,-.9,-.54))+.0015*(1-ease(q,-.14,-.02))+.002*ease(t,dropTime-.03,dropTime+.02)+.03*ease(t,dropTime+.26,dropTime+.61),
  feet:[ease(q,-1.18,-.78)-ease(q,2.38,2.8),ease(q,-1.58,-1.16)-ease(q,2.78,3.2)]
 }
}
export const cartLift=t=>.814+(H-.814)*ease(t,31,34.27)
export const cartonFeed=t=>-.28+1.094*ease(t,22,24.87)
export function armPose(cell,t,slot,layer=0){
 const turn=ease(t,.86,2.6)-ease(t,4.16,6),down=cartonBase+layer*layerRise
 const dx=2.15+(slot%2?.293:-.293),dz=slot<2?-.23:.23
 const a=mix(Math.PI,-Math.atan2(dz,dx),turn)
 const up=ease(t,0,.87)-ease(t,2.61,3.5)+ease(t,3.67,4.38)-ease(t,5.23,6)
 const dist=mix(2.15,Math.hypot(dx,dz),turn)-.52*ease(t,0,.85)*(1-ease(t,2,2.62))-.52*ease(t,3.85,4.42)*(1-ease(t,5.1,6))
 // The third layer is set down from the height of the infeed, the arm need not reach any higher.
 const y=mix(.815+1.32*up,down+Math.min(1.32,2.135-down)*up,turn)+.25*(ease(t,5.23,6)-ease(t,11.31,12))
 return [cell+dist*Math.cos(a),y,39.4-dist*Math.sin(a),0,0,0,a,dist]
}
export function palletPose(cell,t,loaded){
 const z=39.4-4.4*ramp(t,4.65,10),out=bound(cell)
 return [t>out?palletDoor().at(cells.indexOf(cell),loaded+out,loaded+t):cell+2.15+lineRun(cell,Math.max(0,t-10)),.36,z]
}
// The full pallet halts twice in the strapping machine, once for each strap.
export const strapX=56.6,strapAt=[.33,-.33],strapTime=2.6
const legs=cell=>{
 const base=cell+2.15,stops=strapAt.map(s=>strapX-s)
 return stops.map((x,n)=>x-(n?stops[n-1]:base))
}
export function lineRun(cell,t){
 let left=t,at=0
 for(const d of legs(cell)){
  const need=legTime(d)
  if(left<need+strapTime)return at+leg(left,d)
  left-=need+strapTime;at+=d
 }
 return at
}
// Age of the pallet, counted from its departure, when each strap has been sealed.
export const strapped=(cell,n)=>legs(cell).slice(0,n+1).reduce((s,d)=>s+legTime(d),n*strapTime)+1.5
// Twelve fillings release one transport pallet, twelve cartons need one. So every dock feeds one robot: the empty
// pallet is carried over the hall, and as many go out as come in.
export const liftIn=-72.32, liftOut=-65.45, bridgeZ=44.86, bridgeY=6.46
export const loadEpoch=k=>arrival(3+4*k,8*(begins[k]+layers)-1)+gripTime(3+4*k)+palletDelay(3+4*k)
export const deliveryAge=k=>loadEpoch(k)-supplyBase(k)
export const bridgeX=-63.55
// A pallet rolls onto its place under the gantry this long before its first filling is let go.
const seat=-22
export const leaveAt=seat-18.9
export const bridgeTurn=k=>seat+palletBeat+10.1+(bridgeZ-dockZ(k))/speed
export const lowerAt=k=>bridgeTurn(k)+(cells[k]+2.15-bridgeX)/speed+2.6
export const lowIn=.36
// age: seconds since the first filling from this pallet.
export function supplyPose(k,age,loaded){
 const z=dockZ(k),target=cells[k]+2.15
 const q=age-deliveryAge(k),u=age-seat,v=u-palletBeat
 if(u< -8.9)return [mix(inFront,liftIn,ramp(u,-18.9,-8.9)),lowIn,z]
 if(u< -4.9)return [liftIn,mix(lowIn,H,ease(u,-8.9,-4.9)),z]
 if(u<0)return [mix(liftIn,fillX-1.46,ramp(u,-4.9,-1.7)),H,z]
 if(v<0)return [fillX-1.46*(1-ramp(u,0,1.55)),H,z]
 if(v<1.55)return [fillX+1.46*ramp(v,0,1.55),H,z]
 if(v<4.1)return [mix(fillX+1.46,liftOut,ramp(v,1.55,4.1)),H,z]
 if(v<8.1)return [liftOut,mix(H,bridgeY,ease(v,4.1,8.1)),z]
 if(v<10.1)return [mix(liftOut,bridgeX,ramp(v,8.1,10.1)),bridgeY,z]
 if(age<bridgeTurn(k))return [bridgeX,bridgeY,z+(v-10.1)*speed]
 if(age<lowerAt(k)-2.6)return [bridgeX+(age-bridgeTurn(k))*speed,bridgeY,bridgeZ]
 if(age<lowerAt(k))return [target,bridgeY,mix(bridgeZ,42.05,ramp(age,lowerAt(k)-2.6,lowerAt(k)))]
 if(q<6-palletBeat)return [target,mix(bridgeY,.36,ease(q,-palletBeat,6-palletBeat)),42.05]
 if(q<11-palletBeat)return [target,.36,42.05-2.65*ease(q,6-palletBeat,11-palletBeat)]
 return palletPose(cells[k],q,loaded)
}
// Heights of the two lifts at dock k. They return as soon as the pallet has left them.
export function supplyLifts(k,time){
 const u=mod(time-supplyBase(k)-seat+20,palletBeat)-20
 return [mix(lowIn,H,ease(u,-8.9,-4.9)-ease(u,-.9,3.6)),mix(H,bridgeY,ease(u,4.1,8.1)-ease(u,11.1,15.1))]
}
// Where pallet m of dock k stands in its trailer until it leaves, null as long as that trailer is not there.
export function trailerPose(k,m,time){
 const a=time-supplyBase(k)-leaveAt,gone=Math.floor(a/palletBeat),j=m-gone-1,g=inbound(gone+3*k,a-gone*palletBeat)
 return j<g.count?[inFront-inPitch*j-g.shift-inDrive*g.d,lowIn,dockZ(k)]:null
}
// Three layers of four blocks, the upper ones are taken first. Article s lies in its block as it will in the tote.
export const palletSize=blocks*perTote
const dense=articleSize[0]+.0015
// Below the top layer the articles in the middle cannot be seen as long as the stack is complete.
export const enclosed=(j,s)=>j>3&&(j%2?columns[s]<3:columns[s]>0)&&(j%4<2?s>3:s<4)
export const blockAt=j=>[(j%2-.5)*.578,.169+articleSize[1]*(2.5-Math.floor(j/4))+.001*(2-Math.floor(j/4)),(.5-Math.floor(j%4/2))*.376]
export const packed=(j,s)=>{const [x,y,z]=blockAt(j);return [x+(columns[s]-1.5)*dense,y,z+rowAt[s<4?0:1]]}
// The head lifts a block clear of the stack, spreads its four columns on the way and waits above the line for the
// empty tote. It carries the articles from gripped until the release at zero, gently, because they hang on
// suction cups. Returned are the centre of the block and how far the columns are spread.
export const gripped=-8.5,overStack=.76
export function supplyHead(k,j,dt){
 const at=blockAt(j),up=ease(dt,gripped+.4,-6.6),across=ease(dt,-6.6,-4.2)
 return [mix(fillX+at[0],fillX,across),mix(H+mix(at[1],overStack,up),H+stockHeight,ease(dt,-1.35,-.15)),mix(dockZ(k)+at[2],inlet(k),across),mix(dense,pitch,ease(dt,-4.6,-3.6))]
}
export function decanter(k,time){
 const a=time-supplyBase(k),turn=Math.ceil((a-.001)/fillBeat),dt=a-fillBeat*turn
 const b=supplyHead(k,mod(turn,blocks),Math.max(dt,gripped))
 if(dt>=gripped)return b
 const s=dt+fillBeat,u=ease(s,1.35,3.75),down=ease(dt,gripped-1.3,gripped-.1)
 return [mix(fillX,b[0],u),mix(H+mix(stockHeight,overStack,ease(s,.15,1.35)),b[1],down),mix(inlet(k),b[2],u),mix(pitch,dense,ease(s,1.5,2.5))]
}
// Article s of filling f at dock k, from the trailer until it is let go into the tote.
export function incomingArticle(k,f,s,time){
 const dt=time-supplyBase(k)-fillBeat*f,j=mod(f,blocks)
 if(dt>=gripped){const [x,y,z,w]=supplyHead(k,j,dt);return [x+(columns[s]-1.5)*w,y,z+rowAt[s<4?0:1]]}
 const age=dt+fillBeat*j,p=age<leaveAt&&trailerPose(k,Math.floor(f/blocks),time)||supplyPose(k,age),at=packed(j,s)
 return [p[0]+at[0],p[1]+at[1],p[2]+at[2]]
}
// So many fillings and pallets of a dock have objects of their own: from the arrival of the trailer until the last
// of the articles has left, about an hour and a half later. A longer circuit of the totes needs more of them.
export const lots=5*assortment,stacks=stock+2
// The m-th of the wooden pallets that circulate between dock k and its robot.
export const pallets=6
export function palletCarrier(cell,elapsed,m){
 const k=cells.indexOf(cell),now=elapsed-phase(3+k*4)+gripTime(3+k*4)
 const age=mod(now-supplyBase(k)-leaveAt-palletBeat*m,pallets*palletBeat)+leaveAt,loaded=now-age+deliveryAge(k)
 if(age<deliveryAge(k))return supplyPose(k,age)
 return now<palletDoor().end(k,loaded+bound(cell))?supplyPose(k,age,loaded):null
}
// Lift control uses both reservations. After a missed slot the platform
// waits for the next load at its entry height.
export function packingHeights(p,k){
 const j=Math.floor(p/4),q=mod(p,4),{input,output}=plans[k]
 // Cartons for the wall never come here. Their places in the timetable stay empty, and the lifts wait.
 const come=(e,j)=>e&&!crossed(e.i,Math.floor(j/3))?e:null,away=output[mod(j-5,24)]
 const load=come(input[mod(j,24)],j),preceding=come(input[mod(j-1,24)],j-1)
 const down=(load?ramp(q,1,3)-ramp(q,3.79,4.64,.18):0)+(preceding?1-ramp(q+4,3.79,4.64,.18):0)
 const up=away&&come(away,j-5-away.delay/4)?ramp(q,0,1.86)-ramp(q,2.31,3.21,.18):0
 return [mix(H,.867,down),mix(.867,H,up)]
}
function accumulated(p,{a,b,c,d,delay}){
 if(p<a)return 28.53+2.47*ramp(p,3,a,.09)
 if(p<b)return 31+1.6*ramp(p,b-1.5,b,.14)
 if(p<c)return 32.6+1.6*ramp(p,c-1.5,c,.14)
 if(p<d)return 34.2+1.8*ramp(p,d-1.5,d,.14)
 return 36+10.45*ramp(p,10.6+delay,20+delay,.034)
}
export function cartonPose(o,age){
 const {i,sx,cell,pack,door,ticket}=o
 const t=age-o.lag
 if(t<31)return [sx+sourceX-(1.93+sourceX)*ease(t,29,31),cartonFeed(age+o.part*12),cartonZ]
 if(t<cartTime)return [liftX(i),cartLift(t),24.2-Math.min(3.34,(cartTime-t)*1.6)]
 const d=(t-cartTime)*speed,w=liftX(i)+46
 if(d<w)return [liftX(i)-d,H,24.2]
 if(d<w+2.8)return [-46,H,24.2+d-w]
 const p=age-o.packAt
 if(p<0)return [pack+p*speed,H,27]
 if(p<3)return [pack,mix(H,.867,ramp(p,1,3)),27+1.53*clamp(p)]
 const u=p-ticket.delay
 if(u<20)return [pack,.867,accumulated(p,ticket)]
 if(u<22.8)return [pack,mix(.867,H,ramp(u,20,21.86)),46.45+1.35*clamp((u-21.86)/.94)]
 const s=age-o.sortAt
 if(s<0)return [pack+(u-22.8)*speed,H,47.8]
 if(o.pallet){
  if(s<9.5)return [cell-2.15,mix(H,.815,ease(s,1.15,3.22)),47.8-1.56*clamp(s/1.15)-6.84*ramp(s,3.22,9.5)]
  const q=s-9.5
  if(q<3.5)return armPose(cell,q,o.slot,o.layer)
  const a=palletPose(cell,age-o.loadedAt,o.at+o.loadedAt)
  return [a[0]+(o.slot%2?.293:-.293),cartonBase+o.layer*layerRise,a[2]+(o.slot<2?-.23:.23)]
 }
 if(o.chute>=0)return [chuteX,H,Math.max(chuteZ[o.chute],47.8-s*speed)]
 const a=s*speed-(47.8-door)
 if(a<0)return [62,H,47.8-s*speed]
 // Along the incline and the booms up to the loader. Cartons wait behind one another.
 const bay=boxDoor(door,o.at+o.sortAt+(47.8-door)/speed),q=bay.rel(o.at+age),c=bay.index.get(boxKey(o.i,o.last)),e=bay.events[c]
 const x=bay.at(c,e.s+(mod(q-e.s+boxPeriod/2,boxPeriod)-boxPeriod/2))
 const on=dockRamp(x,door,x-62.86,rampLength,H,.94,.274);on[1]-=sag(x,bay.tip(q));return on
}
// Every boom runs a little below the one it slides out of.
export const sag=(x,tip)=>.028*clamp((x-76.72)/Math.max(1,tip-76.72))
// Offset in the carrier's local vertical, including pitched and banked sections.
export function above(p,dy,dx=0,dz=0){
 const [x,y,z,rx=0,ry=0,rz=0]=p
 const a=dx*Math.cos(rz)-dy*Math.sin(rz),b=dy*Math.cos(rz)+dx*Math.sin(rz),c=b*Math.sin(rx)+dz*Math.cos(rx)
 return [x+a*Math.cos(ry)+c*Math.sin(ry),y+b*Math.cos(rx)-dz*Math.sin(rx),z+c*Math.cos(ry)-a*Math.sin(ry),rx,ry,rz]
}
// The visit of the same tote before this one.
export const previousJob=o=>o.before??=order(...lastVisit(o.i,o.n))
// Article s of the tote that serves o, as long as nobody has taken it: in this tote, at an earlier visit, or on
// its way there.
export function lyingPose(o,s,t){
 if(t<o.trip.from){
  if(!o.picked)return incomingArticle(o.dock,o.fill,s,o.at+t)
  const before=previousJob(o);return lyingPose(before,s,t+o.at-before.at)
 }
 const [x,z]=spot(o.picked,s,t)
 return above(totePose(o,t),stockHeight,x,z)
}
export function articlePose(o,t){
 if(t<pickTime)return lyingPose(o,o.picked,t)
 if(t<releaseTime)return pickPose(o.sx,t,o.offset,gripX(o.picked))
 return above(cartonPose(o,t),.095,o.offset)
}

// A scheduled unit owns both carriers during the pick. Its article is never
// replaced: coordinates are evaluated on the owner or on the gripper.
export function milestone(o,t){
 const r=o.trip,f=t+r.lead,s=t+r.ahead
 if(!o.picked&&t<r.from+gripped)return t+o.at<o.receipt+leaveAt+14?'LKW entladen · WE 0'+(7+o.dock):'Auf der Eingangspalette'
 if(!o.picked&&t<r.from)return 'Umpacken in B-'+o.unit
 if(t<r.from){const before=previousJob(o);return 'Angebrochener Behälter · '+returnPhase(before,t+o.at-before.at)}
 if(!o.picked&&t<r.filled+toRear(r.gate,o.aisle))return 'Identifikation und Zuführung'
 if(!o.picked&&f+turnTime*r.turns<turn(o.aisle,o.stored).got)return 'Einlagerheber'
 if(t<o.put)return 'Shuttle · Einlagern'
 if(t<o.fetch)return 'Im Bestand · Gasse '+(o.aisle+1)+' · Fach '+Math.abs(o.bin)
 if(f<0)return 'Shuttle · Auslagern'
 if(f<transferIn)return 'Auslagerheber'
 if(f<transferIn+1e-6)return 'Wartet auf FastBot '+(201+o.bot)
 if(s<0)return 'FastBot '+(201+o.bot)+' · Aufnehmen'
 if(s<r.there)return 'FastBot '+(201+o.bot)
 if(s<r.there+setDown)return 'FastBot '+(201+o.bot)+' · Absetzen'
 if(t<enterTime)return 'Wartet vor APS '+(o.i+1)
 if(t<pickTime)return 'Bereitstellung an APS '+(o.i+1)
 if(t<dropTime)return 'Entnahme · Artikel '+(o.part+1)+' von '+o.count+' · aus Gasse '+(o.aisle+1)
 if(t<releaseTime)return 'Abwurf in den Versandkarton'
 if(t<releaseTime+o.lag)return 'Sammelauftrag · '+filled(o,t)+' von '+o.count+' eingelegt'
 if(t<o.packAt)return 'Auftragskarton · Fördertechnik'
 if(t<o.packAt+22.8+o.ticket.delay)return 'Pack '+(1+o.i%lines)+' · '+packState(o,t-o.packAt)
 if(t<o.sortAt)return 'Versandsortierung'
 if(o.pallet&&t<o.loadedAt+10)return 'Palettierung · Lage '+(o.layer+1)+' · Platz '+(o.slot+1)+'/4'
 if(o.pallet&&t<o.loadedAt+10+strapped(o.cell,1)+1.1)return 'Umreifung · zwei Bänder'
 if(o.chute>=0)return 'Tourenrutsche '+(o.chute+1)+' · WA 08'
 if(o.south)return 'Stich zum Quergurtsorter'
 return 'Verladung · WA '+(o.door===25?'09':o.door===35?'10':'11')
}



