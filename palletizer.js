// Four-axis palletising robot. Two parallelogram linkages keep the tool plate
// level, so only the shoulder and elbow angles have to be solved.
import {machine} from './machines.js'

export const shoulder=[.28,1.42],links=[1.15,1.60],flange=.17,toolDepth=.459
const rear=[-.34,.10],top=[.10,.30]
export function solve(dist,height){
 const x=dist-flange-shoulder[0],y=height-shoulder[1],[a,b]=links
 const r=Math.min(a+b-.02,Math.hypot(x,y)),base=Math.atan2(y,x)
 const lower=base+Math.acos((a*a+r*r-b*b)/(2*a*r))
 const ex=a*Math.cos(lower),ey=a*Math.sin(lower)
 return {lower,fore:Math.atan2(y-ey,x-ex),elbow:[shoulder[0]+ex,shoulder[1]+ey]}
}
export function palletizer(T,daylight,group,tube,box,K,x,z){
 const base=group(x,0,z)
 const add=(part,parent,px=0,py=0)=>{const g=group(px,py,0,parent);g.add(machine(part,daylight).clone());return g}
 add('RobotBase',base)
 const column=add('RobotColumn',base,0,.94)
 const plane=group(0,0,0,base)
 const arm=add('RobotArm',plane,...shoulder),link=add('RobotRear',plane,shoulder[0]+rear[0],shoulder[1]+rear[1])
 const knee=add('RobotKnee',plane),fore=add('RobotFore',plane),rod=add('RobotTop',plane)
 const wrist=add('RobotWrist',plane),tool=add('RobotTool',wrist,flange,-.15)
 // Dress pack loops at both moving joints. Every loop is a short Bezier chain.
 const loops=[[9,.034],[8,.030]].map(([n,r])=>Array.from({length:n},()=>{
  const g=group(0,0,0,plane);tube(0,0,0,r*2,1.12,r*2,K,g);return g
 }))
 const p=new T.Vector3(),q=new T.Vector3(),d=new T.Vector3(),up=new T.Vector3(0,1,0)
 const bezier=(o,a,b,c,e,t)=>{const s=1-t;return o.set(0,0,0).addScaledVector(a,s*s*s).addScaledVector(b,3*s*s*t).addScaledVector(c,3*s*t*t).addScaledVector(e,t*t*t)}
 const ctrl=Array.from({length:4},()=>new T.Vector3())
 const along=(v,o,angle,a,h,depth)=>v.set(o[0]+a*Math.cos(angle)-h*Math.sin(angle),o[1]+a*Math.sin(angle)+h*Math.cos(angle),depth)
 function hang(chain){
  chain.forEach((g,i)=>{
   bezier(p,...ctrl,i/chain.length);bezier(q,...ctrl,(i+1)/chain.length)
   g.position.lerpVectors(p,q,.5);d.subVectors(q,p);g.scale.y=d.length();g.quaternion.setFromUnitVectors(up,d.normalize())
  })
 }
 return {tool,wrist,pose(angle,dist,height,toolAngle){
  const {lower,fore:f,elbow:e}=solve(dist,height)
  column.rotation.y=plane.rotation.y=angle;tool.rotation.y=toolAngle
  arm.rotation.z=link.rotation.z=lower
  knee.position.set(...e,0)
  fore.position.set(...e,0);fore.rotation.z=f
  rod.position.set(e[0]+top[0],e[1]+top[1],0);rod.rotation.z=f
  wrist.position.set(dist-flange,height,0)
  along(ctrl[0],shoulder,lower,links[0]*.74,.155,.165);along(ctrl[1],shoulder,lower,links[0]*1.06,.17,.235)
  along(ctrl[2],e,f,-.10,.30,.225);along(ctrl[3],e,f,.24,.115,.10);hang(loops[0])
  along(ctrl[0],e,f,links[1]-.30,.085,.075);along(ctrl[1],e,f,links[1]+.02,.20,.20)
  ctrl[2].set(dist+.05,height+.17,.20);ctrl[3].set(dist+.02,height-.17,.05);hang(loops[1])
 }}
}
