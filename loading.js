// The ends of the material flow in the trailers of hall A. Everything is a function of
// time, so tracking, tests and time jumps always see the same cartons and pallets.
//   WA 09, WA 11: cartons over the telescopic belt, a loader builds one wall after another.
//   WA 10, WE 07-09: shuttle trailers with a powered roller floor for pallets.
const mod=(n,m)=>((n%m)+m)%m
const clamp=u=>Math.min(1,Math.max(0,u))
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
// Vehicle change: shutter down, lorry leaves, the next one backs in, shutter up.
export const shut=6,roll=30,wait=2
export const swapTime=2*shut+2*roll+wait
const travel=u=>{u=clamp(u);return u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8}
// q counts from the moment the last load is in. far marks the exchange itself.
export function swap(q){
 if(q<0||q>swapTime)return {door:1,bridge:1,d:0,away:false,state:'open'}
 if(q<shut)return {door:1-smooth((q-2.7)/3.3),bridge:1-smooth(q/2.8),d:0,away:false,state:'closing'}
 q-=shut
 if(q<roll)return {door:0,bridge:0,d:travel(q/roll),away:false,state:'leaving'}
 if(q<roll+wait)return {door:0,bridge:0,d:1,away:q>roll+wait/2,state:'away'}
 q-=roll+wait
 if(q<roll)return {door:0,bridge:0,d:1-travel(q/roll),away:true,state:'arriving'}
 return {door:smooth((q-roll)/3.3),bridge:smooth((q-roll-3.2)/2.8),d:0,away:true,state:'opening'}
}

// Point on a walk after s metres.
export function stroll(pts,s){
 s=Math.max(0,s)
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<l||i===pts.length-1){const u=clamp(s/l);return {x:mix(a[0],b[0],u),z:mix(a[1],b[1],u),yaw:Math.atan2(b[1]-a[1],b[0]-a[0]),walk:u<1,s}}s-=l}
}
// ---- Cartons
export const size=[.55,.264,.379],perRow=6,rows=7,perWall=perRow*rows
const rowPitch=.386,wallPitch=.556,firstWall=93.07,ground=.092
// One lorry in 58 patterns of 96 seconds: an even number, because line 3 changes the door with every pattern.
export const boxPeriod=58*96,pause=192,cycle=3.8,placed=2.55
export const beltHome=78.1,beltGap=.62
// Resting place of carton c in the trailer: rows from the floor up, in turns from both sides.
export function berth(c){
 const w=Math.floor(c/perWall),k=c%perWall,r=Math.floor(k/perRow),j=k%perRow,col=r%2?perRow-1-j:j
 return [firstWall-w*wallPitch,ground+r*size[1]+r*.002,(col-(perRow-1)/2)*rowPitch]
}
// The first cartons are on their way while the new trailer is still being opened.
export const early=40
const standAt=w=>firstWall-w*wallPitch-.84
const pickAt=w=>standAt(w)-.80
export class BoxDoor{
 // events: {key,s} with s = time at which the carton leaves the sorter, seconds after opening.
 constructor(z,opened,events,speed,from){
  this.z=z;this.opened=opened;this.speed=speed;this.from=from
  events.sort((a,b)=>a.s-b.s);this.events=events;this.index=new Map()
  let p=-Infinity
  events.forEach((e,c)=>{
   const w=Math.floor(c/perWall),fresh=c%perWall===0&&c>0
   e.w=w;e.stop=pickAt(w)
   e.ready=Math.max(e.s+(e.stop-from)/speed,p+beltGap/speed,fresh?p+2.9:0)
   e.p=p=Math.max(e.ready+.1,p+cycle);this.index.set(e.key,c)
  })
  this.count=events.length;this.done=p+cycle
  const last=events[this.count-1]
  this.back=this.done+(last.stop+.3-beltHome)/.6
  this.open=this.back+swapTime;this.out=(pickAt(0)+.3-beltHome)/.6
  if(this.open+this.out>boxPeriod-early)throw Error('Trailer change too long '+z)
  if(berth(this.count-1)[0]<80.6)throw Error('Trailer too full '+z)
 }
 rel(t){return mod(t-this.opened+early,boxPeriod)-early}
 // Number of cartons already taken off the belt.
 taken(q){let a=0,b=this.count;while(a<b){const m=a+b>>1;if(this.events[m].p<=q)a=m+1;else b=m}return a}
 tip(q){
  if(q>=this.open)return mix(beltHome,pickAt(0)+.3,smooth((q-this.open)/this.out))
  if(q>=this.done)return mix(this.events[this.count-1].stop+.3,beltHome,smooth((q-this.done)/(this.back-this.done)))
  const n=this.taken(q);if(!n)return pickAt(0)+.3
  const last=this.events[n-1],next=this.events[Math.min(n,this.count-1)]
  return mix(last.stop,next.stop,smooth((q-last.p-.5)/2))+.3
 }
 // Place on the belt. A carton waits behind the one in front of it.
 at(c,q,tip=this.tip(q)-.3){
  const e=this.events[c],{speed,from}=this
  if(q>=e.p)return e.stop+speed*(q-e.p)
  let x=Math.min(from+speed*(q-e.s),tip)
  if(x>from-3&&c&&this.events[c-1].p+beltGap/speed>q)x=Math.min(x,this.at(c-1,q,tip)-beltGap)
  return x
 }
 // Seconds from leaving the sorter until the loader takes the carton.
 stay(key){const e=this.events[this.index.get(key)];return e.p-e.s}
 gate(q){return swap(q-this.back)}
 // The loader: feet, heading, hands, and the carton between them.
 loader(q){
  const n=this.taken(q),{done,back,open,count}=this,side=1.0,rest=[77.2,1.22]
  const path=stroll
  const total=pts=>pts.slice(1).reduce((v,b,i)=>v+Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1]),0)
  const pose=(x,z,yaw,more={})=>({x,z,yaw,walk:0,s:0,reach:.42,y:1.02,busy:0,box:null,...more})
  if(q>=done&&q<open+4){
   const x=standAt(this.events[count-1].w),pts=[[x,0],[x+.12,.7],[x-.5,side],[77.9,side],rest],p=path(pts,(q-done)*1.2)
   return pose(p.x,p.z,p.walk?p.yaw:-Math.PI/2,{walk:p.walk?1:0,s:p.s})
  }
  if(q>=open+4){
   const x=standAt(0),pts=[rest,[77.9,side],[x-.15,side],[x,0]],p=path(pts,(q-open-4)*1.25)
   return pose(p.x,p.z,p.walk?p.yaw:-Math.PI,{walk:p.walk?1:0,s:p.s})
  }
  // Working cycle: take, turn with the load, push it into the wall, turn back.
  const c=n-1,e=this.events[Math.max(0,c)],s=q-e.p,next=this.events[Math.min(n,count-1)]
  const spot=k=>{const [x,y,z]=berth(k),w=Math.floor(k/perWall),bz=z*.52;return {x:standAt(w),z:bz,to:[x,y,z]}}
  const target=k=>{const b=spot(k),r=[b.x,b.z],turn=b.to[2]<0?1:-1
   const a0=Math.atan2(-b.z*0+0-r[1]*.35,-.8),a1=Math.atan2(b.to[2]-r[1],b.to[0]-r[0])
   return {...b,turn,a0,a1}}
  const near=(a,b)=>{let d=a-b;return b+d-2*Math.PI*Math.round(d/(2*Math.PI))}
  // While waiting the loader faces the end of the belt, hands ready.
  const pickYaw=-Math.PI
  if(n===0){const u=smooth((q-this.events[0].p+.7)/.6);return pose(standAt(0),0,pickYaw,{reach:mix(.36,.8,u),y:mix(1.02,.94+.13-.09,u),busy:smooth((q-this.events[0].p+1.2)/.6)})}
  const g=target(c),a1=pickYaw+g.turn*(Math.PI-Math.abs(near(g.a1,0)))*1+(0)
  const end=near(g.a1,a1),leave=placed+.12,free=Math.max(1.0,Math.min(1.25,next.p-e.p-leave)),stand2=n<count?standAt(next.w):g.x
  if(s<placed){
   const turn=smooth((s-.30)/1.45),step=smooth((s-.35)/1.3),push=smooth((s-1.72)/.75),pull=1-smooth(s/.42)
   const yaw=mix(pickYaw,end,turn),x=g.x,z=g.z*step
   const reach=Math.max(.80*pull,.50,Math.hypot(g.to[0]-x,g.to[2]-z)*push)
   const height=mix(mix(.94,1.0,smooth(s/.5)),g.to[1]+(push<1?.05*(1-smooth((s-2.3)/.2)):0),smooth((s-.55)/1.35))
   const px=x+reach*Math.cos(yaw),pz=z+reach*Math.sin(yaw)
   const u=smooth((s-2.0)/.5)
   return pose(x,z,yaw,{reach,y:height+.13-.09,busy:1,walk:turn>0&&turn<1?.45:0,s:s*.9,box:[mix(px,g.to[0],u),mix(height,g.to[1],u),mix(pz,g.to[2],u),mix(0,g.turn*Math.PI,turn)],n:c})
  }
  const u=smooth((s-leave)/free),off=smooth((s-placed)/.35),to=next.p-q,grab=n<count?smooth((.7-to)/.6):0
  const d=Math.hypot(g.to[0]-g.x,g.to[2]-g.z)
  return pose(mix(g.x,stand2,u),g.z*(1-u),mix(end,pickYaw,u),{reach:mix(mix(d,.38,off),.80,grab),y:mix(mix(g.to[1]+.04,1.02,off),.98,grab),busy:Math.max(1-smooth((s-placed)/.6),n<count?smooth((1.3-to)/.6):0),walk:u>0&&u<1?.45:0,s:s*.9})
 }
 inTrailer(q){const n=this.taken(q);return this.gate(q).away||q-this.back>swapTime?0:n&&q-this.events[n-1].p<placed?n-1:n}
}

// ---- Pallets out: they stop once at the dock door, then run to their place in the trailer.
export const palletPeriod=288,berths=9,holdAt=71.4,holdPitch=1.36
export const palletBerth=k=>92.72-1.33*k
// A heavy load accelerates, cruises and brakes.
const top=1,brake=.55
export const legTime=d=>d>top*top/brake?d/top+top/brake:2*Math.sqrt(d/brake)
export function leg(t,d){
 const T=legTime(d),v=Math.min(top,brake*T/2),a=v/brake
 return t<=0?0:t>=T?d:t<a?brake*t*t/2:t>T-a?d-brake*(T-t)**2/2:v*(t-a/2)
}
export class PalletDoor{
 // starts: departure times from the strapping machine within one 96 s beat.
 constructor(from,starts,opened){
  this.from=from;this.starts=starts;this.opened=opened;this.plan=new Map()
  const beat=96,perBeat=starts.length,turns=6,rows=[]
  for(let b=0;b<turns*palletPeriod/beat;b++)starts.forEach((s,k)=>rows.push({k,b,t0:mod(s-opened,beat)+b*beat}))
  rows.sort((a,b)=>a.t0-b.t0)
  let ready=0,sent=-Infinity
  const trips=[]
  rows.forEach((r,n)=>{
   // Queue place on arrival, one step forward whenever the front pallet is released.
   const slot=()=>rows.slice(0,n).filter(o=>o.release>r.t0+6).length
   let q=slot(),x=holdAt-q*holdPitch;r.segs=[[r.t0,from,x-from]];let free=r.t0+legTime(x-from)
   for(let i=n-q;i<n;i++){const go=Math.max(free,rows[i].release+.5+.3*(i-n+q));r.segs.push([go,x,holdPitch]);x+=holdPitch;free=go+legTime(holdPitch)}
   r.slot=n%berths;r.trip=Math.floor(n/berths)
   if(r.slot===0&&r.trip)ready=trips[r.trip-1].back
   r.release=Math.max(free+1.5,ready,sent+2.2);sent=r.release
   r.segs.push([r.release,x,palletBerth(r.slot)-x]);r.end=r.release+legTime(palletBerth(r.slot)-x)
   if(r.slot===berths-1){const full=Math.max(...rows.slice(n-berths+1,n+1).map(o=>o.end))+2;trips.push({full,back:full+swapTime})}
  })
  // The plan settles after the first lorry. Two consecutive turns have to agree.
  const take=turn=>rows.slice(turn*berths,turn*berths+berths)
  this.rows=take(4).map((r,j)=>{const w=take(3)[j];if(Math.abs(w.end+palletPeriod-r.end)>1e-6||w.k!==r.k)throw Error('Unstable pallet plan');return r})
  this.base=4*palletPeriod;this.full=trips[4].full-this.base
  for(const r of this.rows){r.shift=r.segs.map(([t,x,d])=>[t-this.base,x,d]);this.plan.set(r.k+'/'+mod(r.b,palletPeriod/beat),r)}
 }
 // start: absolute departure of the pallet from the strapping machine.
 find(k,start){
  const b=Math.round((start-this.opened-mod(start-this.opened,96))/96+1e-9)
  const r=this.plan.get(k+'/'+mod(Math.floor((start-this.opened)/96+1e-7),palletPeriod/96))
  return {r,origin:start-r.shift[0][0]}
 }
 at(k,start,t){
  const {r,origin}=this.find(k,start),q=t-origin
  let x=r.shift[0][1]
  for(const [a,b,d] of r.shift)if(q>=a)x=b+leg(q-a,d)
  return x
 }
 end(k,start){const {r,origin}=this.find(k,start);return origin+r.end-this.base}
 state(t){
  // The previous lorry may still stand here while the first new pallets arrive.
  const q=mod(t-this.opened-this.full,palletPeriod),g=swap(q)
  const n=q<swapTime/2?berths:this.rows.filter(r=>r.end-this.base-this.full+palletPeriod<=q+1e-9).length
  return {...g,count:g.state==='open'||!g.away?(q<swapTime?berths:n):0}
 }
}

// ---- Pallets in: ten on the roller floor, one leaves every 96 s, the others move up.
export const stock=10,inFront=-80.95,inPitch=1.3
export function inbound(k,index,q){
 // q: seconds since the present pallet started from the front place.
 const j=mod(index+3*k,stock),left=stock-1-j
 const g=left?{door:1,bridge:1,d:0,away:false,state:'open'}:swap(q-14)
 const n=g.away||!left&&q-14>swapTime?stock:left
 // While the first pallets of a new lorry stand ready nothing moves.
 const step=left?leg(q-2.5,inPitch):0
 return {...g,count:n,shift:left?inPitch-step:0}
}

// ---- Containers of the pallet warehouse: cases stand in walls, a worker puts them on the belt.
export const crate=[.60,.348,.47],acrossC=5,rowsC=6,wallC=acrossC*rowsC,wallsC=4,perContainer=wallC*wallsC
// Place of case k, in the order of unloading: front wall first, top row first. u points into the vehicle.
export function crateAt(k){
 const w=Math.floor(k/wallC),n=k%wallC,r=rowsC-1-Math.floor(n/acrossC),c=n%acrossC,col=[0,4,1,3,2][c]
 return [89.9+w*crate[0],.10+r*crate[1],(col-2)*crate[2]]
}
export const crateStand=k=>crateAt(k)[0]-.86,crateDrop=k=>crateStand(k)-.80,fetchTime=2.4
// s runs from 0 (hands on the case) to fetchTime (case lies on the belt at height y).
export function unloader(k,s,y){
 const [u0,h0,v0]=crateAt(k),x=crateStand(k),drop=crateDrop(k),z0=v0*.55,side=v0<0?1:-1
 const a0=Math.atan2(v0-z0,u0-x),d0=Math.hypot(u0-x,v0-z0)
 const base={x,z:z0,yaw:a0,reach:.40,y:1.02,busy:0,walk:0,s:0,box:null}
 const ready=smooth((s+1.0)/.8)
 if(s<0)return {...base,reach:mix(.40,d0,ready),y:mix(1.02,h0+.17-.09,ready),busy:ready}
 const turn=smooth((s-.45)/1.35),end=a0+side*(Math.PI-side*a0),pull=1-smooth(s/.45),push=smooth((s-1.7)/.55)
 if(s<=fetchTime){
  const yaw=mix(a0,end,turn),z=z0*(1-smooth((s-.5)/1.2)),reach=Math.max(d0*pull,.52,.80*push),h=mix(h0+.03*smooth(s/.2)*(1-smooth((s-1)/1)),y,smooth((s-.35)/1.5)),f=smooth((s-1.9)/.45)
  return {x,z,yaw,reach,y:h+.17-.09,busy:1,walk:turn>0&&turn<1?.4:0,s:s*.9,box:[mix(x+reach*Math.cos(yaw),drop,f),h,mix(z+reach*Math.sin(yaw),0,f),side*Math.PI*turn]}
 }
 const back=smooth((s-fetchTime-.1)/1.1),off=smooth((s-fetchTime)/.35)
 return {...base,z:z0*back,yaw:mix(end,a0,back),reach:mix(.80,.40,off),y:mix(y+.08,1.02,off),busy:1-smooth((s-fetchTime)/.6),walk:back>0&&back<1?.4:0,s:s*.9}
}
// Pallets of the lorries at WE 01-03: nine on a roller floor, the front one is taken by fork truck.
export const lorryStock=9,lorryFront=-81.05,lorryPitch=1.3
