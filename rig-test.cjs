// Standalone bind-pose and real, deformed mesh collision regression (no renderer).
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('warehouse.js','utf8')
const setup=`
import * as F from './flow.js'
import * as T from 'three'
import {makeCrew} from './crew.js'
const scene=new T.Scene(),fleetUpdates=[],operators=[]
const V=T.Vector3,upAxis=new V(0,1,0),sides=[-1,1],ease=T.MathUtils.smoothstep
const solid=()=>{},employee=(p,i)=>makeCrew(p,i,()=>{},()=>{})
function group(x=0,y=0,z=0,p=scene){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
`
const test=`
// The twelve stations take from every place in the tote. Each one sees two of the eight.
const taken=new Set()
for(const i of process.env.RIG?[+process.env.RIG]:Array.from({length:F.lanes},(_,i)=>i)){
 const sample=F.order(i,40)
 picker(sample.sx,i)
 const op=operators.at(-1),{worker,update}=op.userData
 const skin=worker.draw.find(m=>m.name==='skin')
 const mesh=skin.geometry,ids=[[],[]]
 // Wrist, palm and finger bones of the left and the right hand.
 for(let n=0;n<mesh.attributes.position.count;n++){
   const k=mesh.attributes.skinIndex.getX(n)
   if(k===17||k===20)ids[k===20?1:0].push(n)
   else if(k>=23&&k<=52)ids[(k-23)%2].push(n)
 }
 const b=new V(),clear={wall:1,panel:1,bench:1,carton:1,pack:1,next:1},where={}
 const least=(key,d,q,side,k)=>{if(d<clear[key]){clear[key]=d;where[key]=[+q.toFixed(3),side?'right':'left',k]}}
 // Signed distance to an axis-aligned box.
 const block=(x,y,z,w,h,d)=>Math.max(Math.abs(b.x-x)-w/2,Math.abs(b.y-y)-h/2,Math.abs(b.z-z)-d/2)
 let maxGap=0
 for(let n=0;n<(i>3&&i<8?3:2);n++){
   const o=F.order(i,40+n);taken.add(o.picked)
   // Four stations are watched for the whole cycle, one per figure, the others while the hands are in the tote.
   for(let frame=0;frame<(i>3&&i<8?201:92);frame++){
     const q=(i>3&&i<8?24.4:25)+frame/40
     update(o.at+q)
     op.updateMatrixWorld(true)
     const pose=F.articlePose(o,q),carton=F.cartonPose(o,q)
     const a=Math.cos(pose[3]||0),d=Math.sin(pose[3]||0)
     const c=Math.cos(F.pickAngle),s=Math.sin(F.pickAngle)
     // What still lies in the tote around the article.
     const rest=q<27?Array.from({length:F.perTote-1-o.picked},(_,j)=>F.lyingPose(o,o.picked+1+j,q)):[]
     for(const side of [0,1]){
      let touch=10
      for(const k of ids[side]){
        skin.getVertexPosition(k,b)
        assert(Number.isFinite(b.x+b.y+b.z))
        b.add(op.position)
        const dy=b.y-pose[1],dz=b.z-pose[2]
        const sep=Math.max(Math.abs(b.x-pose[0])-.071,Math.abs(a*dy+d*dz)-.076,Math.abs(a*dz-d*dy)-.093)
        if(q>=26&&q<=F.dropTime-.04)touch=Math.min(touch,sep)
        if(q>=25&&q<=27.9)least('pack',sep,q,side,k)
        const px=b.x-o.sx,h=b.y-F.pickY,z=b.z-F.pickZ
        const localH=c*h+s*z,localZ=c*z-s*h,dx=Math.abs(px-F.sourceX)
        for(const r of rest){const h=Math.cos(r[3]),f=Math.sin(r[3]),y=b.y-r[1],z=b.z-r[2];least('next',Math.max(Math.abs(b.x-r[0])-.071,Math.abs(h*y+f*z)-.076,Math.abs(h*z-f*y)-.093),q,side,k)}
       least('wall',Math.max(dx-.347,Math.abs(localZ)-.249,.032-localH,localH-.324,Math.min(.313-dx,.215-Math.abs(localZ))),q,side,k)
        least('panel',Math.max(Math.abs(b.z-20.65)-.052,Math.abs(b.y-1.144)-.045),q,side,k)
        least('bench',block(o.sx,.796,21.108,3.206,.406,.129),q,side,k)
        if(q>25&&q<28.9){
         const cy=carton[1]+.019+.1225
         for(const e of [-1,1]){
          least('carton',block(carton[0]+e*.264,cy,carton[2],.006,.245,.357),q,side,k)
          least('carton',block(carton[0],cy,carton[2]+e*.1755,.534,.245,.006),q,side,k)
         }
         for(let m=o.first;m<o.n;m++)least('carton',block(carton[0]+F.order(o.i,m).offset,carton[1]+.095,carton[2],.142,.152,.186),q,side,k)
        }
      }
      if(touch<1)maxGap=Math.max(maxGap,touch)
     }
   }
 }
 console.log(worker.rig.name,ids.map(a=>a.length),'samples per hand',clear,'largest gap',maxGap,JSON.stringify(where))
 if(!process.env.REPORT){
  assert(clear.wall>0&&clear.panel>.04,'Contact with tote or bench')
  assert(clear.next>-.002,'Fingers in the next article')
  assert(clear.bench>-.001,'Hand in the worktop')
  assert(clear.carton>0,'Hand in the carton wall or in a packed article')
  assert(clear.pack>-.004&&maxGap<.004,'No firm grip on box')
 }
 assert(worker.skeleton.bones.length===55)
}
if(!process.env.RIG)assert.equal(taken.size,F.perTote)
`
eval(require('esbuild').buildSync({stdin:{contents:setup+source.slice(source.indexOf('function picker(x,i)'),source.indexOf('stations.forEach((x,i)=>{picker(x,i)'))+test,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)
