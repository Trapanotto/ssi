// Reach truck in the pallet reserve. It fetches pallets from the handover place into
// the racking and brings others back: turn on the spot in the aisle, drive up, raise
// the mast, reach out, take the load, draw it in, lower, turn, travel.
import * as T from 'three'
import {mobilePose} from './crew.js'

const PI=Math.PI,sides=[-1,1],AISLE=57.28,FACE=58.53
export const levels=[0,1.873,3.746,5.619]
// Places in the racking the truck looks after: x, level. The last ones start empty.
export const places=[[52.125,2],[47.875,1],[42.125,2],[50.675,3],[37.875,1],[43.475,1]].map(([x,k])=>({x,k,z:59}))
export const handover={x:57.35,z:AISLE}
const RIM=.68,red=0xb3261f,largeWheel=new T.CylinderGeometry(.5,.5,1,28)
const ease=u=>u*u*u*(u*(u*6-15)+10)

export function buildReachTruck(api){
 const {goods,scene,box,tube,glow,group,sign,logoPlate,line,shadow,range,round,cube,cyl,palletWood,employee,machine,daylight,pallet,K,D,W,S,Y}=api
 const p=group(0,0,0),dark=0x2b3137,grey=0x59636b
 // Chassis: battery box, motor cover, two support arms with load wheels.
 box(0,.365,-1.03,1.27,.43,.92,Y,p,0,round);box(.40,.74,-1.03,.47,.34,.92,Y,p,0,round);box(.40,.915,-1.05,.45,.03,.84,dark,p,0,round)
 for(const z of [-1.465,-.595])box(-.24,.73,z,.79,.32,.05,Y,p,0,round);box(-.60,.44,-1.03,.10,.03,.50,K,p)
 box(0,.40,-.50,1.24,.56,.22,grey,p,0,round);box(0,.74,-.50,1.14,.10,.18,dark,p)
 for(const s of sides){
  box(s*.545,.185,-.28,.16,.17,.50,Y,p,0,round);for(const e of sides)box(s*.545+e*.072,.215,.10,.016,.23,.36,Y,p);box(s*.545,.322,.10,.16,.014,.36,Y,p);tube(s*.545,.15,.11,.30,.115,.30,0xb5642f,p,PI/2,0,largeWheel);tube(s*.545,.15,.11,.20,.122,.20,grey,p,PI/2);tube(s*.545,.15,.11,.06,.17,.06,S,p,PI/2)
  const y=s<0?.40:.60;box(s*.638,y,-1.05,.012,s<0?.24:.30,.62,dark,p);sign('RT  16',s*.6455,y+.01,-1.05,.34,.11,p,s*PI/2,'#2b3137','#f3f3f0')
  if(s>0)logoPlate(s*.6455,.82,-1.05,.42,p,s*PI/2)
 }
 for(let i=0;i<5;i++)box(0,.36+i*.07,-1.494,.7,.028,.012,dark,p)
 for(const s of sides){glow(s*.48,.66,-1.492,.11,.06,.012,0xff3a22,p);glow(s*.48,.58,-1.492,.11,.03,.012,0xffb24a,p)}
 tube(0,.17,-1.12,.34,.16,.34,K,p,PI/2);tube(.42,.075,-1.22,.15,.06,.15,K,p,PI/2);box(0,.24,-1.0,1.1,.18,.8,dark,p)
 // Overhead guard on four posts, bars across, beacon and blue spot.
 for(const [x,z] of [[-.58,-1.40],[.58,-1.40],[-.58,-.52],[.58,-.52]])box(x,1.52,z,.055,1.24,.07,dark,p)
 for(const s of sides)box(s*.58,2.15,-.96,.06,.06,.98,dark,p);for(let i=0;i<8;i++)box(0,2.15,-1.40+i*.126,1.12,.035,.045,dark,p)
 const beacon=group(.45,2.235,-1.36,p);tube(0,0,0,.09,.10,.09,0xff9a1e,beacon);const flash=group(.45,2.235,-1.36,p);glow(0,0,0,.075,.09,.075,0xffb040,flash)
 // Cabin: floor, seat facing left, console with levers, screen.
 box(-.18,.60,-.98,.86,.05,.70,dark,p);box(.28,.97,-.98,.10,.62,.48,dark,p,0,round,undefined);box(.02,.955,-.98,.46,.20,.48,dark,p,0,round);box(.06,.74,-.98,.34,.26,.40,K,p)
 for(const e of sides)box(-.47,.655,-.98+e*.12,.12,.02,.09,grey,p,-.35);box(-.10,1.345,-1.315,.44,.055,.11,K,p,0,round);box(.10,1.13,-1.315,.05,.42,.06,dark,p)
 for(let i=0;i<4;i++){tube(-.30+i*.028,1.40,-1.345+(i%2)*.03,.010,.07,.010,S,p);tube(-.30+i*.028,1.44,-1.345+(i%2)*.03,.020,.022,.020,i?K:red,p)}
 box(-.52,1.22,-1.33,.05,.22,.30,K,p,0,round);glow(-.489,1.22,-1.33,.006,.16,.23,0x9fd6e8,p)
 // Mast on its carriage: outer frame, two inner frames, fork carriage.
 const reach=group(0,0,-.30,p),inner=group(0,0,0,reach),upper=group(0,0,0,reach),fork=group(0,0,0,reach)
 for(const s of sides){
  box(s*.36,1.33,0,.075,2.36,.13,dark,reach);box(s*.285,1.36,.01,.06,2.30,.10,grey,inner);box(s*.215,1.38,.02,.055,2.26,.08,S,upper)
  tube(s*.31,1.30,-.075,.055,2.2,.055,S,inner);tube(s*.31,.75,-.075,.075,1.2,.075,dark,reach)
 }
 for(const y of [.22,2.46])box(0,y,-.03,.80,.09,.09,dark,reach);box(0,2.49,0,.62,.07,.09,grey,inner);box(0,.30,0,.62,.07,.07,grey,inner);box(0,2.49,.02,.47,.06,.07,S,upper)
 for(const x of [-.07,.07])tube(x,1.4,-.02,.02,2.1,.02,K,upper)
 for(const y of [.10,.50])box(0,y,.065,.86,.09,.035,dark,fork);for(const x of [-.38,-.19,0,.19,.38])box(x,.74,.065,.03,.50,.03,dark,fork);box(0,1.0,.065,.80,.035,.03,dark,fork)
 for(const s of sides){box(s*.25,.30,.10,.10,.60,.035,grey,fork);box(s*.25,.012,.56,.10,.035,.95,grey,fork)}
 shadow(0,-.7,1.9,2.6,p);shadow(0,-.95,1.3,1.1,p)
 // Steering knob, driver with the right hand at the levers.
 const seat=group(.10,.62,-.98,p);seat.rotation.y=PI/2
 const column=group(0,.811,-.406,seat);column.rotation.set(-.47,PI,0,'YXZ');const wheel=machine('Steering',daylight).clone();wheel.position.set(0,0,0);wheel.scale.set(RIM,1,RIM);column.add(wheel);tube(0,.55,-.46,.05,.44,.05,dark,seat,0,-.30)
 const drive=mobilePose(employee(seat,8),true)
 // Loads: four pallets share six places and the handover square.
 const loads=[['wrapped',0],['white',1],['appliance',2],['sacks',3]].map(([kind,i])=>{
  const g=group(0,0,0),k=goods.pick(i+3,2,5,[kind]);pallet(0,0,0,0,g);goods.put({...k,light:k.geometry},0,.168,0,g)
  return {g,at:null}
 })
 loads.forEach((l,i)=>{l.at=i<3?places[i]:handover})
 const settle=l=>{const a=l.at;if(a===handover){l.g.position.set(a.x,0,a.z);l.g.rotation.y=PI/2}else{l.g.position.set(a.x,levels[a.k]+.012,a.z);l.g.rotation.y=0}}
 loads.forEach(settle)
 line(handover.x,handover.z-.86,1.5,.07);line(handover.x,handover.z+.86,1.5,.07);for(const s of sides)line(handover.x+s*.74,handover.z,.07,1.78)
 sign('ÜBERGABE  STAPLER',handover.x,.013,handover.z+1.12,1.7,.20,scene,0,'#00000000','#ffd400',-PI/2)
 // a = PI/2: forks towards +x, a = 0: forks towards the rack.
 const m={x:46,z:AISLE,a:PI/2,lift:.30,reach:0,held:null,busy:0,look:0,steer:0,task:0,wait:3,state:'',moves:0}
 let steps=[],now=null
 const go=(key,to,speed,then)=>({key,to,speed,then})
 // Steps for one trip to a place, with or without a load on the forks.
 function visit(at,take){
  const l=take?loads.find(l=>l.at===at):null,floor=at===handover,h=floor?0:levels[at.k]+.012,out=[]
  const low=h+.062,high=h+(floor?.30:.16),carry=.32
  // Up and down it goes in front of the rack, load and forks clear of the beams, and only then closer.
  // With the mast out the middle of the load lies .95 m ahead of the truck, exactly over its place.
  if(floor){out.push(go('x',at.x-.47-1.36+.02,1.7),go('lift',take?low:high,.38))}
  else out.push(go('x',at.x,1.9),go('a',0,.62),go('z',FACE-.80,.55),go('lift',take?low:high,.42),go('z',at.z-.95,.25))
  if(floor)out.push(go('x',at.x-.95,.5))
  out.push(go('reach',.66,.30,()=>{if(take){m.held=l;l.at=null}}),go('lift',take?high:low,.16,()=>{if(!take){const c=m.held;m.held=null;c.at=at;settle(c)}}),go('reach',0,.30))
  if(floor)out.push(go('x',at.x-.47-1.36-.6,.6),go('lift',carry,.38))
  else out.push(go('z',AISLE,.55),go('lift',carry,.45),go('a',PI/2,.62))
  return out
 }
 function plan(){
  const t=m.moves++,on=loads.find(l=>l.at===handover),free=places.filter(q=>!loads.some(l=>l.at===q))
  if(on){const to=free[t*5%free.length];return [...visit(handover,true),...visit(to,false)]}
  const from=loads.filter(l=>l.at);const l=from[(t*7+1)%from.length];return [...visit(l.at,true),...visit(handover,false)]
 }
 const tip=()=>{const d=-.05+m.reach+(m.held?.95:.7);return [m.x+Math.sin(m.a)*d,m.z+Math.cos(m.a)*d]}
 const near=(x,z,r)=>{for(const d of [-1.05,-.35,.35,1.0]){if(Math.hypot(x-m.x-Math.sin(m.a)*d,z-m.z-Math.cos(m.a)*d)<r)return true}return false}
 function step(dt,eye){
  if(m.wait>0){m.wait-=dt;m.state='Wartet auf Auftrag';return}
  if(!now){
   if(!steps.length){if(m.done){m.done=false;m.wait=5+m.moves%3*4;return}steps=plan();m.done=true}
   now={...steps.shift()};now.from=m[now.key];now.t=0;now.time=Math.max(.05,Math.abs(now.to-now.from)/now.speed*1.35)
  }
  // Nobody stands in the way of a moving truck: it stops and carries on afterwards.
  if(eye&&now.key!=='lift'&&near(eye.x,eye.z,now.key==='x'?2.1:1.45))return
  const before=m[now.key];now.t=Math.min(now.time,now.t+dt);m[now.key]=now.from+(now.to-now.from)*ease(now.t/now.time)
  m.state={x:'Fahrt',z:'Einfahren',a:'Drehen',lift:'Heben',reach:'Schub'}[now.key]
  m.speed=(m[now.key]-before)/Math.max(1e-6,dt);m.key=now.key
  if(now.t>=now.time){now.then?.();now=null}
 }
 function view(t,eye){
  p.position.set(m.x,0,m.z);p.rotation.y=m.a
  const seen=(m.x-eye.x)**2+(m.z-eye.z)**2<90**2;p.visible=seen;if(!seen)return
  reach.position.z=-.30+m.reach
  // Three-stage mast: the carriage runs free first, then the frames follow.
  const extra=Math.max(0,m.lift-1.55);inner.position.y=extra*.5;upper.position.y=extra;fork.position.y=m.lift
  flash.visible=t%1<.12
  if(m.held){
   const d=-.30+m.reach+.10+.47+.02;m.held.g.position.set(m.x+Math.sin(m.a)*d,m.lift-.062,m.z+Math.cos(m.a)*d);m.held.g.rotation.y=m.a
  }
  if((m.x-eye.x)**2+(m.z-eye.z)**2>45**2)return
  const lifting=!m.wait||m.wait<=0?m.key==='lift'||m.key==='reach':false
  const goal=m.wait>0?.25*Math.sin(t*.3):m.key==='x'?(m.speed>0?-1.05:1.05):m.key==='a'?.5:-1.0
  m.look+=(goal-m.look)*.06;m.busy+=((lifting?1:0)-m.busy)*.08;m.steer+=((m.key==='a'&&m.wait<=0?1.1:0)-m.steer)*.05
  drive.life=t;drive.lever=1;drive.rim=RIM;drive.press=m.busy;drive.nod=lifting&&m.lift>2?.24:0
  wheel.rotation.y=m.steer
  drive(0,-.406,.811,.144,0,0,m.look,m.steer)
 }
 return {m,loads,step,view,near,tip,blocked:(x,z)=>near(x,z,.80)||loads.some(l=>l.at===handover&&Math.abs(x-handover.x)<.80&&Math.abs(z-handover.z)<.90)}
}
