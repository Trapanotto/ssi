import {BoxDoor,PalletDoor,leg,legTime,boxPeriod,pause,early,inFront} from './loading.js'
// One continuous, clocked flow. All offsets are seconds relative to the
// front lift accepting the load. Distances and elevations are in metres.
// Twelve shuttle aisles, each with its lifts and one pick station. Every third of
// them shares a receiving dock, every fourth a packing line; the last packing line
// feeds the palletising robots.
export const lanes=12, lines=4
export const H=3.625, speed=1.4, packs=[-16,-9,-2,5], cells=[30,39,48]
export const mod=(n,m)=>((n%m)+m)%m
export const clamp=t=>Math.min(1,Math.max(t,0))
export const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
// A trapezoidal velocity profile for travel on the shuttle rails.
function ramp(t,a,b,h=.125){
 const s=clamp((t-a)/(b-a))
 return (s<h?s*s/(2*h):s>1-h?1-h-(1-s)**2/(2*h):s-h*.5)/(1-h)
}
export const level=l=>.56+l*.65
export const levels=[4,6,8,10]
export const bayAt=(i,n=0)=>-21-(i%3)*2-4*mod(Math.floor(n/4),2)
export const dwellCycle=48
// With this offset every merge receives one load per second.
export const phase=i=>3*i
export const arrival=(i,n)=>n*12-phase(i)
export const lineTime=(t,i)=>mod(t+phase(i),12)
export const rearTime=i=>-36-dwellCycle-(8.4+i*5.6)/speed
// Reusable totes on a closed circuit. The 12 departures share one return
// conveyor. At the splitter a tote enters one of three feed lanes, three seconds apart.
// Map the return slot to the outbound slot without changing the carrier ID.
// A multiple of eight: every rendering slot always holds the same place on its pallet.
export const poolSize=64
export const dockZ=i=>-35+10*mod(i,3)
export const inlet=i=>dockZ(i)+1.64
export const splitX=-74.2, fillX=-69.4, rackFeed=-61.6
export const fillAt=i=>rearTime(i)-(58.5+inlet(i))/3.15-(rackFeed-fillX)/speed-.24
export const startAt=i=>fillAt(i)-118
const returning=(i,j)=>phase(j)+4*j-phase(i)+4*i+3
const successor=Array.from({length:lanes},(_,i)=>Array.from({length:lanes},(_,j)=>j).find(j=>returning(i,j)%12===0))
export const nextLane=i=>successor[i]
export const nextCycle=(i,n)=>n+15+returning(i,nextLane(i))/12
export const nextJob=o=>order(nextLane(o.i),nextCycle(o.i,o.n))
export const emptyEnd=i=>arrival(nextLane(i),nextCycle(i,0))+phase(i)+fillAt(nextLane(i))
export const splitAt=i=>returnTime+(20.79+5.6*i)/speed+23.3/3.15+(rackFeed-splitX)/speed
const identities=[]
let totalBins=0
for(let first=0;first<lanes;first++)if(!identities[first]){
 let j=first,d=0
 const ring=[]
 do{
   const member={base:totalBins,d}
   identities[j]=member;ring.push(member)
   d=nextCycle(j,d);j=nextLane(j)
 }while(j!==first)
 for(const member of ring)member.period=d
 totalBins+=d
}
export const toteCount=totalBins
export function toteID(i,n){
 const {base,d,period}=identities[i]
 return base+mod(n-d,period)
}
export function supplyBase(k){return mod(fillAt(k)-phase(k),3)+33*k}
export const palletStart=(i,n)=>supplyBase(i%3)+96*Math.floor((arrival(i,n)+fillAt(i)-supplyBase(i%3)+.01)/96)
export const binEntry=o=>o.at+fillAt(o.i)
export function returnPhase(o,q){
 if(q<31.15)return 'Leeren Behälter ausschleusen'
 if(q<returnTime)return 'Rücklaufheber'
 if(q<splitAt(o.i)-9)return 'Leergut auf der Hochbahn'
 if(q<splitAt(o.i))return 'Leerbehälter prüfen'
 if(q<emptyEnd(o.i)-1.2)return 'Verteilen zum Wareneingang'
 if(q<emptyEnd(o.i))return 'Wiederbefüllen'
 return 'Wiederbefüllt · zurück zu Flexi'
}
// Lines 1 and 2 have a parcel door each. Line 3 sends the cartons of one pattern here and those of the next one
// there, so both lorries leave full. Line 4 builds pallets.
const discharge=(i,n)=>i%lines===3?35:(i%lines===2?Math.floor(n/8)+Math.floor(i/lines)+1:i)%2?45:25
// Small consignments of the third packing line leave the sorter over four chutes.
export const chuteZ=[23.2,21.6,20,18.4],chuteX=62
export const chuteOf=(i,n,slot)=>i%lines===2&&slot%4===0?mod(Math.floor(i/lines)+slot/4+Math.floor(n/8),4):-1
export const putTime=-15.5-dwellCycle
export const fetchTime=-9
export const pickTime=26
export const dropTime=27.09,releaseTime=27.265
export const returnTime=34.5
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
// While the trailer at one parcel door is exchanged, the sorter sends its cartons to the other.
const sorted=(i,n)=>{const {part,count,lag}=lineItem(i,n);return arrival(i,n)+sortTime(i)+lag+packingTicket(i,n-part+count-1).delay}
const opened={25:240+boxPeriod/2+pause,45:240+pause}
function doorOf(i,n){
 const door=discharge(i,n);if(door===35)return door
 return mod(sorted(i,n)+(47.8-door+24)/speed-opened[door],boxPeriod)>=boxPeriod-pause?70-door:door
}
const bays={}
export function boxDoor(z){
 if(bays[z])return bays[z]
 const list=[]
 for(let i=0;i<lanes;i++)if(i%lines!==3)for(let n=0;n<boxPeriod/12;n++){
  const item=lineItem(i,n)
  if(item.terminal&&chuteOf(i,n,item.slot)<0&&doorOf(i,n)===z)list.push({key:i*1000+n,s:mod(sorted(i,n)+(47.8-z)/speed-opened[z]+early,boxPeriod)-early})
 }
 return bays[z]=new BoxDoor(z,opened[z],list,speed,62)
}
const boxKey=(i,n)=>i*1000+mod(n,boxPeriod/12)
let bay35
// Departure of a pallet from the second strap, counted from the moment it is complete.
const bound=cell=>10+release(cell)+legs(cell).reduce((s,d)=>s+legTime(d),0)+2*strapTime
export function palletDoor(){
 return bay35??=new PalletDoor(strapX-strapAt[1],cells.map((c,k)=>loadEpoch(k)+bound(c)),420)
}
export function order(i,n){
 const item=lineItem(i,n),{part,count,lag}=item,first=n-part,last=first+count-1
 const cell=cells[Math.floor(i/lines)],pallet=i%lines===3,ticket=packingTicket(i,last)
 const shift=lag+ticket.delay,sortAt=sortTime(i)+shift,gripAt=sortAt+9.5
 const loadedAt=pallet?gripTime(i)+(7-mod(n,8))*12+palletDelay(i):0
 const chute=chuteOf(i,n,item.slot)
 const door=doorOf(i,first+count-1)
 // A pallet ends at its place in the trailer, a carton in the hands of the loader.
 const end=pallet?palletDoor().end(Math.floor(i/lines),arrival(i,n)+loadedAt+bound(cell))-arrival(i,n):chute>=0?sortAt+(47.8-chuteZ[chute])/speed:sortAt+(47.8-door)/speed+boxDoor(door).stay(boxKey(i,first+count-1))
 return {...item,i,n,first,last,id:manifestId(i,n),unit:String(1001+toteID(i,n)),receipt:palletStart(i,n),
  unitIndex:Math.round((arrival(i,n)+fillAt(i)-palletStart(i,n))/3),article:4820+mod(i*7+n,28),ticket,
  start:palletStart(i,n)-22-arrival(i,n),at:arrival(i,n),end,cartStart:22-part*12,packAt:packTime(i)+lag,sortAt,gripAt,loadedAt,
  x:-53.2+i*5.6,sx:-42+i*5.6,bin:bayAt(i,n),level:levels[mod(n,4)],top:level(levels[mod(n,4)]),cell,pack:packs[i%lines],door,chute,pallet,bot:i*3+mod(-n,3)}
}
// Find a reservation by its output time. A robot stays parked for empty windows.
export function cellTask(i,elapsed){
 const origin=mod(elapsed,96)
 let latest=-Infinity,slot,until=Infinity
 for(let n=0;n<8;n++){
  const ticket=packingTicket(i,n)
  if(!ticket)continue
  const age=mod(origin-12*n-ticket.delay,96)
  until=Math.min(until,96-age)
  if(-age>latest){latest=-age;slot=lineItem(i,n).slot}
 }
 return {age:-latest,slot,until}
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
export function rail(q,bay){
 return -8.72-46.43*ramp(q,-48,-31.8)+(bay+55.15)*ramp(q,-28,-17)+(-8.72-bay)*ramp(q,-7.5,-1.4)
}
// Each shuttle deposits the new lot first, then collects the previous lot
// from the other slot. No object is recreated at retrieval time.
export function activeRail(i,elapsed,k){
 const q=mod(elapsed-12*k,48)-48
 const n=Math.round((elapsed-q)/12)
 const from=bayAt(i,n+4),to=bayAt(i,n)
 return mix(rail(q,from),rail(q,to),ramp(q,-13.94,-10.55))
}
export function forkX(q){return 1.394*(ease(q,-17,-15.5)-ease(q,-15.5,-14)+ease(q,-10.5,-9)-ease(q,-9,-7.5))}
// The comb is supported from the conveyor end. The load deck passes below
// the fingers first, then lifts between them. All elevations refer to the
// contact surface, not the centre of the tote.
export const transferIn=4.78, transferOut=16.87, belt=.65
export function deckHeight(f){
 const high=ease(f,transferIn,5.24)-ease(f,16.2,transferOut)
 // Retract the lift only once the rear of the deck has cleared the tines.
 const under=1-ease(f,4.28,4.78)+ease(f,16.87,17.27)
 return .615+.105*high-.083*(ease(f,6.29,7.03)-ease(f,14.33,15.12))-.065*under
}
// Arc-length paths. Heading is the tangent, in radians from positive Z.
// Both U bends are below the overhanging belts on the far side of the comb.
export const turnR=1.020, recess=1.22
function crossing(d,r,z,x0,z0,angle=0,sign=1){
 const first=(z-z0)*sign-r, quadrant=r*Math.PI/2
 let a=0,b=0,theta=0
 if(d<first)b=d
 else if(d<first+quadrant){
   theta=(d-first)/r
   a=r*(1-Math.cos(theta));b=first+r*Math.sin(theta)
 }else if(d<first+quadrant+11.2-2*r){
   a=r+d-first-quadrant;b=first+r;theta=Math.PI/2
 }else{
   const m=d-first-quadrant-11.2+2*r
   theta=Math.max(0,Math.PI/2-m/r)
   a=11.2-r*(1-Math.cos(theta));b=first+2*r-r*Math.sin(theta)+Math.max(0,m-quadrant)
 }
 return [x0+sign*a,z0+sign*b,angle+theta]
}
export function drive(f,x=0){
 const r=1.561,H=Math.PI,travel=26.14+(H-4)*r
 if(f>=4.78&&f<=16.87){
   const d=travel*ramp(f,5.24,16.2,.112)
   return crossing(d,r,2,x,-3.52)
 }
 const q=f<4.78?f+36:f
 const end=40.78,from=16.87,diam=2*turnR
 const accel=.64,vel=1.091,lead=recess/vel+accel/2,bend=turnR*H/vel
 const start=from+lead+bend,until=end-lead-bend
 const straight=t=>t<accel?vel*.5*t*t/accel:vel*(t-accel/2)
 if(q<from+lead)return [x+11.2,11.42+straight(q-from),0]
 if(q<start){
   const a=(q-from-lead)*vel/turnR
   return [x+11.2+turnR*(1-Math.cos(a)),11.42+recess+turnR*Math.sin(a),a]
 }
 if(q<until){
   const u=(q-start)/(until-start),total=travel+2*recess
   const d=vel*(q-start)+(total-vel*(until-start))*(u-Math.sin(2*H*u)/(2*H)+0.35*Math.sin(H*u)**2)
   return crossing(d,r,7.832,x+11.2+diam,11.42+recess,H,-1)
 }
 if(q<end-lead){
   const a=(q-until)*vel/turnR
   return [x+turnR*(1+Math.cos(a)),-3.52-recess-turnR*Math.sin(a),H+a]
 }
 return [x,-3.52-straight(end-q),2*H]
}
export function traffic(f,g,x){
 const [a,b,yaw]=drive(f,x)
 g.position.set(a,0,b)
 g.rotation.y=yaw
}
export function stationPose(sx,t){
 const z=11.42+(19.68-11.42)*ramp(t,transferOut,23.14)
 const align=ease(t,23.14,23.79)-ease(t,29.38,29.9)
 const tilt=ease(t,23.77,24.8)-ease(t,28.6,29.38)
 const bed=p=>.65+.56*clamp((p-11.8)/4.21)
 const h0=bed(z-.349),h1=bed(z+.349)
 const incline=-Math.atan2(h1-h0,.698)
 const swivel=ease(z,16.53,17.64)
 return [sx+sourceX*align,(h0+h1)*.5+(pickY-1.21)*tilt+.036*Math.sin(Math.PI*swivel),z+(pickZ-19.68)*tilt,pickAngle*tilt,Math.PI/2*(1-swivel),incline]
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
// Keep the junctions clear, easing back to the clocked speed at the filling point.
const feed=u=>u-.42*u*u*(1-u)
export function totePose(o,t){
 const {x,sx,i,top,bin}=o
 const u=t+dwellCycle
 if(u< -36){
  const z=inlet(i),d=t-fillAt(i)-.24
  if(d<(rackFeed-fillX)/speed)return [mix(fillX,rackFeed,feed(clamp(d*speed/(rackFeed-fillX)))),H,z]
  const b=(d-(rackFeed-fillX)/speed)*3.15
  if(b<z+58.5)return [-61.6,H,z-b]
  return [x+(u+36)*speed,H,-58.5]
 }
 if(u< -30)return [x,mix(H,top,ease(u,-34.75,-30.25)),mix(-58.5,-57.09,clamp((u+36)*3.15/1.41))]
 if(u< -28)return [x,top,mix(-57.09,-55.15,ease(u,-30,-28))]
 if(t< -1.4)return [x+1.394*(ease(u,-17,-15.5)-ease(t,-9,-7.5)),top,t< -9?rail(Math.min(u,-15.5),bin):rail(t,bin)]
 if(t<0)return [x,top,mix(-8.72,-7.08,ease(t,-1.4,0))]
 if(t<transferIn)return [x,mix(top,belt,ease(t,0,3.14)),mix(-7.08,-3.52,ramp(t,3.15,transferIn)),0,Math.PI/2*ease(t,.55,2.5)]
 if(t<transferOut){
   const [a,b,yaw]=drive(t,x)
   return [a,t>=5.24&&t<16.2?deckHeight(t):Math.max(belt,deckHeight(t)),b,0,yaw+Math.PI/2]
 }
 if(t<29.9)return stationPose(sx,t)
 if(t<returnTime)return [sx+1.19*ease(t,29.9,31.15),emptyLift(t),18.3+Math.min(1.38,(returnTime-t)*3.15)]
 const d=(t-returnTime)*speed,w=sx+1.19+61.6
 if(d<w)return [sx+1.19-d,4.85,18.3]
 if((d-w)*3.15/speed<23.3)return [-61.6,4.85,18.3-(d-w)*3.15/speed]
 const a=d-w-23.3*speed/3.15
 if(t<splitAt(i))return dockRamp(rackFeed-a,-5,a-.61,returnRamp,4.85,H,.35)
 const dest=inlet(nextLane(i)),b=(t-splitAt(i))*3.15
 if(b< -5-dest)return [splitX,H,-5-b]
 return [mix(splitX,fillX,1-feed(1-clamp((b+5+dest)*speed/(3.15*(fillX-splitX))))),H,dest]
}
// The raised insert carries the light article near the rim. On inclination
// it slides a short distance into the front stop before the hand arrives.
export const pickY=1.284,pickZ=20.346,pickAngle=.61,insert=.16,stockHeight=insert+.076
export const sourceX=.3805, cartonZ=20.86
const travel=.112
const fallHeight=.5*9.81*(releaseTime-dropTime)**2
export function pickPose(sx,t,offset=0){
 const extract=ease(t,26,26.34),clear=ease(t,26.3,26.61)
 const align=ease(t,26.39,26.96),lower=ease(t,26.5,dropTime)
 const h=stockHeight+.181*extract,cs=Math.cos(pickAngle),sn=Math.sin(pickAngle)
 const y=mix(mix(pickY+h*cs-travel*sn,1.545,clear),.909+fallHeight,lower)
 const z=mix(pickZ+h*sn+travel*cs,cartonZ,clear)
 const fall=.5*9.81*Math.max(0,Math.min(t,releaseTime)-dropTime)**2
 return [sx+sourceX+offset*align,y-fall,z,pickAngle*(1-clear)]
}
// Both hands clamp the article at its sides. The operator steps in front of the
// tote, because the far arm would not reach it from the waiting position.
export function grasp(t,offset){
 const forward=ease(t,24.9,25.86)-ease(t,26.2,26.96)
 const step=ease(t,24.45,25.2)-ease(t,28.4,29.2)
 const shift=offset*(ease(t,26.39,26.96)-ease(t,28.4,29.2))
 const box=pickPose(0,Math.max(26,Math.min(t,dropTime)),offset)
 return {
  x:.155+.19*step+.8*shift,z:21.39-.041*forward,shift,box,
  // The trunk stays inclined (within the ergonomic limit) until the release.
  lean:.045+.107*forward+.055*(ease(t,26.6,27.02)-ease(t,27.25,28.1)),
  // Distance above the grip along the article, and clearance at each side.
  hover:.17*(1-ease(t,25.45,25.95))+.16*ease(t,dropTime+.05,27.75),
  open:.035*(1-ease(t,25.78,25.98))+.002*ease(t,dropTime-.03,dropTime+.02)+.03*ease(t,27.35,27.7),
  feet:[ease(t,24.82,25.22)-ease(t,28.38,28.8),ease(t,24.42,24.84)-ease(t,28.78,29.2)]
 }
}
export const cartLift=t=>.814+(H-.814)*ease(t,31,34.27)
export const cartonFeed=t=>-.28+1.094*ease(t,22,24.87)
export function armPose(cell,t,slot){
 const turn=ease(t,.86,2.6)-ease(t,4.16,6)
 const dx=2.15+(slot%2?.293:-.293),dz=slot<2?-.23:.23
 const a=mix(Math.PI,-Math.atan2(dz,dx),turn)
 const up=ease(t,0,.87)-ease(t,2.61,3.5)+ease(t,3.67,4.38)-ease(t,5.23,6)
 const dist=mix(2.15,Math.hypot(dx,dz),turn)-.52*ease(t,0,.85)*(1-ease(t,2,2.62))-.52*ease(t,3.85,4.42)*(1-ease(t,5.1,6))
 const y=mix(.815,.529,turn)+1.32*up+.25*(ease(t,5.23,6)-ease(t,11.31,12))
 return [cell+dist*Math.cos(a),y,39.4-dist*Math.sin(a),0,0,0,a,dist]
}
export function palletPose(cell,t,loaded){
 const z=39.4-4.4*ramp(t,4.65,10),out=bound(cell)
 return [t>out?palletDoor().at(cells.indexOf(cell),loaded+out,loaded+t):cell+2.15+lineRun(cell,Math.max(0,t-10)),.36,z]
}
// The full pallet halts twice in the strapping machine, once for each strap.
export const strapX=56.6,strapAt=[.33,-.33],strapTime=2.6
// A pallet waits at its cell until the strapping machine has finished the one before.
const release=cell=>[0,2,8][cells.indexOf(cell)]
const legs=cell=>{
 const base=cell+2.15,stops=strapAt.map(s=>strapX-s)
 return stops.map((x,n)=>x-(n?stops[n-1]:base))
}
export function lineRun(cell,t){
 let left=t-release(cell),at=0
 for(const d of legs(cell)){
  const need=legTime(d)
  if(left<need+strapTime)return at+leg(left,d)
  left-=need+strapTime;at+=d
 }
 return at
}
// Age of the pallet, counted from its departure, when each strap has been sealed.
export const strapped=(cell,n)=>legs(cell).slice(0,n+1).reduce((s,d)=>s+legTime(d),release(cell)+n*strapTime)+1.5
// The receipt of 32 sales units releases one transport pallet. After
// decanting it is carried over the hall to one of the three palletisers.
export const liftIn=-72.32, liftOut=-65.45, bridgeZ=44.86, bridgeY=6.46
export const loadEpoch=k=>arrival(3+4*k,7)+gripTime(3+4*k)+palletDelay(3+4*k)+192
export const deliveryAge=k=>loadEpoch(k)-supplyBase(k)
export const bridgeX=-63.55
export const bridgeTurn=k=>103+(bridgeZ-dockZ(k))/speed
export const lowerAt=k=>bridgeTurn(k)+(cells[k]+2.15-bridgeX)/speed+2.6
export const lowIn=.36
export function supplyPose(k,age,loaded){
 const z=dockZ(k),target=cells[k]+2.15
 const q=age-deliveryAge(k)
 if(age< -12)return [mix(inFront,liftIn,ramp(age,-22,-12)),lowIn,z]
 if(age< -8)return [liftIn,mix(lowIn,H,ease(age,-12,-8)),z]
 if(age< -3.1)return [mix(liftIn,fillX-1.46,ramp(age,-8,-4.8)),H,z]
 if(age<92.9)return [fillX-1.46*(1-ramp(age,-3.1,-1.55)),H,z]
 if(age<94.45)return [fillX+1.46*ramp(age,92.9,94.45),H,z]
 if(age<97)return [mix(fillX+1.46,liftOut,ramp(age,94.45,97)),H,z]
 if(age<101)return [liftOut,mix(H,bridgeY,ease(age,97,101)),z]
 if(age<103)return [mix(liftOut,bridgeX,ramp(age,101,103)),bridgeY,z]
 if(age<bridgeTurn(k))return [bridgeX,bridgeY,z+(age-103)*speed]
 if(age<lowerAt(k)-2.6)return [bridgeX+(age-bridgeTurn(k))*speed,bridgeY,bridgeZ]
 if(age<lowerAt(k))return [target,bridgeY,mix(bridgeZ,42.05,ramp(age,lowerAt(k)-2.6,lowerAt(k)))]
 if(q< -90)return [target,mix(bridgeY,.36,ease(q,-96,-90)),42.05]
 if(q< -85)return [target,.36,42.05-2.65*ease(q,-90,-85)]
 return palletPose(cells[k],q,loaded)
}
// 24 articles in the lower layer, 8 on top. The upper ones are taken first.
export const palletSize=32
export const packed=n=>{const j=n+16;return [(j%6-2.5)*.176,.169+.076+(j<24?.158:0),(Math.floor(j%24/6)-1.5)*.215]}
// The head travels gently in both directions, because the carton hangs on suction
// cups. It holds the article from gripped until the release at zero.
export const gripped=-1.5
export function supplyHead(k,index,dt){
 const at=packed(index),source=[fillX+at[0],H+at[1],dockZ(k)+at[2]]
 const dx=ease(dt,-1.27,-.27),h=mix(source[1],H+.548,ease(dt,gripped,-1.05))
 return [mix(source[0],fillX,dx),mix(h,H+stockHeight,ease(dt,-.45,0)),mix(source[2],inlet(k),dx)]
}
export function decanter(k,time){
 const a=time-supplyBase(k),turn=Math.ceil((a-.001)/3),index=mod(turn,palletSize)
 const dt=a-3*turn
 if(dt>=gripped)return supplyHead(k,index,dt)
 const b=supplyHead(k,index,gripped)
 const u=ease(dt,-2.74,-1.76)
 return [mix(fillX,b[0],u),mix(mix(H+stockHeight,H+.548,ease(dt,-2.95,-2.5)),b[1],ease(dt,-1.95,gripped)),mix(inlet(k),b[2],u)]
}
export function incomingArticle(o,t){
 const dt=t-fillAt(o.i),k=o.i%3
 if(dt>=gripped)return supplyHead(k,o.unitIndex,dt)
 const p=supplyPose(k,o.at+t-o.receipt),at=packed(o.unitIndex)
 return [p[0]+at[0],p[1]+at[1],p[2]+at[2]]
}
export function palletCarrier(cell,elapsed,m){
 const k=cells.indexOf(cell),t=elapsed-phase(3+k*4)+gripTime(3+k*4)
 const age=mod(t-supplyBase(k)+22-96*(m-2),576)-22
 const now=elapsed-phase(3+k*4)+gripTime(3+k*4),loaded=now-age+deliveryAge(k)
 if(age<deliveryAge(k))return supplyPose(k,age)
 return now<palletDoor().end(k,loaded+bound(cell))?supplyPose(k,age,loaded):null
}
// Lift control uses both reservations. After a missed slot the platform
// waits for the next load at its entry height.
export function packingHeights(p,k){
 const j=Math.floor(p/4),q=mod(p,4),{input,output}=plans[k]
 const load=input[mod(j,24)],preceding=input[mod(j-1,24)]
 const down=(load?ramp(q,1,3)-ramp(q,3.79,4.64,.18):0)+(preceding?1-ramp(q+4,3.79,4.64,.18):0)
 const up=output[mod(j-5,24)]?ramp(q,0,1.86)-ramp(q,2.31,3.21,.18):0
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
  if(q<3.5)return armPose(cell,q,o.slot)
  const a=palletPose(cell,age-o.loadedAt,o.at+o.loadedAt)
  return [a[0]+(o.slot%2?.293:-.293),.529,a[2]+(o.slot<2?-.23:.23)]
 }
 if(o.chute>=0)return [chuteX,H,Math.max(chuteZ[o.chute],47.8-s*speed)]
 const a=s*speed-(47.8-door)
 if(a<0)return [62,H,47.8-s*speed]
 // Along the incline and the booms up to the loader. Cartons wait behind one another.
 const bay=boxDoor(door),q=bay.rel(o.at+age),c=bay.index.get(boxKey(o.i,o.last)),e=bay.events[c]
 const x=bay.at(c,e.s+(mod(q-e.s+boxPeriod/2,boxPeriod)-boxPeriod/2))
 const on=dockRamp(x,door,x-62.86,rampLength,H,.94,.274);on[1]-=sag(x,bay.tip(q));return on
}
// Every boom runs a little below the one it slides out of.
export const sag=(x,tip)=>.028*clamp((x-76.72)/Math.max(1,tip-76.72))
// Offset in the carrier's local vertical, including pitched and banked sections.
export function above(p,dy,dx=0){
 const [x,y,z,rx=0,ry=0,rz=0]=p
 const a=dx*Math.cos(rz)-dy*Math.sin(rz),b=dy*Math.cos(rz)+dx*Math.sin(rz),c=b*Math.sin(rx)
 return [x+a*Math.cos(ry)+c*Math.sin(ry),y+b*Math.cos(rx),z+c*Math.cos(ry)-a*Math.sin(ry),rx,ry,rz]
}
export function articlePose(o,t){
 if(t<fillAt(o.i))return incomingArticle(o,t)
 if(t<26){
   const p=above(totePose(o,t),stockHeight)
   if(t>24.21){
     const front=travel*ease(t,24.21,24.84)
     p[1]-=front*Math.sin(p[3]);p[2]+=front*Math.cos(p[3])
   }
   return p
 }
 if(t<releaseTime)return pickPose(o.sx,t,o.offset)
 return above(cartonPose(o,t),.095,o.offset)
}

// A scheduled unit owns both carriers during the pick. Its article is never
// replaced: coordinates are evaluated on the owner or on the gripper.
export function milestone(o,t){
 if(t<fillAt(o.i)+gripped)return t+o.at<o.receipt-8?'LKW entladen · WE 0'+(7+o.i%3):'Auf der Eingangspalette'
 if(t<fillAt(o.i))return 'Umpacken in B-'+o.unit
 if(t< -36-dwellCycle)return 'Identifikation und Zuführung'
 if(t< -28-dwellCycle)return 'Einlagerheber'
 if(t<putTime)return 'Shuttle · Einlagern'
 if(t<fetchTime)return 'Im Bestand · Fach '+Math.abs(o.bin)
 if(t<0)return 'Shuttle · Auslagern'
 if(t<transferIn)return 'Auslagerheber'
 if(t<5.24)return 'FastBot '+(201+o.bot)+' · Aufnehmen'
 if(t<16.2)return 'FastBot '+(201+o.bot)
 if(t<transferOut)return 'FastBot '+(201+o.bot)+' · Absetzen'
 if(t<pickTime)return 'Bereitstellung an APS '+(o.i+1)
 if(t<dropTime)return 'Entnahme · Artikel '+(o.part+1)+' von '+o.count
 if(t<releaseTime)return 'Abwurf in den Versandkarton'
 if(t<releaseTime+o.lag)return 'Sammelauftrag · '+filled(o,t)+' von '+o.count+' eingelegt'
 if(t<o.packAt)return 'Auftragskarton · Fördertechnik'
 if(t<o.packAt+22.8+o.ticket.delay)return 'Pack '+(1+o.i%lines)+' · '+packState(o,t-o.packAt)
 if(t<o.sortAt)return 'Versandsortierung'
 if(o.pallet&&t<o.loadedAt+10)return 'Palettierung · Platz '+(o.slot+1)+'/4'
 if(o.pallet&&t<o.loadedAt+10+strapped(o.cell,1)+1.1)return 'Umreifung · zwei Bänder'
 if(o.chute>=0)return 'Tourenrutsche '+(o.chute+1)+' · WA 08'
 return 'Verladung · WA '+(o.door===25?'09':o.door===35?'10':'11')
}



