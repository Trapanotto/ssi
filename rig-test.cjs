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
for(let i=4;i<8;i++){
 const sample=F.order(i,40)
 picker(sample.sx,i)
 const op=operators.at(-1),{worker,update}=op.userData
 const skin=worker.draw.find(m=>m.name==='skin')
 const mesh=skin.geometry,ids=[]
 for(let n=0;n<mesh.attributes.position.count;n++){
   const k=mesh.attributes.skinIndex.getX(n)
   if(k===18||k===19||k===20||k>=23&&k<=52&&k%2===0)ids.push(n)
 }
 const palm=new V(),b=new V(),item=new V()
 const clear={wall:1,panel:1,pack:1}
 let maxGap=0
 for(let n=0;n<3;n++){
   const o=F.order(i,40+n)
   for(let frame=0;frame<161;frame++){
     const q=24.6+frame/40
     for(let fn of fleetUpdates.slice(-2))fn(o.at+q)
     op.updateMatrixWorld(true)
     const pose=F.articlePose(o,q)
     const a=Math.cos(pose[3]||0),d=Math.sin(pose[3]||0)
     const c=Math.cos(F.pickAngle),s=Math.sin(F.pickAngle)
     let touch=10
     for(let k of ids){
        skin.getVertexPosition(k,b)
        assert(Number.isFinite(b.x+b.y+b.z))
        b.add(op.position)
        if(q>=26&&q<=F.dropTime-.04){
          const dy=b.y-pose[1],dz=b.z-pose[2]
          const sep=Math.max(Math.abs(b.x-pose[0])-.071,Math.abs(a*dy+d*dz)-.076,Math.abs(a*dz-d*dy)-.093)
          touch=Math.min(touch,sep)
        }
        const px=b.x-o.sx
        const h=b.y-F.pickY,z=b.z-F.pickZ
        const localH=c*h+s*z,localZ=c*z-s*h
        const dx=Math.abs(px-F.sourceX)
        const edge=Math.max(dx-.347,Math.abs(localZ)-.249,.032-localH,localH-.324,Math.min(.313-dx,.215-Math.abs(localZ)))
        clear.wall=Math.min(clear.wall,edge)
        clear.panel=Math.min(clear.panel,Math.max(Math.abs(b.z-20.65)-.052,Math.abs(b.y-1.144)-.045))
     }
     if(touch<1){
       clear.pack=Math.min(touch,clear.pack)
       maxGap=Math.max(maxGap,touch)
     }
   }
 }
 console.log(worker.rig.name,ids.length,'samples per pose',clear,'gap',maxGap)
 assert(clear.wall>.02&&clear.panel>.04,'Contact with tote or bench')
 assert(clear.pack>-.004&&maxGap<.004,'No firm grip on box')
 assert(worker.skeleton.bones.length===55)
}
`
eval(require('esbuild').buildSync({stdin:{contents:setup+source.slice(source.indexOf('function picker(x,i)'),source.indexOf('stations.forEach((x,i)=>{picker(x,i)'))+test,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)
