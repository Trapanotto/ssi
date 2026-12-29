// West yard. The trailer is tracked at its rear edge. The tug and the
// reversing lorry share the manoeuvring area under a mutual exclusion lock.
export const RMA=63.15
const PI=Math.PI
// Time between two return lorries. They share the first aisle with WE 01, which would get no turn otherwise.
export const pause=600
// The lorry reverses 83 m at walking pace.
export const reverseTime=66
// Return pallet: unloaded, identified, moved to the corner, across and into the check.
export const returnTimes={scan:15,scanned:19.9,corner:25.5,across:34.5,end:39.5}
const mod=(x,n)=>(x%n+n)%n
const clip=x=>Math.max(0,Math.min(1,x))
function ease(s){const u=clip(s);return u*u*(3-2*u)}
function ramp(q,d){
 const u=clip(q/d)
 return u<.16?u*u/.2688:u>.84?1-(1-u)**2/.2688:(u-.08)/.84
}
const first=-8,length=251,radius=10.75,far=first+length,arc=PI*radius,loop=length*2+2*arc
export function road(d){
 const s=mod(d,loop)
 if(s<length)return [-109.25,first+s,0]
 if(s<length+arc){
   const a=(s-length)/radius
   return [-120+radius*Math.cos(a),far+radius*Math.sin(a),-a]
 }
 if(s<2*length+arc)return [-130.75,far-(s-length-arc),-PI]
 const a=(s-2*length-arc)/radius
 return [-120-radius*Math.cos(a),first-radius*Math.sin(a),-PI-a]
}
// Integrate the tridem centreline at 2 cm intervals. Ramp curvature over six
// metres at both tangency points, then derive the kingpin tangent and steering.
const tridem=2.89,draw=11.42-tridem,step=.02
const path=[[0,0,0]]
function curvature(d){return Math.min(clip((d-11)/6),clip((11+.768*35+6-d)/6))/35}
for(let n=0;n<4150;n++){
 const [x,z,b]=path[n],a=step*curvature((n+.5)*step)
 path.push([x+step*Math.cos(b+a/2),z+step*Math.sin(b+a/2),b+a])
}
export function lorry(progress){
 const d=83*(1-ramp(progress,reverseTime)),i=Math.min(4149,Math.floor(d/step)),f=d/step-i
 const [dx,dz,b]=path[i].map((v,j)=>v+f*(path[i+1][j]-v))
 const x=-80.21-dx+tridem*(Math.cos(b)-1),z=RMA-dz+tridem*Math.sin(b)
 const k=curvature(d),r=draw*k,joint=-Math.atan(r)
 const diff=draw*(curvature(d+.12)-curvature(d-.12))/.24
 const steer=-Math.atan2(3.06*(k+diff/(1+r*r)),Math.sqrt(1+r*r))
 return {x,z,yaw:-b,joint,d,steer}
}
export function consignment(y){
 const a=lorry(y.progress)
 return [a.x-6.3*Math.cos(a.yaw),.94,a.z+6.3*Math.sin(a.yaw),a.yaw,0]
}
export class Yard{
 constructor(){
   this.clock=0;this.progress=0;this.mode='clear';this.next=163;this.tug=44
   this.speed=3.55;this.reserved=false;this.waits=0;this.open=0;this.bridge=0;this.completed=0
 }
 book(u,t){
   this.load=u;this.mode='arrive';this.request=t
   u.yard=this;u.start=Infinity;u.ready=Infinity;u.hold=13;u.rma=true
 }
 // Somebody wants to watch a delivery: the next lorry comes at once.
 call(t){if(this.mode==='clear')this.next=Math.min(this.next,t)}
 get picking(){return this.mode==='unloading'}
 get safe(){return this.progress>=reverseTime&&this.open>=1&&this.bridge>=1}
 get moving(){return this.mode==='reverse'||this.mode==='depart'}
 canCross(){
   const z=road(this.tug)[1]
   return z<16||z>81
 }
 step(t,dt){
   const before=this.mode
   if((this.mode==='arrive'||this.mode==='release')&&this.canCross()){
     this.mode=this.mode==='arrive'?'reverse':'depart'
     this.reserved=true
   }
   if(this.moving){
     this.progress=clip((this.progress+(this.mode==='reverse'?dt:-dt))/reverseTime)*reverseTime
     if(this.progress>=reverseTime){
       this.progress=reverseTime;this.mode='secured';this.docked=t;this.reserved=false
     }else if(this.progress<=0){
       this.progress=0;this.mode='clear';this.completed++
       this.next=t+pause;this.load=null;this.reserved=false
     }
   }
   if(this.mode==='secured'){
     this.open=ease((t-this.docked-.83)/2.45)
     this.bridge=ease((t-this.docked-3.44)/1.51)
     if(this.safe)this.mode='ready'
   }
   if(this.picking&&t>=this.load.start+returnTimes.scan-.05){
     this.mode='closing';this.lock=t
   }
   if(this.mode==='closing'){
     this.bridge=1-ease((t-this.lock)/1.52)
     this.open=1-ease((t-this.lock-1.68)/2.47)
     if(t>=this.lock+5.1)this.mode='release'
   }
   const [x,z,a]=road(this.tug)
   const distance=Math.cos(a)>0?14-z:z-83
   const approaching=this.reserved&&distance<9&&distance>-5
   const want=approaching?Math.min(3.55,Math.max(0,distance*.86)):3.55
   this.speed+=Math.max(-2.35*dt,Math.min(1.34*dt,want-this.speed))
   this.tug+=this.speed*dt
   if(approaching&&!this.yielding)this.waits++
   this.yielding=approaching
   if(before!==this.mode)this.clock=t
 }
}
export function returnPose(u,t){
 const s=t-u.start,z=RMA,{scan,scanned,corner,across,end}=returnTimes
 if(s<0)return consignment(u.yard)
 if(s<scan)return [-86.51+14.21*ramp(s,scan),.94,z,0]
 if(s<scanned)return [-72.3,.94,z,0]
 if(s<corner)return [-72.3+4.55*ramp(s-scanned,corner-scanned),.94,z,0]
 if(s<across)return [-67.75,.94,z+(70.75-z)*ramp(s-corner,across-corner),0]
 return [-67.75+3.75*ramp(s-across,end-across),.94,70.75,0]
}
export function yardStatus(y){
 return ({clear:'Einfahrt frei',arrive:'Vorfahrt für Schleppzug',reverse:'Rückwärts an die Rampe',secured:'Tor öffnen · Brücke ausfahren',ready:'Verriegelt · Warte auf Freigabe',unloading:'Entladung',closing:'Brücke einziehen · Tor schliessen',release:'Ausfahrt reservieren',depart:'Abfahrt'})[y.mode]
}
