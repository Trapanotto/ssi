import {crateAt,crateDrop,unloader,fetchTime,perContainer,lorryStock,lorryFront,swapTime} from './loading.js'
import {Yard,returnPose,returnTimes,yardStatus} from './yard.js'
import {Court,Outbound,gate,runTime,shipment,targetX} from './outbound.js'
// Pallet operations in the extended hall. Times in seconds, coordinates in metres.
// A reservation owns a location until the load has physically cleared its supports.
export const rows=[73,88,103,119,134,149],gateZ=[111,121],mergeZ=gateZ[0],railX=60,entry=-52,exit=26,desk=38
export const spacing=3.1
export const pitch=1.78,firstBay=-46,bays=38
const mod=(v,n)=>((v%n)+n)%n
const smooth=u=>u*u*(3-2*u)
const phase=(s,d)=>smooth(Math.max(0,Math.min(1,s/d)))
const ramp=u=>u<.13?u*u/.2262:u>.87?1-(1-u)**2/.2262:(u-.065)/.87
const unramp=v=>v<.0747?Math.sqrt(.2262*v):v>.9253?1-Math.sqrt(.2262*(1-v)):.87*v+.065
const lerp=(a,b,t)=>a+(b-a)*t
const emptyRun=118
// Pallets of every article that an aisle keeps, and the seconds that the way by the other gate has to save.
const keep=2,detour=8
function tween(a,b,t){
 return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3]||0,b[3]||0,t)]
}
function run(a,b,s,d){
 return tween(a,b,ramp(Math.max(0,Math.min(1,s/d))))
}
export const rackX=b=>firstBay+b*pitch
export const shelf=l=>.94+l*1.652
export const position=(lane,b,l,s)=>[rackX(b),shelf(l),lane.z+s*2.25,0]
export function caseOffset(j,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle),x=[.293,-.293,-.293,.293][j],z=[.23,.23,-.23,-.23][j]
 return [x*c+z*s,z*c-x*s]
}
const inPos=l=>[entry,.94,l.z-2.25,0],outPos=l=>[exit,.94,l.z+2.25,0]
const port=(p,y=p[1])=>[p[0],y,p[2],0]
// Shortest travel time that respects both the rated speed and the acceleration
// of the drive. Travel and lift run at the same time, the slower one decides.
const axis=(d,v,a)=>Math.max(d/(v*.87),Math.sqrt(d/(.1131*a)))
const duration=(a,b,manual)=>{
 const x=Math.abs(a[0]-b[0]),y=Math.abs(a[1]-b[1])
 return Math.max(1.55,manual?axis(x,2.8,.6):axis(x,4,.8),manual?axis(y,.55,.4):axis(y,1.3,.7))
}
const fmt=i=>String(i).padStart(5,'0')
export function cranePose(l,t){
 const c=l.crane
 if(!c)return l.park
 const {a,b,origin,reach,lift,arrive,seat}=c
 const near=[a[0],a[1],l.z],far=[b[0],b[1]+.087,l.z]
 if(t<reach)return run(origin,near,t-c.start,reach-c.start)
 if(t<lift)return tween(near,a,phase(t-reach,1.74))
 if(t<lift+.54)return port(a,a[1]+.087*phase(t-lift,.54))
 const raised=port(a,a[1]+.087)
 if(t<lift+2.28)return tween(raised,[a[0],raised[1],l.z],phase(t-lift-.54,1.74))
 if(t<arrive)return run([a[0],raised[1],l.z],far,t-lift-2.28,arrive-lift-2.28)
 if(t<seat-.54)return tween(far,port(b,b[1]+.087),phase(t-arrive,1.74))
 if(t<seat)return port(b,b[1]+.087*(1-phase(t-seat+.54,.54)))
 return tween(b,[b[0],b[1],l.z],phase(t-seat,1.74))
}
// Ground-level picking. The order determines which of the three turntables
// receives the pallet. The trolley is indexed by one case after each pick.
export const pickX=u=>27.95+u.sku*2.85
// The pallet needs pickAt seconds to its pick place, the trolley gets there first.
// After the last case the trolley needs until packAt to reach the packing line.
export const pickAt=17,packAt=pickAt+37.5
export const pickPeriod=6.2,splitTime=pickPeriod*4
export const turnAngle=q=>Math.PI/2*[0,1,2,3].reduce((v,i)=>v+phase(q-pickPeriod*i-4.58,1.41),0)
export const trolleyEnd=38.29
const pitchCase=.673
export function trolley(u,t){
 const q=t-u.out-pickAt,x=pickX(u)+.293
 let front=x
 for(let j=0;j<3;j++)front+=pitchCase*phase(q-j*pickPeriod-4.6,1.42)
 return q<0?run([trolleyEnd,0,0],[x,0,0],q+16.6,10.5)[0]:
    run([front,0,0],[trolleyEnd,0,0],q-27,10.1)[0]
}
export function worker(u,t){
 const q=t-u.out-pickAt,x=pickX(u)+.293
 const j=Math.max(0,Math.min(3,Math.floor(q/pickPeriod))),s=q-pickPeriod*j
 const turn=phase(s-.94,1.92)-phase(s-4.07,1.81)
 const busy=phase(q+6,5.44)-phase(q-23.65,3.27)
 const front=trolley(u,t)
 const v=front-2.858-(u.l.i===4?.53:0)
 const z=u.l.z
 const pivot=3.187+.164*turn
 const take=(j%2)*.063*(1-phase(s-.77,.4))*phase(s+.36,.36)+((j+1)%2)*.063*phase(s-pickPeriod+.36,.36)
 const offset=.629+.078*(1-turn)-take-.19*Math.sin(Math.PI*turn)
 const y=1.109+.121*(phase(s,.78)-phase(s-2.92,.76))
 const angle=-Math.PI*turn
 const sidestep=Math.sin(Math.PI*turn)*(.09-.89*turn)
 const item=[x-take+sidestep-Math.sin(angle)*offset,y,z+pivot-Math.cos(angle)*offset,angle+j*Math.PI/2]
 // Lead the empty lifting head around the moving outside corner of the
 // indexed pallet. Leave the loaded leg and case reservations untouched.
 const bypass=j===3?0:phase(s-4.12,1.22)-phase(s-5.7,.5)
 const headX=item[0]+.461*bypass
 const headZ=lerp(item[2],z+3.29-.714*Math.cos(angle),bypass)
 // Release the last case before returning to the cart along the centre of
 // the free aisle. The unloaded balancer returns overhead independently.
 const final=q>=22.32
 const stanceX=final?x:headX+.718*Math.sin(angle),stanceZ=final?z+3.262:headZ+.718*Math.cos(angle)
 const bodyAngle=final?-Math.PI*(1-phase(q-23.39,1.21)):angle
 return {x:lerp(v,stanceX,phase(busy-.23,.77)),z:lerp(z+3.98,stanceZ,phase(busy,.23)),yaw:lerp(-Math.PI/2,bodyAngle,busy),front,item,j,s,busy,headX,headZ}
}
// Four suction cups share a common height. While the operator
// turns, it remains seated on the top surface. The next case cannot move
// before the head has completed the return stroke.
export function assist(u,t,v=worker(u,t)){
 const {j,s,front,busy}=v
 const q=t-u.out-pickAt
 const {headX:x,headZ:b}=v,y=v.item[1]
 const first=phase(q+2.54,2.12),last=phase(q-22.74,1.83)
 const lift=(1-first+last)*.905+(j===3?0:.114*(phase(s-3.72,.36)-phase(s-5.78,.42)))
 const active=q>=0&&q<22.32&&s>=0&&s<=3.72
 const grip=phase(q+.218,.176)-phase(q-22.32,.169)
 const contact=y+.336+lift
 const reach=.718-.4
 const cart=u.l.i===4?1.216:1.093
 const walking=Math.abs(front-trolley(u,t-.066))/.066
 const atCart=1-phase(q+6.01,.48)+phase(q-26.32,.38)
 const onCart=1-phase(q+6.28,.24)+phase(q-26.83,.16)
 // Keep the grip below the case lid and withdraw towards the body before
 // changing stations. Handles and virtual hands use the same coordinates.
 const ready=phase(q+.67,.38)-phase(q-22.57,.36)
 const raised=phase(q+1,.56)-phase(q-22.87,.48)
 const r=lerp(.207,reach,ready)+(u.l.i===4?.289:.278)*atCart-.082*phase(q+1.68,.54)*(1-phase(q+.69,.39))
 const open=1-grip-onCart
 const h=lerp(1.075,contact-.224,raised)+(cart-1.075)*atCart+.069*phase(open-.38,.62)
 // Keep the released handles on the cart side until they clear head height.
 const parked=phase(q-24.57,1.97)
 const yaw=j===3&&s>=3.72?-Math.PI*(1-parked):-Math.PI*(phase(s-.94,1.92)-phase(s-4.07,1.81))
 const headX=j===3&&s>=3.72?pickX(u)+.293:x
 const headZ=j===3&&s>=3.72?u.l.z+lerp(3.98,2.48,parked):b
 return {x:headX,z:headZ,y:contact,yaw,active,grip,onCart,pose:[0,-r,h,.178,v.x*5.2+v.z*5.2,Math.min(1,walking+4*busy*(1-busy)+Math.abs(Math.sin(v.yaw))*busy*.52),0,0,{open}]}
}
// A truck drives to the conveyor with its mast low. Only raise at the hand-off.
export const forkSeat=17,forkClear=19.8,forkEnd=25.4
export const pickAxle=lorryFront+1.236,turnR=1.2,parkAxle=-73.916-2*turnR,forkGrip=3.4
// The truck waits in front of the door, facing the vehicle. It drives in, takes the front
// pallet, reverses out, turns in two arcs and sets the pallet down on the conveyor.
export function forklift(q){
 const go=(a,b)=>ramp(Math.max(0,Math.min(1,(q-a)/(b-a)))),R=turnR
 const inside=go(0,3.2)-go(4.7,7.9),arc=go(8,10.2)-go(22.6,24.8),turn=go(11,13.2)-go(19.9,22.1),near=1.68*(go(14.33,16.29)-go(17.62,19.64))
 let x=parkAxle+(pickAxle-parkAxle)*inside,z=0,yaw=Math.PI
 // Backwards on a quarter circle until the truck stands across, forwards on the next.
 const a=arc*Math.PI/2,b=turn*Math.PI/2
 x+=R*Math.sin(a)+R*(1-Math.cos(b));z=R*(1-Math.cos(a))-R*Math.sin(b);yaw=Math.PI-a-b
 x+=near
 const steer=Math.atan(1.649/R)
 const set=(a,b,c,d)=>phase(q-a,b-a)-phase(q-c,d-c)
 return {x,z,yaw,steer:steer*(set(10.2,11,13.1,14)+set(19.3,19.9,21.95,22.7)-set(7.6,8.1,10.2,11)-set(21.95,22.7,24.7,25.3)),
  distance:(pickAxle-parkAxle)*-inside-R*a+R*b+near,
  lift:.336+.024*phase(q-3.3,.35)+.12*phase(q-3.65,.8)+.521*phase(q-12.5,1.8)-.061*phase(q-16.33,.67)-.024*phase(q-17.07,.43)-.58*phase(q-19.71,1.7)}
}
export function truckPose(q){
 const {x:axle,z,yaw,steer,distance,lift}=forklift(q)
 const bodyX=axle-.753*Math.cos(yaw),bodyZ=z+.753*Math.sin(yaw)
 const ground=.09*(1-phase(axle+79.6,2.2))
 const tilt=.046*(phase(q-4.2,.7)-phase(q-13.3,1.0))
 const d=lift-ground-.15
 const extension=1.115+.874*Math.cos(tilt)-d*Math.sin(tilt)
 const base=ground+.15+d*Math.cos(tilt)+.874*Math.sin(tilt)
 const payload=[bodyX+extension*Math.cos(yaw),base,bodyZ-extension*Math.sin(yaw),yaw,tilt]
 return {bodyX,bodyZ,ground,yaw,steer,tilt,lift,distance,payload}
}
const checkRun=8.2
export const transferDelay=u=>u.rma?returnTimes.end-13:(u.l.manual?boxed:forkClear)+checkRun-13
// The first case reaches the belt four seconds after the empty pallet was called.
export const boxed=30.25,boxStart=(u,j)=>u.start+4-fetchTime+j*4.2
export const loadAge=(u,t)=>t-u.start-14
function containerLoad(u,q,j){
 const z=u.l.z-2.25,[x,d]=caseOffset(j)
 if(q<0){
   const k=(u.load??0)*4+j,s=q+10+fetchTime
   if(s<0){const [x,y,b]=crateAt(k);return [-x,y,z+b,0]}
   if(s<fetchTime){const [x,y,b,a]=unloader(k,s,1.09).box;return [-x,y,z+b,a]}
   return run([-crateDrop(k),1.09,z],[-71.65,1.109,z],q+10,10)
 }
 const f=phase(q-.57,1.44)
 return [-71.65+(1.65+x)*f,1.109+.54*(phase(q,.53)-phase(q-2.04,.58)),z+d*f,0]
}
export function containerHead(u,t){
 const q=loadAge(u,t),j=Math.max(0,Math.min(3,Math.floor(q/4.2))),s=q-4.2*j
 const a=containerLoad(u,Math.max(0,s),j),z=u.l.z-2.25
 const back=phase(s-3.01,.99)
 const h=.31*(1-phase(q+.47,.47)+phase(s-2.62,.35)-(j===3?0:phase(s-4,.2)))
 return [lerp(a[0],-71.65,back),a[1]+.336+h,lerp(a[2],z,back)]
}
function incoming(u,t){
 const z=u.l.z-2.25,s=t-u.start,d=u.hold
 const check=[-64,.94,z],bay=[-64,.94,z-2.28]
 if(u.l.manual){
   if(s<6)return [-70,.32+.62*phase(s,1.93),z+4.5*(1-phase(s-2,4)),0]
   if(s<boxed+checkRun)return run([-70,.94,z],check,s-boxed,checkRun)
 }else if(u.rma){
   if(s<returnTimes.end)return returnPose(u,t)
 }else{
   if(s<forkSeat){
     const f=truckPose(s),a=s>3.3&&f.lift>=.36?f.payload:[lorryFront,.36,0,Math.PI,0]
     a[2]+=z
     return a
   }
   if(s<forkClear+checkRun)return run([-71,.94,z],check,s-forkClear,checkRun)
 }
 const q=s-transferDelay(u)
 if(!d||q<14)return check
 if(q<14+d/2)return run(check,bay,q-14,2.46)
 return run(bay,check,q-14-d+2.46,2.46)
}
// Six turns with two bottom fixings and overlapping film up to the top edge.
export const wrapperX=43.5,wrapStart=20.36,wrapEnd=wrapStart+33,wrapTurns=6
export const wrapCut=wrapEnd+.86,autoBuffer=wrapCut+14.05
export function wrapper(q){
 const turns=wrapTurns*ramp(Math.max(0,Math.min(1,(q-wrapStart)/(wrapEnd-wrapStart))))
 const angle=turns*2*Math.PI
 const height=.265+.718*phase(turns-1.15,3.86)
 return {angle,turns,height}
}
function automatic(u,t){
 const q=t-u.out,z=u.l.z+2.25
 if(q<wrapStart-.37)return run(outPos(u.l),[wrapperX,.94,z],q,wrapStart-.37)
 if(q<wrapCut)return [wrapperX,.94,z,wrapper(q).angle]
 return run([wrapperX,.94,z],[56,.94,z],q-wrapCut,14)
}
export const stageZ=l=>l.z+(l.manual?3.98:2.25)
const toCentre=(l,z)=>Math.abs(z-stageZ(l))/1.15+1.6
function dispatch(u,t,j){
 const z=stageZ(u.l),end=u.dock.z,a=[56-j*1.6,.94,z],b=[railX,.94,z],c=[railX,.94,end]
 const q=t-u.go-j*spacing,d=toCentre(u.l,end)
 if(q<3.6)return run(a,b,q,3.6)
 if(q<3.6+d)return run(b,c,q-3.6,d)
 return [shipment(u,q-3.6-d,j)+(t>=u.trip.close?gate(u.trip,t).d:0),.94,end,0]
}
export function palletPose(u,t){
 const l=u.l
 if(u.state==='input'){
   const after=t-u.start-transferDelay(u)-14-u.hold
   if(after>=0)return run([-64,.94,l.z-2.25],inPos(l),after,13)
   return incoming(u,t)
 }
 if(u.state==='stock')return u.slot.p
 if(u.state==='put'||u.state==='get'){
    const c=l.crane
    return t<c.lift?c.a:t>=c.seat?c.b:cranePose(l,t)
 }
 const z=l.z+2.25
 if(!l.manual){
   if(t<u.go)return automatic(u,t)
   return dispatch(u,t,0)
 }
 const q=t-u.out-pickAt,x=pickX(u)
 if(q<0)return run(outPos(l),[x,.94,z],q+pickAt,12)
 if(q<splitTime)return [x,.94,z,turnAngle(q)]
 if(q<splitTime+2.1)return [x,.94-.62*phase(q-splitTime,2.1),z,2*Math.PI]
 return run([x,.32,z,2*Math.PI],[-70,.32,z,2*Math.PI],q-splitTime-2.1,emptyRun)
}
export function casePose(u,t,j,p=palletPose(u,t)){
 const l=u.l
 if(l.manual&&u.state==='input'&&t-u.start<boxed)return containerLoad(u,loadAge(u,t)-j*4.2,j)
 if(l.manual&&u.out!==undefined){
   const q=t-u.out-pickAt-j*pickPeriod
   if(q>=0){
     if(q<3.72)return worker(u,t).item
     const a=stageZ(l),s=t-u.out-packAt
     if(s<0)return [trolley(u,t)-j*pitchCase,1.109,a,(j-2)*Math.PI/2]
     const v=t<u.go?run([trolleyEnd-j*pitchCase,1.109,a],[56-j*1.6,1.109,a],s,13.6):dispatch(u,t,j)
     v[1]=1.109-.169*Math.max(0,Math.min(1,(Math.min(v[0],60)-56.71)/2.53))
     v[3]=(j-2)*Math.PI/2
     return v
   }
 }
 const h=.169+Math.floor(j/4)*.34,tilt=p[4]||0
 const [dx,dz]=caseOffset(j%4)
 const x=dx*Math.cos(tilt)-h*Math.sin(tilt),y=dx*Math.sin(tilt)+h*Math.cos(tilt)
 const yaw=p[3]||0
 return [p[0]+x*Math.cos(yaw)+dz*Math.sin(yaw),p[1]+y,p[2]+dz*Math.cos(yaw)-x*Math.sin(yaw),yaw,tilt]
}
export function status(u,t){
 if(u.state==='input'){
   const age=t-u.start-transferDelay(u)
   if(u.rma&&age<13){
     if(t<u.start)return yardStatus(u.yard)
     const s=t-u.start
     return s<returnTimes.scan?'Retoure entladen':s<returnTimes.scanned?'RMA · Identität und Zustand prüfen':'Zur Eingangskontrolle H01'
   }
   if(u.l.manual&&t-u.start<boxed)return t-u.start<6?'Leerpalette bereitstellen':'Containerentladung · Behälter auf Palette'
   if(!u.rma&&!u.l.manual&&t-u.start<forkClear)return t-u.start<12.5?'LKW · Stapler entlädt':t-u.start<14.33?'Last anheben':t-u.start<forkSeat?'Palette absetzen':'Gabel zurückziehen'
   return age<13?'Wareneingang':age<14?'Konturprüfung':age<14+u.hold?'Sperrplatz · Nachprüfung':t<u.ready?'Einlauf':'Warten auf Einlagerung'
 }
 if(u.state==='stock')return 'Bestand · '+u.slot.id
 if(u.state==='put'||u.state==='get'){
   const c=u.l.crane
   return (u.state==='put'?'Einlagern':'Auslagern')+' · '+(t<c.lift?'Aufnahme':t<c.arrive?'Fahr- und Hubfahrt':'Absetzen')
 }
 if(t>=u.sent)return u.l.manual?'Leerpalette im Rücklauf':'Verladen'
 if(t>=u.go)return 'Sammelstrecke → '+u.dock.name
 if(t>=u.buffer)return 'Rückstau · Versandpuffer'
 if(!u.l.manual){
   const q=t-u.out
   return q<wrapStart-.37?'Zur Ladungssicherung':q<wrapStart?'Folie anlegen':q<wrapEnd?'Wickeln · Umlauf '+Math.min(6,1+Math.floor(wrapper(q).turns))+' / 6':q<wrapCut?'Folie trennen':'Palettenfördertechnik'
 }
 return t<u.out+pickAt?'Bereitstellung am Pickplatz':t<u.out+pickAt+25?'Entnahme am Pickplatz':t<u.out+packAt?'Fahrt zur Packstation':'Kontrolle und Verpackung'
}
// Orders come at random, each aisle draws its own. The same seed gives the same day.
const dice=seed=>{let s=seed%2147483646+1;const next=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<9;i++)next();return next}
export class Inventory{
 constructor({seed=593}={}){
  this.yard=new Yard()
  // Full pallets leave by WA 03, picked goods by WA 04.
  const court=new Court()
  this.docks=gateZ.map((z,k)=>new Outbound('WA 0'+(3+k),z,k===1,court));this.shipping=this.docks[0]
  this.time=0;this.seq=0;this.num=0;this.routes=[0,0]
  this.stats={arrivals:0,returns:0,restored:0,stored:0,requests:0,shipped:0,cases:0,empties:0,holds:0,delayed:0}
  this.units=new Set()
  this.lanes=rows.map((z,i)=>{
    const manual=i>=3
    const l={i,z,manual,name:(manual?'M':'H')+'0'+(1+i%3),slots:[],park:[entry,.94,z],crane:null,incoming:null,output:null,
       trucked:0,clearAt:0,queue:[],next:(i%3)*78+(i>2?39:0),issued:0,arrivals:0,split:-Infinity,dice:dice(seed*97+i*7907)}
    for(let k=0;k<12;k++){
      const bay=2+mod(k*11+i*5,34),lev=manual?mod(k*5+i,6):mod(k*3+i,8),side=k%2?1:-1
      const slot={id:l.name+'-'+(bay+1)+' / E'+(lev+1)+(side<0?' L':' R'),bay,lev,side,p:position(l,bay,lev,side),blocked:k===10}
      l.slots.push(slot)
      if(k<6){
        const u=this.create(l,mod(k+i,3))
        u.state='stock';u.slot=slot;slot.u=u;u.stored=-7+k
      }
    }
    l.front=this.scarcest(l)
    return l
  })
  this.advance(182)
 }
 create(l,sku){
   const u={id:'PL-'+fmt(++this.seq),l,sku,code:'S'+(100+sku+l.i*3),state:'input',start:this.time,go:Infinity,sent:Infinity}
   u.carrier=u.id;this.units.add(u);return u
 }
 move(l,u,slot,put){
   const a=put?inPos(l):slot.p,b=put?slot.p:outPos(l),start=this.time
   const reach=start+duration(l.park,a,l.manual),lift=reach+1.74
   const arrive=lift+2.28+duration(a,b,l.manual),seat=arrive+2.28
   u.state=put?'put':'get';u.slot=slot;slot.u=u
   l.crane={a,b,origin:l.park,start,reach,lift,arrive,seat,end:seat+1.74,u,put}
 }
 // How long a shipment runs to a gate, and when it passes the junction of the other gate if that lies on its way.
 way(l,d){
   const z=stageZ(l),run=toCentre(l,d.z),other=this.docks.find(o=>o!==d),v=(other.z-z)/(d.z-z)
   return {run:3.6+run,other,pass:v>0&&v<1?3.6+run*unramp(v):0}
 }
 // Every shipment gets a time slot at each junction it touches. The slots keep their order, so nobody meets anybody
 // on the piece between the gates. The start is free again as soon as the shipment has left it.
 start(l,d,ready){
   const {run,other,pass}=this.way(l,d)
   return Math.max(this.time,this.routes[l.manual?1:0],d.free-run,ready-run-7.72,pass?other.free-pass:0)
 }
 // The other gate takes over while the own one changes its lorry or is closed, if the goods are gone sooner that way.
 choose(l){
   const at=d=>d.halt?Infinity:this.start(l,d,d.ready(l.manual,this.time))+this.way(l,d).run,[a,b]=l.manual?[...this.docks].reverse():this.docks
   return at(a)<=at(b)+detour?a:b
 }
 reserve(u){
   const l=u.l,d=this.choose(l),tail=l.manual?3*spacing:0
   if(d.halt)return
   const {run,other,pass}=this.way(l,d)
   u.go=this.start(l,d,d.book(u,this.time))
   d.free=u.go+run+tail+3.96
   if(pass)other.free=u.go+pass+tail+5.96
   this.routes[l.manual?1:0]=u.go+tail+3.7
   if(u.go>this.time+.2)this.stats.delayed++
   d.waits.push(u.go-this.time);if(d.waits.length>20)d.waits.shift()
   u.sent=u.go+run+tail+runTime(targetX(u,l.manual?3:0))
   u.stops=Array.from({length:l.manual?4:1},(_,j)=>u.go+run+spacing*j+runTime(targetX(u,j)))
   u.loaded=0
   u.trip.until=u.sent
 }
 // Seconds that the last shipments have waited in front of both gates.
 get wait(){const l=this.docks.flatMap(d=>d.waits);return l.reduce((a,b)=>a+b,0)/Math.max(1,l.length)}
 stock(l,sku){return l.slots.filter(s=>s.u?.sku===sku&&s.u.state!=='get').length+(l.incoming?.sku===sku?1:0)}
 // Free places of an aisle beyond those that replenishment may still fill: one pallet more than it keeps of each
 // article, counting the front one in the vehicle. Never below zero, so an aisle cannot fill up with wrong articles.
 room(l){
   const n=[0,1,2].map(k=>Math.max(0,keep+1-this.stock(l,k)-(k===l.front?1:0)))
   return l.slots.filter(s=>!s.blocked&&(!s.u||s.u.state==='get')).length-(l.incoming?2:1)-n[0]-n[1]-n[2]
 }
 // The article that an aisle is shortest of. Between equals the one with more open orders comes first.
 scarcest(l){
   const need=k=>this.stock(l,k)*8-l.queue.filter(q=>q.sku===k).length
   return [0,1,2].map(k=>mod(l.trucked+k,3)).sort((a,b)=>need(a)-need(b))[0]
 }
 tick(){
   const t=this.time,y=this.yard
   y.step(t,.05)
   for(const d of this.docks)d.update(t)
   if(y.mode==='clear'&&t>=y.next){
     const l=this.lanes[0],u=this.create(l,(this.stats.returns+1)%3)
     u.restock='RMA-'+fmt(this.stats.returns+1)
     this.stats.arrivals++;this.stats.returns++
     y.book(u,t)
   }
   for(const l of this.lanes){
     if(t>=l.next&&l.queue.length<4){
       l.queue.push({id:'AU-'+fmt(++this.num),sku:Math.floor(l.dice()*3),created:t})
       this.stats.requests++;l.issued++
       l.next=t-(l.manual?253:238)*Math.log(1-l.dice())
     }
     const c=l.crane
     if(c&&t>=c.end){
       l.park=[c.b[0],c.b[1],l.z];l.crane=null
       const u=c.u
       if(c.put){
         u.state='stock';u.stored=t;this.stats.stored++
         if(u.rma)this.stats.restored++
       }else{
         u.slot.u=null;u.state='output';l.output=u;u.out=t
         u.buffer=t+(l.manual?packAt+13.7:autoBuffer)
         if(l.manual){l.split=t+pickAt;l.job=u}
       }
     }
     const staging=l.output
     if(staging){
       if(t>=staging.buffer&&!Number.isFinite(staging.go))this.reserve(staging)
       if(t>=staging.go+(l.manual?3*spacing+3.7:3.7))l.output=null
     }
     if(!l.crane){
       const waiting=l.incoming
       const available=l.slots.find(s=>!s.u&&!s.blocked)
       const request=l.queue[0]
       const pick=request&&l.slots.filter(s=>!s.blocked&&s.u?.state==='stock'&&s.u.sku===request.sku).sort((a,b)=>a.u.stored-b.u.stored)[0]
       if(waiting&&t>=waiting.ready&&available&&(!pick||l.output||l.last==='get')){
         const open=l.slots.filter(s=>!s.u&&!s.blocked)
         this.move(l,waiting,open[mod(l.arrivals,open.length)],true)
         l.incoming=null;l.last='put'
       }else if(pick&&!l.output){
         pick.u.order=l.queue.shift()
         this.move(l,pick.u,pick,false);l.last='get'
       }
     }
     if(!l.incoming&&t>=l.clearAt&&(!l.crane||!l.crane.put||t>l.crane.lift+2.3)){
       if(l.i===0&&y.mode==='ready'&&y.safe&&this.room(l)>0){
         l.incoming=y.load;y.mode='unloading';y.clock=t
         y.load.start=t;y.load.ready=t+27.05+transferDelay(y.load)+y.load.hold
         l.arrivals++;this.stats.holds++
         continue
       }
       if([0,1,2].every(k=>this.stock(l,k)>=keep))continue
       const old=l.manual&&[...this.units].find(v=>v.l===l&&!v.returned&&t>=v.out+pickAt+splitTime+2.1+emptyRun)
       if(l.manual&&!old)continue
       // The vehicle decides the order: the front load comes first. What stands behind it is only fixed now, by what is short.
       const u=this.create(l,l.front),full=l.manual?perContainer/4:lorryStock
       u.load=l.trucked++%full
       if(l.trucked%full===0){l.swapAt=t+(l.manual?20:forkEnd+1);l.clearAt=l.swapAt+swapTime+(l.manual?27:2)}
       if(old){
         old.returned=true;u.carrier=old.carrier;this.stats.empties++
       }else l.truckAt=t
       u.hold=mod(l.arrivals+l.i,5)===1?13:0
       u.ready=t+27.05+transferDelay(u)+u.hold;u.restock='NS-'+fmt(+u.id.slice(3))
       this.stats.arrivals++;l.arrivals++
       if(u.hold)this.stats.holds++
       l.incoming=u;l.front=this.scarcest(l)
     }
   }
   for(const u of this.units)if(u.state==='output'){
     while(u.stops&&u.loaded<u.stops.length&&t>=u.stops[u.loaded]){
       u.trip.loaded++;u.loaded++
     }
     if(t>=u.sent&&!u.delivered){
       u.delivered=true;this.stats.shipped++
       if(u.loaded!==u.stops.length)throw Error('Incomplete load '+u.id)
       this.stats.cases+=u.l.manual?4:12
     }
     // A returned carrier is handed directly to the next replenishment above.
     if(u.delivered&&t>=u.trip.gone&&(!u.l.manual||u.returned))this.units.delete(u)
   }
 }
 advance(dt){
   const end=this.time+dt
   if(!this.nextTick)this.nextTick=0
   while(this.nextTick*.05<=end+1e-8){this.time=this.nextTick++*.05;this.tick()}
   this.time=end
 }
}
