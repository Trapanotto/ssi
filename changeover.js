// Trailer exchange at the parcel doors WA 09 and WA 11, about ten minutes from the last carton of
// one lorry to the first of the next. Everything is a function of u, the seconds since the last
// carton is stacked, so tracking, tests and time jumps always see the same lorry and the same people.
const clamp=u=>Math.min(1,Math.max(0,u))
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)}
const mix=(a,b,u)=>a+(b-a)*u
// ---- The lorry in the east yard. Given is the path of the trailer axles; kingpin and front wheels
// follow from its curvature, so nothing slides sideways, forwards or in reverse.
export const axle=82.94
const draw=91.63-axle,wheelbase=3.06,step=.1
// Lanes behind the freight building and in front of the doors. South of 'bay' the way in leads across to the approach.
const laneOut=153,laneIn=147,cross=133,far=-150,bay=-82
function trace(x,z,yaw,parts){
 const path=[[x,z,yaw,0]]
 // parts: [length, curvature at the end], in between the steering wheel is turned smoothly.
 let k=0
 for(const [length,to] of parts){
  const n=Math.max(1,Math.round(length/step)),h=length/n,from=k
  for(let i=1;i<=n;i++){
   const a=path.at(-1),c=mix(from,to,smooth((i-.5)/n)),b=a[2]+h*c/2
   path.push([a[0]+h*Math.cos(b),a[1]+h*Math.sin(b),a[2]+h*c,mix(from,to,smooth(i/n))]);path.at(-1).h=h
  }
  k=to
 }
 let s=0;for(const p of path)p.s=s+=p.h||0
 return path
}
// A bend by the angle a: the steering is turned in and back over the length r.
const bend=(a,radius,r)=>{const k=Math.sign(a)/radius,l=Math.abs(a)*radius-r;return [[r,k],[l,k],[r,0]]}
const shift=(path,dx,dz)=>{for(const p of path){p[0]+=dx;p[1]+=dz}return path}
function at(path,s){
 s=Math.min(Math.max(0,s),path.at(-1).s);let a=0,b=path.length-1
 while(b-a>1){const m=a+b>>1;if(path[m].s<=s)a=m;else b=m}
 const p=path[a],q=path[b],u=clamp((s-p.s)/(q.s-p.s||1));return [0,1,2,3].map(i=>mix(p[i],q[i],u))
}
const ways=new Map()
// Out: straight ahead, left into the northbound lane, away behind the freight building.
// In: down the lane, across to the approach, left in front of the door until everything is in line.
function way(z){
 if(ways.has(z))return ways.get(z)
 const turn=bend(-Math.PI/2,14,13),corner=trace(0,0,0,turn).at(-1)
 const out=trace(axle,z,0,[[laneOut-corner[0]-axle,0],...turn,[z+corner[1]-far,0]])
 const side=Math.acos(1-(laneIn-cross)/80),s=[...bend(side,40,12),...bend(-side,40,12)],drift=trace(0,0,Math.PI/2,s).at(-1)
 const left=trace(0,0,Math.PI/2,bend(-Math.PI/2,14,13)).at(-1),into=[[z-left[1]-(bay+drift[1]),0],...bend(-Math.PI/2,14,13),[2,0]]
 const come=trace(cross-drift[0],far,Math.PI/2,[[bay-far,0],...s,...into])
 // Rounding of the bends is taken out at the far end, where nobody sees it.
 shift(come,0,z-come.at(-1)[1])
 return ways.set(z,{out,come,back:come.at(-1)[0]-axle}).get(z)
}
// Speeding up and braking at a, at most v. Distance after t seconds, and the time a distance takes.
const lasts=(d,v,a)=>d>v*v/a?d/v+v/a:2*Math.sqrt(d/a)
const run=(t,d,v,a)=>{const T=lasts(d,v,a),w=Math.min(v,a*T/2),r=w/a;return t<=0?0:t>=T?d:t<r?a*t*t/2:t>T-r?d-a*(T-t)**2/2:w*(t-r/2)}
const yardSpeed=4.2,pull=.5,reverseSpeed=1.5,ease=.25
// d is the distance travelled since the last time in the dock, for the wheels.
const pose=(path,s,d)=>{
 const [x,z,yaw,k]=at(path,s),change=(at(path,s+.12)[3]-at(path,s-.12)[3])/.24,r=draw*k
 return {x,z,yaw,joint:Math.atan(r),steer:Math.atan(wheelbase*(k+draw*change/(1+r*r))/Math.sqrt(1+r*r)),d}
}
// ---- Times. The trailer has a roller door. It is pulled down and pushed up from the ramp, nobody has to climb into the yard.
export const times={sill:2.9,strap:[3.9,6.7],sealed:9,lip:[14.4,18.9],door:[19.4,27.9],leave:30,go:47,dock:530}
const forth=z=>way(z).come.at(-1).s
const backing=z=>lasts(way(z).back,reverseSpeed,ease),driving=z=>lasts(forth(z),yardSpeed,pull)
export const gone=z=>times.go+lasts(way(z).out.at(-1).s,yardSpeed,pull)
export const comes=z=>times.dock-backing(z)-5-driving(z)
// After docking: wheels locked, door, leveller, roller door, then the belt drives in.
const d=times.dock
export const opening={door:[d+6,d+14.5],lip:[d+15,d+19.5],strap:[d+24.6,d+27.4],belt:d+28,home:d-7}
// Grip at the end of the strap of the roller door: hanging, pulled down, dropped, picked up and let up again.
const strapUp=1.95,strapDown=.62
export const grip=u=>u<200?mix(mix(strapUp,strapDown,smooth((u-times.strap[0])/(times.strap[1]-times.strap[0]))),.12,smooth((u-times.sealed-.1)/.4)):mix(mix(.12,strapDown,smooth((u-opening.strap[0]+.55)/.5)),strapUp,smooth((u-opening.strap[0])/(opening.strap[1]-opening.strap[0])))
export function exchange(z,u){
 const shut=smooth((u-times.door[0])/(times.door[1]-times.door[0])),up=smooth((u-opening.door[0])/(opening.door[1]-opening.door[0]))
 const level=(a,b)=>smooth((u-a)/(b-a)),half=u<200
 const g={door:half?1-shut:up,bridge:half?1-level(...times.lip):level(...opening.lip),curtain:half?1-level(...times.strap):level(...opening.strap),away:u>=gone(z),rig:null,moving:false,docked:true,state:'open'}
 g.next=u>=gone(z)
 if(u<0||u>=opening.belt)return {...g,door:1,bridge:1,curtain:1}
 const {out,come,back}=way(z)
 if(u<times.go){g.state=u<times.door[1]?'closing':'released';return g}
 if(u<gone(z)){const s=run(u-times.go,out.at(-1).s,yardSpeed,pull);return {...g,rig:pose(out,s,s),moving:true,docked:s<.001,state:'leaving'}}
 if(u<comes(z))return {...g,docked:false,state:'empty'}
 const q=u-comes(z),forward=driving(z)
 if(q<forward){const s=run(q,forth(z),yardSpeed,pull);return {...g,rig:pose(come,s,s-forth(z)+back),moving:true,docked:false,state:'arriving'}}
 if(u<times.dock){const s=back-run(q-forward-5,back,reverseSpeed,ease);return {...g,rig:{x:axle+s,z,yaw:0,joint:0,steer:0,d:s},moving:q>forward+5,docked:false,state:'backing'}}
 g.state=u<opening.door[0]?'docked':'opening'
 return g
}
// ---- On foot between the two doors, over the stairs above the pallet line of WA 10.
export const stairs={x:59.3,z:35,top:2.85,half:1.15,run:2.95,steps:15}
const flight=z=>stairs.half+stairs.run-Math.abs(z-stairs.z),tread=stairs.run/stairs.steps
export const climb=z=>stairs.top*clamp(flight(z)/stairs.run)
// Height below a foot. The lowest of the steps is the floor itself.
export const footing=z=>{const v=flight(z)/tread;return v<.5?0:v<1.5?climb(stairs.z+stairs.half+stairs.run-1.5*tread)*(v-.5):climb(z)}
const pace=1.32,onStairs=.38
// One stair per step: this fixes the length of the stride and the phase in which the first foot lands.
const gait=5.2,shortStep=tread*gait/Math.PI
// Rounded corners, a slower pace on the stairs, time and place in one table. from and to are the directions
// in which somebody stands before and after: whoever has to turn round does so on the spot first.
export function walk(points,from,to){
 const p=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const [a,b,c]=[points[i-1],points[i],points[i+1]],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lb=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(.9,la*.45,lb*.45)
  const s=[b[0]+(a[0]-b[0])*r/la,b[1]+(a[1]-b[1])*r/la],e=[b[0]+(c[0]-b[0])*r/lb,b[1]+(c[1]-b[1])*r/lb]
  for(let k=0;k<=8;k++){const u=k/8;p.push([0,1].map(j=>(1-u)**2*s[j]+2*u*(1-u)*b[j]+u*u*e[j]))}
 }
 p.push(points.at(-1))
 const list=[{x:p[0][0],z:p[0][1],s:0,t:0}]
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/.05))
  for(let k=1;k<=n&&l>1e-9;k++)list.push({x:mix(a[0],b[0],k/n),z:mix(a[1],b[1],k/n),s:list.at(-1).s+l/n,t:0})
 }
 const total=list.at(-1).s
 list.forEach((a,i)=>{
  if(!i)return
  // Starts and stops within a step, and is already slower when the first stair comes.
  const steep=Math.abs(a.x-stairs.x)<.5?smooth((stairs.half+stairs.run+.5-Math.abs(a.z-stairs.z))/.5)*smooth((Math.abs(a.z-stairs.z)-stairs.half+.25)/.5):0
  const v=Math.min(mix(pace,onStairs,steep),Math.sqrt(.04+2*1.5*Math.min(a.s,total-a.s+.02)))
  a.v=v;a.steep=steep;a.t=list[i-1].t+(a.s-list[i-1].s)/v
 })
 list[0].v=0;list[0].steep=0
 // Phase of the legs. On the level it is stretched a little, so that a foot meets the first stair of the next flight.
 const onFlight=a=>Math.abs(a.x-stairs.x)<.5&&flight(a.z)>0&&flight(a.z)<stairs.run
 let level=0
 list.forEach((a,i)=>{
  if(!i){a.step=0;return}
  const b=list[i-1],on=onFlight(a)
  a.stride=mix(clamp(a.v/1.1),shortStep,a.steep);a.step=b.step+(a.s-b.s)*gait/(on?shortStep:Math.max(.35,a.stride))
  if(on&&!onFlight(b)){
   const off=Math.PI/2-b.step-Math.PI*Math.round((Math.PI/2-b.step)/Math.PI),from=list[level].s,span=b.s-from
   for(let k=level;k<i;k++)list[k].step+=off*(list[k].s-from)/span
   a.step=b.step+(a.s-b.s)*gait/shortStep
  }
  if(!on)level=onFlight(b)?i:level
 })
 list[0].stride=0
 const find=t=>{let a=0,b=list.length-1;while(b-a>1){const m=a+b>>1;if(list[m].t<=t)a=m;else b=m}return a}
 const spot=s=>{const u=clamp(s/total)*(list.length-1);let i=Math.min(list.length-2,Math.floor(u));while(i>0&&list[i].s>s)i--;while(i<list.length-2&&list[i+1].s<s)i++;const a=list[i],b=list[i+1],w=clamp((s-a.s)/(b.s-a.s));return [mix(a.x,b.x,w),mix(a.z,b.z,w)]}
 const near=(a,b)=>a-2*Math.PI*Math.round((a-b)/(2*Math.PI)),last=list.at(-1).t
 // The shoulders look a little ahead around a corner.
 const heading=s=>{const p=spot(Math.max(0,s-.25)),q=spot(Math.min(total,s+.35));return Math.atan2(q[1]-p[1],q[0]-p[0])}
 const first=heading(0),end=heading(total),spin=(a,b)=>a===undefined?0:Math.max(0,Math.abs(near(a,b)-b)-.5)/2.1,t0=spin(from,first),t1=spin(to,end)
 return {time:t0+last+t1,length:total,at(t){
  const w=Math.min(Math.max(0,t-t0),last),i=find(w),a=list[i],b=list[i+1],u=clamp((w-a.t)/(b.t-a.t)),s=mix(a.s,b.s,u)
  let yaw=heading(s),stride=t>t0&&t<t0+last?mix(a.stride,b.stride,u):0,step=mix(a.step,b.step,u)
  if(from!==undefined)yaw=mix(near(from,yaw),yaw,smooth(t/(t0+.6)))
  if(to!==undefined)yaw=mix(yaw,near(to,yaw),smooth((t-t0-last+.6)/(t1+.6)))
  // Small steps on the spot while turning.
  if(t>0&&t<t0){stride=Math.max(stride,.3*smooth(t/.25)*smooth((t0-t)/.25+.4));step-=(t0-t)*4}
  if(t>t0+last&&t<t0+last+t1){const q=t-t0-last;stride=.3*smooth(q/.25+.4)*smooth((t1-q)/.25);step+=q*4}
  return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),s,yaw,v:t>t0&&t<t0+last?mix(a.v,b.v,u):0,steep:mix(a.steep,b.steep,u),step,stride}
 }}
}
