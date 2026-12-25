const assert=require('node:assert/strict')
const {S,T,C}=(()=>{const module={exports:{}};eval(require('esbuild').buildSync({stdin:{contents:"import * as S from './stock.js';import * as C from './crew.js';import * as T from 'three';export {S,T,C}",resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text);return module.exports})()
const test=(i)=>{
 const op=new T.Group(),worker=C.makeCrew(op,i,()=>{},()=>{}),move=C.mobilePose(worker,false)
 const skin=worker.draw.find(m=>m.name==='skin'),mesh=skin.geometry,ids=[]
 for(let n=0;n<mesh.attributes.position.count;n++){
   const k=mesh.attributes.skinIndex.getX(n)
   if(k===16||k===17||k===19||k===20||k>=23&&k<53)ids.push(n)
 }
 const m=new T.Vector3()
 let clear=1,worst=0,handle=1,speed=0,hit,last,poses=0,records={},hardware=1
 const u={l:{i,z:0,manual:true},sku:1,out:0,go:Infinity,state:'output'}
 for(let n=-140;n<=560;n++){
   const t=S.pickAt+n/20,v=S.worker(u,t),tool=S.assist(u,t,v)
   const boxes=Array.from({length:4},(_,j)=>S.casePose(u,t,j)).map(([x,y,z,r=0])=>({x,y,z,c:Math.cos(r),s:Math.sin(r)}))
   if(last)speed=Math.max(speed,Math.hypot(tool.x-last.x,tool.y-last.y,tool.z-last.z)*20)
   last=tool
   if(tool.active){
     const box=boxes[v.j]
     assert(Math.abs(tool.y-box.y-.336)<.0001&&Math.hypot(box.x-tool.x,box.z-tool.z)<.0001)
     poses++
   }
   op.position.set(v.x,0,v.z);op.rotation.y=v.yaw;move(...tool.pose)
   op.updateMatrixWorld(true)
   // Evaluate the physical rods in world space, including the hand-off from
   // the cart to the lifting head. Never use the hand targets as references.
   const grip=[1,1],hold=tool.active||tool.grip===1||tool.onCart===1
   const c=Math.cos(tool.yaw),s=Math.sin(tool.yaw)
   const rods=[
      [tool.x+.4*s,tool.y-.224,tool.z+.4*c,c,s,.259],
      [v.front-(i===4?2.892:2.373),i===4?1.216:1.093,3.98,0,-1,.323]
   ]
   if(hold)assert(tool.pose[2]<=1.35)
   for(const [a,h,b,ca,sa,w] of rods)for(let k=-12;k<=12;k++){
     for(const {x,y,z,c,s} of boxes){
       const dx=a+w*k/12*ca-x,dz=b-w*k/12*sa-z
       hardware=Math.min(hardware,Math.max(y-h,h-y-.336,Math.abs(c*dx-s*dz)-.288,Math.abs(c*dz+s*dx)-.226)-.0175)
     }
   }
   for(const id of ids){
     skin.getVertexPosition(id,m)
     const r=m.x>0?1:0
     m.applyMatrix4(op.matrixWorld)
     for(const [a,h,b,ca,sa,w] of rods){
       const dx=m.x-a,dz=m.z-b,across=Math.abs(dx*ca-dz*sa)
       if(across>w)continue
       const d=Math.hypot(m.y-h,dx*sa+dz*ca)-.014
       if(hold&&Math.abs(across-.179)<.074)grip[r]=Math.min(grip[r],d)
       if(d<handle){handle=d;records.rod={d,t,id}}
     }
     for(const {x,y,z,c,s} of boxes){
       const dx=m.x-x,dz=m.z-z
       const d=Math.max(y-m.y,m.y-y-.336,Math.abs(c*dx-s*dz)-.288,Math.abs(c*dz+s*dx)-.226)
       let key=tool.active?'in':t<=S.pickAt?'start':t>=S.pickAt+22.32?'end':'back'
       if(d<(records[key]?.d??1))records[key]={d,t}
       if(d<clear){clear=d;hit={t,j:v.j,s:v.s,point:m.toArray(),x,y,z}}
     }
   }
   if(hold){worst=Math.max(worst,...grip);if(Math.max(...grip)>.004)records.miss={t,grip}}
 }
 console.log({i,clear,worst,handle,poses,speed,hardware})
 if(clear<.01||worst>.004||handle<-.004)console.log(records,hit)
 assert(clear>.01&&worst<.004&&handle>-.004&&speed<2.4&&poses>280&&hardware>.005)
}
for(const k of [3,4,5])test(k)
